import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { formatDate, getPosts } from "@/lib/blog";

/**
 * Generates the 1200x630 share image used by LinkedIn / Substack / X previews:
 * /og/<slug>.png. Built once at build time (static file in out/og/).
 * A post can override it with `cover:` in its frontmatter.
 */
export const dynamic = "force-static";

export function generateStaticParams() {
  return getPosts().map((p) => ({ image: `${p.slug}.png` }));
}

const fontFile = (w: number) =>
  fs.readFileSync(
    path.join(process.cwd(), `node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-${w}-normal.woff`)
  );

export function GET(_req: Request, { params }: { params: { image: string } }) {
  const slug = params.image.replace(/\.png$/, "");
  const post = getPosts().find((p) => p.slug === slug);
  if (!post) return new Response("Not found", { status: 404 });

  const titleSize = post.title.length > 70 ? 54 : post.title.length > 45 ? 64 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#0a0a0f",
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(45,212,191,0.22), transparent 45%), radial-gradient(rgba(45,212,191,0.10) 1.5px, transparent 1.5px)",
          backgroundSize: "100% 100%, 32px 32px",
          color: "#e2e8f0",
          fontFamily: "Space Grotesk",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, color: "#2dd4bf" }}>
          <span style={{ fontWeight: 700 }}>{"<SO />"}</span>
          <span style={{ color: "#64748b" }}>salmaouardi.com</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.5 }}>
            {post.title}
          </div>
          {post.excerpt && (
            <div style={{ fontSize: 30, color: "#94a3b8", lineHeight: 1.35, display: "flex" }}>
              {post.excerpt.length > 140 ? post.excerpt.slice(0, 137) + "…" : post.excerpt}
            </div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#64748b" }}>
          <span>Salma Ouardi · {formatDate(post.date)}</span>
          <span style={{ color: "#2dd4bf" }}>{post.tags.slice(0, 3).join(" · ")}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Space Grotesk", data: fontFile(400), weight: 400, style: "normal" },
        { name: "Space Grotesk", data: fontFile(700), weight: 700, style: "normal" },
      ],
    }
  );
}
