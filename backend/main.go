package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"sort"
	"sync"
	"time"
)

type Gate struct {
	MS   int
	X, Y float64
}
type Run struct {
	Day, Zone int
	Precision bool
	Gates     []Gate
}
type Board struct {
	Day   int
	Times map[string][]int
}

var board Board
var mu sync.Mutex
var slots = make(chan struct{}, 4)

func submit(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("Content-Type") != "application/json" || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		http.Error(w, "JSON required", 415)
		return
	}
	select {
	case slots <- struct{}{}:
		defer func() { <-slots }()
	default:
		http.Error(w, "busy", 429)
		return
	}
	var run Run
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	d.DisallowUnknownFields()
	if d.Decode(&run) != nil || d.Decode(new(any)) != io.EOF || len(run.Gates) != 8 || run.Day != int(time.Now().Unix()/86400) || run.Zone < 0 || run.Zone > 4 {
		http.Error(w, "invalid daily run", 400)
		return
	}
	var input bytes.Buffer
	fmt.Fprintln(&input, run.Day, run.Zone, run.Precision)
	for _, g := range run.Gates {
		fmt.Fprintln(&input, g.MS, g.X, g.Y)
	}
	ctx, cancel := context.WithTimeout(r.Context(), time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, "./scorer")
	cmd.Stdin = &input
	var hits, ms int
	out, err := cmd.Output()
	if e, ok := err.(*exec.ExitError); ok && e.ExitCode() == 2 {
		http.Error(w, "invalid flight", 422)
		return
	}
	if _, scan := fmt.Sscan(string(out), &hits, &ms); err != nil || scan != nil {
		http.Error(w, "scorer unavailable", 503)
		return
	}
	key := fmt.Sprint(run.Zone, "/", run.Precision)
	mu.Lock()
	defer mu.Unlock()
	next := Board{run.Day, map[string][]int{}}
	if board.Day == run.Day {
		for k, v := range board.Times {
			next.Times[k] = v
		}
	}
	top := next.Times[key]
	rank := sort.SearchInts(top, ms)
	if rank < 10 && (rank == len(top) || top[rank] != ms) {
		top = append([]int{ms}, top...)
		sort.Ints(top)
		top = top[:min(10, len(top))]
		next.Times[key] = top
		raw, _ := json.Marshal(next)
		if os.WriteFile("data/tmp", raw, 0600) != nil || os.Rename("data/tmp", "data/scores.json") != nil {
			http.Error(w, "storage unavailable", 503)
			return
		}
		board = next
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{"hits": hits, "ms": ms, "top": top})
}
func main() {
	if err := os.MkdirAll("data", 0700); err != nil {
		log.Fatal(err)
	}
	raw, err := os.ReadFile("data/scores.json")
	if err == nil {
		if e := json.Unmarshal(raw, &board); e != nil {
			log.Fatal(e)
		}
	} else if !os.IsNotExist(err) {
		log.Fatal(err)
	}
	mux := http.NewServeMux()
	mux.Handle("POST /api/trials", newRateLimiter(120, 4096).wrap(http.HandlerFunc(submit)))
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { fmt.Fprintln(w, "ok") })
	files := http.FileServer(http.Dir("public"))
	mux.Handle("GET /", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		files.ServeHTTP(w, r)
	}))
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	server := http.Server{Addr: ":" + port, Handler: mux, ReadTimeout: 5 * time.Second, WriteTimeout: 10 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16384}
	log.Fatal(server.ListenAndServe())
}
