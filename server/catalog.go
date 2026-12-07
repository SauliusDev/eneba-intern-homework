package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

type product struct {
	Slug                string `json:"slug"`
	Type                string `json:"type"`
	Title               string `json:"title"`
	Platform            string `json:"platform"`
	Region              string `json:"region"`
	Genre               string `json:"genre"`
	Description         string `json:"description"`
	Artwork             string `json:"artwork"`
	Retail              int    `json:"retailCents"`
	Price               int    `json:"priceCents"`
	OfferCount          int    `json:"offerCount"`
	BestOfferID         int64  `json:"bestOfferId"`
	HideComparisonPrice bool   `json:"hideComparisonPrice,omitempty"`
}

// USD wallet denominations are used to seed sample offers, not as EUR comparison prices.
const noComparisonPrice = `(p.type = 'gift-card' AND p.genre = 'Wallet credit' AND p.slug LIKE '%-usd')`

const productColumns = `p.slug, p.type, p.title, p.platform, p.region, p.genre, p.description, p.artwork,
	p.retail_cents, stock.price, stock.offer_count, stock.best_offer_id, ` + noComparisonPrice
const productFrom = ` FROM products p
	CROSS JOIN LATERAL (
		SELECT price_cents AS price, id AS best_offer_id, count(*) OVER () AS offer_count
		FROM offers WHERE product_id = p.id ORDER BY price_cents, id LIMIT 1
	) stock `

type scanner interface{ Scan(...any) error }

func scanProduct(row scanner, value *product) error {
	return row.Scan(&value.Slug, &value.Type, &value.Title, &value.Platform, &value.Region, &value.Genre,
		&value.Description, &value.Artwork, &value.Retail, &value.Price, &value.OfferCount, &value.BestOfferID,
		&value.HideComparisonPrice)
}

type filters struct {
	query, platform, region, sort string
	productType                   string
	maxPrice                      int
	page                          int
	pageSize                      int
	genreMatches                  []string
}

var storefrontGenres = []struct {
	slug    string
	label   string
	matches []string
}{
	{slug: "adventure", label: "Adventure", matches: []string{"adventure"}},
	// Indie is also a curated cross-genre selection of seeded titles.
	{slug: "indie", label: "Indie", matches: []string{
		"indie", "hades", "stardew-valley", "hollow-knight", "celeste", "terraria", "outer-wilds",
		"slay-the-spire", "balatro", "cult-of-the-lamb", "ultrakill", "dead-cells", "deaths-door",
	}},
	{slug: "simulation", label: "Simulation", matches: []string{"simulation"}},
	{slug: "strategy", label: "Strategy", matches: []string{"strategy"}},
	{slug: "action", label: "Action", matches: []string{"action", "action rpg"}},
	{slug: "rpg", label: "RPG", matches: []string{"rpg", "action rpg"}},
	{slug: "fps", label: "FPS / TPS", matches: []string{"shooter"}},
	{slug: "puzzle", label: "Puzzle", matches: []string{"puzzle"}},
	{slug: "racing", label: "Racing", matches: []string{"racing"}},
}

// Keep the genre rule identical for the catalog, directory counts, and facets.
const genreCondition = `(COALESCE(cardinality($1::text[]), 0) = 0 OR
	(p.type = 'game' AND (lower(p.genre) = ANY($1) OR p.slug = ANY($1))))`

var sortSQL = map[string]string{
	"popular": "p.sales_rank, p.id",
	"recommended": `CASE p.slug
		WHEN 'fortnite-1000-vbucks' THEN 1 WHEN 'xbox-gift-card-25-usd' THEN 2
		WHEN 'elden-ring' THEN 3 WHEN 'steam-wallet-10-usd' THEN 4
		WHEN 'cyberpunk-2077' THEN 5 ELSE 6 END, p.sales_rank, p.id`,
	"deals": `CASE WHEN NOT ` + noComparisonPrice + ` THEN (p.retail_cents - stock.price)::numeric / p.retail_cents END DESC NULLS LAST, p.sales_rank, p.id`,
	"price": "stock.price, p.sales_rank, p.id",
	"high":  "stock.price DESC, p.sales_rank, p.id",
	"name":  "lower(p.title), p.id",
}

