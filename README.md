# Eneba internship marketplace

An independent demo marketplace with 84 seeded listings across games, gift cards, top ups, DLC, and software. It has four sample sellers, EUR pricing, and Stripe Sandbox checkout. Prices, seller ratings, and digital keys are demo data.

[Open the public marketplace demo](https://marketplace-production-599fa002.up.railway.app)

## Assignment materials

- [Assignment PDF](_workspace/Eneba%20Internship%20Assignment.pdf)
- [Implementation and verification plan](docs/superpowers/plans/2026-12-07-eneba-storefront-parity.md)
- Agent conversation: [Markdown](_workspace/agent-chat.md), [readable JSON](_workspace/agent-chat.json), and [sanitized native OpenCode export](_workspace/opencode-session.sanitized.json)

## Run locally

Requires Go 1.25+, Node 22 (22.12+), and a Postgres database with permission to enable `pg_trgm`. Use a separate database for the demo; the Go process applies its schema and seed data transactionally on startup.

Start the API from the repository root:

```sh
export DATABASE_URL='postgres://USER:PASSWORD@localhost:5432/eneba?sslmode=disable'
export CLERK_ISSUER='https://immortal-flea-9027.clerk.accounts.dev'
go run ./server
```

Start the Vite frontend from a second terminal:

```sh
cd frontend
npm ci
VITE_CLERK_PUBLISHABLE_KEY=pk_test_aW1tb3J0YWwtZmxlYS05MDI3LmNsZXJrLmFjY291bnRzLmRldiQ npm run dev
```

Open `http://localhost:5173` using that exact hostname and port, or set `PUBLIC_ORIGIN` on the API to match. The Clerk publishable key is public; no Clerk secret key is needed. With a different Clerk development instance, provide its issuer and matching publishable key.

## What to try

1. Search for `cybrpunk`; open **Cyberpunk 2077**, compare the offers, and add one to the cart.
2. Continue to checkout. Register or sign in with Clerk; the cart stays on this browser and checkout resumes after sign-in.
3. Continue to Stripe when Sandbox is configured. Use `4242 4242 4242 4242`, any future expiry and a three-digit CVC. Copy the demo key from the receipt or revisit it in **Orders**. A local run without Stripe credentials uses simulated payment.

## Architecture

- React + TypeScript presents `/`, `/store`, `/game/:slug`, `/cart`, `/checkout`, and `/orders`. Search and filters share URL query parameters. The cart stores offer IDs locally; the API calculates all prices.
- Go serves the built frontend, its bundled artwork, and `/api` from one origin. The homepage fetches its banner, recommendations, product shelves, genre tiles, and link groups from separate endpoints under `/api/home/v1`. Catalog search gives exact and partial names priority and uses `pg_trgm` word similarity to catch typos.
- Postgres relates products, sellers, offers, orders, and order items. A simulated purchase checks the quoted total, snapshots the purchased offer, and issues unique demo keys inside one transaction. Repeating the same checkout request returns the same order and keys. Go verifies Clerk session signatures, issuer, expiry, and authorized party; order reads are scoped to the signed-in buyer.
- Stripe checkout snapshots the server-priced offers before redirecting. The return page waits for a signed Sandbox webhook, which must match the saved session, currency and amount. Fulfillment and key delivery are atomic; repeating the webhook cannot issue another order.

## Deploy

Railway runs one GitHub-backed Docker service for React and Go, and a private Postgres service with a persistent volume. `railway.toml` configures the build and health check.

| App variable | Value |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `PUBLIC_ORIGIN` | Public HTTPS URL, or omit to use `RAILWAY_PUBLIC_DOMAIN` |
| `CLERK_ISSUER` | The Clerk development instance origin shown above |
| `VITE_CLERK_PUBLISHABLE_KEY` | The matching public key shown above; passed to the Docker build |
| `PAYMENT_MODE` | `stripe` |
| `STRIPE_SECRET_KEY` | Sandbox API key with Checkout Sessions write access |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the matching Sandbox endpoint |

Point the Stripe Sandbox webhook at `https://<app-domain>/api/webhooks/stripe` and subscribe to `checkout.session.completed` and `checkout.session.async_payment_succeeded`. To run Stripe locally, forward those events to port `8080` with the Stripe CLI and use the signing secret from the forwarding session.

Game cover imagery is sourced from publishers’ storefronts and catalog CDNs. The [homepage artwork sources](frontend/public/eneba-home/SOURCES.md) identify the Eneba assets used for the visual recreation. Names, logos, fonts and artwork belong to their respective rights holders.

## Route reference

Eneba’s public homepage, store, and a multi-seller product page were used as references for `/`, `/store`, and `/game/:slug`. This demo also implements `/cart`, `/checkout`, `/orders`, and account entry points. Footer destinations such as help, promotions, Trustpilot, and social profiles belong to Eneba and link out.
