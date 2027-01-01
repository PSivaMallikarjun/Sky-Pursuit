package main

import (
	"net"
	"net/http"
	"strconv"
	"sync"
	"time"
)

// rateLimiter uses the peer address supplied by the server. Forwarded headers
// are deliberately ignored because clients can forge them.
type rateLimiter struct {
	mu              sync.Mutex
	clients         map[string]int
	window          time.Time
	limit, capacity int
}

func newRateLimiter(limit, capacity int) *rateLimiter {
	return &rateLimiter{clients: make(map[string]int), limit: limit, capacity: capacity}
}

func (l *rateLimiter) allow(peer string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	window := now.Truncate(time.Minute)
	if !window.Equal(l.window) {
		l.clients = make(map[string]int)
		l.window = window
	}
	n, exists := l.clients[peer]
	if n >= l.limit || (!exists && len(l.clients) >= l.capacity) {
		return false
	}
	l.clients[peer] = n + 1
	return true
}

func (l *rateLimiter) wrap(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		peer, _, err := net.SplitHostPort(r.RemoteAddr)
		if err != nil {
			peer = r.RemoteAddr
		}
		now := time.Now()
		if !l.allow(peer, now) {
			seconds := int(now.Truncate(time.Minute).Add(time.Minute).Sub(now).Seconds()) + 1
			w.Header().Set("Retry-After", strconv.Itoa(seconds))
			http.Error(w, "rate limit exceeded", http.StatusTooManyRequests)
			return
		}
		next.ServeHTTP(w, r)
	})
}
