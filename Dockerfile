# Production-ready Dockerfile for wacrm
# Uses a multi-stage build so the final image contains only the built app

FROM node:20-bullseye-slim AS builder
WORKDIR /app

# Install dependencies required for build
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build the Next.js app
COPY . ./
RUN npm run build

FROM node:20-bullseye-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install only production dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy build output and static assets
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/package-lock.json ./package-lock.json
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "run", "start"]
