# 7. Deployment view

This section describes how the app runs: on a developer's computer, in containers, and online. The diagrams are in the [C4 deployment view](../03-c4-model/05-deployment.md).

## Infrastructure

The web app is a Next.js server. It runs on any host with Node.js 20.9 or newer (`pnpm start`), or as a [container](#the-image-of-the-web-app). The API must be reachable from that server at `BACKEND_URL`, and from the browser at `NEXT_PUBLIC_API_ORIGIN`.

Online, each part runs with a provider that fits it: the web app on Vercel, the API on Render and the database on Neon. All three are in Singapore, so a call from one to the other is short.

GitHub Actions checks every push and every pull request. It also deploys `main` and publishes the image of the web app ([below](#from-main-to-the-live-site)).

## Environments

| Environment | Where it runs | How it is reached |
|-------------|---------------|-------------------|
| Local development | The developer's machine, with the API started from Bhorsha_Backend | `http://localhost:3001` |
| Everything in containers | The developer's machine, with one compose file ([below](#everything-in-containers)) | `http://localhost:3001` |
| CI | GitHub Actions | Not reachable. It checks the code, deploys `main` and publishes the image. |
| Production | Vercel, Render and Neon | `https://bhorsha-frontend.vercel.app` |

## Build and run

The README gives these commands. The `package.json` scripts match them.

| Step | Command | Result |
|------|---------|--------|
| Install | `pnpm install` | Installs the locked dependencies from `pnpm-lock.yaml` |
| Configure | Copy `.env.example` to `.env` | Creates the local settings file. `.env` is ignored by git (`.gitignore`). |
| Develop | `pnpm dev` | Development server at port 3001 |
| Build | `pnpm build` | Production build (`next build`) |
| Serve | `pnpm start` | Serves the production build at port 3001 |
| Test | `pnpm test` | Vitest: 466 tests in 69 files on 2026-12-30. No API and no database are needed. |
| Lint | `pnpm lint` | ESLint |
| Type check | `pnpm typecheck` | Generates the route types (`next typegen`), then runs `tsc --noEmit` |

The API must run first. It listens on port 3000 by default, and the code default for `BACKEND_URL` is port 3002. See [R-06 in section 11](11-risks-and-technical-debt.md).

## Everything in containers

The compose file is in the folder `bhorsha/` of [Bhorsha_Backend](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/README.md):

```bash
docker compose --profile app up -d --build
```

It starts the database, the API, this web app, and Mailpit for the emails. Without `--profile app` it starts only the database and Mailpit, as before.

- The web app comes from `main` on GitHub and is built with its own `Dockerfile`. To use the code on your computer, set `WEB_SOURCE` to its folder.

### The image of the web app

The `Dockerfile` in this repository packs the web app alone ([ADR-0017](../04-adr/0017-ship-the-web-app-as-a-container-image-too.md)):

```bash
docker build -t bhorsha-web .
docker run --rm -p 3001:3001 -e BACKEND_URL=http://host.docker.internal:3002 bhorsha-web
```

- `BACKEND_URL` and `WEB_GATEWAY_SECRET` are read when the container starts. The `NEXT_PUBLIC_` values are built in: give them to the build with `--build-arg`. Without them the image has the defaults of `.env.example`.
- The container runs without root rights. It is healthy when the login page answers.
- No `.env` file gets into the image: `.dockerignore` lets in only what the `Dockerfile` copies.
- `ghcr.io/alphaman-0/bhorsha-web` is the image of `main`, built for the API that is online. Anybody can read it.

## Configuration

Only the names are listed here. Values are set by each environment and are never written in these docs.

| Environment variable | Purpose | Required |
|----------------------|---------|----------|
| `BACKEND_URL` | Base URL of the API, without the `/api/v1` part. Read on the server only (`src/lib/env.ts`). The code default is `http://localhost:3002`. | Yes for API calls. It has a default. |
| `NEXT_PUBLIC_API_ORIGIN` | Public address of the API for the live connection, without `/api/v1` (`src/features/realtime/config.ts`). In development the default is `http://localhost:3002`. | Yes in a production build. Without it there is no live connection: the pages ask every few seconds instead. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps browser key for the riders' maps (`src/features/geo/config.ts`). Empty by default. Without it, the rider gets the Leaflet map. No page of the ops console uses it. | No |
| `NEXT_PUBLIC_GOOGLE_MAP_ID` | Map ID for the pins. The code default is `DEMO_MAP_ID`. | No |
| `NEXT_PUBLIC_DEMO_ACCOUNTS` | `true` shows the demo accounts as one-tap logins in a production build. Only for a demo site ([R-16](11-risks-and-technical-debt.md)). | No |
| `NEXT_PUBLIC_DRIVER_APP_URL` | Address of the driver app, for the button on `/driver`. Without it the page only explains. | No |
| `WEB_GATEWAY_SECRET` | The same value as on the API. With it, the API trusts the visitor's address that this server sends, so its limits count visitors and not this server (`src/lib/api/backend.ts`). | No |
| `NODE_ENV` | Set by Next.js. In production the cookies get the `secure` flag, the service worker is registered, and the map check page answers 404. | Set by the runtime |

## Hosting

State on 2026-12-30. Every address uses HTTPS.

| Part | Host | Address | Settings on the host |
|------|------|---------|----------------------|
| Web app | Vercel, project `bhorsha-frontend` | `https://bhorsha-frontend.vercel.app` | `BACKEND_URL`, `NEXT_PUBLIC_API_ORIGIN`, `NEXT_PUBLIC_DRIVER_APP_URL`, `NEXT_PUBLIC_GOOGLE_MAP_ID` |
| Driver app (`driver-app/`) | Vercel, project `bhorsha-driver-app`: static files | `https://bhorsha-driver-app.vercel.app` | `NEXT_PUBLIC_API_URL`: the address of the API with `/api/v1` |
| Support app (`support-app/`) | Vercel, project `bhorsha-support-app` | `https://bhorsha-support-app.vercel.app` | `BACKEND_URL`, `NEXT_PUBLIC_API_ORIGIN`, `NEXT_PUBLIC_GOOGLE_MAP_ID` |
| Bhorsha API | Render, service `bhorsha-api` | `https://bhorsha-api.onrender.com/api/v1` | In `render.yaml` and the [backend's guide](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/doc/DEPLOY.md): among them `CORS_ORIGINS` with the addresses of all three apps, `PAYMENT_RETURN_URL` and `DRIVER_PAYMENT_RETURN_URL` |
| Database | Neon (PostgreSQL) | Only the API knows it | None here |

What to know:

- The API runs on a free plan. It sleeps after 15 minutes without a visitor and needs about a minute to wake up. The web app says so and goes on by itself ([§6.13](06-runtime-view.md#613-open-a-page-while-the-api-sleeps)). Open the site two minutes before you show it to somebody ([R-39](11-risks-and-technical-debt.md)).
- No text message and no email leaves the online API ([R-40](11-risks-and-technical-debt.md)).
- The online database has the demo accounts. Their password is public, and one of them is an admin. Change this before real people use the apps ([R-16](11-risks-and-technical-debt.md)).
- The projects on Vercel are not connected to GitHub. The workflow below deploys the web app. The driver app and the support app are deployed [by hand](#by-hand).

## From main to the live site

**The API** is deployed without handwork: Render waits for all checks of a commit on `main`, then deploys it and runs the new migrations.

**The web app** has the same in `.github/workflows/ci.yml`:

1. The workflow checks the web app and the driver app: types, lint, tests and build. It checks the support app too: types, lint and build. That app has no tests.
2. When the web app and the driver app are green, the job `deploy` puts the web app online, and then opens the login page of the live site.
3. When all three are green, the job `image` builds the container image, starts it and waits until it is healthy. It does this for every push and pull request. On `main` it then publishes the image, once as `latest` and once with the number of the commit.

This works since 2026-12-29. The job is skipped where the repository has no variable `VERCEL_ORG_ID`, for example in a copy of it.

**No key is stored on GitHub.** GitHub vouches for the job, and Vercel gives it a key that ends after 10 minutes. Vercel does this because of a trust policy: it accepts only this repository, only the branch `main`, only one project and only the command `deploy`. The owner of the Vercel team set this up with three commands. They are needed again only for another team or another project:

```bash
vercel oidc-policies create --name bhorsha-web-from-main \
  --issuer https://token.actions.githubusercontent.com \
  --claim aud=https://github.com/<owner> --claim repository=<owner>/Bhorsha_Frontend \
  --claim ref=refs/heads/main --command deploy --project bhorsha-frontend --scope <team>
gh variable set VERCEL_ORG_ID --body <id of the team>
gh variable set VERCEL_PROJECT_ID --body <id of the project>
```

To stop the deployments, delete the variable `VERCEL_ORG_ID` and the policy (`vercel oidc-policies delete`). "Re-run all jobs" of the last run on `main` deploys it once more.

When something is wrong online, open the project on Vercel and choose "Instant Rollback" for the version before. Then fix `main`.

### By hand

Deploy a clean copy of the branch, never your own folder: the command uploads what lies there, also files that git ignores in other places.

```bash
mkdir ../deploy && git archive origin/main | tar -x -C ../deploy && cd ../deploy
vercel deploy --project bhorsha-frontend --scope <team> --prod
```

For the other two apps, use `bhorsha-driver-app` or `bhorsha-support-app` in the same folder. Their projects know their own folder.

## Notes for production

- Session cookies have the `secure` flag only when `NODE_ENV` is `production`. Serve the app over HTTPS.
- A change to any `NEXT_PUBLIC_` variable needs a new build.
- The API needs two settings for this app: its address in `CORS_ORIGINS` for the live connection, and `PAYMENT_RETURN_URL` with the path `/payments/return` for bKash. A changed value in `render.yaml` has to be applied to the Blueprint on Render ([how](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/bhorsha/doc/DEPLOY.md)). The backend's own settings are in its [deployment view](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/02-arc42/07-deployment-view.md).
- Set `WEB_GATEWAY_SECRET` only on a host that writes the header `X-Forwarded-For` itself, as Vercel does. Otherwise a visitor can choose the address that the API sees.
- Real riders need a Google key or own map servers ([R-18](11-risks-and-technical-debt.md)).
- The Google key is public in the browser. Restrict it by website and by API, as `.env.example` and the README describe. See [R-08](11-risks-and-technical-debt.md).
- The build fetches the fonts from Google through `next/font/google` (inferred). The build machine needs network access.

**Evidence:** `package.json`, `.env.example`, `.gitignore`, `README.md`, `src/lib/env.ts`, `src/features/geo/config.ts`, `src/features/realtime/config.ts`, `src/lib/api/backend.ts`, `.github/workflows/ci.yml`, `src/lib/auth/session.ts`, `src/app/map-check/page.tsx`, `src/app/layout.tsx`, `Dockerfile`, `.dockerignore`, `next.config.ts`, `driver-app/README.md`, `driver-app/next.config.ts`, the compose file and `render.yaml` of Bhorsha_Backend, and the settings on Vercel, Render and Neon (read on 2026-12-30)
