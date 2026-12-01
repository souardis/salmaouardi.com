import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Rss } from "lucide-react";
import { formatDate, getPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Writing",
  description: "Notes and experiments about building practical AI systems, by Salma Ouardi.",
  alternates: { canonical: "/blog/" },
  openGraph: { url: "/blog/", title: "Writing — Salma Ouardi" },
};

export default function BlogIndexPage() {
  // Production: published posts only. `npm run dev`: drafts too, marked DRAFT.
  const posts = getPosts();

  return (
    <main className="min-h-screen pt-28 pb-20 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-accent transition-colors"
        >
          <ArrowLeft size={16} />
          <span className="lang-en-text">Back to portfolio</span>
          <span className="lang-fr-text hidden">Retour au portfolio</span>
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-text-primary">
              <span className="lang-en-text">Writing</span>
              <span className="lang-fr-text hidden">Articles</span>
            </h1>
            <p className="mt-3 text-text-secondary max-w-2xl">
              <span className="lang-en-text">
                Notes and experiments about building practical AI systems.
              </span>
              <span className="lang-fr-text hidden">
                Notes et expériences sur la construction de systèmes IA pratiques.
              </span>
            </p>
          </div>
          <a
            href="/feed.xml"
            className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-accent transition-colors"
          >
            <Rss size={14} /> RSS
          </a>
        </div>

        {posts.length === 0 && (
          <p className="mt-10 text-text-muted">
            <span className="lang-en-text">First post coming soon.</span>
            <span className="lang-fr-text hidden">Premier article bientôt.</span>
          </p>
        )}

        <div className="mt-10 space-y-4">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}/`}
              className={`group block bg-card border rounded-xl p-5 transition-colors ${
                post.draft
                  ? "border-amber-400/30 hover:border-amber-400/60"
                  : "border-white/5 hover:border-accent/30"
              }`}
            >
              <article>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-xl text-text-primary font-semibold group-hover:text-accent transition-colors">
                    <span className="lang-en-text">{post.title}</span>
                    <span className="lang-fr-text hidden">{post.titleFr}</span>
                  </h2>
                  {post.draft && (
                    <span className="px-2 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] bg-amber-900/25 text-amber-300">
                      Draft · local only
                    </span>
                  )}
                </div>

                <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                  <span className="lang-en-text">{post.excerpt}</span>
                  <span className="lang-fr-text hidden">{post.excerptFr}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-mono text-text-muted">
                    <span className="lang-en-text">{formatDate(post.date, "en")}</span>
                    <span className="lang-fr-text hidden">{formatDate(post.date, "fr")}</span>
                    {" · "}
                    <span className="lang-en-text">{post.readingTime}</span>
                    <span className="lang-fr-text hidden">{post.readingTime.replace("min read", "min de lecture")}</span>
                    {post.tags.length > 0 && <> · {post.tags.join(", ")}</>}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm text-accent">
                    <span className="lang-en-text">Read</span>
                    <span className="lang-fr-text hidden">Lire</span>
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
