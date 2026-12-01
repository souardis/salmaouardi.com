import { unified, type Plugin } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeStringify from "rehype-stringify";
import { getSingletonHighlighter } from "shiki";
import { visit, SKIP } from "unist-util-visit";
import { toString } from "hast-util-to-string";
import type { Root, Element, ElementContent, Text } from "hast";
import { SITE_URL } from "./site";

/**
 * Markdown → HTML, run at BUILD time (server side). Nothing is parsed in the
 * reader's browser, so pages are fast and work without JavaScript.
 *
 * Supported (see docs/WRITING.md for the cheat sheet):
 *  - GFM: tables, task lists, strikethrough, autolinks, footnotes
 *  - code blocks highlighted by Shiki, with optional title="…", {1,3-5} line
 *    highlights and showLineNumbers
 *  - math: $inline$ and $$display$$ (KaTeX)
 *  - figures: an image alone on its line becomes <figure>; its "title" is the caption
 *  - callouts: > [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION]
 *  - heading anchors + table of contents
 */

export type TocItem = { id: string; text: string; depth: 2 | 3 };
export type RenderedMarkdown = { html: string; toc: TocItem[] };

const isWhitespace = (n: ElementContent) => n.type === "text" && !n.value.trim();
const isElement = (n: unknown, tag?: string): n is Element =>
  !!n && (n as Element).type === "element" && (!tag || (n as Element).tagName === tag);

function addClass(el: Element, ...cls: string[]) {
  const cur = el.properties.className;
  const list = Array.isArray(cur) ? cur.map(String) : cur ? [String(cur)] : [];
  el.properties.className = [...list, ...cls];
}

/** Image alone in a paragraph → <figure><a><img></a><figcaption>title</figcaption></figure> */
const rehypeFigures: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName === "img") {
      node.properties.loading = "lazy";
      node.properties.decoding = "async";
    }
    if (node.tagName !== "p" || !parent || index === undefined) return;
    const kids = node.children.filter((c) => !isWhitespace(c));
    if (kids.length !== 1) return;

    const only = kids[0] as Element;
    if (only.type !== "element") return;
    let img: Element | undefined;
    if (only.tagName === "img") img = only;
    else if (only.tagName === "a" && only.children.length === 1 && isElement(only.children[0], "img"))
      img = only.children[0] as Element;
    if (!img) return;

    img.properties.loading = "lazy";
    img.properties.decoding = "async";
    const caption = img.properties.title ? String(img.properties.title) : "";
    delete img.properties.title;

    const media: Element =
      only.tagName === "a"
        ? only
        : {
          type: "element",
          tagName: "a",
          properties: { href: String(img.properties.src ?? ""), className: ["figure-link"], title: "Open full size" },
          children: [img],
        };

    const figure: Element = {
      type: "element",
      tagName: "figure",
      properties: { className: ["blog-figure"] },
      children: [media],
    };
    if (caption) {
      figure.children.push({
        type: "element",
        tagName: "figcaption",
        properties: {},
        children: [{ type: "text", value: caption }],
      });
    }
    parent.children[index] = figure;
    return SKIP;
  });
};

/** Wrap tables so wide ones scroll sideways instead of breaking the page on phones. */
const rehypeTables: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName !== "table" || !parent || index === undefined) return;
    parent.children[index] = {
      type: "element",
      tagName: "div",
      properties: { className: ["table-wrap"] },
      children: [node],
    };
    return SKIP;
  });
};

/** External links open in a new tab; in-page links (#…, footnotes) and site links don't. */
const rehypeLinks: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "a") return;
    const href = String(node.properties.href ?? "");
    if (/^https?:\/\//.test(href) && !href.startsWith(SITE_URL) && !href.includes("salmaouardi.com")) {
      node.properties.target = "_blank";
      node.properties.rel = ["noopener", "noreferrer"];
    }
  });
};

const CALLOUTS: Record<string, string> = {
  NOTE: "Note",
  TIP: "Tip",
  IMPORTANT: "Important",
  WARNING: "Warning",
  CAUTION: "Caution",
};

