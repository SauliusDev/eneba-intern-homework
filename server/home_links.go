package main

import (
	"fmt"
	"net/http"
)

type homeLink struct {
	Label   string `json:"label"`
	Href    string `json:"href"`
	Artwork string `json:"artwork,omitempty"`
}

type linkRail struct {
	Title  string     `json:"title"`
	Action *homeLink  `json:"action,omitempty"`
	Items  []homeLink `json:"items"`
}

func (a *app) homeLinks(w http.ResponseWriter, r *http.Request) {
	const official = "https://www.eneba.com"
	switch r.PathValue("section") {
	case "shortcuts":
		items := []homeLink{
			{Label: "Games", Href: "/store/games"},
			{Label: "Gaming eCards", Href: "/store/gaming-gift-cards"},
			{Label: "eGift Cards", Href: "/store/e-gift-cards"},
			{Label: "E-money", Href: official + "/store/e-money-prepaid-credit-cards"},
			{Label: "Steam", Href: "/store/games?platform=Steam"},
			{Label: "Steam Gift Cards", Href: "/store/gaming-gift-cards?platform=Steam"},
			{Label: "PSN", Href: "/store/gaming-gift-cards?platform=PlayStation"},
			{Label: "Xbox", Href: "/store/games?platform=Xbox"},
			{Label: "FIFA", Href: official + "/store/game-points-fut"},
			{Label: "Fortnite", Href: "/game/fortnite-1000-vbucks"},
			{Label: "Amazon", Href: official + "/store/amazon-gift-cards"},
			{Label: "Apple", Href: "/game/apple-gift-card-25-usd"},
			{Label: "Mobile games", Href: "/top-up-games"},
			{Label: "Spotify", Href: official + "/store/spotify-gift-cards"},
			{Label: "Netflix", Href: official + "/store/netflix-gift-cards"},
			{Label: "Nintendo", Href: "/game/nintendo-eshop-20-usd"},
			{Label: "DLCs", Href: "/store/dlcs"},
			{Label: "Pre-orders", Href: "/store/upcoming-games"},
			{Label: "Cheap games", Href: "/promo/cheap-games"},
		}
		for index := range items {
			items[index].Artwork = fmt.Sprintf("/eneba-home/shortcuts/%d.svg", index+1)
		}
		writeJSON(w, http.StatusOK, linkRail{Title: "Browse categories", Items: items})
	case "egift":
		writeJSON(w, http.StatusOK, linkRail{Title: "Best selling eGift Cards", Action: &homeLink{Label: "eGift Cards", Href: "/store/e-gift-cards"}, Items: []homeLink{
			{Label: "Razer", Href: official + "/store/razer-gold-gift-cards", Artwork: "/eneba-home/gifts/razer.jpg"},
			{Label: "Netflix", Href: official + "/store/netflix-gift-cards", Artwork: "/eneba-home/gifts/netflix.jpg"},
			{Label: "Amazon", Href: official + "/store/amazon-gift-cards", Artwork: "/eneba-home/gifts/amazon.jpg"},
			{Label: "iTunes", Href: "/game/apple-gift-card-25-usd", Artwork: "/eneba-home/gifts/apple.jpg"},
			{Label: "Tinder", Href: official + "/store/tinder-subscriptions", Artwork: "/eneba-home/gifts/tinder.jpg"},
			{Label: "Google Play", Href: official + "/store/google-play-gift-cards", Artwork: "/eneba-home/gifts/google.jpg"},
			{Label: "Spotify", Href: official + "/store/spotify-gift-cards", Artwork: "/eneba-home/gifts/spotify.jpg"},
			{Label: "Discord", Href: official + "/store/discord-gift-cards", Artwork: "/eneba-home/gifts/discord.jpg"},
			{Label: "Zalando", Href: official + "/store/zalando-gift-cards", Artwork: "/eneba-home/gifts/zalando.jpg"},
			{Label: "Airbnb", Href: official + "/store/airbnb-gift-cards", Artwork: "/eneba-home/gifts/airbnb.jpg"},
		}})
	case "upcoming":
		writeJSON(w, http.StatusOK, linkRail{Title: "Upcoming games", Action: &homeLink{Label: "Upcoming games", Href: official + "/store/upcoming-games"}, Items: []homeLink{
			{Label: "Grand Theft Auto VI", Href: "/promo/gta-6-keys", Artwork: "/eneba-home/hero-gta-vi-preview.jpg"},
			{Label: "Dawn of War IV", Href: official + "/promo/warhammer-game-keys", Artwork: "/eneba-home/dawn-of-war-iv.jpg"},
		}})
	default:
		writeError(w, http.StatusNotFound, "Homepage section not found.")
	}
}
