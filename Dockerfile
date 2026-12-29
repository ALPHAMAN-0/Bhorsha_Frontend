# syntax=docker/dockerfile:1
# The web app as an image. It is built in stages, so the last one holds only what the app needs to run.
#
#   docker build -t bhorsha-web .
#   docker run --rm -p 3001:3001 -e BACKEND_URL=http://host.docker.internal:3002 bhorsha-web
#
# The server reads BACKEND_URL and WEB_GATEWAY_SECRET from the environment of the container. The
# NEXT_PUBLIC_ values are built into the code for the browser, so they are given to the build with
# --build-arg. No .env is in the image (see .dockerignore).

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# corepack takes the pnpm version from "packageManager" in package.json.
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS builder
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --frozen-lockfile --store-dir /var/cache/pnpm
COPY next.config.ts tsconfig.json ./
COPY public ./public
COPY src ./src
# The same defaults as .env.example.
ARG NEXT_PUBLIC_API_ORIGIN=http://localhost:3002
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
ARG NEXT_PUBLIC_GOOGLE_MAP_ID=DEMO_MAP_ID
ARG NEXT_PUBLIC_DRIVER_APP_URL=
ARG NEXT_PUBLIC_DEMO_ACCOUNTS=
RUN BUILD_STANDALONE=1 pnpm build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
# The standalone folder has the server and the packages it uses, but not these two.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Not root: a fault in the app must not own the container.
USER nextjs
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --start-interval=2s \
  CMD wget -qO /dev/null "http://127.0.0.1:$PORT/login" || exit 1
CMD ["node", "server.js"]
