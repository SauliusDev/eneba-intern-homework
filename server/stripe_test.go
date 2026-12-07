package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/stripe/stripe-go/v86"
	"github.com/stripe/stripe-go/v86/webhook"
)

func TestStripeSandboxFulfillment(t *testing.T) {
	if _, err := configureStripe("stripe", "sk_live_example", "whsec_example", "http://localhost"); err == nil {
		t.Fatal("live Stripe key accepted")
	}
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		t.Skip("set TEST_DATABASE_URL to a disposable Postgres database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	db, err := sql.Open("pgx", dbURL)
	if err != nil {
		t.Fatal("invalid database configuration")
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
	buyer := "stripe-integration-" + requestID
	defer func() {
		if _, err := db.Exec(`DELETE FROM stripe_checkouts WHERE buyer_id = $1`, buyer); err != nil {
			t.Error(err)
		}
		if _, err := db.Exec(`DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE buyer_id = $1)`, buyer); err != nil {
			t.Error(err)
		}
		if _, err := db.Exec(`DELETE FROM orders WHERE buyer_id = $1`, buyer); err != nil {
			t.Error(err)
		}
	}()
	var testKey [32]byte
	rand.Read(testKey[:])
	secret := hex.EncodeToString(testKey[:])
	a := &app{db: db, stripe: &stripeCheckout{webhookSecret: secret}}
	value, err := a.checkoutSnapshot(ctx, buyer, cartRequest{OfferIDs: []int64{offerID}, RequestID: requestID, ExpectedTotal: &total})
	if err != nil {
		t.Fatal(err)
	}
	sessionID := "cs_test_" + value.id
	if _, err := db.ExecContext(ctx, `UPDATE stripe_checkouts SET stripe_session_id = $2 WHERE id = $1`, value.id, sessionID); err != nil {
		t.Fatal(err)
	}
	deliver := func(amount int, signed bool) int {
		t.Helper()
		session := stripe.CheckoutSession{ID: sessionID, ClientReferenceID: value.id, AmountTotal: int64(amount),
			Currency: stripe.CurrencyEUR, PaymentStatus: stripe.CheckoutSessionPaymentStatusPaid,
			Mode: stripe.CheckoutSessionModePayment, Status: stripe.CheckoutSessionStatusComplete}
		payload, err := json.Marshal(map[string]any{
			"object": "event", "type": "checkout.session.completed", "api_version": stripe.APIVersion,
			"data": map[string]any{"object": session},
		})
		if err != nil {
			t.Fatal(err)
		}
		request := httptest.NewRequest("POST", "/api/webhooks/stripe", strings.NewReader(string(payload)))
		if signed {
			signedPayload := webhook.GenerateTestSignedPayload(&webhook.UnsignedPayload{Payload: payload, Secret: secret})
			request.Header.Set("Stripe-Signature", signedPayload.Header)
		}
		response := httptest.NewRecorder()
		a.stripeWebhook(response, request)
		return response.Code
	}
	for _, tc := range []struct {
		amount int
		signed bool
		want   int
	}{{total, false, http.StatusBadRequest}, {total + 1, true, http.StatusConflict}, {total, true, http.StatusNoContent}, {total, true, http.StatusNoContent}} {
		if status := deliver(tc.amount, tc.signed); status != tc.want {
			t.Fatalf("received status %d, expected %d", status, tc.want)
		}
	}
	var orderID string
	if err := db.QueryRowContext(ctx, `SELECT order_id::text FROM stripe_checkouts WHERE id = $1`, value.id).Scan(&orderID); err != nil {
		t.Fatal(err)
	}
	order, err := loadOrder(ctx, db, buyer, orderID)
	if err != nil || len(order.Items) != 1 || order.Items[0].Key == "" || order.PaymentMethod != "stripe" {
		t.Fatalf("expected one fulfilled Stripe order: %v", err)
	}
}
