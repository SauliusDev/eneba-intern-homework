package main

import "net/http"

func catalogGenre(w http.ResponseWriter, r *http.Request) ([]string, bool) {
	query := r.URL.Query()
	if !query.Has("genre") {
		return nil, true
	}
	for _, item := range storefrontGenres {
		if item.slug == query.Get("genre") {
			return item.matches, true
		}
	}
	writeError(w, http.StatusNotFound, "Genre not found.")
	return nil, false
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
