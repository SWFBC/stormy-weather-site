# Stormy Weather Florence Badminton Club — website

Static site (no build step) hosted on Cloudflare Pages. Every push to `main` publishes the site in about a minute.

- Pages: `index.html`, `storia.html`, `statuto.html`, `regolamento.html`, `privacy.html`, `sostienici.html`
- Content (edit these, not the HTML): `content/*.json`, every text in Italian, English and Chinese
- Photos and fonts: `media/`
- Volunteer dashboard: https://app.pagescms.org (settings in `.pages.yml`)
- Response headers (soft-launch `noindex`, caching): `_headers`

Local preview: `npx serve .` then open http://localhost:3000 (the pages load their content, so opening the HTML file directly won't work).
