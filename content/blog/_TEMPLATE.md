---
title: "Your post title"
title_fr: ""            # optional; falls back to title
excerpt: "One or two sentences. Shown in the post list, under the title, and in LinkedIn/Substack previews."
excerpt_fr: ""          # optional
tags: ["RAG", "LLM"]
date: "2026-01-01"      # set automatically by new-post, and again on publish
# updated: "2026-01-15"           # optional: shows "Updated …"
# cover: /images/drafts/your-slug/cover.png   # optional: hero image + LinkedIn preview image (1200x630 works best)
# cover_alt: "Describe the cover image"
# toc: true                       # optional: force the table of contents on/off (default: on with 3+ sections)
---

Intro paragraph. Say what you did, why, and what the reader will learn. (Delete this whole template body when you start writing; docs/WRITING.md has the full cheat sheet.)

## A section

Plain Markdown: **bold**, *italic*, `inline code`, [a link](https://example.com), a footnote.[^1]

| Method | nDCG@10 | ms/query |
|---|---:|---:|
| Baseline | 0.560 | 10.1 |
| Evolved | **0.683** | 1.7 |

```python title="retrieve.py" {2}
def retrieve(corpus, queries):
    return bm25(corpus, queries)  # highlighted line
```

![Alt text: what the image shows, for screen readers](/images/drafts/your-slug/figure.png "Figure 1. The caption goes in quotes after the path.")

> [!NOTE]
> A callout. Also: [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION].

Math: $\text{score} = \text{nDCG@10} + 0.05\,s$, or a block:

$$
s = \operatorname{clip}\left(\frac{\log_2(\text{speedup})}{3}, -1, 1\right)
$$

[^1]: The footnote text appears at the bottom of the post.
