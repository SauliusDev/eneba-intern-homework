package main

import (
	"fmt"
	"net/http"
)

type homeLink struct {
	Label   string `json:"label"`
	Href    string `json:"href"`
	Artwork string `json:"artwork,omitempty"`
	Icon    string `json:"icon,omitempty"`
}

func (a *app) homeLinks(w http.ResponseWriter, r *http.Request) {
	const official = "https://www.eneba.com"
	switch r.PathValue("section") {
	case "shortcuts":
		items := []homeLink{
			{Label: "Games", Href: "/store/games", Icon: "game"},
			{Label: "Gaming eCards", Href: "/store/gaming-gift-cards", Icon: "gift-card"},
			{Label: "eGift Cards", Href: "/store/e-gift-cards", Icon: "gift-card"},
			{Label: "E-money", Href: official + "/store/e-money-prepaid-credit-cards", Icon: "credit"},
			{Label: "Steam", Href: "/store/games?platform=Steam", Icon: "steam"},
			{Label: "Steam Gift Cards", Href: "/store/gaming-gift-cards?platform=Steam", Icon: "gift-card"},
			{Label: "PSN", Href: "/store/gaming-gift-cards?platform=PlayStation", Icon: "game"},
			{Label: "Xbox", Href: "/store/games?platform=Xbox", Icon: "game"},
			{Label: "FIFA", Href: official + "/store/game-points-fut", Icon: "game"},
			{Label: "Fortnite", Href: "/game/fortnite-1000-vbucks", Icon: "game"},
			{Label: "Amazon", Href: official + "/store/amazon-gift-cards", Icon: "gift-card"},
			{Label: "Apple", Href: "/game/apple-gift-card-25-usd", Icon: "gift-card"},
			{Label: "Mobile games", Href: "/top-up-games", Icon: "top-up"},
			{Label: "Spotify", Href: official + "/store/spotify-gift-cards", Icon: "gift-card"},
			{Label: "Netflix", Href: official + "/store/netflix-gift-cards", Icon: "gift-card"},
			{Label: "Nintendo", Href: "/game/nintendo-eshop-20-usd", Icon: "game"},
			{Label: "DLCs", Href: "/store/dlcs", Icon: "dlc"},
			{Label: "Pre-orders", Href: official + "/store/upcoming-games", Icon: "clock"},
			{Label: "Cheap games", Href: "/promo/cheap-games", Icon: "credit"},
		}
		for index := range items {
			items[index].Artwork = fmt.Sprintf("/eneba-home/shortcuts/%d.svg", index+1)
		}
		writeJSON(w, http.StatusOK, items)
	case "egift":
		writeJSON(w, http.StatusOK, []homeLink{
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
		})
	case "upcoming":
		writeJSON(w, http.StatusOK, []homeLink{
			{Label: "Grand Theft Auto VI", Href: "/promo/gta-6-keys", Artwork: "/eneba-home/hero-gta-vi-preview.jpg"},
			{Label: "Dawn of War IV", Href: official + "/promo/warhammer-game-keys", Artwork: "/eneba-home/dawn-of-war-iv.jpg"},
		})
	default:
		writeError(w, http.StatusNotFound, "Homepage section not found.")
	}
}
