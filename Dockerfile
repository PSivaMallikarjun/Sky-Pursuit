FROM rust:1.85-bookworm AS rust
COPY backend/scorer.rs /src/scorer.rs
RUN rustc --test /src/scorer.rs -o /test && /test && rustc -O /src/scorer.rs -o /scorer
FROM golang:1.24-bookworm AS go
WORKDIR /src
COPY backend/go.mod backend/main.go backend/limiter.go ./
RUN CGO_ENABLED=0 go build -o /server .
FROM debian:bookworm-slim
WORKDIR /app
COPY --from=rust /scorer ./
COPY --from=go /server ./
COPY *.js index.html sky-hero.webp THREE-LICENSE LICENSE ./public/
RUN sed -i 's/<html /<html data-scores /' public/index.html && mkdir data && chown 10001:10001 data
USER 10001:10001
EXPOSE 8080
CMD ["./server"]

