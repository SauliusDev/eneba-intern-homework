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

func (a *app) homeGenres(w http.ResponseWriter, r *http.Request) {
	type entry struct {
		Slug  string `json:"slug"`
		Label string `json:"label"`
		Count int    `json:"count"`
	}
	items := []entry{}
	for _, genre := range storefrontGenres {
		item := entry{Slug: genre.slug, Label: genre.label}
		err := a.db.QueryRowContext(r.Context(), `SELECT count(*)`+productFrom+` WHERE `+genreCondition,
			genre.matches).Scan(&item.Count)
		if err != nil {
			internalError(w, err)
			return
		}
		if item.Count > 0 {
			items = append(items, item)
		}
	}
	writeJSON(w, http.StatusOK, items)
}
