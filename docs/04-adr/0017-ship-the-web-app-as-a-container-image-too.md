---
status: accepted
date: 2026-12-30
decision-makers: project maintainers
---

# Ship the web app also as a container image, built and started by the workflow

## Context and Problem Statement

The web app runs on Vercel, and Vercel builds it from the source. The compose file of Bhorsha_Backend also starts the whole platform in containers, for a developer or for a demo on one computer. The web app had no `Dockerfile`, so that compose file held a short one of its own. No check in this repository knew about it, so any change here could break it unseen. How should the web app be packed for a computer that has only Docker?

## Decision Drivers

* One command starts the whole platform.
* A change that breaks the image is found before it reaches `main`.
* What is published is what was tested.
* No `.env` file and no secret gets into the image.
* The deployment on Vercel stays as it is.

## Considered Options

* A `Dockerfile` in this repository, and a job of the workflow that builds, starts and publishes the image (chosen)
* The short Dockerfile inside the compose file of Bhorsha_Backend, as before
* No image, only the version on Vercel

## Decision Outcome

Chosen option: "a `Dockerfile` in this repository and a job for it", because the file then changes together with the code it packs, and the workflow tries it with every change.

* The `Dockerfile` builds in stages. The last stage has only the server that Next.js makes with `output: 'standalone'`, the static files and `public/`. `next.config.ts` switches this output on only when `BUILD_STANDALONE` is set, so `pnpm start` and Vercel do not change.
* The container runs without root rights and listens on port 3001. It counts as healthy when the login page answers.
* `.dockerignore` keeps everything out and lets in only what the `Dockerfile` copies.
* The server reads `BACKEND_URL` and `WEB_GATEWAY_SECRET` when it starts. The `NEXT_PUBLIC_` values are built into the code for the browser, so they are given to the build.
* The job `image` in `.github/workflows/ci.yml` builds and starts the image for every push and pull request. On `main` it publishes the same image as `ghcr.io/alphaman-0/bhorsha-web`, once as `latest` and once with the number of the commit.

### Consequences

* Good, because compose and the workflow use the same file.
* Good, because the web app does not depend on one host.
* Bad, because the published image works in the browser only with the hosted API. Another API needs an own build with other `--build-arg` values.
* Bad, because the job takes about two minutes in each run.
* Neutral, because Vercel does not use the image.

### Confirmation

The job `image` waits until the container is healthy, and then reads a file from `public/`. Without that it fails, and nothing is published. On 2026-12-30 the compose file of Bhorsha_Backend also started the platform with this `Dockerfile`, and the login, the sign-up, the list of rides and the live connection were tried in a browser.

## Pros and Cons of the Options

### The short Dockerfile inside the compose file

* Good, because this repository needs no file for it.
* Bad, because no check runs it, and it is in another repository than the code it packs.

### No image

* Good, because there is nothing to maintain.
* Bad, because the platform cannot be started on one computer with one command.

## More Information

Evidence: `Dockerfile`, `.dockerignore`, `next.config.ts`, `.github/workflows/ci.yml`. First git evidence: `7ecab22` (2026-12-29) for the `Dockerfile`, `95001bf` (2026-12-30) for the job. How to build and run it is in [section 7 of arc42](../02-arc42/07-deployment-view.md#the-image-of-the-web-app). The API has an image of its own in Bhorsha_Backend.
