package main

import (
	"context"
	"database/sql"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
)

func seededTestDatabase(t *testing.T) (context.Context, *sql.DB) {
	t.Helper()
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Skip("set TEST_DATABASE_URL to a disposable Postgres database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	t.Cleanup(cancel)

	config, err := pgx.ParseConfig(dbURL)
	if err != nil {
		t.Fatal("invalid test database configuration")
	}
	admin := stdlib.OpenDB(*config)
	t.Cleanup(func() { _ = admin.Close() })
	var schema string
	if err := admin.QueryRowContext(ctx, `SELECT 'seed_test_' || replace(gen_random_uuid()::text, '-', '')`).Scan(&schema); err != nil {
		t.Fatal(err)
	}
	identifier := pgx.Identifier{schema}.Sanitize()
	if _, err := admin.ExecContext(ctx, `CREATE SCHEMA `+identifier); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if _, err := admin.Exec(`DROP SCHEMA ` + identifier + ` CASCADE`); err != nil {
			t.Errorf("drop test schema: %v", err)
		}
	})

	isolated := config.Copy()
	// Prefer the test tables while allowing a pg_trgm extension already installed in public.
	isolated.RuntimeParams["search_path"] = identifier + ", public"
	db := stdlib.OpenDB(*isolated)
	t.Cleanup(func() { _ = db.Close() })
	if err := prepareDatabase(ctx, db); err != nil {
		t.Fatal(err)
	}
	return ctx, db
}

func TestCampaignOfferPriceSurvivesReseed(t *testing.T) {
	ctx, db := seededTestDatabase(t)

	const sellerOffer = `
		SELECT o.id, o.price_cents
		FROM offers o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
		WHERE p.slug = $1 AND s.name = 'Pixel Vault'`
	for _, slug := range []string{
		"dawn-of-war-iv-steam", "dawn-of-war-iv-steam-europe",
		"gta-vi-ps5-europe", "gta-vi-ps5-north-america",
	} {
		t.Run(slug, func(t *testing.T) {
			var originalID int64
			var originalPrice int
			if err := db.QueryRowContext(ctx, sellerOffer, slug).Scan(&originalID, &originalPrice); err != nil {
				t.Fatal(err)
			}
			if _, err := db.ExecContext(ctx, `DELETE FROM offers WHERE id = $1`, originalID); err != nil {
				t.Fatal(err)
			}
			if err := prepareDatabase(ctx, db); err != nil {
				t.Fatal(err)
			}
			var restoredID int64
			var restoredPrice int
			if err := db.QueryRowContext(ctx, sellerOffer, slug).Scan(&restoredID, &restoredPrice); err != nil {
				t.Fatal(err)
			}
			if restoredID == originalID || restoredPrice != originalPrice {
				t.Fatalf("initial offer %d cost %d cents; reseeded offer %d cost %d cents", originalID, originalPrice, restoredID, restoredPrice)
			}
		})
	}
}
