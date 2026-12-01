PORT ?= 4173

.DEFAULT_GOAL := start
.PHONY: start build review

## Build the site, then serve it on this computer only (Ctrl+C to stop)
start: build
	@echo "Open http://127.0.0.1:$(PORT)"
	@python3 -m http.server $(PORT) --bind 127.0.0.1 --directory site

## Build the site into site/
build:
	node build.mjs

## Rebuild the reviewer pages into review/
review:
	node build-review.mjs
