# NEC Study Materials

This project uses React and Vite. The build also generates static syllabus and study-material pages, a sitemap, and robots.txt.

## Build and preview

Use Node.js 24 and npm. From the project root, run:

```sh
npm ci
npm run build
npm run preview
```

Open the URL printed by Vite. The production website is in the `dist/` folder. Deploy that folder to a static host.

The source includes the syllabus PDFs used for on-site unit downloads. The R23 study-material catalog links to files hosted on Google Drive. Those files follow their original Drive permissions.

## Home page structure

| Section | File | What it does |
| --- | --- | --- |
| Hero | `src/HomeHero.jsx` | 3D PDF stack (mouse tilt + explodes on scroll), subject/syllabus search (Ctrl K), quick-flow buttons, year shortcuts, subject marquee |
| Library | `src/main.jsx` | Step-by-step selector with a clickable stepper to jump between steps |
| 3D subject orbit | `src/SubjectOrbit.jsx` | Pinned section; scrolling spins a ring of subject cards |
| Coverage + campus | `src/main.jsx` | Count-up stats and a 3D tilt-up campus photo |
| Library guide | `src/HomeGuide.jsx` | Horizontal scroll guide and subject explorer |
| FAQ + CTA | `src/HomeExtras.jsx` | FAQ (mirrored in the FAQPage JSON-LD in `index.html`) and final call-to-action |

Styles for the new sections live in `src/home-3d.css`. All motion respects `prefers-reduced-motion`.

## SEO

- `index.html`: meta/OG/Twitter tags, WebSite + CollectionPage + FAQPage structured data, crawlable fallback links.
- `scripts/build-subject-pages.mjs`: per-subject titles, descriptions, OG tags, BreadcrumbList + ItemList JSON-LD, sitemap with `lastmod`/`priority`.
- If you edit the FAQ text in `src/HomeExtras.jsx`, update the JSON-LD in `index.html` to match.
