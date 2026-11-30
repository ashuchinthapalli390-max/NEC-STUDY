import { buildSyllabus } from "./build-syllabus.mjs";
import fs from "node:fs/promises";
import { subjectName } from "../src/subject-names.mjs";

const origin = "https://necstudy.codeaxisapply.xyz";
const escape = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const distIndex = await fs.readFile("dist/index.html", "utf8");
// Shared <head> tags for every generated page: fonts, theme, manifest + the built app bundle.
const bootLoader =
  '<script>document.documentElement.className+=" js";setTimeout(function(){document.documentElement.classList.add("app-ready")},5000)</script>' +
  "<style>html,body{background:#050505;margin:0}.js:not(.app-ready) #root{visibility:hidden}" +
  '.js:not(.app-ready) body::before{content:"";position:fixed;inset:0;margin:auto;width:58px;height:58px;border-radius:16px;background:#fff url(/nec-logo.png) center/44px no-repeat;box-shadow:0 0 0 1px #2f5a40,0 0 60px -6px #4be28c88}' +
  '.js:not(.app-ready) body::after{content:"";position:fixed;inset:0;margin:auto;width:86px;height:86px;border-radius:50%;border:2px solid #1d3527;border-top-color:#4be28c;animation:boot-spin .8s linear infinite}' +
  "@keyframes boot-spin{to{transform:rotate(360deg)}}</style>";
const sharedHead =
  bootLoader +
  '<meta name="theme-color" content="#050505"><meta name="robots" content="index, follow, max-image-preview:large">' +
  '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/nec-logo.png">' +
  '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap">' +
  '<meta property="og:site_name" content="NEC Study Materials"><meta property="og:type" content="website"><meta property="og:locale" content="en_IN">' +
  `<meta property="og:image" content="${origin}/campus.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${origin}/campus.jpg">`;
const appAssets =
  sharedHead +
  (
    distIndex.match(/<(?:script type="module"[^>]*src="\/assets\/[^"]+"[^>]*><\/script>|link rel="(?:stylesheet|modulepreload)"[^>]*href="\/assets\/[^"]+"[^>]*>)/g) ||
    []
  ).join("\n  ");
const jsonLd = (data) => '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, "\\u003c") + "</script>";
const breadcrumbs = (chain) =>
  jsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: chain.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + url }))
  });

const topics = new Map();
for (const name of (await fs.readdir("src")).filter((s) => /^catalog-\d+\.json$/.test(s))) {
  for (const file of JSON.parse(await fs.readFile("src/" + name, "utf8"))) {
    for (const code of new Set(file.paths.map((p) => p[3]))) {
      if (!topics.has(code)) topics.set(code, []);
      topics.get(code).push(file);
    }
  }
}

const paths = ["/"];
async function page(path, title, description, content, crumbs = [], extraLd = "") {
  const folder = "dist" + path;
  await fs.mkdir(folder, { recursive: true });
  const fullTitle = escape(title) + " | NEC Study Materials";
  const social = `<meta property="og:title" content="${fullTitle}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${origin}${path}"><meta name="twitter:title" content="${fullTitle}"><meta name="twitter:description" content="${escape(description)}">`;
  const ld = (crumbs.length ? breadcrumbs([["Home", "/"], ...crumbs]) : "") + extraLd;
  await fs.writeFile(
    folder + "index.html",
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${fullTitle}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${origin}${path}"><link rel="icon" href="/nec-logo.png">${social}<link rel="stylesheet" href="/library-buttons.css">${appAssets}${ld}<noscript><style>:root{color-scheme:dark}body{background:#050505;color:#f6faf7;font:16px/1.6 system-ui;margin:0}main{max-width:860px;margin:auto;padding:35px 20px 80px}nav{display:flex;gap:16px}a{color:#98e8b3}li{padding:10px 0;border-bottom:1px solid #2b352f}small{display:block;color:#a8b8ae}</style></noscript></head><body><div id="root"><main><nav><a href="/">NEC Study Materials</a><a href="/subjects/">Subject index</a><a href="/syllabus/">CSE syllabus</a></nav><h1>${escape(title)}</h1><p>${escape(description)}</p><ul>${content}</ul><footer>Made by <a href="https://southdev.codxa-agency.online" rel="noopener">South Dev</a> · Powered by <a href="https://codxa-agency.online" rel="noopener">CodeXa Agency</a></footer></main></div></body></html>`
  );
  paths.push(path);
}

let index = "";
for (const [code, files] of [...topics].sort(([a], [b]) => subjectName(a).localeCompare(subjectName(b)))) {
  const slug = code.toLowerCase().replace(/&/g, "-and-").replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  const path = "/subjects/" + slug + "/";
  if (paths.includes(path)) throw Error("Duplicate subject URL: " + path);
  const name = subjectName(code);
  const items = files
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((file) => {
      const places = file.paths.filter((p) => p[3] === code).map((p) => "Year " + p[0] + " · Semester " + p[1] + " · " + p[2]);
      return `<li><strong>${escape(file.name)}</strong><div class="library-pdf-actions"><a class="library-pdf-button" href="${escape(file.url)}" target="_blank" rel="noreferrer">View PDF</a><a class="library-pdf-button" data-action="download" href="https://drive.google.com/uc?export=download&amp;id=${encodeURIComponent(file.id)}" target="_blank" rel="noreferrer">Download PDF</a></div><small>${escape([...new Set(places)].join(" / "))}</small></li>`;
    })
    .join("");
  const sortedFiles = files.slice().sort((a, b) => a.name.localeCompare(b.name));
  const itemList = jsonLd({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: name + " R23 study materials",
    numberOfItems: sortedFiles.length,
    itemListElement: sortedFiles.map((file, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: { "@type": "DigitalDocument", name: file.name.trim(), url: file.url, encodingFormat: "application/pdf" }
    }))
  });
  await page(
    path,
    name + " notes & PDFs (R23)",
    "Download " + files.length + " free R23 B.Tech " + name + " notes, unit PDFs and question papers for Narasaraopeta Engineering College (NEC) students.",
    items,
    [["Subjects", "/subjects/"], [name, path]],
    itemList
  );
  index += `<li><a href="${path}">${escape(name)}</a><small>${files.length} PDFs</small></li>`;
}

await page(
  "/subjects/",
  "R23 B.Tech subject index",
  "Browse free NEC R23 B.Tech study materials by subject. Each subject lists its notes, unit PDFs, branches and semesters.",
  index,
  [["Subjects", "/subjects/"]]
);
paths.push(...(await buildSyllabus(origin, appAssets)));
await fs.writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n");
const today = new Date().toISOString().slice(0, 10);
const priority = (p) => (p === "/" ? "1.0" : p === "/subjects/" || p === "/syllabus/" ? "0.9" : p.split("/").length <= 4 ? "0.8" : "0.6");
await fs.writeFile(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths
    .map((p) => `<url><loc>${origin}${p}</loc><lastmod>${today}</lastmod><priority>${priority(p)}</priority></url>`)
    .join("\n")}\n</urlset>\n`
);
console.log(topics.size + " subject pages, " + paths.length + " sitemap entries");
