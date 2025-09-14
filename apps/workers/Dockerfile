FROM node:22-alpine

WORKDIR /app

# Install OpenSSL and other required dependencies for Prisma
RUN apk add --no-cache \
    openssl \
    ca-certificates \
    && rm -rf /var/cache/apk/*

# Copy package files
COPY package*.json ./
COPY pnpm-lock.yaml ./
COPY pnpm-workspace.yaml ./
COPY tsconfig.base.json ./

# Copy workspace packages
COPY packages/ ./packages/
COPY apps/workers/ ./apps/workers/
COPY prisma/ ./prisma/

# Install dependencies
RUN npm install -g pnpm
RUN pnpm install

# Generate Prisma client with updated binary targets
RUN pnpm db:generate

# Build the application
RUN pnpm build

# Start the application
WORKDIR /app
CMD ["node", "apps/workers/dist/apps/workers/src/main.js"]
