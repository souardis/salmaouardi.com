# Writing on salmaouardi.com

Everything you need to write, keep drafts, publish and manage posts.

## The 30-second version

```bash
npm run new-post -- "How LLM evolution rediscovered BM25"   # creates a private draft
npm run dev                                                  # preview at http://localhost:3000/blog/
npm run posts                                                # list drafts and published posts
npm run publish-post -- <slug>                               # when it's ready
```

## Where things live

| What | Where | Public? |
|---|---|---|
| Drafts (text) | `content/drafts/<slug>.md` | **No**, git-ignored, only on your laptop |
| Draft images | `public/images/drafts/<slug>/` | **No**, git-ignored |
| Published posts | `content/blog/<slug>.md` | Yes, once merged to `main` |
| Published images | `public/images/blog/<slug>/` | Yes, once merged to `main` |
| Optional French body | `<slug>.fr.md` next to the post | same as the post |
| Template / cheat sheet | `content/blog/_TEMPLATE.md` | (never rendered) |

The repo is public, so drafts are kept out of git on purpose. That means:
- **Git doesn't back them up.** Time Machine or iCloud should cover `content/drafts/`.
- **Write drafts in your main checkout** (`~/.paradev/projects/salmaouardi.com`), not inside
  a Paradev worktree: git-ignored files disappear when a worktree is archived.

## Lifecycle

1. **Draft**: `npm run new-post -- "Title"`. Write in any editor. `npm run dev` shows the
   draft at `/blog/<slug>/` with an amber DRAFT banner. It is never in the production build.
2. **Publish**: `npm run publish-post -- <slug>`. This:
   - refuses if the excerpt is still the template text, or the body still has
     `TODO`, `TBD`, `FIXME`, `PLACEHOLDER` or `XXX` (override with `--force`)
   - moves the file to `content/blog/`, the images to `public/images/blog/<slug>/`,
     and rewrites the image paths
   - sets `date` to today (keep the existing date with `--keep-date`)
3. **Check**: `npm run build`. The build fails with a clear message if a published
   post is missing its title or excerpt, has a bad date, or points to a missing cover image.
4. **Go live**: commit on a branch, push, open a PR, merge. GitHub Actions deploys
   `main` in about 2 minutes. The script prints the exact commands.
5. **Edit later**: edit `content/blog/<slug>.md`, add `updated: "YYYY-MM-DD"`, merge again.
   The URL never changes (it's the filename), so don't rename published files.
6. **Unpublish**: `npm run unpublish-post -- <slug>` moves it back to drafts. Commit and merge
   to take it off the site. Anything that was pushed stays in the git history.

## What publishing gives you automatically

- **Permanent URL**: `https://www.salmaouardi.com/blog/<slug>/` (canonical link set, so the
  Substack copy points back here)
- **LinkedIn / Substack / X preview**: title, excerpt and a generated 1200×630 image
  (`/og/<slug>.png`). Set `cover:` to use your own image instead (1200×630 works best).
  To check a preview before sharing, paste the URL in https://www.linkedin.com/post-inspector/
- **RSS**: `/feed.xml` with the full article HTML and absolute image links, for feed
  readers and for Substack's import tool (check what Substack's importer currently accepts;
  otherwise copy-paste the rendered page, and the formatting carries over).
- **Sitemap** (`/sitemap.xml`) and article structured data for search engines
- Listed on `/blog/` and in the homepage "Writing" section (latest 6)

## Frontmatter

```yaml
---
title: "Required"
title_fr: "Optional, falls back to title"
excerpt: "Required to publish. 1–2 sentences: list card, subtitle and social preview."
excerpt_fr: "Optional"
tags: ["RAG", "LLM"]
date: "2026-12-08"          # YYYY-MM-DD
updated: "2026-12-20"       # optional
cover: /images/drafts/<slug>/cover.png   # optional hero + share image
cover_alt: "What the cover shows"
toc: true                   # optional; default: shown when the post has 3+ ## sections
---
```

## Markdown cheat sheet

Use `##` for sections and `###` for sub-sections (the title is already the page's `#`).
Every `##`/`###` gets an anchor link (hover the heading, or click it in the table of
contents) you can share: `/blog/<slug>/#section-name`.

### Code

````markdown
```python
def retrieve(corpus, queries): ...
```

```python title="best_program.py" {3,5-7} showLineNumbers
...                      # title bar, highlighted lines 3 and 5–7, line numbers
```

```diff
- tokens = text.split()
+ tokens = tok_re.findall(text.lower())
```
````

Any language Shiki knows works (`python`, `bash`, `json`, `yaml`, `diff`, `sql`, `ts`…).
Blocks without a language are plain text. Every block gets a Copy button.

### Tables

```markdown
| Program | nDCG@10 | ms/query |
|---|---:|---:|
| Baseline | 0.560 | 10.1 |
```

`---:` right-aligns a column (use it for numbers), `:---:` centers it. Wide tables scroll
sideways on phones.

### Figures

```markdown
![Alt text for screen readers](/images/drafts/<slug>/quality_vs_latency.png "Figure 1. Caption shown under the image.")
```

An image alone on its line becomes a figure. The text in quotes is the caption. Clicking
opens the full-size image. Tips: export plots at 2× (e.g. matplotlib `dpi=200`), PNG for
charts, and a dark or transparent background fits the site better than white.

### Callouts, quotes, footnotes, math

```markdown
> A plain quote.

> [!NOTE]
> Also [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION].

A claim that needs a source.[^beir]

[^beir]: Thakur et al. 2021, BEIR, Table 2.

Inline math $\text{nDCG@10}$ and display math:

$$
\text{fitness} = \text{nDCG@10} + 0.05\,s
$$
```

Footnotes are numbered automatically in order of appearance. They link down to the note
and back up.

## French

The language toggle switches the title and excerpt (`title_fr`, `excerpt_fr`). For the body:
- no `<slug>.fr.md`: French readers see the English body with a short
  "Cet article est disponible en anglais uniquement." note
- with `<slug>.fr.md` (body only, no frontmatter needed): the toggle switches the whole article
