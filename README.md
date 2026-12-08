# Alberto Mejia’s personal website

This repository builds a static Astro site for [www.albertomejia.com](https://www.albertomejia.com), including a research-writing section at `/safety/`.

## Requirements

- Node.js 22.23.4 or later (the deployment workflow uses the current Node LTS)
- Python 3 and `uv`; `nbconvert` and `ipykernel` are needed while the sample notebook is present

## Run locally

Install the notebook conversion dependencies first:

```sh
uv venv .venv
uv pip install --python .venv/bin/python nbconvert ipykernel
. .venv/bin/activate
```

On Windows PowerShell, use `.venv\Scripts\python.exe` in the install command and activate with `.venv\Scripts\Activate.ps1`. See [`docs/WRITING.md`](docs/WRITING.md) for the full setup and notebook workflow.

Then install JavaScript dependencies and start Astro:

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro. When notebooks are present, `npm run dev` and `npm run build` also require Python with `nbconvert` and `ipykernel`; see [`docs/WRITING.md`](docs/WRITING.md) for setup and for adding hand-written `.md`/`.mdx` posts, figures, HTML artifacts, and notebook drafts. Notebook posts are generated under `src/content/safety/_generated/` but served at `/safety/<slug>/`.

## Build and preview

```sh
npm run build
npm run preview
```

The static site is generated in `dist/` and deployed to GitHub Pages from `main` by `.github/workflows/deploy.yml`. `public/CNAME` ensures the custom-domain file is included in the build. The existing resume URL with spaces remains available; the CV navigation uses `/Alberto_Mejia_Resume.pdf`.
