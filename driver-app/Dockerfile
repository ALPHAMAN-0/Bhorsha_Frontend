# syntax=docker/dockerfile:1
# The Bhorsha Ride driver app as an image, built in stages: the last one holds only the built pages
# and the web server.
#
#   docker build -t bhorsha-driver-app .
#   docker run --rm -p 3003:8080 bhorsha-driver-app      then open http://localhost:3003
#
# The API's address is built into the pages. For another one:
#   docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 -t bhorsha-driver-app .

FROM node:22-alpine AS packages
WORKDIR /app
# The same pnpm as in CI.
RUN npm install --global pnpm@12.16.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --frozen-lockfile --store-dir /var/cache/pnpm

FROM packages AS build
# Everyone can read this address in the pages: never pass a secret here.
ARG NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_TELEMETRY_DISABLED=1
COPY next.config.ts tsconfig.json capacitor.config.ts ./
COPY src ./src
RUN pnpm build

FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/out /usr/share/nginx/html
# Not root: a fault in the server must not own the container.
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --start-interval=1s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/login/ || exit 1
