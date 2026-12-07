package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"slices"
	"strings"

	"github.com/stripe/stripe-go/v86"
	"github.com/stripe/stripe-go/v86/webhook"
)

type stripeCheckout struct {
	client        *stripe.Client
	webhookSecret string
	origin        string
}

func configureStripe(mode, key, secret, origin string) (*stripeCheckout, error) {
	if mode == "simulation" || (mode == "" && key == "" && secret == "") {
		return nil, nil
	}
	if mode != "" && mode != "stripe" {
		return nil, errors.New("PAYMENT_MODE must be stripe or simulation")
	}
	if !(strings.HasPrefix(key, "sk_test_") || strings.HasPrefix(key, "rk_test_")) || !strings.HasPrefix(secret, "whsec_") {
		return nil, errors.New("Stripe checkout requires a sandbox API key and a webhook signing secret")
	}
	return &stripeCheckout{stripe.NewClient(key), secret, origin}, nil
}

func (a *app) checkoutConfig(w http.ResponseWriter, _ *http.Request) {
	mode := "simulation"
	if a.stripe != nil {
		mode = "stripe"
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, map[string]string{"mode": mode})
}

type checkoutSnapshot struct {
	id, buyer, request string
	total              int
	items              []line
	session, order     sql.NullString
}

const snapshotColumns = `id::text, buyer_id, request_id::text, total_cents, items, stripe_session_id, order_id::text`

func readSnapshot(row scanner) (checkoutSnapshot, error) {
	var value checkoutSnapshot
	var items []byte
	if err := row.Scan(&value.id, &value.buyer, &value.request, &value.total, &items, &value.session, &value.order); err != nil {
		return value, err
	}
	return value, json.Unmarshal(items, &value.items)
}

func (a *app) checkoutSnapshot(ctx context.Context, buyer string, input cartRequest) (checkoutSnapshot, error) {
	params := []any{buyer, input.RequestID}
	find := func() (checkoutSnapshot, error) {
		return readSnapshot(a.db.QueryRowContext(ctx, "SELECT "+snapshotColumns+`
			FROM stripe_checkouts WHERE buyer_id = $1 AND request_id = $2`, params...))
	}
	value, err := find()
	if errors.Is(err, sql.ErrNoRows) {
		quote, err := priceCart(ctx, a.db, input.OfferIDs)
		if err != nil {
			return value, err
		}
		if len(quote.Missing) > 0 || quote.Total != *input.ExpectedTotal {
			return value, errCartChanged
		}
		items, err := json.Marshal(quote.Items)
		if err != nil {
			return value, err
		}
		value, err = readSnapshot(a.db.QueryRowContext(ctx, `INSERT INTO stripe_checkouts (buyer_id, request_id, total_cents, items)
			VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (buyer_id, request_id) DO NOTHING RETURNING `+snapshotColumns,
			buyer, input.RequestID, quote.Total, string(items)))
		if errors.Is(err, sql.ErrNoRows) {
			value, err = find()
		}
		if err != nil {
			return value, err
		}
	} else if err != nil {
		return value, err
	}
	ids := make([]int64, 0, len(value.items))
	for _, item := range value.items {
		ids = append(ids, item.OfferID)
	}
	if value.total != *input.ExpectedTotal || !slices.Equal(ids, input.OfferIDs) {
		return value, errCartChanged
	}
	return value, nil
}

func (p *stripeCheckout) create(ctx context.Context, value checkoutSnapshot) (*stripe.CheckoutSession, error) {
	params := &stripe.CheckoutSessionCreateParams{
		Mode:               stripe.String("payment"),
		PaymentMethodTypes: []*string{stripe.String("card")},
		AdaptivePricing:    &stripe.CheckoutSessionCreateAdaptivePricingParams{Enabled: stripe.Bool(false)},
		ClientReferenceID:  stripe.String(value.id),
		SuccessURL:         stripe.String(p.origin + "/checkout/result/" + value.id),
		CancelURL:          stripe.String(p.origin + "/checkout?canceled=1"),
	}
	params.SetIdempotencyKey("eneba-" + value.id)
	for _, item := range value.items {
		params.LineItems = append(params.LineItems, &stripe.CheckoutSessionCreateLineItemParams{
			Quantity: stripe.Int64(1),
			PriceData: &stripe.CheckoutSessionCreateLineItemPriceDataParams{
				Currency: stripe.String("eur"), UnitAmount: stripe.Int64(int64(item.Price)),
				ProductData: &stripe.CheckoutSessionCreateLineItemPriceDataProductDataParams{
					Name:        stripe.String(item.Title),
					Description: stripe.String(item.Platform + " · " + item.Region + " · " + item.Seller),
				},
			},
		})
	}
	return p.client.V1CheckoutSessions.Create(ctx, params)
}

