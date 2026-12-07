package main

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/lestrrat-go/httprc/v3"
	"github.com/lestrrat-go/jwx/v3/jwk"
	"github.com/lestrrat-go/jwx/v3/jwt"
)

type sessionVerifier struct {
	issuer string
	origin string
	keys   *jwk.Cache
}

func newSessionVerifier(ctx, startup context.Context, issuer, origin string) (*sessionVerifier, error) {
	issuer = strings.TrimRight(issuer, "/")
	parsed, err := url.Parse(issuer)
	if err != nil || parsed.Scheme != "https" || parsed.Host == "" ||
		parsed.User != nil || parsed.Path != "" || parsed.RawQuery != "" || parsed.Fragment != "" {
		return nil, errors.New("CLERK_ISSUER must be the HTTPS origin of the Clerk instance")
	}
	cache, err := jwk.NewCache(ctx, httprc.NewClient())
	if err != nil {
		return nil, err
	}
	if err := cache.Register(startup, issuer+"/.well-known/jwks.json"); err != nil {
		return nil, err
	}
	return &sessionVerifier{issuer: issuer, origin: origin, keys: cache}, nil
}

func (v *sessionVerifier) buyer(ctx context.Context, authorization string) (string, error) {
	raw, ok := strings.CutPrefix(authorization, "Bearer ")
	if !ok || raw == "" || len(raw) > 8192 {
		return "", errors.New("missing session")
	}
	keys, err := v.keys.Lookup(ctx, v.issuer+"/.well-known/jwks.json")
	if err != nil {
		return "", err
	}
	token, err := jwt.ParseString(raw,
		jwt.WithKeySet(keys),
		jwt.WithIssuer(v.issuer),
		jwt.WithRequiredClaim(jwt.ExpirationKey),
		jwt.WithAcceptableSkew(5*time.Second),
	)
	if err != nil {
		return "", err
	}
	subject, _ := token.Subject()
	var party string
	if err := token.Get("azp", &party); err != nil || party != v.origin || subject == "" {
		return "", errors.New("invalid session origin or subject")
	}
	var status string
	if err := token.Get("sts", &status); err == nil && status != "active" {
		return "", errors.New("inactive session")
	}
	return subject, nil
}

func (a *app) withBuyer(next func(http.ResponseWriter, *http.Request, string)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		buyer, err := a.auth.buyer(r.Context(), r.Header.Get("Authorization"))
		if err != nil {
			writeError(w, http.StatusUnauthorized, "Please sign in to continue.")
			return
		}
		next(w, r, buyer)
	}
}
