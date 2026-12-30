# alberthiggs.com

Personal portfolio site, built with [TanStack Start](https://tanstack.com/start) and [Tailwind CSS](https://tailwindcss.com/), rendered on [Cloudflare Workers](https://workers.cloudflare.com/) and driven by content from [Contentful](https://www.contentful.com/). The page is a flight over Paseo de la Reforma, drawn in wireframe from public LiDAR data, with the portfolio laid out as eight stations along the avenue.

![The home: the city in wireframe behind the hero](docs/home.png)

## Tech Stack

| Category  | Technology                                                                               |
| --------- | ---------------------------------------------------------------------------------------- |
| Framework | [TanStack Start](https://tanstack.com/start) + [Vite](https://vite.dev/) v8              |
| Language  | [TypeScript](https://www.typescriptlang.org/) 5                                          |
| Styling   | [Tailwind CSS](https://tailwindcss.com/) v4 (CSS-first `@theme`)                         |
| 3D        | [@alberthiggs/ciudad-viewer](https://github.com/alberto-moreno-sa/cdmx-lidar) — three.js |
| CMS       | [Contentful](https://www.contentful.com/) (GraphQL Content API)                          |
| Hosting   | [Cloudflare Workers](https://workers.cloudflare.com/) (static assets + SSR)              |
| Analytics | Google Analytics 4                                                                       |
| Runtime   | Node.js >= 22 (wrangler 4 requires it)                                                   |

## Features

- **The city** — the page is a flight over Paseo de la Reforma: 12,414 buildings drawn as wire at heights measured from INEGI LiDAR, streamed as ~50 KB tiles behind the copy and flown down the avenue by scroll, with simulated traffic and the landmarks labelled. Station 05 puts the city in a frame to orbit, zoom and walk the flight line, and `/visor` is the same city edge to edge, to go anywhere over it with a trackpad, a mouse, the fingers or the keys. Where WebGL or motion is unavailable a still of the same view stands in, server-rendered. The engine, the React bindings and the tiles live in [@alberthiggs/ciudad-viewer](https://github.com/alberto-moreno-sa/cdmx-lidar), next to the pipeline that measured the heights, and come in as a package
- **Headless CMS** — bio, experience, projects, skills and testimonials live in Contentful, fetched in a single GraphQL query and validated at the boundary, so a malformed section degrades on its own instead of taking down the page; a static snapshot stands in when the Worker has no credentials or the CMS is down
- **Eight stations** — who I am, now, the record, the projects, the city to handle, the taco, who vouches and how to reach me, laid out along the avenue; each reveals as it scrolls into view
- **The menu** — the eight stations as a metro line fixed at the top, each stop a link with its own pictogram; a train rides the line with the scroll and lights the stop the page is in. On a phone the line slides sideways and follows the page. Server-rendered, so it works before (and without) JavaScript
- **Project previews** — each featured project shows what it does in a short loop drawn on canvas: over the city beside its card on a wide screen, at the top of the card elsewhere. Every drawing is a chunk of its own, fetched when it is about to be seen and stopped when it is not. They are keyed by repository in `previews/registry.ts`; a project without one has no preview
- **Taco scan** — the taco assembled layer by layer by scroll, scanned into place over the city
- **Edge-cached SSR** — the rendered document is served from Cloudflare's edge with `stale-while-revalidate`, so repeat visits do not re-invoke the Worker
- **Image proxy** — Contentful assets are served same-origin through `/asset/*`, resized and converted to WebP, which keeps the CMS domain out of the CSP entirely
- **Security headers** — CSP, HSTS, X-Frame-Options and Permissions-Policy set in the server entry
- **Accessibility** — skip link, a keyboard-operable viewer (arrow keys and buttons), AA contrast, and `prefers-reduced-motion` honoured in CSS, JS and the WebGL viewer; enforced by `eslint-plugin-jsx-a11y`

## Project Structure

```
src/
├── routes/                  # File-based routing (TanStack Router)
│   ├── __root.tsx           # Document shell, head, skip link, error pages
│   ├── index.tsx            # Home — the city page: loader + CiudadHero
│   ├── visor.tsx            # /visor — the wireframe viewer full screen
│   ├── lab/survey.tsx       # Redirects the old viewer's URL to /visor
│   ├── asset.$type.$slug.ts # Server route: same-origin Contentful image proxy
│   ├── resume.ts            # Server route: same-origin résumé proxy
│   └── sitemap[.]xml.ts     # Server route
├── components/
│   ├── ciudad/              # The page: hero, stage, HUD copy, metro menu, stations, viewer frame, taco scan, CMS data + snapshot
│   │   └── previews/        # The projects' previews: one drawing per repository, the player and the frames
│   ├── taco/                # The taco's layers, drawing and copy
│   ├── ui/                  # Shared primitives — Pill, icons
│   └── GoogleAnalytics.tsx  # GA4 script injection
├── hooks/
│   ├── useScrollProgress.ts     # Scroll progress (0–1)
│   └── usePrefersReducedMotion.ts
├── lib/
│   ├── analytics.ts         # GA4 event helpers
│   ├── cn.ts                # clsx + tailwind-merge
│   ├── contentful.ts        # GraphQL client, types and boundary validation
│   ├── safeUrl.ts           # Scheme validation for CMS-provided URLs
│   ├── securityHeaders.ts   # CSP, HSTS and cache headers
│   ├── seo.ts               # Site metadata, meta tags and links
│   └── slugify.ts
├── router.tsx               # Router construction, per-request CSP nonce
├── server.ts                # Worker entry — stamps security headers on every response
├── start.ts                 # Request middleware
└── styles.css               # @theme tokens, base styles, keyframes
public/
├── _headers                 # Cache-Control for static assets and city tiles
└── data/city/               # City tiles, roads and stills — synced from @alberthiggs/ciudad-viewer (git-ignored)
scripts/
└── sync-city-data.mjs       # Copies the package's data into public/data/city before dev and build
```

## Getting Started

### Prerequisites

- Node.js **>= 22** — wrangler 4 refuses to run on older versions (`.nvmrc` pins it)
- A [Contentful](https://www.contentful.com/) space with the matching content model
- (Optional) A Google Analytics 4 property

### Environment Variables

Create a `.dev.vars` file in the project root:

```
CONTENTFUL_SPACE_ID=your_space_id
CONTENTFUL_ACCESS_TOKEN=your_access_token
GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

`CONTENTFUL_ACCESS_TOKEN` is a **Content Delivery** token — read-only. A Content Management token is not needed to run the site and should not be kept here.

### Installation

```bash
git clone https://github.com/alberthiggs/alberthiggs.com.git
cd alberthiggs.com
npm install
npm run dev
```

The site will be available at `http://localhost:5173`.

`npm run dev` and `npm run build` first copy the city tiles out of the installed `@alberthiggs/ciudad-viewer` into `public/data/city` (git-ignored), so `/data/city/*` is served as before without the data living in this repository.

### Running in Docker

Optional, and mostly worth it to avoid needing the right Node on your PATH —
wrangler 4 refuses to start on Node 20, which is easy to trip over when nvm has
not been sourced in the current shell.

```bash
docker compose up dev       # Vite dev server with HMR — http://localhost:3000
docker compose up preview   # production build on the Workers runtime — http://localhost:4173
```

Both read secrets from `.dev.vars`, which stays on the host and is never copied
into the image.

Use `dev` while writing components. Use `preview` for anything that only exists
in the Worker — the CSP nonce, the security headers, the HTML edge cache, and
the `/asset`, `/resume` and sitemap server routes. `dev` does not run
`src/server.ts` at all, so none of that is exercised there.

### Available Scripts

| Command                | Description                                   |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Start the Vite dev server                     |
| `npm run build`        | Production build                              |
| `npm run preview`      | Preview production build locally via Wrangler |
| `npm run deploy`       | Build and deploy by hand, in one step         |
| `npm run typecheck`    | Run TypeScript type checking                  |
| `npm run lint`         | ESLint, including jsx-a11y rules              |
| `npm run format`       | Format with Prettier                          |
| `npm run format:check` | Verify formatting without writing             |

## Content Model

All content lives in a single Contentful content type, `siteSection`, with two fields: `sectionId` (short text) and `content` (JSON object). One entry per section, using these ids:

| `sectionId`    | Shape                                                                               |
| -------------- | ----------------------------------------------------------------------------------- |
| `personal`     | Object — name, title, email, heroTagline, heroStats[], bio[], highlights[]          |
| `experience`   | Array of roles — company, role, period, description, achievements[], technologies[] |
| `projects`     | Array — name, slug, descriptions, technologies[], highlights[], featured            |
| `skills`       | Array — title, iconId, skills[]                                                     |
| `testimonials` | Array — name, role, company, quote                                                  |

Because the content is hand-authored JSON, `src/lib/contentful.ts` shape-checks each section at the boundary. A malformed entry is dropped and logged with its section id; a malformed `personal` is fatal, since the page means nothing without it.

## Deployment

Pushing to `main` runs `.github/workflows/release.yml`, which:

1. **verify** — typecheck, lint, format check and build. Everything downstream depends on this, so a red check never reaches production.
2. **release** — cuts the next patch tag and creates a GitHub release with generated notes.
3. **deploy** — builds and runs `scripts/deploy.mjs`, which deploys with Wrangler (Workers, not Pages) in two steps.

A deploy takes a few seconds to reach all of Cloudflare, and meanwhile a page of one release can ask the other for its stylesheet and get a 404. So the live release goes up again first, with the new release's files beside its own, and 30 seconds later the new one, with the live one's files. The live release is the last commit GitHub records as deployed to `production`; it is rebuilt from source. A deploy or a rollback made by hand is not in that record, so revert on `main` instead.

### Domains

`alberthiggs.com` and `www.alberthiggs.com` are Custom Domains of the Worker, added in Cloudflare's dashboard (**Workers & Pages → alberthiggs-com → Domains**) and deliberately not in `wrangler.jsonc`: a deploy with a list there replaces the whole set. `www` answers with a redirect to the main address (`src/lib/wwwRedirect.ts`).

### Required secrets

Set these in the repo under **Settings → Secrets and variables → Actions**:

| Secret                  | Description                          |
| ----------------------- | ------------------------------------ |
| `CLOUDFLARE_API_TOKEN`  | Cloudflare API token with Pages edit |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID                |

Set these in the **Cloudflare Pages** project environment variables:

| Variable                  | Description               |
| ------------------------- | ------------------------- |
| `CONTENTFUL_SPACE_ID`     | Contentful space ID       |
| `CONTENTFUL_ACCESS_TOKEN` | Contentful delivery token |
| `GA_MEASUREMENT_ID`       | Google Analytics 4 ID     |

## Data Credits

Elevation data — Fuente: INEGI, Modelos Digitales de Elevación de alta resolución LiDAR 1.5 m, sheets E14A39 B1–B4, 2020 edition. Building footprints © Overture Maps Foundation / © OpenStreetMap contributors (ODbL). Streets © OpenStreetMap contributors (ODbL).
