import fs from "fs";
import path from "path";
import matter from "gray-matter";
import readingTime from "reading-time";

/**
 * Where posts live:
 *   content/blog/    committed to git → public once published
 *   content/drafts/  git-ignored → private, only on this laptop
 *
 * A post is a DRAFT if any of these is true:
 *   - it lives in content/drafts/
 *   - its frontmatter has `draft: true`
 *   - its filename starts with "_"
 *
 * Drafts are visible (with a DRAFT banner) on `npm run dev` only.
 * The production build (`npm run build`, i.e. the live site) never includes
 * them: no page, no listing, no feed, no sitemap, nothing in the page source.
 *
 * An optional French body goes next to the post as `<slug>.fr.md`.
 */

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const DRAFTS_DIR = path.join(process.cwd(), "content", "drafts");

/** Drafts are shown only on the local dev server. */
export const SHOW_DRAFTS = process.env.NODE_ENV === "development";

export type BlogPost = {
  slug: string;
  title: string;
  titleFr: string;
  excerpt: string;
  excerptFr: string;
  tags: string[];
  /** YYYY-MM-DD (required to publish) */
  date: string;
  /** Optional YYYY-MM-DD, shown as "Updated …" */
  updated?: string;
  /** Optional hero image under /public, e.g. /images/blog/<slug>/cover.png */
  cover?: string;
  coverAlt?: string;
  /** Show the table of contents (default: when the post has 3+ sections) */
  toc?: boolean;
  readingTime: string;
  draft: boolean;
  content: string;
  /** French body, from <slug>.fr.md, if it exists */
  contentFr?: string;
  sourcePath: string;
};

export type BlogPostPreview = Omit<BlogPost, "content" | "contentFr" | "sourcePath">;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function readDir(dir: string, inDraftsDir: boolean): BlogPost[] {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter(
      (f) =>
        f.endsWith(".md") &&
        !f.endsWith(".fr.md") &&
        !f.startsWith("_TEMPLATE") &&
        !f.startsWith("README")
    )
    .map((filename) => {
      const sourcePath = path.join(dir, filename);
      const { data, content } = matter(fs.readFileSync(sourcePath, "utf-8"));

      const slug = filename.replace(/^_/, "").replace(/\.md$/, "");
      const isDraft =
        inDraftsDir || data.draft === true || filename.startsWith("_");

      // Optional French body: same name with .fr.md
      const frPath = path.join(dir, filename.replace(/\.md$/, ".fr.md"));
      const contentFr = fs.existsSync(frPath)
        ? matter(fs.readFileSync(frPath, "utf-8")).content
        : undefined;

      const minutes = Math.max(1, Math.ceil(readingTime(content).minutes));

      return {
        slug,
        title: data.title ?? "",
        titleFr: data.title_fr ?? data.title ?? "",
        excerpt: data.excerpt ?? "",
        excerptFr: data.excerpt_fr ?? data.excerpt ?? "",
        tags: data.tags ?? [],
        date: data.date ? String(data.date) : "",
        updated: data.updated ? String(data.updated) : undefined,
        cover: data.cover,
        coverAlt: data.cover_alt ?? data.title,
        toc: typeof data.toc === "boolean" ? data.toc : undefined,
        readingTime: `${minutes} min read`,
        draft: isDraft,
        content,
        contentFr,
        sourcePath,
      };
    });
}

function validate(posts: BlogPost[]) {
  const seen = new Map<string, string>();
  for (const p of posts) {
    const other = seen.get(p.slug);
    if (other) {
      throw new Error(
        `[blog] Two posts share the slug "${p.slug}":\n  ${other}\n  ${p.sourcePath}`
      );
    }
    seen.set(p.slug, p.sourcePath);

    if (p.draft) continue;
    // Published posts must be complete: fail the build rather than ship a broken page.
    const problems: string[] = [];
    if (!p.title) problems.push("missing `title`");
    if (!p.excerpt) problems.push("missing `excerpt` (used for previews and LinkedIn)");
    if (!DATE_RE.test(p.date)) problems.push(`\`date\` must be YYYY-MM-DD, got "${p.date}"`);
    if (p.updated && !DATE_RE.test(p.updated))
      problems.push(`\`updated\` must be YYYY-MM-DD, got "${p.updated}"`);
    if (p.cover && !fs.existsSync(path.join(process.cwd(), "public", p.cover)))
      problems.push(`\`cover\` file not found in public/: ${p.cover}`);
    if (problems.length) {
      throw new Error(`[blog] ${p.sourcePath}:\n  - ${problems.join("\n  - ")}`);
    }
  }
}

function loadAll(): BlogPost[] {
  const posts = [...readDir(BLOG_DIR, false), ...readDir(DRAFTS_DIR, true)];
  validate(posts);
  // Drafts first in dev (you're working on them), then newest first.
  return posts.sort((a, b) => {
    if (a.draft !== b.draft) return a.draft ? -1 : 1;
    return b.date.localeCompare(a.date);
  });
}

/** Posts visible in this environment: published only in production, plus drafts in dev. */
export function getPosts(): BlogPost[] {
  const all = loadAll();
  return SHOW_DRAFTS ? all : all.filter((p) => !p.draft);
}

/** Published posts only, in every environment (feed, sitemap, homepage). */
export function getPublishedPosts(): BlogPost[] {
  return loadAll().filter((p) => !p.draft);
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return getPosts().find((p) => p.slug === slug);
}

export function toPreview(post: BlogPost): BlogPostPreview {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { content, contentFr, sourcePath, ...rest } = post;
  return rest;
}

export function formatDate(date: string, lang: "en" | "fr" = "en"): string {
  if (!DATE_RE.test(date)) return date;
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
