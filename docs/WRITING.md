# Writing for /safety

## Add a post by hand

Create `src/content/safety/<slug>.md` or `src/content/safety/<slug>.mdx` and include the required metadata. Use `.mdx` when the post needs Astro components; both formats are supported:

```mdx
---
title: A clear title
date: 2026-12-01
kicker: Research note
summary: A one-sentence listing summary.
tags: [evaluations, notes]
draft: true
featured: false
---

Post text in Markdown.
```

Allowed kickers are `Experiment`, `Research note`, `Essay`, `Reading`, `Replication`, and `Tutorial`. `featured` is optional and defaults to `false`; set it to `true` to pin a non-draft post in the **Start here** section above Recent writing. The **Start here** cards are ordered oldest first. Featured posts also appear in Recent writing with a **Featured** badge and participate in archive sorting and category filters. Add an optional `lede` or `readingTime`; otherwise reading time is estimated at 220 words per minute. Drafts appear in `npm run dev` and are omitted from production pages and RSS.

## Headings, contents, and appendices

Use Markdown `##` and `###` headings for article sections. Astro generates stable heading IDs, and articles with at least four H2/H3 headings automatically get a table of contents: a sticky sidebar on desktop and a collapsible **On this page** menu on mobile. H3 headings appear nested under the preceding H2. The current section is highlighted as you read.

Appendices are ordinary sections; add one only when the article has appendix content, for example `## Appendix A: Full Prompts`. They appear in the generated contents automatically and can include the same Markdown/MDX content as the rest of the article, including figures, tables, code, and HTML embeds. No appendix placeholder or TOC entry is added when there are no appendices.

## Add a figure

Put the image at `public/safety/<slug>/<filename>.png` (also supports JPG, SVG, and WebP), then import and use the component in MDX:

```mdx
import Figure from '../../components/Figure.astro';

<Figure src="figure.png" alt="Describe the figure" caption="Figure caption." />
```

A `src` without a leading `/` or `http` is relative to `/safety/<slug>/`. Standard Markdown images also work and are styled consistently.

## Embed an HTML artifact

Place it beside the figures in `public/safety/<slug>/`, then import:

```mdx
import HtmlEmbed from '../../components/HtmlEmbed.astro';

<HtmlEmbed src="trace-viewer.html" title="Trace viewer" caption="Optional caption." height={400} />
```

The iframe is sandboxed with `allow-scripts` only, never `allow-same-origin`.

## Add a notebook

Put `notebooks/<slug>.ipynb` in the repository. Underscores in notebook filenames are normalized to hyphens in the generated post slug. To set its post metadata, make the first Markdown cell contain a YAML block fenced by `---`, with the same fields required for a hand-written post. The converter preserves the full YAML block—including `featured: true`, `kicker: Tutorial`, and fields it does not recognize—in generated frontmatter. Include Markdown content after the closing fence. Without that block, conversion uses the first H1 as the title and creates a draft with an empty summary. For Markdown image references such as `./images/figure.png`, put the files in `public/safety/<notebook-basename>/images/`; conversion rewrites those references to public URLs.

Install Python, `nbconvert`, and `ipykernel` if needed. With `uv`, create an environment and install the converter dependencies:

```sh
uv venv .venv
uv pip install --python .venv/bin/python nbconvert ipykernel
. .venv/bin/activate
```

On Windows PowerShell, use:

```powershell
uv venv .venv
uv pip install --python .venv\Scripts\python.exe nbconvert ipykernel
.venv\Scripts\Activate.ps1
```

`npm run dev` and `npm run build` convert notebooks without executing them. The dev server also regenerates their pages after changes to the converter or its template. Generated `src/content/safety/_generated/<slug>.md` and `public/safety/*/notebook-output-*` files are ignored by Git and regenerated from notebooks; edit the notebook, not the converted files. Generated posts are served at `/safety/<slug>/`. Hand-written `.md` and `.mdx` posts belong directly in `src/content/safety/` and are tracked by Git.

## Drafts, sorting, and local checks

Set `draft: true` to keep a post visible in development while excluding it from production and RSS. Remove or set `draft: false` when ready to publish. Recent writing is rendered newest first by default; its sort button switches to oldest first and remembers the choice in browser storage. The sort applies to the full Recent writing list. The **Start here** cards keep their own order.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Before merging, check the homepage and `/safety/`, open each post, test light/dark mode and a narrow viewport, inspect embeds and image paths, verify drafts are absent from the production listing and RSS, and confirm `/Alberto_Mejia_Resume.pdf` still opens.
