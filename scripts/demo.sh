#!/bin/bash

# Bramha Demo Setup Script
# This script sets up the complete Bramha development environment

set -e

echo "🚀 Starting Bramha Demo Setup..."
echo "================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
check_docker() {
    print_status "Checking Docker..."
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker Desktop and try again."
        exit 1
    fi
    print_success "Docker is running"
}

# Check if Node.js is installed
check_node() {
    print_status "Checking Node.js..."
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ and try again."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node --version)"
        exit 1
    fi
    print_success "Node.js $(node --version) is installed"
}

# Check if Python is installed
check_python() {
    print_status "Checking Python..."
    if ! command -v python3 &> /dev/null; then
        print_error "Python 3 is not installed. Please install Python 3.8+ and try again."
        exit 1
    fi
    
    PYTHON_VERSION=$(python3 --version | cut -d' ' -f2 | cut -d'.' -f1,2)
    if ! python3 -c "import sys; exit(0 if sys.version_info >= (3, 8) else 1)"; then
        print_error "Python 3.8+ is required. Current version: $(python3 --version)"
        exit 1
    fi
    print_success "Python $(python3 --version) is installed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing project dependencies..."
    
    # Root dependencies
    print_status "Installing root dependencies..."
    npm install
    
    # Backend dependencies
    print_status "Installing backend dependencies..."
    cd backend
    npm install
    cd ..
    
    # Frontend dependencies
    print_status "Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    
    # Contract dependencies
    print_status "Installing contract dependencies..."
    cd contracts
    npm install
    cd ..
    
    # OCR service dependencies
    print_status "Installing OCR service dependencies..."
    cd ocr-service
    python3 -m pip install -r requirements.txt
    cd ..
    
    print_success "All dependencies installed"
}

# Setup environment files
setup_environment() {
    print_status "Setting up environment files..."
    
    if [ ! -f .env ]; then
        cp .env.example .env
        print_success "Created .env file from .env.example"
        print_warning "Please review and update the .env file with your specific configuration"
    else
        print_status ".env file already exists, skipping..."
    fi
}

# Start Docker services
start_docker_services() {
    print_status "Starting Docker services..."
    
    # Start infrastructure services
    docker-compose up -d postgres ipfs redis
    
    print_status "Waiting for services to be ready..."
    sleep 10
    
    # Wait for PostgreSQL
    print_status "Waiting for PostgreSQL to be ready..."
    until docker-compose exec -T postgres pg_isready -U bramha; do
        sleep 2
    done
    
    # Wait for IPFS
    print_status "Waiting for IPFS to be ready..."
    until curl -s http://localhost:5001/api/v0/version > /dev/null; do
        sleep 2
    done
    
    print_success "Docker services are ready"
}

# Start Hardhat network
start_blockchain() {
    print_status "Starting Hardhat blockchain network..."
    
    cd contracts
    # Start Hardhat node in background
    npx hardhat node > ../hardhat.log 2>&1 &
    HARDHAT_PID=$!
    echo $HARDHAT_PID > ../hardhat.pid
    cd ..
    
    print_status "Waiting for Hardhat network to be ready..."
    sleep 5
    
    # Test if Hardhat is running
    if curl -s -X POST -H "Content-Type: application/json" \
        --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
        http://localhost:8545 > /dev/null; then
        print_success "Hardhat network is running (PID: $HARDHAT_PID)"
    else
        print_error "Failed to start Hardhat network"
        exit 1
    fi
}

# Deploy smart contracts
deploy_contracts() {
    print_status "Deploying smart contracts..."
    
    cd contracts
    npm run deploy:local
    
    # Save contract address to environment
    if [ -f deployments/localhost.json ]; then
        CONTRACT_ADDRESS=$(cat deployments/localhost.json | grep -o '"contractAddress":"[^"]*"' | cut -d'"' -f4)
        print_success "Smart contract deployed at: $CONTRACT_ADDRESS"
        
        # Update .env file with contract address
        cd ..
        if [ -f .env ]; then
            sed -i.bak "s/CONTRACT_ADDRESS=.*/CONTRACT_ADDRESS=$CONTRACT_ADDRESS/" .env
            print_success "Updated .env with contract address"
        fi
    else
        print_error "Contract deployment failed"
        exit 1
    fi
    
    cd ..
}

# Seed database
seed_database() {
    print_status "Seeding database with demo data..."
    
    cd backend
    # Wait a bit more for database to be fully ready
    sleep 5
    npm run seed
    cd ..
    
    print_success "Database seeded with demo data"
}

