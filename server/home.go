package main

import (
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
		page := 1
		if productType == "game" {
			// Keep this curated shelf on the second page of popular games.
			page = 2
		}
		items, _, err := a.products(r.Context(), filters{
			productType: productType, sort: "popular", maxPrice: -1, page: page, pageSize: shelfSize,
		})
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

func (a *app) homeProducts(title, sort, actionURL string, expandable bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		limit := shelfSize
		if expandable {
			limit += shelfSize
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
