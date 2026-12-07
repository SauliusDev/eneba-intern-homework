package main

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"sync"
	"testing"
	"time"
)

func TestDemoOrderRetriesAndOwnership(t *testing.T) {
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Skip("set TEST_DATABASE_URL to a disposable Postgres database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	db, err := sql.Open("pgx", dbURL)
	if err != nil {
		t.Fatal("invalid test database configuration")
	}
	defer db.Close()
	if err := prepareDatabase(ctx, db); err != nil {
		t.Fatal(err)
	}

	var requestID string
	var offerID int64
	var total int
	if err := db.QueryRowContext(ctx, `SELECT gen_random_uuid()::text, id, price_cents FROM offers ORDER BY id LIMIT 1`).
		Scan(&requestID, &offerID, &total); err != nil {
		t.Fatal(err)
	}
	buyer := "integration-test-" + requestID
	t.Cleanup(func() {
		// The connection is closed after the test returns, so delete while the
		// integration database is still available through a separate pool.
		cleanupDB, err := sql.Open("pgx", dbURL)
		if err != nil {
			t.Error("could not open test database for cleanup")
			return
		}
		defer cleanupDB.Close()
		_, err = cleanupDB.Exec(`WITH deleted AS (
			DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE buyer_id = $1)
		) DELETE FROM orders WHERE buyer_id = $1`, buyer)
		if err != nil {
			t.Errorf("cleanup: %v", err)
		}
	})
	application := &app{db: db}
	input := cartRequest{OfferIDs: []int64{offerID}, RequestID: requestID, ExpectedTotal: &total}
	wrongTotal := total + 1
	badInput := input
	badInput.ExpectedTotal = &wrongTotal
	if _, err := application.fulfillDemoOrder(ctx, buyer, badInput); !errors.Is(err, errCartChanged) {
		t.Fatalf("incorrect total should fail before fulfilling: %v", err)
	}
	var group sync.WaitGroup
	var orders [2]order
	var failures [2]error
	for i := range orders {
		group.Go(func() { orders[i], failures[i] = application.fulfillDemoOrder(ctx, buyer, input) })
	}
	group.Wait()
	for i, err := range failures {
		if err != nil || len(orders[i].Items) != 1 || orders[i].Items[0].Key == "" {
			t.Fatalf("attempt %d did not deliver a key: %v", i, err)
		}
	}
	if orders[0].ID != orders[1].ID || orders[0].Items[0].Key != orders[1].Items[0].Key {
		t.Fatal("retry issued a different order or key")
	}
	if _, err := loadOrder(ctx, db, "another-buyer", orders[0].ID); !errors.Is(err, sql.ErrNoRows) {
		t.Fatalf("different buyer should not see the order: %v", err)
	}
}
