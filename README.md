# airable.com — pre-launch site

Repository name: **airable** · GitHub Pages URL: `https://<you>.github.io/airable/`

All asset paths are relative, so the site works unchanged at the `/airable/` base path today and at the custom `airable.com` domain later (Settings → Pages → Custom domain — no code changes needed).

Static site. No build step, no dependencies, no framework — just `index.html` + `media/` + two small JS runtimes. All asset paths are relative, so it works at any GitHub Pages base path (user site or project site).

## Deploy to GitHub Pages

1. Create a new repository on GitHub (e.g. `airable`).
2. Unzip this folder and push its contents to the `main` branch:
   ```bash
   cd airable
   git init
   git add -A
   git commit -m "airable pre-launch site"
   git branch -M main
   git remote add origin https://github.com/<you>/airable.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Source → GitHub Actions**.
4. The included workflow (`.github/workflows/deploy.yml`) builds and deploys automatically on every push to `main`. Your site goes live at `https://<you>.github.io/airable/`.

## What's inside

- `index.html` — the whole site (~97 KB)
- `media/` — WebP-optimized images (+ 3 STL models for the interactive CAD viewers)
- `support.js` — rendering runtime
- `stl-viewer.js` — 3D viewer (loads three.js from CDN at runtime)

## Performance

- All raster images converted to WebP, sized to display dimensions
- Images below the first screen are lazy-loaded; hero is priority-loaded
- Initial page load ≈ 0.5 MB; full site ≈ 2.5 MB including 3D models
- No secrets, keys, or env vars anywhere in the project
