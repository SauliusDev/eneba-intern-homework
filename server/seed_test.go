package main

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"
)

func TestCampaignOfferPriceSurvivesReseed(t *testing.T) {
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Skip("set TEST_DATABASE_URL to a disposable Postgres database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()

	config, err := pgx.ParseConfig(dbURL)
	if err != nil {
		t.Fatal("invalid test database configuration")
	}
	admin := stdlib.OpenDB(*config)
	defer admin.Close()
	var schema string
	if err := admin.QueryRowContext(ctx, `SELECT 'seed_test_' || replace(gen_random_uuid()::text, '-', '')`).Scan(&schema); err != nil {
		t.Fatal(err)
	}
	identifier := pgx.Identifier{schema}.Sanitize()
	if _, err := admin.ExecContext(ctx, `CREATE SCHEMA `+identifier); err != nil {
		t.Fatal(err)
	}
	defer func() {
		if _, err := admin.Exec(`DROP SCHEMA ` + identifier + ` CASCADE`); err != nil {
			t.Errorf("drop test schema: %v", err)
		}
	}()

	isolated := config.Copy()
	isolated.RuntimeParams["search_path"] = identifier
	db := stdlib.OpenDB(*isolated)
	defer db.Close()
	if err := prepareDatabase(ctx, db); err != nil {
		t.Fatal(err)
	}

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
