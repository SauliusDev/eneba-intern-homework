package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestCatalogRejectsMalformedQueries(t *testing.T) {
	application := &app{}
	handler := application.routes(nil)
	for _, path := range []string{"/api/products", "/api/products/facets"} {
		for _, query := range []string{"genre=%ZZ", "%ZZ=fps", "genre=fps&genre=%ZZ", "genre=fps;sort=price"} {
			t.Run(path+"?"+query, func(t *testing.T) {
				request := httptest.NewRequest(http.MethodGet, path+"?"+query, nil)
				response := httptest.NewRecorder()
				handler.ServeHTTP(response, request)
				if response.Code != http.StatusBadRequest {
					t.Errorf("status = %d, want 400; body: %s", response.Code, response.Body)
				}
			})
		}
	}
}