func (a *app) startStripeCheckout(w http.ResponseWriter, r *http.Request, buyer string) {
	if a.stripe == nil {
		writeError(w, http.StatusServiceUnavailable, "Stripe Sandbox is not configured.")
		return
	}
	input, ok := parseCart(w, r, 1)
	if !ok {
		return
	}
	if !uuidPattern.MatchString(input.RequestID) || input.ExpectedTotal == nil || *input.ExpectedTotal < 1 {
		writeError(w, http.StatusBadRequest, "A checkout request ID and quoted total are required.")
		return
	}
	ctx := r.Context()
	value, err := a.checkoutSnapshot(ctx, buyer, input)
	if errors.Is(err, errCartChanged) {
		writeError(w, http.StatusConflict, "Your cart changed. Review the latest total and try again.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	var session *stripe.CheckoutSession
	if value.session.Valid {
		session, err = a.stripe.client.V1CheckoutSessions.Retrieve(ctx, value.session.String, nil)
	} else {
		session, err = a.stripe.create(ctx, value)
		if err == nil {
			if session.Livemode || !strings.HasPrefix(session.ID, "cs_test_") || session.ClientReferenceID != value.id {
				writeError(w, http.StatusBadGateway, "Unexpected checkout session.")
				return
			}
			_, err = a.db.ExecContext(ctx, `UPDATE stripe_checkouts SET stripe_session_id = $2
				WHERE id = $1 AND stripe_session_id IS NULL`, value.id, session.ID)
		}
	}
	if err != nil {
		var providerErr *stripe.Error
		if errors.As(err, &providerErr) {
			writeError(w, http.StatusBadGateway, "Stripe Sandbox could not open checkout. Please try again.")
			return
		}
		internalError(w, err)
		return
	}
	if session.Status == stripe.CheckoutSessionStatusExpired {
		writeError(w, http.StatusConflict, "That Stripe session expired. Start checkout again.")
		return
	}
	if session.Status == stripe.CheckoutSessionStatusComplete {
		writeJSON(w, http.StatusOK, map[string]string{"checkoutId": value.id})
		return
	}
	if session.URL == "" {
		writeError(w, http.StatusBadGateway, "Stripe did not return a checkout page.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"checkoutId": value.id, "url": session.URL})
}

func (a *app) stripeCheckoutStatus(w http.ResponseWriter, r *http.Request, buyer string) {
	id := r.PathValue("id")
	if !uuidPattern.MatchString(id) {
		writeError(w, http.StatusNotFound, "Checkout not found.")
		return
	}
	value, err := readSnapshot(a.db.QueryRowContext(r.Context(), "SELECT "+snapshotColumns+`
		FROM stripe_checkouts WHERE id = $1 AND buyer_id = $2`, id, buyer))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Checkout not found.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	ids := make([]int64, 0, len(value.items))
	for _, item := range value.items {
		ids = append(ids, item.OfferID)
	}
	writeJSON(w, http.StatusOK, map[string]any{"orderId": value.order.String, "offerIds": ids, "totalCents": value.total})
}

var errInvalidPayment = errors.New("payment does not match the stored checkout")

func (a *app) completeStripeCheckout(ctx context.Context, session stripe.CheckoutSession) error {
	if session.Livemode || !strings.HasPrefix(session.ID, "cs_test_") || !uuidPattern.MatchString(session.ClientReferenceID) ||
		session.PaymentStatus != stripe.CheckoutSessionPaymentStatusPaid || session.Currency != stripe.CurrencyEUR ||
		session.Status != stripe.CheckoutSessionStatusComplete || session.Mode != stripe.CheckoutSessionModePayment {
		return errInvalidPayment
	}
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	value, err := readSnapshot(tx.QueryRowContext(ctx, "SELECT "+snapshotColumns+`
		FROM stripe_checkouts WHERE id = $1 FOR UPDATE`, session.ClientReferenceID))
	if err != nil {
		return err
	}
	if value.session.String != session.ID || int64(value.total) != session.AmountTotal {
		return errInvalidPayment
	}
	if value.order.Valid {
		return tx.Commit()
	}
	var orderID string
	err = tx.QueryRowContext(ctx, `INSERT INTO orders (id, buyer_id, request_id, total_cents, payment_method)
		VALUES (gen_random_uuid(), $1, $2, $3, 'stripe') RETURNING id::text`,
		value.buyer, value.request, value.total).Scan(&orderID)
	if err != nil {
		return err
	}
	if err := issueKeys(ctx, tx, orderID, value.items); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE stripe_checkouts SET order_id = $2 WHERE id = $1`, value.id, orderID); err != nil {
		return err
	}
	return tx.Commit()
}

func (a *app) stripeWebhook(w http.ResponseWriter, r *http.Request) {
	if a.stripe == nil {
		http.NotFound(w, r)
		return
	}
	payload, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 256*1024))
	if err != nil {
		writeError(w, http.StatusBadRequest, "Invalid webhook body.")
		return
	}
	event, err := webhook.ConstructEventWithOptions(payload, r.Header.Get("Stripe-Signature"), a.stripe.webhookSecret,
		webhook.ConstructEventOptions{IgnoreAPIVersionMismatch: true})
	if err != nil || event.Livemode {
		writeError(w, http.StatusBadRequest, "Invalid sandbox webhook.")
		return
	}
	switch event.Type {
	case "checkout.session.completed", "checkout.session.async_payment_succeeded":
		var session stripe.CheckoutSession
		if event.Data == nil || json.Unmarshal(event.Data.Raw, &session) != nil {
			writeError(w, http.StatusBadRequest, "Invalid checkout event.")
			return
		}
		// The sandbox can host other apps. Ignore their events and unpaid sessions.
		if !uuidPattern.MatchString(session.ClientReferenceID) || session.PaymentStatus != stripe.CheckoutSessionPaymentStatusPaid {
			break
		}
		err := a.completeStripeCheckout(r.Context(), session)
		if errors.Is(err, errInvalidPayment) {
			writeError(w, http.StatusConflict, "Payment does not match checkout.")
			return
		}
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			internalError(w, err)
			return
		}
	}
	w.WriteHeader(http.StatusNoContent)
}
