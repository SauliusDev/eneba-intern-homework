package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"slices"
	"testing"
)

func readHomeResponse[T any](t *testing.T, handler http.Handler, path string) T {
	t.Helper()
	request := httptest.NewRequest(http.MethodGet, "/api/home/"+path, nil)
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	var data T
	if response.Code != http.StatusOK {
		t.Fatalf("%s returned %d: %s", path, response.Code, response.Body)
	}
	if err := json.Unmarshal(response.Body.Bytes(), &data); err != nil {
		t.Fatalf("%s: %v", path, err)
	}
	return data
}

func TestHomeLinkMetadataPreservesLegacyArrays(t *testing.T) {
	handler := (&app{}).routes(nil)
	legacyURLs := map[string]string{
		"/store/upcoming-games":      "https://www.eneba.com/store/upcoming-games",
		"/promo/warhammer-game-keys": "https://www.eneba.com/promo/warhammer-game-keys",
	}
	for _, section := range []string{"shortcuts", "egift", "upcoming"} {
		t.Run(section, func(t *testing.T) {
			legacy := readHomeResponse[[]homeLink](t, handler, "links/"+section)
			block := readHomeResponse[homeLinkRail](t, handler, "v1/links/"+section)
			want := slices.Clone(block.Items)
			for i, link := range want {
				if href, ok := legacyURLs[link.Href]; ok {
					want[i].Href = href
				}
			}
			if !reflect.DeepEqual(want, legacy) || block.Title == "" || len(legacy) == 0 {
				t.Fatalf("invalid link rail: %+v (legacy: %+v)", block, legacy)
			}
			if section != "shortcuts" && block.ActionURL == "" {
				t.Fatal("missing browse destination")
			}
			if section == "upcoming" && block.ActionURL != "/store/upcoming-games" {
				t.Fatalf("wrong versioned Upcoming games URL: %s", block.ActionURL)
			}
			for _, link := range block.Items {
				if link.Artwork == "" || link.Href == "" {
					t.Errorf("missing link metadata: %+v", link)
				}
			}
		})
	}
}

func TestHomeCatalogMetadataAndRecommendationExpansion(t *testing.T) {
	ctx, db := seededTestDatabase(t)
	handler := (&app{db: db}).routes(nil)

	legacy := readHomeResponse[productShelf](t, handler, "best-sellers")
	block := readHomeResponse[productShelf](t, handler, "v1/best-sellers")
	if len(block.Items) != 5 || len(block.MoreItems) != 5 || len(legacy.Items) != 5 || len(legacy.MoreItems) != 0 {
		t.Fatalf("initial, expanded, legacy and legacy expanded amounts: %d, %d, %d, %d",
			len(block.Items), len(block.MoreItems), len(legacy.Items), len(legacy.MoreItems))
	}
	for i, item := range legacy.Items {
		if item.Slug != block.Items[i].Slug || item.Href != "" {
			t.Fatalf("legacy recommendation %d changed: %+v", i, item)
		}
	}
	seen := make(map[string]bool)
	for _, item := range append(block.Items, block.MoreItems...) {
		if item.Href == "" || seen[item.Slug] {
			t.Errorf("missing link or duplicate: %+v", item)
		}
		seen[item.Slug] = true
	}

	if _, err := db.ExecContext(ctx, `UPDATE categories SET shelf_title = 'Fixture: top-ups' WHERE type = 'top-up';
		UPDATE promotions SET headline = 'Fixture: promotion', artwork = '/covers/fixture.jpg', action_url = '/store/software'
		WHERE id = (SELECT min(id) FROM promotions)`); err != nil {
		t.Fatal(err)
	}
	banners := readHomeResponse[[]promotion](t, handler, "banner")
	hero := readHomeResponse[homeBlock[promotion]](t, handler, "v1/banner")
	wantBanners := slices.Clone(hero.Items)
	advent := slices.IndexFunc(wantBanners, func(p promotion) bool { return p.ActionURL == "/promo/eneba-advent-calendar" })
	if advent < 0 {
		t.Fatalf("versioned banner has no local Advent action: %+v", hero)
	}
	wantBanners[advent].ActionURL = "https://www.eneba.com/promo/eneba-advent-calendar"
	if hero.Title == "" || !reflect.DeepEqual(wantBanners, banners) || len(banners) == 0 ||
		banners[0].Headline != "Fixture: promotion" || banners[0].Artwork != "/covers/fixture.jpg" || banners[0].ActionURL != "/store/software" {
		t.Fatalf("publisher changes did not reach both promotion contracts: %+v", hero)
	}
	for _, section := range []string{"top-up", "game", "gift-card"} {
		legacy := readHomeResponse[productShelf](t, handler, "section/"+section)
		shelf := readHomeResponse[productShelf](t, handler, "v1/section/"+section)
		if len(shelf.Items) == 0 || len(shelf.Items) != len(legacy.Items) || shelf.Title != legacy.Title ||
			shelf.ActionURL != legacy.ActionURL || shelf.Items[0].Href == "" || legacy.Items[0].Href != "" {
			t.Fatalf("invalid %s shelf: %+v", section, shelf)
		}
		if section == "top-up" && shelf.Title != "Fixture: top-ups" {
			t.Errorf("published title did not reach top-up shelf: %s", shelf.Title)
		}
	}

	genres := readHomeResponse[[]genreTile](t, handler, "genres")
	directory := readHomeResponse[struct {
		homeBlock[genreTile]
		InitialCount int `json:"initialCount"`
	}](t, handler, "v1/genres")
	if directory.Title == "" || directory.InitialCount <= 0 || len(directory.Items) <= directory.InitialCount || len(genres) != len(directory.Items) {
		t.Fatalf("invalid genre directory: %+v", directory)
	}
	for i, item := range directory.Items {
		legacy := genres[i]
		if item.Href == "" || item.Artwork == "" || item.Count <= 0 || legacy.Href != "" || legacy.Artwork != "" ||
			legacy.Slug != item.Slug || legacy.Label != item.Label || legacy.Count != item.Count {
			t.Errorf("genre metadata changed legacy fields: %+v vs %+v", item, legacy)
		}
	}

	if _, err := db.ExecContext(ctx, `DELETE FROM offers WHERE product_id NOT IN (
		SELECT DISTINCT product_id FROM offers ORDER BY product_id LIMIT 7
	)`); err != nil {
		t.Fatal(err)
	}
	sparse := readHomeResponse[productShelf](t, handler, "v1/best-sellers")
	if len(sparse.Items) != 5 || len(sparse.MoreItems) != 2 {
		t.Errorf("seven available products returned %d initial and %d more", len(sparse.Items), len(sparse.MoreItems))
	}
	if _, err := db.ExecContext(ctx, `DELETE FROM offers; DELETE FROM promotions`); err != nil {
		t.Fatal(err)
	}
	empty := readHomeResponse[productShelf](t, handler, "v1/best-sellers")
	if empty.Items == nil || len(empty.Items) != 0 || len(empty.MoreItems) != 0 {
		t.Errorf("invalid empty shelf: %+v", empty)
	}
	if items := readHomeResponse[[]promotion](t, handler, "banner"); items == nil || len(items) != 0 {
		t.Errorf("legacy banner must return an empty array: %+v", items)
	}
	if items := readHomeResponse[[]genreTile](t, handler, "genres"); items == nil || len(items) != 0 {
		t.Errorf("legacy genres must return an empty array: %+v", items)
	}
}

