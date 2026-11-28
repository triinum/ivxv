# syntax=docker/dockerfile:1
# Build from repository root:
#   docker build -f services/web/Dockerfile -t flip-finder/web .
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY services/web/package.json services/web/
RUN npm install --workspace=@flip-finder/shared --workspace=@flip-finder/web

FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY packages/shared packages/shared
COPY services/web services/web
WORKDIR /app/services/web
ENV NEXT_TELEMETRY_DISABLED=1
ENV INBOX_SERVICE_URL=http://inbox:3001
ENV ANALYSIS_SERVICE_URL=http://analysis:3002
ENV NEXT_PUBLIC_INBOX_SERVICE_URL=http://127.0.0.1:3001
ENV NEXT_PUBLIC_ANALYSIS_SERVICE_URL=http://127.0.0.1:3002
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=43123
ENV HOSTNAME=0.0.0.0
ENV INBOX_SERVICE_URL=http://inbox:3001
ENV ANALYSIS_SERVICE_URL=http://analysis:3002
ENV NEXT_PUBLIC_INBOX_SERVICE_URL=http://127.0.0.1:3001
ENV NEXT_PUBLIC_ANALYSIS_SERVICE_URL=http://127.0.0.1:3002
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/services/web/public ./services/web/public
COPY --from=builder --chown=nextjs:nodejs /app/services/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/services/web/.next/static ./services/web/.next/static
USER nextjs
EXPOSE 43123
CMD ["node", "services/web/server.js"]
