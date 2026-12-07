package main

import (
	"context"
	"database/sql"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

//go:embed schema.sql seed.sql
var databaseFiles embed.FS

type app struct {
	db     *sql.DB
	auth   *sessionVerifier
	stripe *stripeCheckout
}

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		return errors.New("DATABASE_URL is required")
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	db, err := sql.Open("pgx", dbURL)
	if err != nil {
		return errors.New("invalid database configuration")
	}
	defer db.Close()
	db.SetMaxOpenConns(6)
	db.SetMaxIdleConns(2)
	db.SetConnMaxIdleTime(2 * time.Minute)
	startup, stop := context.WithTimeout(ctx, 45*time.Second)
	defer stop()
	if err := prepareDatabase(startup, db); err != nil {
		return fmt.Errorf("prepare database: %w", err)
	}
	auth, err := newSessionVerifier(ctx, startup, os.Getenv("CLERK_ISSUER"), envOrigin())
	if err != nil {
		return err
	}
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	dist := os.Getenv("DIST_DIR")
	if dist == "" {
		dist = "frontend/dist"
	}
	payments, err := configureStripe(os.Getenv("PAYMENT_MODE"), os.Getenv("STRIPE_SECRET_KEY"), os.Getenv("STRIPE_WEBHOOK_SECRET"), envOrigin())
	if err != nil {
		return err
	}
	application := &app{db: db, auth: auth, stripe: payments}
	server := http.Server{
		Addr: ":" + port, Handler: application.routes(os.DirFS(dist)),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second,
		WriteTimeout: 20 * time.Second, IdleTimeout: 60 * time.Second,
	}
	log.Printf("Listening on :%s", port)
	return server.ListenAndServe()
}

func prepareDatabase(ctx context.Context, db *sql.DB) error {
	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		// Driver connection errors may contain information from DATABASE_URL.
		return errors.New("could not connect to Postgres")
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `SELECT pg_advisory_xact_lock(29130572)`); err != nil {
		return err
	}
	for _, name := range []string{"schema.sql", "seed.sql"} {
		query, err := databaseFiles.ReadFile(name)
		if err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, string(query)); err != nil {
			return fmt.Errorf("%s: %w", name, err)
		}
	}
	return tx.Commit()
}

func (a *app) routes(dist fs.FS) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		if err := a.db.PingContext(r.Context()); err != nil {
			writeError(w, http.StatusServiceUnavailable, "Database is unavailable.")
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	const recommendations = "Recommended for you"
	mux.HandleFunc("GET /api/home/banner", a.banner(false))
	mux.HandleFunc("GET /api/home/best-sellers", a.homeProducts(recommendations, "recommended", "/store", false))
	mux.HandleFunc("GET /api/home/deals", a.homeProducts("Top deals", "deals", "/store?sort=deals", false))
	mux.HandleFunc("GET /api/home/categories", a.homeCategories)
	mux.HandleFunc("GET /api/home/genres", a.homeGenres(false))
	mux.HandleFunc("GET /api/home/section/{type}", a.homeSection(false))
	mux.HandleFunc("GET /api/home/links/{section}", a.homeLinks(false))
	mux.HandleFunc("GET /api/home/v1/banner", a.banner(true))
	mux.HandleFunc("GET /api/home/v1/best-sellers", a.homeProducts(recommendations, "recommended", "/store", true))
	mux.HandleFunc("GET /api/home/v1/genres", a.homeGenres(true))
	mux.HandleFunc("GET /api/home/v1/section/{type}", a.homeSection(true))
	mux.HandleFunc("GET /api/home/v1/links/{section}", a.homeLinks(true))
	mux.HandleFunc("GET /api/products", a.catalog)
	mux.HandleFunc("GET /api/products/facets", a.catalogFacets)
	mux.HandleFunc("GET /api/products/suggestions", a.suggestions)
	mux.HandleFunc("GET /api/products/{slug}", a.product)
	mux.HandleFunc("POST /api/cart/quote", a.quote)
	mux.HandleFunc("POST /api/checkout/simulate", a.withBuyer(a.simulateCheckout))
	mux.HandleFunc("GET /api/checkout/config", a.checkoutConfig)
	mux.HandleFunc("POST /api/checkout/stripe", a.withBuyer(a.startStripeCheckout))
	mux.HandleFunc("GET /api/checkout/stripe/{id}", a.withBuyer(a.stripeCheckoutStatus))
	mux.HandleFunc("POST /api/webhooks/stripe", a.stripeWebhook)
	mux.HandleFunc("GET /api/orders", a.withBuyer(a.orderHistory))
	mux.HandleFunc("GET /api/orders/{id}", a.withBuyer(a.orderDetails))
	static := http.FileServerFS(dist)
	mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api" || strings.HasPrefix(r.URL.Path, "/api/") {
			writeError(w, http.StatusNotFound, "API route not found.")
			return
		}
		if path.Ext(r.URL.Path) != "" {
			static.ServeHTTP(w, r)
			return
		}
		page, err := fs.ReadFile(dist, "index.html")
		if err != nil {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		_, _ = w.Write(page)
	})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		mux.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func internalError(w http.ResponseWriter, err error) {
	log.Printf("Request failed: %v", err)
	writeError(w, http.StatusInternalServerError, "Something went wrong. Please try again.")
}

func readJSON(w http.ResponseWriter, r *http.Request, to any) bool {
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(to); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid request.")
		return false
	}
	if err := decoder.Decode(new(json.RawMessage)); err != io.EOF {
		writeError(w, http.StatusBadRequest, "Invalid request.")
		return false
	}
	return true
}

func envOrigin() string {
	if origin := strings.TrimRight(os.Getenv("PUBLIC_ORIGIN"), "/"); origin != "" {
		return origin
	}
	if hostname := os.Getenv("RENDER_EXTERNAL_HOSTNAME"); hostname != "" {
		return "https://" + hostname
	}
	if hostname := os.Getenv("RAILWAY_PUBLIC_DOMAIN"); hostname != "" {
		return "https://" + hostname
	}
	return "http://localhost:5173"
}
