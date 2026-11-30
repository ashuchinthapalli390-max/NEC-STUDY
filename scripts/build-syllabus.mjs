import fs from "node:fs/promises";
import { materialOptions, regulationId } from "../src/library-options.mjs";

const sourceDirectory = "https://www.nrtec.in/cse-syllabus/";
const escape = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const level = (doc) => regulationId(doc.kind, doc.reg);
const location = (course) =>
  [course.year && "Year " + course.year, course.sem && "Semester " + course.sem].filter(Boolean).join(" · ");
const allPath = "/syllabus/";
const regPath = (doc) => allPath + level(doc) + "/";
const button = (href, label, download = false) =>
  '<a class="library-pdf-button" href="' +
  escape(href) +
  '" ' +
  (download ? 'data-action="download" download' : 'target="_blank" rel="noopener"') +
  ">" +
  label +
  "</a>";

function documentCard(doc) {
  return (
    '<article class="tile"><strong>' +
    escape(doc.title) +
    '</strong><div class="library-pdf-actions">' +
    button(doc.file, "View PDF") +
    button(doc.file, "Download PDF", true) +
    '</div><a class="source" href="' +
    escape(doc.url) +
    '">College original ↗</a></article>'
  );
}

function materialPicker(doc) {
  const cards = materialOptions(doc.kind, doc.reg).map((option) => {
    const content = "<span><strong>" + escape(option.label) + "</strong><small>" + escape(option.hint) + "</small></span>";
    return option.href
      ? '<a class="library-choice" href="' + option.href + '"' + (option.id === "syllabus" ? ' aria-current="page"' : "") + ">" + content + '<span aria-hidden="true">›</span></a>'
      : '<button class="library-choice" type="button" disabled>' + content + "</button>";
  });
  return '<h2>Resource types</h2><nav class="library-type-grid" aria-label="Resource types">' + cards.join("") + "</nav>";
}

function courseBody(doc, course) {
  const title = course.name;
  const nav = course.units.map((u) => '<a href="#unit-' + u.n + '">Unit ' + u.n + "</a>").join("");
  const units = course.units
    .map((u) => {
      const range = u.end === u.page ? "Page " + u.page : "Pages " + u.page + "–" + u.end;
      const filename = [level(doc), slug(title), "unit-" + u.n].join("-");
      return (
        '<article class="unit" id="unit-' +
        u.n +
        '"><div><span class="unit-id">UNIT ' +
        String(u.n).padStart(2, "0") +
        "</span><h3>" +
        escape(u.topic || "Unit " + u.n + " syllabus") +
        "</h3><small>" +
        range +
        ' in the source PDF</small></div><div class="library-pdf-actions">' +
        button(doc.file + "#page=" + u.page, "View PDF") +
        '<button class="library-pdf-button" data-action="download" data-file="' +
        escape(doc.file) +
        '" data-start="' +
        u.page +
        '" data-end="' +
        u.end +
        '" data-name="' +
        escape(filename) +
        '">Download PDF</button></div><p class="action-status" role="status"></p></article>'
      );
    })
    .join("");
  return '<nav class="chips units-nav" aria-label="Jump to a unit">' + nav + "</nav>" + units + "<h2>Complete source document</h2>" + documentCard(doc);
}