/** GitHub-style callouts: a blockquote starting with [!NOTE] etc. */
const rehypeCallouts: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "blockquote") return;
    const firstP = node.children.find((c) => isElement(c, "p")) as Element | undefined;
    const first = firstP?.children[0];
    if (!firstP || !first || first.type !== "text") return;
    const m = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i.exec(first.value);
    if (!m) return;
    const kind = m[1].toUpperCase();
    (first as Text).value = first.value.slice(m[0].length);
    if (!(first as Text).value) firstP.children.shift();
    // drop a leading <br> left by "[!NOTE]\n"
    if (isElement(firstP.children[0], "br")) firstP.children.shift();
    if (firstP.children.length === 0 || firstP.children.every(isWhitespace)) {
      node.children.splice(node.children.indexOf(firstP), 1);
    }

    node.tagName = "aside";
    node.properties = { className: ["callout", `callout-${kind.toLowerCase()}`], role: "note" };
    node.children.unshift({
      type: "element",
      tagName: "p",
      properties: { className: ["callout-title"] },
      children: [{ type: "text", value: CALLOUTS[kind] }],
    });
  });
};

/** Collect h2/h3 for the table of contents (must run after rehype-slug). */
const rehypeCollectToc: Plugin<[{ out: TocItem[] }], Root> = ({ out }) => (tree) => {
  visit(tree, "element", (node) => {
    if ((node.tagName === "h2" || node.tagName === "h3") && node.properties.id) {
      const id = String(node.properties.id);
      if (id === "footnote-label") return;
      out.push({ id, text: toString(node).trim(), depth: node.tagName === "h2" ? 2 : 3 });
    }
  });
};

/** For the RSS feed: make /relative URLs absolute so they work in feed readers and Substack. */
const rehypeAbsoluteUrls: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    for (const attr of ["href", "src"] as const) {
      const v = node.properties[attr];
      if (typeof v === "string" && v.startsWith("/") && !v.startsWith("//")) {
        node.properties[attr] = `${SITE_URL}${v}`;
      }
    }
  });
};

const LANG_LABELS: Record<string, string> = {
  py: "python", js: "javascript", ts: "typescript", sh: "shell", bash: "shell", zsh: "shell",
  yml: "yaml", md: "markdown",
};

/** Small language label in the corner of each code block (not for plain text). */
const rehypeCodeLang: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "figure" || !("dataRehypePrettyCodeFigure" in node.properties)) return;
    const pre = node.children.find((c) => isElement(c, "pre")) as Element | undefined;
    const lang = pre ? String(pre.properties.dataLanguage ?? "") : "";
    if (!lang || lang === "plaintext" || lang === "text" || lang === "txt") return;
    node.children.push({
      type: "element",
      tagName: "span",
      properties: { className: ["code-lang"], ariaHidden: "true" },
      children: [{ type: "text", value: LANG_LABELS[lang] ?? lang }],
    });
  });
};

const prettyCodeOptions: PrettyCodeOptions = {
  theme: "vitesse-dark",
  keepBackground: false,
  defaultLang: { block: "plaintext" },
  getHighlighter: (opts) => getSingletonHighlighter(opts),
  onVisitLine(element) {
    // keep empty lines visible
    if (element.children.length === 0) element.children = [{ type: "text", value: " " }];
  },
};

export async function renderMarkdown(
  markdown: string,
  opts: { absoluteUrls?: boolean } = {}
): Promise<RenderedMarkdown> {
  const toc: TocItem[] = [];

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { footnoteLabel: "Footnotes", footnoteBackLabel: "Back to reference" })
    .use(rehypeKatex, { strict: false })
    .use(rehypePrettyCode, prettyCodeOptions)
    .use(rehypeCodeLang)
    .use(rehypeCallouts)
    .use(rehypeFigures)
    .use(rehypeTables)
    .use(rehypeSlug)
    .use(rehypeCollectToc, { out: toc })
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      test: (el: Element) => el.properties.id !== "footnote-label",
      properties: { className: ["heading-anchor"], ariaLabel: "Link to this section" },
      content: { type: "text", value: "#" },
    })
    .use(rehypeLinks);

  if (opts.absoluteUrls) processor.use(rehypeAbsoluteUrls);

  const file = await processor.use(rehypeStringify).process(markdown);
  return { html: String(file), toc };
}
