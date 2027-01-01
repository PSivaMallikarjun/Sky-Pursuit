package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestLimiterWindowAndCapacity(t *testing.T) {
	l := newRateLimiter(2, 2)
	now := time.Unix(120, 0)
	if !l.allow("a", now) || !l.allow("a", now) || l.allow("a", now) {
		t.Fatal("per-peer limit was not enforced")
	}
	if !l.allow("b", now) || l.allow("c", now) || !l.allow("b", now) {
		t.Fatal("capacity should block only new peers")
	}
	if !l.allow("c", now.Add(time.Minute)) {
		t.Fatal("window should reset")
	}
}

func TestLimiterIgnoresForwardedFor(t *testing.T) {
	l := newRateLimiter(1, 10)
	h := l.wrap(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(204) }))
	for i, forwarded := range []string{"1.1.1.1", "2.2.2.2"} {
		r := httptest.NewRequest("POST", "/api/trials", nil)
		r.RemoteAddr = "192.0.2.1:1234"
		r.Header.Set("X-Forwarded-For", forwarded)
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if i == 0 && w.Code != 204 || i == 1 && (w.Code != 429 || w.Header().Get("Retry-After") == "") {
			t.Fatalf("request %d: status %d", i, w.Code)
		}
	}
}
