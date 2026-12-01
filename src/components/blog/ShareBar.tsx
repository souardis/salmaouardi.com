"use client";

import { useState } from "react";
import { Link2, Linkedin, Rss } from "lucide-react";

export default function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const x = `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;

  const btn =
    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/10 text-sm text-text-secondary hover:text-accent hover:border-accent/40 transition-colors";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-text-muted mr-1">
        <span className="lang-en-text">Share</span>
        <span className="lang-fr-text hidden">Partager</span>
      </span>
      <a className={btn} href={linkedIn} target="_blank" rel="noopener noreferrer">
        <Linkedin size={14} /> LinkedIn
      </a>
      <a className={btn} href={x} target="_blank" rel="noopener noreferrer">
        X
      </a>
      <button
        type="button"
        className={btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            /* clipboard blocked: ignore */
          }
        }}
      >
        <Link2 size={14} /> {copied ? "Copied" : "Copy link"}
      </button>
      <a className={btn} href="/feed.xml" title="RSS feed">
        <Rss size={14} /> RSS
      </a>
    </div>
  );
}
