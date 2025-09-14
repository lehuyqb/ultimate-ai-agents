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
COPY apps/api/ ./apps/api/

# Install dependencies
RUN npm install -g pnpm
RUN pnpm install

# Build the application
RUN pnpm build

# Expose port
EXPOSE 3000

# Start the application
WORKDIR /app
CMD ["node", "apps/api/dist/apps/api/src/main.js"]
