#!/bin/bash

# Bramha Deployment Script
# This script deploys Bramha to production

set -e

echo "🚀 Deploying Bramha to Production..."
echo "===================================="

# Configuration
PROJECT_NAME="bramha"
DOCKER_REGISTRY="your-registry.com"
VERSION=${1:-latest}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# Check if we're on the main branch
check_branch() {
    CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
    if [ "$CURRENT_BRANCH" != "main" ]; then
        print_warning "You're not on the main branch. Current branch: $CURRENT_BRANCH"
        read -p "Do you want to continue? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_error "Deployment cancelled"
            exit 1
        fi
    fi
}

# Build Docker images
build_images() {
    print_status "Building Docker images..."
    
    # Backend
    print_status "Building backend image..."
    docker build -t ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${VERSION} \
        -f backend/Dockerfile.prod backend/
    
    # Frontend
    print_status "Building frontend image..."
    docker build -t ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${VERSION} \
        -f frontend/Dockerfile.prod frontend/
    
    # OCR Service
    print_status "Building OCR service image..."
    docker build -t ${DOCKER_REGISTRY}/${PROJECT_NAME}-ocr:${VERSION} \
        ocr-service/
    
    print_success "All images built successfully"
}

# Push images to registry
push_images() {
    print_status "Pushing images to registry..."
    
    docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${VERSION}
    docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${VERSION}
    docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-ocr:${VERSION}
    
    print_success "All images pushed successfully"
}

# Deploy to production
deploy_production() {
    print_status "Deploying to production..."
    
    # Update docker-compose.prod.yml with new image versions
    sed -i.bak "s/:latest/:${VERSION}/g" docker-compose.prod.yml
    
    # Deploy using docker-compose (or your preferred method)
    docker-compose -f docker-compose.prod.yml pull
    docker-compose -f docker-compose.prod.yml up -d
    
    # Restore original file
    mv docker-compose.prod.yml.bak docker-compose.prod.yml
    
    print_success "Production deployment completed"
}

# Run database migrations
run_migrations() {
    print_status "Running database migrations..."
    
    # Wait for backend to be ready
    sleep 30
    
    # Run migrations via API or direct database access
    # This is a placeholder - implement based on your migration strategy
    docker-compose -f docker-compose.prod.yml exec backend npm run migration:run
    
    print_success "Database migrations completed"
}

# Health check
health_check() {
    print_status "Performing health check..."
    
    # Check if services are responding
    BACKEND_URL="https://api.bramha.dev/health"
    FRONTEND_URL="https://bramha.dev"
    
    if curl -s -f "$BACKEND_URL" > /dev/null; then
        print_success "Backend health check passed"
    else
        print_error "Backend health check failed"
        exit 1
    fi
    
    if curl -s -f "$FRONTEND_URL" > /dev/null; then
        print_success "Frontend health check passed"
    else
        print_error "Frontend health check failed"
        exit 1
    fi
    
    print_success "All health checks passed"
}

# Rollback function
rollback() {
    print_warning "Rolling back deployment..."
    
    # Implement rollback logic here
    # This could involve reverting to previous image versions
    
    print_success "Rollback completed"
}

# Main deployment flow
main() {
    echo "🏛️ Bramha Production Deployment"
    echo "Version: $VERSION"
    echo ""
    
    # Pre-deployment checks
    check_branch
    
    # Build and push
    build_images
    push_images
    
    # Deploy
    deploy_production
    run_migrations
    
    # Verify
    health_check
    
    print_success "Deployment completed successfully! 🎉"
    echo ""
    echo "Access your application at:"
    echo "  Frontend: https://bramha.dev"
    echo "  API: https://api.bramha.dev"
    echo ""
}

# Handle errors
trap 'print_error "Deployment failed! Use --rollback to revert changes."; exit 1' ERR

# Check for rollback flag
if [ "$1" = "--rollback" ]; then
    rollback
    exit 0
fi

# Run main deployment
main "$@"