# SystemOne Organizer

A pure web-based **Preact + Tailwind CSS v4 + Vite** application for organizing arbitrary terms into categories using Cloudflare Workers AI's [`@cf/cloudflare/clef-flash`](https://developers.cloudflare.com/workers-ai/models/clef-flash/) or TypeSafe AI's [`jev`](https://docs.typesafe.ai/introduction) System One decision model.

Live GitHub Pages site: **https://technicool.github.io/systemone-organizer/**

## Features

- **3-Column Term Table (`Category` | `Terms` | `Count`)**
  - Add, inline-rename, or delete categories; manually add, remove, or reassign individual terms.
  - Terms render as comma-separated text for clean native selection, plus a per-row **Copy** button that copies `term1, term2, ...` to the clipboard.
  - **Copy Markdown** exports all categories and terms as a Markdown nested list (`- **Category**` with indented `- Term` items) or `## Category` headings.
  - **Import** supports pasting Markdown nested lists, `## Heading` sections, or `**Heading:** term1, term2` blocks.
- **AI Sorting via Cloudflare Clef or TypeSafe AI Jev**
  - Enter new terms one per line and click **Add & Sort** (`⌘/Ctrl + Enter`).
  - Toggle between Cloudflare Workers AI (`@cf/cloudflare/clef-flash`) and TypeSafe AI (`jev-latest`) in the configuration card.
  - Each term is classified using your current categories and their existing terms as choice criteria.
- **Client-Only Storage**
  - Categories and API settings are stored only in your browser's `localStorage`.

## Using with Your Cloudflare API Token

1. Open **Cloudflare API** at the top of the page.
2. Enter your **Account ID** and an **API Token** with **Workers AI: Read/Edit** permissions.
3. **CORS & GitHub Pages note:** Due to current browser CORS security requirements, `api.cloudflare.com` blocks direct requests from browser origins (including GitHub Pages).
   - **Recommended (Local Dev Server):** Clone the repo and run `npm install && npm run dev`. The Vite dev server includes a built-in `/cf-api` proxy endpoint to `https://api.cloudflare.com/client/v4`, and the app automatically uses `/cf-api` on `localhost`.
   - **Alternative (Custom Proxy):** If you want to use the hosted GitHub Pages build directly, deploy the Cloudflare Worker snippet shown in **Advanced & CORS** and paste its `workers.dev` URL into **Base URL**.

## Local Development

```bash
npm install
npm run dev
```

## Build & Test

```bash
npm test
npm run build
```

## Deployment

Pushing to `main` triggers [.github/workflows/deploy.yml](.github/workflows/deploy.yml) to build `dist/` and deploy it to GitHub Pages. Ensure **Settings → Pages → Source** is set to **GitHub Actions** in the GitHub repository settings.
