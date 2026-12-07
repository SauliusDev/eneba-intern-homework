package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"net/url"
)

type homeBlock[T any] struct {
	Title string `json:"title"`
	Items []T    `json:"items"`
}

type productShelf struct {
	homeBlock[product]
	ActionURL string    `json:"actionUrl"`
	MoreItems []product `json:"moreItems,omitempty"`
}

const shelfSize = 5
const recommendationSize = 2 * shelfSize

func (a *app) homeSection(versioned bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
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
		var items []product
		if productType == "game" && versioned {
			items, err = a.topGames(r.Context())
		} else {
			page := 1
			if productType == "game" {
				// The legacy Top games route still returns page two.
				page = 2
			}
			items, _, err = a.products(r.Context(), filters{
				productType: productType, sort: "popular", maxPrice: -1, page: page, pageSize: shelfSize,
			})
		}
		if err != nil {
			internalError(w, err)
			return
		}
		if versioned {
			setProductDestinations(items)
		}
		writeJSON(w, http.StatusOK, productShelf{
			homeBlock: homeBlock[product]{Title: title, Items: items},
			ActionURL: "/store?type=" + url.QueryEscape(productType),
		})
	}
}

func (a *app) topGames(ctx context.Context) ([]product, error) {
	// Rank both recommendation rows and the offered games in the same snapshot.
	// Recommended games backfill the shelf after other games in popularity order.
	rows, err := a.db.QueryContext(ctx, `WITH recommended AS (
		SELECT p.slug`+productFrom+`ORDER BY `+recommendedOrder+` LIMIT $1
	)
	SELECT `+productColumns+productFrom+`
	LEFT JOIN recommended ON recommended.slug = p.slug
	WHERE p.type = 'game'
	ORDER BY (recommended.slug IS NOT NULL), `+popularOrder+` LIMIT $2`, recommendationSize, shelfSize)
	if err != nil {
		return nil, err
	}
	return scanProducts(rows)
}

func (a *app) homeProducts(title, sort, actionURL string, expandable bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		limit := shelfSize
		if expandable {
			limit = recommendationSize
		}
		items, _, err := a.products(r.Context(), filters{sort: sort, maxPrice: -1, page: 1, pageSize: limit})
		if err != nil {
			internalError(w, err)
			return
		}
		block := productShelf{homeBlock: homeBlock[product]{Title: title, Items: items}, ActionURL: actionURL}
		if expandable {
			setProductDestinations(items)
			// Split one ranked snapshot so the next row cannot repeat an item from the first.
			if len(items) > shelfSize {
				block.Items, block.MoreItems = items[:shelfSize], items[shelfSize:]
			}
		}
		writeJSON(w, http.StatusOK, block)
	}
}

func setProductDestinations(items []product) {
	for i := range items {
		items[i].Href = "/game/" + url.PathEscape(items[i].Slug)
	}
}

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

const adventCampaignPath = "/promo/eneba-advent-calendar"

func (a *app) banner(versioned bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		rows, err := a.db.QueryContext(r.Context(), `SELECT id, eyebrow, headline, description, artwork, preview_artwork, action_label, action_url
			FROM promotions ORDER BY id LIMIT 6`)
		if err != nil {
			internalError(w, err)
			return
		}
		defer rows.Close()
		items := []promotion{}
		for rows.Next() {
			var b promotion
			if err := rows.Scan(&b.ID, &b.Eyebrow, &b.Headline, &b.Description, &b.Artwork, &b.PreviewArtwork, &b.ActionLabel, &b.ActionURL); err != nil {
				internalError(w, err)
				return
			}
			if versioned && b.ActionURL == officialStorefront+adventCampaignPath {
				// Persist the official destination for servers that predate the local route.
				b.ActionURL = adventCampaignPath
			} else if !versioned {
				b.ActionURL = legacyHomeDestination(b.ActionURL)
			}
			items = append(items, b)
		}
		if err := rows.Err(); err != nil {
			internalError(w, err)
			return
		}
		if versioned {
			writeJSON(w, http.StatusOK, homeBlock[promotion]{Title: "Buy games, gift cards & top ups cheaper", Items: items})
			return
		}
		writeJSON(w, http.StatusOK, items)
	}
}