func (a *app) products(ctx context.Context, f filters) ([]product, int, error) {
	const where = ` WHERE ` + genreCondition + `
		AND ($2 = '' OR p.platform = $2)
		AND ($3 = '' OR p.region = $3)
		AND ($4 < 0 OR stock.price <= $4)
		AND ($5 = '' OR p.type = $5)
		AND ($6 = '' OR strpos(lower(p.title), $6) > 0
		     OR (length($6) >= 3 AND word_similarity($6, lower(p.title)) >= 0.43)) `
	order := sortSQL[f.sort]
	if order == "" {
		order = `CASE WHEN $6 = '' THEN 0 WHEN lower(p.title) = $6 THEN 0
			WHEN starts_with(lower(p.title), $6) THEN 1 WHEN strpos(lower(p.title), $6) > 0 THEN 2 ELSE 3 END,
			CASE WHEN $6 <> '' THEN word_similarity($6, lower(p.title)) ELSE 0 END DESC, p.sales_rank, p.id`
	}
	args := []any{f.genreMatches, f.platform, f.region, f.maxPrice, f.productType, f.query}
	tx, err := a.db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelRepeatableRead, ReadOnly: true})
	if err != nil {
		return nil, 0, err
	}
	defer tx.Rollback()
	var total int
	if err := tx.QueryRowContext(ctx, `SELECT count(*)`+productFrom+where, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	items := make([]product, 0)
	rows, err := tx.QueryContext(ctx, `SELECT `+productColumns+productFrom+where+` ORDER BY `+order+
		` LIMIT $7 OFFSET $8`, append(args, f.pageSize, (f.page-1)*f.pageSize)...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	for rows.Next() {
		var item product
		if err := scanProduct(rows, &item); err != nil {
			return nil, 0, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, err
	}
	return items, total, tx.Commit()
}

func (a *app) catalog(w http.ResponseWriter, r *http.Request) {
	q, matches, ok := catalogQuery(w, r)
	if !ok {
		return
	}
	f := filters{
		query: strings.ToLower(strings.TrimSpace(q.Get("q"))), platform: q.Get("platform"),
		region: q.Get("region"), sort: q.Get("sort"), productType: q.Get("type"), maxPrice: -1, page: 1, pageSize: 12,
		genreMatches: matches,
	}
	if len([]rune(f.query)) > 100 {
		writeError(w, http.StatusBadRequest, "Search is limited to 100 characters.")
		return
	}
	for name, destination := range map[string]*int{"page": &f.page, "maxPrice": &f.maxPrice} {
		if q.Has(name) {
			number, err := strconv.Atoi(q.Get(name))
			if err != nil || number < 0 || number > 10000000 || (name == "page" && number < 1) {
				writeError(w, http.StatusBadRequest, "Invalid "+name+".")
				return
			}
			*destination = number
		}
	}
	items, total, err := a.products(r.Context(), f)
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "total": total, "page": f.page, "pageSize": f.pageSize})
}

func (a *app) catalogFacets(w http.ResponseWriter, r *http.Request) {
	q, matches, ok := catalogQuery(w, r)
	if !ok {
		return
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT DISTINCT p.platform, p.region`+productFrom+
		` WHERE `+genreCondition+` AND ($2 = '' OR p.type = $2) AND ($3 = '' OR p.platform = $3)
		ORDER BY p.platform, p.region`, matches, q.Get("type"), q.Get("platform"))
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	platforms, regions := []string{}, []string{}
	seen := map[string]bool{}
	for rows.Next() {
		var platform, region string
		if err := rows.Scan(&platform, &region); err != nil {
			internalError(w, err)
			return
		}
		if len(platforms) == 0 || platforms[len(platforms)-1] != platform {
			platforms = append(platforms, platform)
		}
		if !seen[region] {
			seen[region] = true
			regions = append(regions, region)
		}
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string][]string{"platforms": platforms, "regions": regions})
}

func (a *app) homeCategories(w http.ResponseWriter, r *http.Request) {
	type category struct {
		Label   string `json:"label"`
		Type    string `json:"type"`
		Artwork string `json:"artwork,omitempty"`
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT label, type, artwork FROM categories ORDER BY display_order, type`)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	categories := []category{}
	for rows.Next() {
		var item category
		if err := rows.Scan(&item.Label, &item.Type, &item.Artwork); err != nil {
			internalError(w, err)
			return
		}
		categories = append(categories, item)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, categories)
}