# Start services
start_services() {
    print_status "Starting application services..."
    
    # Start OCR service
    print_status "Starting OCR service..."
    cd ocr-service
    python3 app.py > ../ocr.log 2>&1 &
    OCR_PID=$!
    echo $OCR_PID > ../ocr.pid
    cd ..
    print_success "OCR service started (PID: $OCR_PID)"
    
    # Start backend
    print_status "Starting backend service..."
    cd backend
    npm run start:dev > ../backend.log 2>&1 &
    BACKEND_PID=$!
    echo $BACKEND_PID > ../backend.pid
    cd ..
    print_success "Backend service started (PID: $BACKEND_PID)"
    
    # Wait for backend to be ready
    print_status "Waiting for backend to be ready..."
    sleep 10
    until curl -s http://localhost:4000/health > /dev/null; do
        sleep 2
    done
    
    # Start frontend
    print_status "Starting frontend service..."
    cd frontend
    npm run dev > ../frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > ../frontend.pid
    cd ..
    print_success "Frontend service started (PID: $FRONTEND_PID)"
    
    # Wait for frontend to be ready
    print_status "Waiting for frontend to be ready..."
    sleep 15
    until curl -s http://localhost:3000 > /dev/null; do
        sleep 2
    done
}

# Create demo data
create_demo_data() {
    print_status "Creating demo certificates..."
    
    # You can add API calls here to create demo certificates
    # For now, we'll just print instructions
    print_success "Demo environment is ready!"
}

# Print access information
print_access_info() {
    echo ""
    echo "🎉 Bramha Demo Environment is Ready!"
    echo "===================================="
    echo ""
    echo -e "${GREEN}Access URLs:${NC}"
    echo "  Frontend:           http://localhost:3000"
    echo "  Backend API:        http://localhost:4000"
    echo "  API Documentation:  http://localhost:4000/api/docs"
    echo "  OCR Service:        http://localhost:5000"
    echo "  IPFS Gateway:       http://localhost:8080"
    echo "  IPFS API:           http://localhost:5001"
    echo ""
    echo -e "${GREEN}Blockchain:${NC}"
    echo "  Network:            Hardhat (localhost)"
    echo "  RPC URL:            http://localhost:8545"
    echo "  Chain ID:           31337"
    echo ""
    echo -e "${GREEN}Demo Accounts:${NC}"
    echo "  Admin:              admin@bramha.dev / password"
    echo "  University:         university@mu.ac.in / password"
    echo "  Employer:           employer@company.com / password"
    echo ""
    echo -e "${YELLOW}Logs:${NC}"
    echo "  Backend:            tail -f backend.log"
    echo "  Frontend:           tail -f frontend.log"
    echo "  OCR Service:        tail -f ocr.log"
    echo "  Hardhat:            tail -f hardhat.log"
    echo ""
    echo -e "${BLUE}To stop all services:${NC}"
    echo "  ./scripts/stop-demo.sh"
    echo ""
}

# Cleanup function
cleanup() {
    print_warning "Cleaning up processes..."
    
    # Kill background processes
    if [ -f hardhat.pid ]; then
        kill $(cat hardhat.pid) 2>/dev/null || true
        rm hardhat.pid
    fi
    
    if [ -f backend.pid ]; then
        kill $(cat backend.pid) 2>/dev/null || true
        rm backend.pid
    fi
    
    if [ -f frontend.pid ]; then
        kill $(cat frontend.pid) 2>/dev/null || true
        rm frontend.pid
    fi
    
    if [ -f ocr.pid ]; then
        kill $(cat ocr.pid) 2>/dev/null || true
        rm ocr.pid
    fi
    
    # Stop Docker services
    docker-compose down
}

# Trap to cleanup on exit
trap cleanup EXIT

# Main execution
main() {
    echo "🏛️ Welcome to Bramha - Academic Certificate Authenticity Validator"
    echo ""
    
    # Prerequisite checks
    check_docker
    check_node
    check_python
    
    # Setup
    setup_environment
    install_dependencies
    
    # Start infrastructure
    start_docker_services
    start_blockchain
    
    # Deploy and configure
    deploy_contracts
    seed_database
    
    # Start application services
    start_services
    
    # Create demo data
    create_demo_data
    
    # Show access information
    print_access_info
    
    # Keep script running
    print_status "Demo environment is running. Press Ctrl+C to stop all services."
    
    # Wait for user interrupt
    while true; do
        sleep 1
    done
}

# Run main function
main "$@"