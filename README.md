# Salma Ouardi Portfolio

Modern portfolio website built with Next.js (App Router), Tailwind CSS, and a file-based Markdown blog.

## Tech Stack

- Next.js 14 (App Router, static export)
- React 18 + TypeScript
- Tailwind CSS
- Framer Motion
- Markdown blog rendered at build time (unified: remark-gfm, remark-math/KaTeX,
  Shiki code highlighting via rehype-pretty-code, heading anchors, figures, callouts),
  plus per-post Open Graph images, RSS (`/feed.xml`) and a sitemap

## Local Development

### Prerequisites

- Node.js 20+
- npm 10+

### Run

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

### Build

```bash
npm run build
```

This project is configured with `output: "export"` in `next.config.js`, so the static site is generated in `out/`.

## Project Structure

```text
src/
  app/
    page.tsx                # Home page sections
    blog/page.tsx           # Writing archive
    blog/[slug]/page.tsx    # Individual article page
  components/
    Navbar.tsx
    sections/
      Hero.tsx
      About.tsx
      Experience.tsx
      Skills.tsx
      Projects.tsx
      Education.tsx
      Blog.tsx
  data/                     # Structured content for projects/experience/etc.
  lib/
    blog.ts                 # Post loader: drafts vs published, validation
    markdown.ts             # Markdown → HTML pipeline (build time)
    site.ts                 # Site URL / name constants
  app/feed.xml/             # RSS feed
  app/og/[image]/           # Generated share images (/og/<slug>.png)
content/
  blog/                     # Published posts (+ _TEMPLATE.md)
  drafts/                   # Private drafts (git-ignored)
scripts/blog.mjs            # new-post / publish-post / unpublish-post / posts
docs/WRITING.md             # Writing guide + Markdown cheat sheet
```

## Content Editing

### Update portfolio sections

- Hero/About/Experience/Skills/Education:
  - edit files under `src/components/sections/`
- Project cards content:
  - edit `src/data/projects.ts`

### Update colors

- Accent themes are controlled from the navbar color picker.
- Theme variables are defined in `src/app/globals.css` (`.theme-violet`, `.theme-teal`, etc.).

## Blog Authoring Workflow

See **[docs/WRITING.md](docs/WRITING.md)** for the full guide and Markdown cheat sheet.

```bash
npm run new-post -- "Title"        # private draft in content/drafts/ (git-ignored)
npm run dev                        # drafts are visible locally, with a DRAFT banner
npm run posts                      # list drafts and published posts
npm run publish-post -- <slug>     # move to content/blog/, ready to merge
npm run unpublish-post -- <slug>   # move back to drafts
```

Drafts never appear in the production build (no page, listing, feed, sitemap or page
source). Published posts live at `/blog/<slug>/`.

## Deployment

Deployment is automated via GitHub Actions:

- Workflow: `.github/workflows/deploy.yml`
- Trigger: push to `main`
- Output deployed from `out/` to GitHub Pages

`CNAME` is copied into `out/` during the workflow for custom domain support.

## Useful Commands

```bash
# Start dev server
npm run dev

# Production build (also generates static export)
npm run build

# Run Next production server locally
npm run start
```
