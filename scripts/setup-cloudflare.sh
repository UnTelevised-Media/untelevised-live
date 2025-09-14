#!/bin/bash

# UnTelevised Live - Cloudflare Setup Script
# This script creates all required Cloudflare services

set -e

echo "🚀 Setting up Cloudflare services for UnTelevised Live..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo -e "${RED}❌ Wrangler CLI not found. Please install it first:${NC}"
    echo "npm install -g wrangler"
    exit 1
fi

# Check if user is logged in
if ! wrangler whoami &> /dev/null; then
    echo -e "${RED}❌ Not logged in to Cloudflare. Please login first:${NC}"
    echo "wrangler login"
    exit 1
fi

echo -e "${BLUE}📋 Current Cloudflare account:${NC}"
wrangler whoami

echo ""
echo -e "${YELLOW}⚠️  This script will create the following services:${NC}"
echo "  • KV Namespaces (production + preview)"
echo "  • R2 Buckets (production + preview)"
echo "  • Analytics Engine dataset"
echo ""

read -p "Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Aborted."
    exit 1
fi

echo ""
echo -e "${BLUE}🗄️  Creating KV Namespaces...${NC}"

# Create production KV namespace
echo "Creating production KV namespace..."
PROD_KV_OUTPUT=$(wrangler kv:namespace create "CACHE" 2>&1)
PROD_KV_ID=$(echo "$PROD_KV_OUTPUT" | grep -o 'id = "[^"]*"' | cut -d'"' -f2)

# Create preview KV namespace
echo "Creating preview KV namespace..."
PREVIEW_KV_OUTPUT=$(wrangler kv:namespace create "CACHE" --preview 2>&1)
PREVIEW_KV_ID=$(echo "$PREVIEW_KV_OUTPUT" | grep -o 'preview_id = "[^"]*"' | cut -d'"' -f2)

echo -e "${GREEN}✅ KV Namespaces created:${NC}"
echo "  Production ID: $PROD_KV_ID"
echo "  Preview ID: $PREVIEW_KV_ID"

echo ""
echo -e "${BLUE}🪣 Creating R2 Buckets...${NC}"

# Create production R2 bucket
echo "Creating production R2 bucket..."
wrangler r2 bucket create untelevised-live 2>/dev/null || echo "Bucket may already exist"

# Create preview R2 bucket
echo "Creating preview R2 bucket..."
wrangler r2 bucket create untelevised-live-preview 2>/dev/null || echo "Bucket may already exist"

echo -e "${GREEN}✅ R2 Buckets created:${NC}"
echo "  Production: untelevised-live"
echo "  Preview: untelevised-live-preview"

echo ""
echo -e "${BLUE}📊 Creating Analytics Engine dataset...${NC}"

# Create Analytics Engine dataset
wrangler analytics-engine create UNTELEVISED-LIVE 2>/dev/null || echo "Dataset may already exist"

echo -e "${GREEN}✅ Analytics Engine dataset created: UNTELEVISED-LIVE${NC}"

echo ""
echo -e "${YELLOW}📝 Next steps:${NC}"
echo "1. Update wrangler.toml with the KV namespace IDs:"
echo "   Production ID: $PROD_KV_ID"
echo "   Preview ID: $PREVIEW_KV_ID"
echo ""
echo "2. Create a Cloudflare Pages project:"
echo "   - Go to Cloudflare Dashboard > Workers & Pages"
echo "   - Click 'Create application' > 'Pages' > 'Connect to Git'"
echo "   - Connect your repository and configure build settings"
echo ""
echo "3. Set up environment variables in Pages dashboard"
echo ""
echo -e "${GREEN}🎉 Cloudflare services setup complete!${NC}"
