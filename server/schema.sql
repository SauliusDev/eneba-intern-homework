CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS categories (
    type text PRIMARY KEY,
    label text NOT NULL,
    shelf_title text NOT NULL,
    artwork text NOT NULL DEFAULT '',
    display_order integer NOT NULL
);

-- Insert the default category before backfilling existing products.
INSERT INTO categories (type, label, shelf_title, artwork, display_order)
VALUES ('game', 'Games', 'Popular games', '/covers/1245620.jpg', 1)
ON CONFLICT (type) DO NOTHING;

CREATE TABLE IF NOT EXISTS products (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    title text NOT NULL,
    platform text NOT NULL,
    region text NOT NULL,
    genre text NOT NULL,
    description text NOT NULL,
    artwork text NOT NULL,
    retail_cents integer NOT NULL CHECK (retail_cents > 0),
    sales_rank integer NOT NULL
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'game' REFERENCES categories (type);

CREATE TABLE IF NOT EXISTS sellers (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL UNIQUE,
    rating integer NOT NULL CHECK (rating BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS offers (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id bigint NOT NULL REFERENCES products,
    seller_id bigint NOT NULL REFERENCES sellers,
    price_cents integer NOT NULL CHECK (price_cents > 0),
    UNIQUE (product_id, seller_id)
);

CREATE TABLE IF NOT EXISTS promotions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    eyebrow text NOT NULL,
    headline text NOT NULL,
    description text NOT NULL,
    artwork text NOT NULL,
    action_label text NOT NULL,
    action_url text NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id uuid PRIMARY KEY,
    buyer_id text NOT NULL,
    request_id uuid NOT NULL,
    total_cents integer NOT NULL CHECK (total_cents >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (buyer_id, request_id)
);

CREATE TABLE IF NOT EXISTS order_items (
    order_id uuid NOT NULL REFERENCES orders,
    offer_id bigint NOT NULL REFERENCES offers,
    title text NOT NULL,
    seller text NOT NULL,
    platform text NOT NULL,
    region text NOT NULL,
    price_cents integer NOT NULL CHECK (price_cents > 0),
    digital_key text NOT NULL UNIQUE,
    PRIMARY KEY (order_id, offer_id)
);

CREATE INDEX IF NOT EXISTS orders_buyer_created ON orders (buyer_id, created_at DESC);

ALTER TABLE promotions ADD COLUMN IF NOT EXISTS preview_artwork text NOT NULL DEFAULT '';

ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'simulation';

CREATE TABLE IF NOT EXISTS stripe_checkouts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id text NOT NULL,
    request_id uuid NOT NULL,
    total_cents integer NOT NULL CHECK (total_cents > 0),
    items jsonb NOT NULL,
    stripe_session_id text UNIQUE,
    order_id uuid UNIQUE REFERENCES orders,
    UNIQUE (buyer_id, request_id)
);
