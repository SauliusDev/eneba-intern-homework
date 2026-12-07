package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"
)

type cartRequest struct {
	OfferIDs      []int64 `json:"offerIds"`
	RequestID     string  `json:"requestId,omitempty"`
	ExpectedTotal *int    `json:"expectedTotalCents,omitempty"`
}

type line struct {
	OfferID  int64  `json:"offerId"`
	Slug     string `json:"slug,omitempty"`
	Title    string `json:"title"`
	Seller   string `json:"seller"`
	Platform string `json:"platform"`
	Region   string `json:"region"`
	Artwork  string `json:"artwork,omitempty"`
	Price    int    `json:"priceCents"`
	Key      string `json:"key,omitempty"`
}

type cartQuote struct {
	Items   []line  `json:"items"`
	Missing []int64 `json:"missingOfferIds"`
	Total   int     `json:"totalCents"`
}

type order struct {
	ID            string    `json:"id"`
	Total         int       `json:"totalCents"`
	CreatedAt     time.Time `json:"createdAt"`
	PaymentMethod string    `json:"paymentMethod,omitempty"`
	ItemCount     int       `json:"itemCount,omitempty"`
	Items         []line    `json:"items,omitempty"`
}

type queryer interface {
	QueryContext(context.Context, string, ...any) (*sql.Rows, error)
}

func parseCart(w http.ResponseWriter, r *http.Request, minimum int) (cartRequest, bool) {
	var input cartRequest
	if !readJSON(w, r, &input) {
		return input, false
	}
	if len(input.OfferIDs) < minimum || len(input.OfferIDs) > 20 {
		writeError(w, http.StatusBadRequest, "Your cart must contain up to 20 offers and cannot be empty at checkout.")
		return input, false
	}
	slices.Sort(input.OfferIDs)
	for i, id := range input.OfferIDs {
		if id < 1 || (i > 0 && id == input.OfferIDs[i-1]) {
			writeError(w, http.StatusBadRequest, "Each offer in the cart must be unique.")
			return input, false
		}
	}
	return input, true
}

func priceCart(ctx context.Context, db queryer, ids []int64) (cartQuote, error) {
	quote := cartQuote{Items: make([]line, 0), Missing: make([]int64, 0)}
	if len(ids) == 0 {
		return quote, nil
	}
	rows, err := db.QueryContext(ctx, `SELECT o.id, p.slug, p.title, s.name, p.platform, p.region, p.artwork, o.price_cents
		FROM offers o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
		WHERE o.id = ANY($1::bigint[]) ORDER BY o.id`, ids)
	if err != nil {
		return quote, err
	}
	defer rows.Close()
	for rows.Next() {
		var item line
		if err := rows.Scan(&item.OfferID, &item.Slug, &item.Title, &item.Seller, &item.Platform,
			&item.Region, &item.Artwork, &item.Price); err != nil {
			return quote, err
		}
		quote.Items = append(quote.Items, item)
		quote.Total += item.Price
	}
	if err := rows.Err(); err != nil {
		return quote, err
	}
	for _, id := range ids {
		if !slices.ContainsFunc(quote.Items, func(item line) bool { return item.OfferID == id }) {
			quote.Missing = append(quote.Missing, id)
		}
	}
	return quote, nil
}

func (a *app) quote(w http.ResponseWriter, r *http.Request) {
	input, ok := parseCart(w, r, 0)
	if !ok {
		return
	}
	value, err := priceCart(r.Context(), a.db, input.OfferIDs)
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, value)
}

