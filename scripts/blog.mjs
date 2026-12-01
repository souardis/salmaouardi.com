#!/usr/bin/env node
/**
 * Blog helper. Run through npm:
 *
 *   npm run new-post -- "My post title"     create a private draft
 *   npm run posts                           list drafts and published posts
 *   npm run publish-post -- <slug>          move a draft into content/blog (publishable)
 *   npm run unpublish-post -- <slug>        move a published post back to drafts
 *
 * Drafts live in content/drafts/ and their images in public/images/drafts/<slug>/.
 * Both folders are git-ignored: drafts never leave this laptop.
 * Publishing moves the post to content/blog/ and the images to
 * public/images/blog/<slug>/, and rewrites the image paths for you.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const BLOG = path.join(ROOT, "content/blog");
const DRAFTS = path.join(ROOT, "content/drafts");
const IMG_BLOG = path.join(ROOT, "public/images/blog");
const IMG_DRAFTS = path.join(ROOT, "public/images/drafts");
const TEMPLATE = path.join(BLOG, "_TEMPLATE.md");

const rel = (p) => path.relative(ROOT, p);
const today = () => new Date().toISOString().slice(0, 10);
const die = (msg) => {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
};
const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

function setFrontmatterLine(text, key, value) {
  const re = new RegExp(`^${key}:.*$`, "m");
  const end = text.indexOf("\n---", 3);
  const fm = text.slice(0, end);
  if (re.test(fm)) return text.replace(re, `${key}: ${value}`);
  return text.slice(0, end) + `\n${key}: ${value}` + text.slice(end);
}
function removeFrontmatterLine(text, key) {
  return text.replace(new RegExp(`^${key}:.*\\n`, "m"), "");
}

function moveDir(from, to) {
  if (!fs.existsSync(from)) return false;
  if (fs.existsSync(to)) die(`${rel(to)} already exists; move the images by hand.`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(from, to);
  return true;
}

function cmdNew(args) {
  const title = args.filter((a) => !a.startsWith("--")).join(" ").trim();
  if (!title) die('Give a title: npm run new-post -- "My post title"');
  const slugArg = args.find((a) => a.startsWith("--slug="));
  const slug = slugArg ? slugArg.split("=")[1] : slugify(title);
  const file = path.join(DRAFTS, `${slug}.md`);
  if (fs.existsSync(file) || fs.existsSync(path.join(BLOG, `${slug}.md`)))
    die(`A post with slug "${slug}" already exists.`);

  let text = fs.readFileSync(TEMPLATE, "utf-8");
  text = setFrontmatterLine(text, "title", JSON.stringify(title));
  text = setFrontmatterLine(text, "date", JSON.stringify(today()));
  text = text.replaceAll("/images/drafts/your-slug/", `/images/drafts/${slug}/`);

  fs.mkdirSync(DRAFTS, { recursive: true });
  fs.writeFileSync(file, text);
  fs.mkdirSync(path.join(IMG_DRAFTS, slug), { recursive: true });

  console.log(`
✔ Draft created (private, git-ignored)
    text:    ${rel(file)}
    images:  public/images/drafts/${slug}/   → reference as /images/drafts/${slug}/figure.png

  Preview:  npm run dev   then open http://localhost:3000/blog/${slug}/
  Publish:  npm run publish-post -- ${slug}
`);
}

function findDraft(slug) {
  const candidates = [
    path.join(DRAFTS, `${slug}.md`),
    path.join(BLOG, `_${slug}.md`),
    path.join(BLOG, `${slug}.md`),
  ];
  return candidates.find((c) => fs.existsSync(c));
}

function cmdPublish(args) {
  const slug = args.find((a) => !a.startsWith("--"));
  if (!slug) die("Usage: npm run publish-post -- <slug> [--keep-date] [--force]");
  const keepDate = args.includes("--keep-date");
  const force = args.includes("--force");

  const src = findDraft(slug);
  if (!src) die(`No draft found for "${slug}". Run \`npm run posts\` to see slugs.`);
  const dest = path.join(BLOG, `${slug}.md`);

  let text = fs.readFileSync(src, "utf-8");
  const { data, content } = matter(text);
  if (src === dest && data.draft !== true) die(`"${slug}" is already published.`);

  // Safety checks: refuse to publish something obviously unfinished.
  const problems = [];
  if (!data.title) problems.push("frontmatter `title` is empty");
  const tpl = matter(fs.readFileSync(TEMPLATE, "utf-8"));
  if (!data.excerpt || data.excerpt === tpl.data.excerpt)
    problems.push("frontmatter `excerpt` is empty or still the template text (it's the LinkedIn preview text)");
  if (content.includes("Delete this whole template body"))
    problems.push("the body still contains the template example text");
  if (data.cover && !fs.existsSync(path.join(ROOT, "public", String(data.cover).replaceAll(`/images/drafts/${slug}/`, `/images/blog/${slug}/`))) &&
      !fs.existsSync(path.join(ROOT, "public", String(data.cover))))
    problems.push(`cover image not found: ${data.cover}`);
  const leftovers = content.match(/\b(TODO|TBD|FIXME|PLACEHOLDER|XXX)\b/g);
  if (leftovers) problems.push(`body still contains: ${[...new Set(leftovers)].join(", ")}`);
  if (problems.length && !force)
    die(`Not publishing ${rel(src)}:\n  - ${problems.join("\n  - ")}\n\n  Fix these, or re-run with --force.`);

  text = removeFrontmatterLine(text, "draft");
  if (!keepDate) text = setFrontmatterLine(text, "date", JSON.stringify(today()));
  text = text.replaceAll(`/images/drafts/${slug}/`, `/images/blog/${slug}/`);

  const movedImages = moveDir(path.join(IMG_DRAFTS, slug), path.join(IMG_BLOG, slug));

  fs.writeFileSync(dest, text);
  if (src !== dest) fs.rmSync(src);

  const frSrc = src.replace(/\.md$/, ".fr.md");
  if (fs.existsSync(frSrc)) {
    const frText = fs.readFileSync(frSrc, "utf-8").replaceAll(`/images/drafts/${slug}/`, `/images/blog/${slug}/`);
    fs.writeFileSync(path.join(BLOG, `${slug}.fr.md`), frText);
    if (frSrc !== path.join(BLOG, `${slug}.fr.md`)) fs.rmSync(frSrc);
  }

  console.log(`
✔ "${data.title}" is now publishable
    text:    ${rel(dest)}${movedImages ? `\n    images:  public/images/blog/${slug}/` : ""}

  It goes live only when it reaches the main branch on GitHub:
    1. npm run build                      (checks the post; fails loudly if something is wrong)
    2. git checkout -b post/${slug}
       git add content/blog public/images/blog
       git commit -m "Publish: ${data.title}"
       git push -u origin post/${slug}    then open a PR and merge it
    Live ~2 minutes after the merge at https://www.salmaouardi.com/blog/${slug}/
`);
}

function cmdUnpublish(args) {
  const slug = args.find((a) => !a.startsWith("--"));
  if (!slug) die("Usage: npm run unpublish-post -- <slug>");
  const src = path.join(BLOG, `${slug}.md`);
  if (!fs.existsSync(src)) die(`No published post at ${rel(src)}.`);
  const dest = path.join(DRAFTS, `${slug}.md`);
  if (fs.existsSync(dest)) die(`${rel(dest)} already exists.`);

  fs.mkdirSync(DRAFTS, { recursive: true });
  const text = fs.readFileSync(src, "utf-8").replaceAll(`/images/blog/${slug}/`, `/images/drafts/${slug}/`);
  fs.writeFileSync(dest, text);
  fs.rmSync(src);
  const frSrc = path.join(BLOG, `${slug}.fr.md`);
  if (fs.existsSync(frSrc)) {
    fs.writeFileSync(
      path.join(DRAFTS, `${slug}.fr.md`),
      fs.readFileSync(frSrc, "utf-8").replaceAll(`/images/blog/${slug}/`, `/images/drafts/${slug}/`)
    );
    fs.rmSync(frSrc);
  }
  moveDir(path.join(IMG_BLOG, slug), path.join(IMG_DRAFTS, slug));

  console.log(`
✔ Moved back to drafts: ${rel(dest)}
  Commit and merge the deletion to take it off the live site.
  Note: anything that was pushed stays in the public git history.
`);
}

function cmdList() {
  const read = (dir, isDraftDir) =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter((f) => f.endsWith(".md") && !f.endsWith(".fr.md") && !f.startsWith("_TEMPLATE") && !f.startsWith("README"))
          .map((f) => {
            const { data } = matter(fs.readFileSync(path.join(dir, f), "utf-8"));
            const draft = isDraftDir || data.draft === true || f.startsWith("_");
            return { slug: f.replace(/^_/, "").replace(/\.md$/, ""), title: data.title ?? "", date: String(data.date ?? ""), draft, file: rel(path.join(dir, f)) };
          })
      : [];
  const all = [...read(DRAFTS, true), ...read(BLOG, false)];
  const show = (label, items) => {
    console.log(`\n${label} (${items.length})`);
    for (const p of items) console.log(`  ${p.date.padEnd(10)}  ${p.slug.padEnd(40)}  ${p.title}`);
  };
  show("DRAFTS (private, local only)", all.filter((p) => p.draft));
  show("PUBLISHED (in content/blog, live once on main)", all.filter((p) => !p.draft));
  console.log("");
}

const [cmd, ...rest] = process.argv.slice(2);
({ new: cmdNew, publish: cmdPublish, unpublish: cmdUnpublish, list: cmdList }[cmd] ??
  (() => die("Commands: new | publish | unpublish | list")))(rest);
