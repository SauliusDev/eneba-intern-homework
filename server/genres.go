package main

import (
	"net/http"
	"net/url"
)

func catalogQuery(w http.ResponseWriter, r *http.Request) (url.Values, []string, bool) {
	query, err := url.ParseQuery(r.URL.RawQuery)
	if err != nil {
		writeError(w, http.StatusBadRequest, "Invalid query parameters.")
		return nil, nil, false
	}
	if !query.Has("genre") {
		return query, nil, true
	}
	for _, item := range storefrontGenres {
		if item.slug == query.Get("genre") {
			return query, item.matches, true
		}
	}
	writeError(w, http.StatusNotFound, "Genre not found.")
	return nil, nil, false
}

type genreTile struct {
	Slug    string `json:"slug"`
	Label   string `json:"label"`
	Count   int    `json:"count"`
	Href    string `json:"href,omitempty"`
	Artwork string `json:"artwork,omitempty"`
}

func (a *app) homeGenres(versioned bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		items := []genreTile{}
		for _, genre := range storefrontGenres {
			item := genreTile{Slug: genre.slug, Label: genre.label}
			err := a.db.QueryRowContext(r.Context(), `SELECT count(*)`+productFrom+` WHERE `+genreCondition,
				genre.matches).Scan(&item.Count)
			if err != nil {
				internalError(w, err)
				return
			}
			if item.Count > 0 {
				if versioned {
					item.Href = "/category/" + url.PathEscape(genre.slug)
					item.Artwork = "/eneba-home/genres/" + genre.slug + ".svg"
				}
				items = append(items, item)
			}
		}
		if versioned {
			writeJSON(w, http.StatusOK, struct {
				homeBlock[genreTile]
				InitialCount int `json:"initialCount"`
			}{homeBlock: homeBlock[genreTile]{Title: "Categories", Items: items}, InitialCount: 7})
			return
		}
		writeJSON(w, http.StatusOK, items)
	}
}
