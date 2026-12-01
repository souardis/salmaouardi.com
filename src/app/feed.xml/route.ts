import { getPublishedPosts } from "@/lib/blog";
import { renderMarkdown } from "@/lib/markdown";
import { AUTHOR, SITE_DESCRIPTION, SITE_TITLE, SITE_URL, absoluteUrl } from "@/lib/site";

/**
 * RSS 2.0 feed at /feed.xml with the FULL article HTML (content:encoded),
 * so Substack's importer and feed readers get the whole post with working
 * absolute image links. Published posts only, never drafts.
 */
export const dynamic = "force-static";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
const rfc822 = (d: string) => new Date(`${d}T09:00:00Z`).toUTCString();

export async function GET() {
  const posts = getPublishedPosts();

  const items = await Promise.all(
    posts.map(async (p) => {
      const url = absoluteUrl(`/blog/${p.slug}/`);
      const { html } = await renderMarkdown(p.content, { absoluteUrls: true });
      const footer = `<hr/><p>Originally published at <a href="${url}">${esc(url)}</a>.</p>`;
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <dc:creator>${esc(AUTHOR)}</dc:creator>
      <description>${esc(p.excerpt)}</description>
${p.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
      <content:encoded>${cdata(html + footer)}</content:encoded>
    </item>`;
    })
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(SITE_TITLE)}</title>
    <link>${SITE_URL}/blog/</link>
    <description>${esc(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
${posts[0] ? `    <lastBuildDate>${rfc822(posts[0].updated ?? posts[0].date)}</lastBuildDate>\n` : ""}${items.join("\n")}
  </channel>
</rss>
`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
