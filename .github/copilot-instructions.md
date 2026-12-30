# Copilot instructions for this repository

Static portfolio site for Dilane ESSOH: plain HTML, CSS and JavaScript, published on GitHub Pages under `/dilane-essoh/`. No framework, bundler, package manager, test runner or linter. Do not add one.

`CONVENTIONS.md` is the reference for project rules. This file is a short summary.

## Run it

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. Templates are loaded with `fetch`, so opening `index.html` from disk does not work.

## Architecture

- `index.html`: header, footer and shared `<template>` blocks (CV menu, contact form, skills), inserted through `data-include`.
- `scripts/router.js`: hash routing, template loading into `#app-content`, focus handling, contact form validation.
- `scripts/i18n.js`: English translations, keyed by the exact French text.
- `scripts/portefeuille.js`: project filters and `<dialog>` details.
- `scripts/rh.js`: latest news on the HR page. `scripts/veille.js`: technical news page. `scripts/cv.js`: CV menu. `scripts/script.js`: contact form submission.
- `styles/refonte.css`: the only stylesheet. Light theme for HR, dark theme for technical, set by `data-journey` on `<html>`.
- `templates/`: `accueil` (two portals), `rh` (whole HR track), then `home`, `cv`, `portefeuille`, `blog` and `contact` for the technical track.

## Routes

- `#accueil` or empty: the two portals.
- `#rh`, `#rh/cv`, `#rh/portfolio`, `#rh/veille`, `#rh/contact`: one page, one section each.
- `#technique`, `#technique/cv`, `#technique/portfolio`, `#technique/veille`, `#technique/contact`: separate pages.
- `#technique/portfolio/<project>`: opens the project details.
- Old routes (`#maison`, `#cv`, `#portefeuille`, `#blog`, `#contact`) redirect. Unknown routes go to `#rh`.

## Rules

- Load nothing from other sites. The only external calls are Formspree (contact form) and the Algolia Hacker News API (news).
- The Content-Security-Policy `<meta>` in `index.html` blocks inline scripts, inline styles and other origins. Put code in `scripts/`.
- Keep asset and template paths relative.
- Write French in the HTML and add the English translation in `i18n.js`. Text added by a script goes through `siteI18n.setText()`.
- Never invent facts about Dilane.
- Use theme variables for colours and the `rf-` prefix for new classes.
- Keep the `cyber-contact-form` and `contact-status` ids, and the `<` / `>` filtering.
- Never send a real message when testing the form: mock Formspree.
- Bump the `?v=` number in `index.html` after changing a script or stylesheet.

## Check before finishing

Every route in French and English, at 360, 768, 1024 and 1440 px: no overflow, no console error, no 404. Also check keyboard use, reduced motion, the Back button, filters, project details, CV downloads, news and the mocked form.