var uuidPattern = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`)

func (a *app) simulateCheckout(w http.ResponseWriter, r *http.Request, buyer string) {
	if a.stripe != nil {
		writeError(w, http.StatusNotFound, "Simulated checkout is disabled.")
		return
	}
	input, ok := parseCart(w, r, 1)
	if !ok {
		return
	}
	if !uuidPattern.MatchString(input.RequestID) || input.ExpectedTotal == nil || *input.ExpectedTotal < 0 {
		writeError(w, http.StatusBadRequest, "A checkout request ID and the quoted total are required.")
		return
	}
	result, err := a.fulfillDemoOrder(r.Context(), buyer, input)
	if errors.Is(err, errCartChanged) {
		writeError(w, http.StatusConflict, "Your cart changed. Review the latest total and try again.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, result)
}

var errCartChanged = errors.New("cart changed")

func (a *app) fulfillDemoOrder(ctx context.Context, buyer string, input cartRequest) (order, error) {
	var result order
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return result, err
	}
	defer tx.Rollback()
	err = tx.QueryRowContext(ctx, `INSERT INTO orders (id, buyer_id, request_id, total_cents)
		VALUES (gen_random_uuid(), $1, $2, 0) ON CONFLICT (buyer_id, request_id) DO NOTHING
		RETURNING id::text, created_at`, buyer, input.RequestID).Scan(&result.ID, &result.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		var id string
		if err := tx.QueryRowContext(ctx, `SELECT id::text FROM orders WHERE buyer_id = $1 AND request_id = $2`,
			buyer, input.RequestID).Scan(&id); err != nil {
			return result, err
		}
		existing, err := loadOrder(ctx, tx, buyer, id)
		if err != nil {
			return result, err
		}
		ids := make([]int64, 0, len(existing.Items))
		for _, item := range existing.Items {
			ids = append(ids, item.OfferID)
		}
		if existing.Total != *input.ExpectedTotal || !slices.Equal(ids, input.OfferIDs) {
			return result, errCartChanged
		}
		return existing, tx.Commit()
	}
	if err != nil {
		return result, err
	}
	quote, err := priceCart(ctx, tx, input.OfferIDs)
	if err != nil {
		return result, err
	}
	if len(quote.Missing) > 0 || quote.Total != *input.ExpectedTotal {
		return result, errCartChanged
	}
	result.Total = quote.Total
	result.PaymentMethod = "simulation"
	result.Items = quote.Items
	if _, err := tx.ExecContext(ctx, `UPDATE orders SET total_cents = $1 WHERE id = $2`, result.Total, result.ID); err != nil {
		return result, err
	}
	if err := issueKeys(ctx, tx, result.ID, result.Items); err != nil {
		return order{}, err
	}
	return result, tx.Commit()
}

func issueKeys(ctx context.Context, tx *sql.Tx, orderID string, items []line) error {
	for i := range items {
		item := &items[i]
		var code [10]byte
		rand.Read(code[:])
		text := strings.ToUpper(hex.EncodeToString(code[:]))
		item.Key = "DEMO-" + text[:5] + "-" + text[5:10] + "-" + text[10:15] + "-" + text[15:]
		_, err := tx.ExecContext(ctx, `INSERT INTO order_items
			(order_id, offer_id, title, seller, platform, region, price_cents, digital_key)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, orderID, item.OfferID, item.Title, item.Seller,
			item.Platform, item.Region, item.Price, item.Key)
		if err != nil {
			return err
		}
	}
	return nil
}

func (a *app) orderHistory(w http.ResponseWriter, r *http.Request, buyer string) {
	rows, err := a.db.QueryContext(r.Context(), `SELECT o.id::text, o.total_cents, o.created_at, count(i.offer_id)
		FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.buyer_id = $1
		GROUP BY o.id ORDER BY o.created_at DESC, o.id LIMIT 100`, buyer)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	orders := make([]order, 0)
	for rows.Next() {
		var value order
		if err := rows.Scan(&value.ID, &value.Total, &value.CreatedAt, &value.ItemCount); err != nil {
			internalError(w, err)
			return
		}
		orders = append(orders, value)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, orders)
}

func loadOrder(ctx context.Context, db queryer, buyer, id string) (order, error) {
	result := order{ID: id}
	rows, err := db.QueryContext(ctx, `SELECT o.total_cents, o.created_at, o.payment_method, i.offer_id, i.title, i.seller,
		i.platform, i.region, i.price_cents, i.digital_key
		FROM orders o JOIN order_items i ON i.order_id = o.id
		WHERE o.id = $1 AND o.buyer_id = $2 ORDER BY i.offer_id`, id, buyer)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	for rows.Next() {
		var item line
		if err := rows.Scan(&result.Total, &result.CreatedAt, &result.PaymentMethod, &item.OfferID, &item.Title, &item.Seller,
			&item.Platform, &item.Region, &item.Price, &item.Key); err != nil {
			return result, err
		}
		result.Items = append(result.Items, item)
	}
	if err := rows.Err(); err != nil {
		return result, err
	}
	if len(result.Items) == 0 {
		return result, sql.ErrNoRows
	}
	return result, nil
}

func (a *app) orderDetails(w http.ResponseWriter, r *http.Request, buyer string) {
	id := r.PathValue("id")
	if !uuidPattern.MatchString(id) {
		writeError(w, http.StatusNotFound, "Order not found.")
		return
	}
	result, err := loadOrder(r.Context(), a.db, buyer, id)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Order not found.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, result)
}