export async function buildSyllabus(origin, appAssets = "") {
  const docs = JSON.parse(await fs.readFile("src/syllabus.json", "utf8"));
  await fs.copyFile("node_modules/pdf-lib/dist/pdf-lib.min.js", "dist/pdf-lib.min.js");
  const groups = new Map();
  for (const doc of docs) {
    if (!groups.has(level(doc))) groups.set(level(doc), []);
    groups.get(level(doc)).push(doc);
  }
  const paths = [];
  async function write(path, title, heading, description, lead, kicker, body, parents = []) {
    const chain = [["Home", "/"], ...parents, [heading, path]];
    const crumbs = chain
      .slice(0, -1)
      .map(([name, url]) => '<a href="' + url + '">' + escape(name) + "</a>")
      .join(" / ");
    const schema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: chain.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: origin + url }))
    };
    const html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
      escape(title) +
      ' | NEC Study Materials</title><meta name="description" content="' +
      escape(description) +
      '"><link rel="canonical" href="' +
      origin +
      path +
      '"><meta property="og:title" content="' +
      escape(title) +
      '"><meta property="og:description" content="' +
      escape(description) +
      '"><meta property="og:url" content="' +
      origin +
      path +
      '"><link rel="stylesheet" href="/library-buttons.css"><link rel="icon" href="/nec-logo.png">' +
      appAssets +
      '<noscript><link rel="stylesheet" href="/syllabus.css"></noscript><script type="application/ld+json">' +
      JSON.stringify(schema).replace(/</g, "\\u003c") +
      '</script></head><body><div id="root"><header><nav><a class="brand" href="/"><img src="/nec-logo.png" alt="">NEC Study Materials</a><a href="/subjects/">Study notes</a></nav></header><main><div class="intro"><nav class="crumb" aria-label="Breadcrumb">' +
      crumbs +
      '</nav><p class="kicker">' +
      escape(kicker) +
      "</p><h1>" +
      escape(heading) +
      "</h1><p>" +
      escape(lead) +
      "</p></div>" +
      body +
      '</main><footer>Made by <a href="https://southdev.codxa-agency.online" rel="noopener">South Dev</a> · Powered by <a href="https://codxa-agency.online" rel="noopener">CodeXa Agency</a> · <a href="' +
      sourceDirectory +
      '">NEC department source</a></footer></div><noscript><script defer src="/topic-actions.js"></script></noscript></body></html>';
    if (paths.includes(path)) throw Error("Duplicate syllabus path " + path);
    await fs.mkdir("dist" + path, { recursive: true });
    await fs.writeFile("dist" + path + "index.html", html);
    paths.push(path);
  }
  function regulations(kind, active = "") {
    const items = [...groups.values()]
      .map((files) => files[0])
      .filter((d) => d.kind === kind)
      .sort((a, b) => b.reg.localeCompare(a.reg));
    return (
      '<div class="chips">' +
      items
        .map((d) => '<a href="' + regPath(d) + '"' + (level(d) === active ? ' aria-current="page"' : "") + ">" + d.reg + "</a>")
        .join("") +
      "</div>"
    );
  }
  for (const [key, files] of groups) {
    const first = files[0],
      path = regPath(first),
      reg = first.kind + " " + first.reg;
    const title = reg + " CSE syllabus";
    const list = [];
    for (const doc of files) {
      for (const course of doc.courses) {
        const url = path + slug(course.name) + "-" + slug(doc.title) + "-p" + course.page + "/";
        const context = [doc.title, location(course)].filter(Boolean).join(" · ");
        const words = course.units
          .map((u) => u.topic)
          .filter(Boolean)
          .join(", ");
        const blurb =
          reg +
          " " +
          course.name +
          " at Narasaraopeta Engineering College. " +
          (words ? "Unit topics include " + words.slice(0, 120) + "." : "Browse unit topics and download syllabus pages.");
        const parents = [
          ["CSE syllabi", allPath],
          [reg, path]
        ];
        await write(
          url,
          course.name + " – " + reg + " CSE syllabus",
          course.name,
          blurb,
          "Open a unit at its starting page or download the source pages covering it. Units that share a printed page appear together.",
          reg + " · " + context,
          courseBody(doc, course),
          parents
        );
        list.push(
          '<a class="tile link" data-topics="' +
            escape(words) +
            '" href="' +
            url +
            '"><small>' +
            escape(context) +
            "</small><strong>" +
            escape(course.name) +
            "</strong><span>" +
            course.units.length +
            " indexed units →</span></a>"
        );
      }
    }
    const body =
      regulations(first.kind, key) +
      materialPicker(first) +
      '<h2>Browse subjects</h2><label class="search">Find a subject or topic<input id="filter" type="search" placeholder="e.g. Operating systems"></label><p id="match-count" role="status">' +
      list.length +
      ' indexed subjects</p><div class="grid">' +
      list.join("") +
      "</div><h2>Complete source documents</h2><div class=\"grid\">" +
      files.map(documentCard).join("") +
      "</div>";
    await write(
      path,
      title,
      title,
      "Browse " + reg + " CSE course syllabi at Narasaraopeta Engineering College. Search " + list.length + " indexed subjects and download unit PDFs.",
      "Choose a subject for unit-wise PDF buttons, or search by a topic in its syllabus.",
      first.kind + " · Computer Science and Engineering",
      body,
      [["CSE syllabi", allPath]]
    );
  }
  const introduction = "Choose your programme and regulation to find CSE subjects, syllabus topics and unit PDF downloads.";
  await write(
    allPath,
    "NEC CSE syllabus and unit PDFs",
    "CSE syllabus and topics",
    introduction,
    introduction,
    "Narasaraopeta Engineering College",
    ["B.Tech", "M.Tech"]
      .map((kind) => "<section><h2>" + kind + " regulations</h2>" + regulations(kind) + "</section>")
      .join("")
  );
  return paths;
}