func (a *app) homeSection(w http.ResponseWriter, r *http.Request) {
	productType := r.PathValue("type")
	var title string
	err := a.db.QueryRowContext(r.Context(), `SELECT shelf_title FROM categories WHERE type = $1`, productType).Scan(&title)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Category not found.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	page := 1
	if productType == "game" {
		// The first five games already appear in the best-sellers block.
		page = 2
	}
	items, _, err := a.products(r.Context(), filters{
		productType: productType, sort: "popular", maxPrice: -1, page: page, pageSize: 5,
	})
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"title": title, "items": items, "actionUrl": "/store?type=" + url.QueryEscape(productType),
	})
}

func (a *app) homeProducts(title, sort string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		items, _, err := a.products(r.Context(), filters{sort: sort, maxPrice: -1, page: 1, pageSize: 5})
		if err != nil {
			internalError(w, err)
			return
		}
		actionURL := "/store?sort=" + sort
		if sort == "recommended" {
			actionURL = "/store"
		}
		writeJSON(w, http.StatusOK, map[string]any{"title": title, "items": items, "actionUrl": actionURL})
	}
}

func (a *app) banner(w http.ResponseWriter, r *http.Request) {
	type promotion struct {
		ID             int    `json:"id"`
		Eyebrow        string `json:"eyebrow"`
		Headline       string `json:"headline"`
		Description    string `json:"description"`
		Artwork        string `json:"artwork"`
		PreviewArtwork string `json:"previewArtwork"`
		ActionLabel    string `json:"actionLabel"`
		ActionURL      string `json:"actionUrl"`
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT id, eyebrow, headline, description, artwork, preview_artwork, action_label, action_url
		FROM promotions ORDER BY id LIMIT 6`)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	promotions := []promotion{}
	for rows.Next() {
		var b promotion
		if err := rows.Scan(&b.ID, &b.Eyebrow, &b.Headline, &b.Description, &b.Artwork, &b.PreviewArtwork, &b.ActionLabel, &b.ActionURL); err != nil {
			internalError(w, err)
			return
		}
		promotions = append(promotions, b)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, promotions)
}

func (a *app) suggestions(w http.ResponseWriter, r *http.Request) {
	query := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	if len([]rune(query)) < 2 || len([]rune(query)) > 100 {
		writeJSON(w, http.StatusOK, []product{})
		return
	}
	items, _, err := a.products(r.Context(), filters{query: query, maxPrice: -1, page: 1, pageSize: 5})
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

type offer struct {
	ID     int64  `json:"id"`
	Seller string `json:"seller"`
	Rating int    `json:"rating"`
	Price  int    `json:"priceCents"`
}

func (a *app) product(w http.ResponseWriter, r *http.Request) {
	var value product
	slug := r.PathValue("slug")
	err := scanProduct(a.db.QueryRowContext(r.Context(), `SELECT `+productColumns+productFrom+
		` WHERE p.slug = $1 AND stock.offer_count > 0`, slug), &value)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Game not found.")
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	rows, err := a.db.QueryContext(r.Context(), `SELECT o.id, s.name, s.rating, o.price_cents
		FROM offers o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
		WHERE p.slug = $1 ORDER BY o.price_cents, s.rating DESC, o.id`, slug)
	if err != nil {
		internalError(w, err)
		return
	}
	defer rows.Close()
	offers := make([]offer, 0)
	for rows.Next() {
		var v offer
		if err := rows.Scan(&v.ID, &v.Seller, &v.Rating, &v.Price); err != nil {
			internalError(w, err)
			return
		}
		offers = append(offers, v)
	}
	if err := rows.Err(); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, struct {
		product
		Offers []offer `json:"offers"`
	}{value, offers})
}