func TestHomeTopGamesPrefersGamesOutsideRecommendations(t *testing.T) {
	ctx, db := seededTestDatabase(t)
	application := &app{db: db}
	handler := application.routes(nil)

	for _, fixture := range []struct {
		name         string
		offeredGames int
		shelfCount   int
		overlap      int
	}{
		{"seeded", -1, 5, 0},
		{"mixed backfill", 12, 5, 2},
		{"exactly five", 5, 5, 5},
		{"one game", 1, 1, 1},
		{"no games", 0, 0, 0},
	} {
		t.Run(fixture.name, func(t *testing.T) {
			if fixture.offeredGames >= 0 {
				// Keep one recommended gift card in stock even when no games remain.
				_, err := db.ExecContext(ctx, `DELETE FROM offers WHERE product_id NOT IN (
					SELECT p.id FROM products p WHERE p.type = 'game'
						AND EXISTS (SELECT 1 FROM offers o WHERE o.product_id = p.id)
					ORDER BY p.sales_rank, p.id LIMIT $1
				) AND product_id <> (SELECT id FROM products WHERE slug = 'xbox-gift-card-25-usd')`, fixture.offeredGames)
				if err != nil {
					t.Fatal(err)
				}
			}

			recommended := readHomeResponse[productShelf](t, handler, "v1/best-sellers")
			recommendations := append(recommended.Items, recommended.MoreItems...)
			if len(recommendations) == 0 {
				t.Fatal("fixture unexpectedly has no recommendations")
			}
			inRecommendations := make(map[string]bool, len(recommendations))
			for _, item := range recommendations {
				inRecommendations[item.Slug] = true
			}
			popular, total, err := application.products(ctx, filters{productType: "game", sort: "popular", maxPrice: -1, page: 1, pageSize: 20})
			if err != nil {
				t.Fatal(err)
			}
			if fixture.offeredGames >= 0 && total != fixture.offeredGames {
				t.Fatalf("fixture has %d games, want %d", total, fixture.offeredGames)
			}
			fresh := make([]string, 0, len(popular))
			var backfill []string
			for _, item := range popular {
				if inRecommendations[item.Slug] {
					backfill = append(backfill, item.Slug)
				} else {
					fresh = append(fresh, item.Slug)
				}
			}
			want := append(fresh, backfill...)[:fixture.shelfCount]

			shelf := readHomeResponse[productShelf](t, handler, "v1/section/game")
			got := make([]string, 0, len(shelf.Items))
			overlap := 0
			for _, item := range shelf.Items {
				if item.Type != "game" || item.Href != "/game/"+item.Slug {
					t.Errorf("invalid versioned shelf item: %+v", item)
				}
				if inRecommendations[item.Slug] {
					overlap++
				}
				got = append(got, item.Slug)
			}
			if shelf.Items == nil || !reflect.DeepEqual(got, want) || overlap != fixture.overlap {
				t.Errorf("versioned Top games: got %v (%d recommended), want %v (%d recommended)", got, overlap, want, fixture.overlap)
			}

			legacy := readHomeResponse[productShelf](t, handler, "section/game")
			oldPage := popular[min(5, len(popular)):min(10, len(popular))]
			if !reflect.DeepEqual(legacy.Items, oldPage) {
				t.Errorf("legacy Top games no longer matches page two: %v vs %v", legacy.Items, oldPage)
			}
		})
	}
}
