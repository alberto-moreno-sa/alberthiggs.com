# alberthiggs.com

My portfolio: a flight over Paseo de la Reforma, drawn in wireframe from public LiDAR data, with eight stations along the avenue.

![The home: the city in wireframe behind the hero](docs/home.png)

## Stack

| Category  | Technology                                                                              |
| --------- | --------------------------------------------------------------------------------------- |
| Framework | [TanStack Start](https://tanstack.com/start), React 19, [Vite](https://vite.dev/) 8     |
| Language  | TypeScript 5                                                                            |
| Styling   | [Tailwind CSS](https://tailwindcss.com/) 4                                              |
| 3D        | [@alberthiggs/ciudad-viewer](https://github.com/alberto-moreno-sa/cdmx-lidar), three.js |
| CMS       | [Contentful](https://www.contentful.com/) (GraphQL)                                     |
| Hosting   | [Cloudflare Workers](https://workers.cloudflare.com/)                                   |
| Analytics | Google Analytics 4                                                                      |

## What's in it

- **The city**: 12,414 buildings at heights measured from INEGI LiDAR, streamed in ~50 KB tiles and flown by scroll. Station 05 has it in a frame to explore, and `/visor` fills the window with it. Without WebGL, or with reduced motion, a still takes its place. The engine and the data come from [cdmx-lidar](https://github.com/alberto-moreno-sa/cdmx-lidar).
- **The menu**: the stations as a metro line, with a train that follows the scroll.
- **Project previews**: a short loop drawn on canvas per project, listed in `previews/registry.ts`.
- **Content** from Contentful in one query. Malformed entries are dropped and logged; if the CMS can't be reached, `siteSnapshot.ts` stands in.
- **HTML cached at the edge** for an hour, per build.
- **Images and résumé** served from the site itself (`/asset/*`, `/resume`).
- **Security headers** on every response, with a CSP nonce per request.
- **Accessibility**: skip link, keyboard controls in the viewer, AA contrast and `prefers-reduced-motion`.

## Structure

```
src/
├── routes/            # Pages, error pages and server routes (image, résumé, sitemap)
├── components/
│   ├── ciudad/        # The page
│   │   ├── metro/     # The menu
│   │   ├── previews/  # Project previews
│   │   ├── stations/  # The eight stations
│   │   └── viewer/    # The viewer's controls
│   ├── taco/          # The taco
│   └── ui/            # Pill, icons
├── hooks/
├── lib/               # Contentful, security headers, SEO, analytics
├── client.tsx         # Browser entry
├── server.ts          # Worker entry
└── styles.css
scripts/
├── deploy.mjs         # Two-step deploy
└── sync-city-data.mjs # Copies the city data into public/data/city
```

## Getting started

Node.js 22 or newer.

```bash
git clone https://github.com/alberto-moreno-sa/alberthiggs.com.git
cd alberthiggs.com
npm install
npm run dev
```

The site runs at `http://localhost:5173`. Its variables go in `.dev.vars`:

```
CONTENTFUL_SPACE_ID=your_space_id
CONTENTFUL_ACCESS_TOKEN=your_delivery_token
GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

With Docker:

```bash
docker compose up dev       # http://localhost:3000
docker compose up preview   # production build, http://localhost:4173
```

`dev` doesn't run `src/server.ts`. Use `preview` to check the headers, the cache and the server routes.

| Command                | Description                         |
| ---------------------- | ----------------------------------- |
| `npm run dev`          | Dev server                          |
| `npm run build`        | Production build                    |
| `npm run preview`      | Serve the production build          |
| `npm test`             | Unit tests                          |
| `npm run typecheck`    | TypeScript                          |
| `npm run lint`         | ESLint                              |
| `npm run format`       | Prettier                            |
| `npm run format:check` | Prettier, without writing           |
| `npm run deploy`       | Build and deploy by hand, in a step |

## Content model

One Contentful content type, `siteSection`, with two fields: `sectionId` (short text) and `content` (JSON).

| `sectionId`    | Content                                                                            |
| -------------- | ---------------------------------------------------------------------------------- |
| `personal`     | Object: name, title, email, heroTagline, heroStats[], bio[], highlights[]          |
| `experience`   | Array: company, role, period, description, achievements[], technologies[]          |
| `projects`     | Array: name, slug, shortDescription, longDescription, technologies[], highlights[] |
| `skills`       | Array: title, skills[]                                                             |
| `testimonials` | Array: name, role, company, quote                                                  |

## Deployment

A push to `main` runs `.github/workflows/release.yml`: checks, a new patch release, and the deploy.

The deploy has two steps because a release takes a few seconds to reach all of Cloudflare, and meanwhile a page can ask the other release for its files. The live release goes up again with the new files beside its own, and 30 seconds later the new one goes up with the old files. To roll back, revert on `main`.

The domains are in Cloudflare's dashboard (**Workers & Pages → alberthiggs-com → Domains**), not in `wrangler.jsonc`: a list there would replace them on every deploy.

| Where                                              | Variables                                                             |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| GitHub, **Secrets and variables**                  | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`                       |
| Cloudflare, the Worker's **Variables and Secrets** | `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ACCESS_TOKEN`, `GA_MEASUREMENT_ID` |

## Data credits

Elevation: Fuente: INEGI, Modelos Digitales de Elevación de alta resolución LiDAR 1.5 m, sheets E14A39 B1–B4, 2020 edition. Building footprints © Overture Maps Foundation / © OpenStreetMap contributors (ODbL). Streets © OpenStreetMap contributors (ODbL).
