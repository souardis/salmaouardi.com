import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import "katex/dist/katex.min.css";
import { formatDate, getPostBySlug, getPosts } from "@/lib/blog";
import { renderMarkdown, type TocItem } from "@/lib/markdown";
import { AUTHOR, SITE_NAME, absoluteUrl } from "@/lib/site";
import ArticleEnhancements from "@/components/blog/ArticleEnhancements";
import ShareBar from "@/components/blog/ShareBar";

type Props = { params: { slug: string } };

// Only the slugs from generateStaticParams exist (static export); anything else is a 404.
export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const post = getPostBySlug(params.slug);
  if (!post) return {};

  const url = `/blog/${post.slug}/`;
  const image = post.cover ?? `/og/${post.slug}.png`;

  return {
    title: post.title,
    description: post.excerpt,
    authors: [{ name: AUTHOR }],
    keywords: post.tags,
    alternates: { canonical: url },
    robots: post.draft ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [AUTHOR],
      tags: post.tags,
      images: [{ url: image, width: 1200, height: 630, alt: post.coverAlt ?? post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [image],
    },
  };
}

function Toc({ items, mobile }: { items: TocItem[]; mobile?: boolean }) {
  const list = (
    <ol className="toc-list" data-toc>
      {items.map((it) => (
        <li key={it.id} className={it.depth === 3 ? "toc-sub" : undefined}>
          <a href={`#${it.id}`}>{it.text}</a>
        </li>
      ))}
    </ol>
  );
  if (mobile) {
    return (
      <details className="toc-mobile xl:hidden">
        <summary>
          <span className="lang-en-text">On this page</span>
          <span className="lang-fr-text hidden">Sur cette page</span>
        </summary>
        {list}
      </details>
    );
  }
  return (
    <nav aria-label="Table of contents" className="toc-desktop hidden xl:block">
      <p className="toc-heading">
        <span className="lang-en-text">On this page</span>
        <span className="lang-fr-text hidden">Sur cette page</span>
      </p>
      {list}
    </nav>
  );
}

export default async function BlogArticlePage({ params }: Props) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();

  const en = await renderMarkdown(post.content);
  const fr = post.contentFr ? await renderMarkdown(post.contentFr) : null;

  const showToc = post.toc ?? en.toc.filter((t) => t.depth === 2).length >= 3;
  const url = absoluteUrl(`/blog/${post.slug}/`);

  const renderToc = (mobile?: boolean) =>
    fr ? (
      <>
        <div className="lang-en-block"><Toc items={en.toc} mobile={mobile} /></div>
        <div className="lang-fr-block hidden"><Toc items={fr.toc} mobile={mobile} /></div>
      </>
    ) : (
      <Toc items={en.toc} mobile={mobile} />
    );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: { "@type": "Person", name: AUTHOR, url: absoluteUrl("/") },
    url,
    image: absoluteUrl(post.cover ?? `/og/${post.slug}.png`),
    keywords: post.tags.join(", "),
  };

  return (
    <main className="min-h-screen pt-28 pb-20 px-4 sm:px-6">
      {!post.draft && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ArticleEnhancements />

      <div className="max-w-6xl mx-auto xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12">
        <article className="max-w-3xl w-full mx-auto xl:mx-0 xl:justify-self-end min-w-0">
          {post.draft && (
            <div className="mb-6 rounded-lg border border-amber-400/40 bg-amber-900/20 px-4 py-3 text-sm text-amber-200">
              <strong className="font-semibold">DRAFT</strong> · only visible on your local dev
              server. Not on the live site. Source: <code className="text-xs">{post.sourcePath.replace(process.cwd() + "/", "")}</code>
            </div>
          )}

          <Link
            href="/blog/"
            className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-accent transition-colors"
          >
            <ArrowLeft size={16} />
            <span className="lang-en-text">All posts</span>
            <span className="lang-fr-text hidden">Tous les articles</span>
          </Link>

          <header className="mt-6 pb-8 border-b border-white/10">
            <p className="text-xs font-mono text-text-muted uppercase tracking-[0.14em]">
              <span className="lang-en-text">
                <time dateTime={post.date}>{formatDate(post.date, "en")}</time>
                {post.updated && <> · Updated {formatDate(post.updated, "en")}</>}
              </span>
              <span className="lang-fr-text hidden">
                <time dateTime={post.date}>{formatDate(post.date, "fr")}</time>
                {post.updated && <> · Mis à jour le {formatDate(post.updated, "fr")}</>}
              </span>
              {" · "}
              <span className="lang-en-text">{post.readingTime}</span>
              <span className="lang-fr-text hidden">{post.readingTime.replace("min read", "min de lecture")}</span>
            </p>
            <h1 className="mt-4 text-3xl md:text-[2.6rem] font-bold text-text-primary leading-tight tracking-tight">
              <span className="lang-en-text">{post.title}</span>
              <span className="lang-fr-text hidden">{post.titleFr}</span>
            </h1>
            {post.excerpt && (
              <p className="mt-4 text-lg text-text-secondary leading-relaxed">
                <span className="lang-en-text">{post.excerpt}</span>
                <span className="lang-fr-text hidden">{post.excerptFr}</span>
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-text-muted mr-2">{AUTHOR}</span>
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-1 text-xs font-mono rounded-md bg-[#0a0a0f] border border-white/10 text-text-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </header>

          {post.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.cover}
              alt={post.coverAlt ?? ""}
              className="mt-8 w-full rounded-xl border border-white/10"
            />
          )}

          {showToc && renderToc(true)}

          {fr ? (
            <>
              <div className="blog-prose lang-en-block" dangerouslySetInnerHTML={{ __html: en.html }} />
              <div className="blog-prose lang-fr-block hidden" dangerouslySetInnerHTML={{ __html: fr.html }} />
            </>
          ) : (
            <>
              <p className="lang-fr-block hidden mt-8 rounded-lg border border-white/10 bg-card px-4 py-3 text-sm text-text-secondary">
                Cet article est disponible en anglais uniquement.
              </p>
              <div className="blog-prose" dangerouslySetInnerHTML={{ __html: en.html }} />
            </>
          )}

          <footer className="mt-16 pt-8 border-t border-white/10 space-y-6">
            <ShareBar url={url} title={post.title} />
            <Link
              href="/blog/"
              className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-accent transition-colors"
            >
              <ArrowLeft size={16} />
              <span className="lang-en-text">All posts</span>
              <span className="lang-fr-text hidden">Tous les articles</span>
            </Link>
          </footer>
        </article>

        {showToc && (
          <div className="hidden xl:block">
            {renderToc()}
          </div>
        )}
      </div>
    </main>
  );
}
