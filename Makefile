# BizFlow Makefile
# Usage: make <target>

.PHONY: help dev build test verify up down logs clean db-migrate db-seed mcp-dev mcp-build

# Default target
help:
	@echo "BizFlow - Available commands:"
	@echo "  make dev         - Start development server"
	@echo "  make build       - Build production image"
	@echo "  make test        - Run unit tests"
	@echo "  make verify      - Run full verification (test + build)"
	@echo "  make up          - Start all services (docker-compose)"
	@echo "  make down        - Stop all services"
	@echo "  make logs        - View service logs"
	@echo "  make clean       - Clean build artifacts"
	@echo "  make db-migrate  - Run database migrations"
	@echo "  make db-seed     - Seed database with demo data"
	@echo "  make mcp-dev     - Start MCP server in dev mode"
	@echo "  make mcp-build   - Build MCP server"
	@echo "  make test:e2e    - Run E2E tests with Playwright"
	@echo "  make test:e2e:ui - Run E2E tests with UI"

# Development
dev:
	npm run dev

# Build
build:
	docker build --target build .

# Test
test:
	npm run test

# Full verification pipeline
verify: test build
	@echo "✓ All verification steps passed"

# Docker Compose
up:
	docker-compose up -d

down:
	docker-compose down

logs:
	docker-compose logs -f

# Database
db-migrate:
	npm run db:migrate

db-seed:
	npm run db:seed

# MCP Server
mcp-dev:
	npm run mcp:dev

mcp-build:
	npm run build:mcp

# E2E Tests
test:e2e:
	docker-compose --profile test up --build playwright

test:e2e:ui:
	docker-compose --profile test-ui up --build playwright-ui

# Clean
clean:
	rm -rf .next dist node_modules/.cache playwright-report test-results
	docker-compose down -v

# Install dependencies
install:
	npm install

# Lint
lint:
	npm run lint

# Typecheck
typecheck:
	npm run typecheck