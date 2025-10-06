#!/bin/bash

# Bramha Stop Demo Script
# This script stops all Bramha services

echo "🛑 Stopping Bramha Demo Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Stop application services
print_status "Stopping application services..."

if [ -f frontend.pid ]; then
    PID=$(cat frontend.pid)
    if kill -0 "$PID" 2>/dev/null; then
        kill "$PID"
        print_success "Frontend service stopped (PID: $PID)"
    fi
    rm frontend.pid
fi

if [ -f backend.pid ]; then
    PID=$(cat backend.pid)
    if kill -0 "$PID" 2>/dev/null; then
        kill "$PID"
        print_success "Backend service stopped (PID: $PID)"
    fi
    rm backend.pid
fi

if [ -f ocr.pid ]; then
    PID=$(cat ocr.pid)
    if kill -0 "$PID" 2>/dev/null; then
        kill "$PID"
        print_success "OCR service stopped (PID: $PID)"
    fi
    rm ocr.pid
fi

if [ -f hardhat.pid ]; then
    PID=$(cat hardhat.pid)
    if kill -0 "$PID" 2>/dev/null; then
        kill "$PID"
        print_success "Hardhat network stopped (PID: $PID)"
    fi
    rm hardhat.pid
fi

# Stop Docker services
print_status "Stopping Docker services..."
docker-compose down

# Clean up log files
print_status "Cleaning up log files..."
rm -f *.log

print_success "All Bramha services have been stopped"
echo "You can restart the demo by running: ./scripts/demo.sh"