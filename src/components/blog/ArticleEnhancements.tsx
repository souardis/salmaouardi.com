"use client";

import { useEffect } from "react";

/**
 * Small progressive enhancements for article pages (the page works without them):
 *  - a "Copy" button on every code block
 *  - highlights the current section in the table of contents
 */
export default function ArticleEnhancements() {
  useEffect(() => {
    const roots = document.querySelectorAll(".blog-prose");
    if (!roots.length) return;

    // Copy buttons
    const added: HTMLButtonElement[] = [];
    document.querySelectorAll<HTMLElement>(".blog-prose figure[data-rehype-pretty-code-figure]").forEach((fig) => {
      const pre = fig.querySelector("pre");
      if (!pre || fig.querySelector(".code-copy")) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code to clipboard");
      btn.addEventListener("click", async () => {
        const text = Array.from(pre.querySelectorAll("[data-line]"))
          .map((l) => l.textContent ?? "")
          .join("\n");
        try {
          await navigator.clipboard.writeText(text || pre.innerText);
          btn.textContent = "Copied";
        } catch {
          btn.textContent = "Failed";
        }
        window.setTimeout(() => (btn.textContent = "Copy"), 1500);
      });
      fig.appendChild(btn);
      added.push(btn);
    });

    // Table of contents: highlight the section being read
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-toc] a[href^='#']"));
    const headings = links
      .map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
      .filter((h): h is HTMLElement => !!h);
    let observer: IntersectionObserver | undefined;
    if (headings.length) {
      const setActive = (id: string) =>
        links.forEach((a) => a.toggleAttribute("data-active", decodeURIComponent(a.hash.slice(1)) === id));
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((e) => e.isIntersecting);
          if (visible.length) setActive(visible[0].target.id);
        },
        { rootMargin: "-80px 0px -70% 0px" }
      );
      headings.forEach((h) => observer!.observe(h));
    }

    return () => {
      added.forEach((b) => b.remove());
      observer?.disconnect();
    };
  }, []);

  return null;
}
