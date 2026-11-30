import { programs, regulationId } from "./library-options.mjs";
import { subjectName } from "./subject-names.mjs";

const LOWER_WORDS = new Set(["and", "of", "for", "in", "to", "with", "on", "the", "by", "than", "as", "at", "or", "from"]);
const ACRONYMS = new Map([
  ["ai", "AI"],
  ["ml", "ML"],
  ["iot", "IoT"],
  ["ipr", "IPR"],
  ["sql", "SQL"],
  ["uml", "UML"],
  ["ui", "UI"],
  ["gis", "GIS"],
  ["gps", "GPS"],
  ["ccna", "CCNA"],
  ["ccna-i", "CCNA-I"],
  ["cse", "CSE"],
  ["it", "IT"],
  ["ece", "ECE"],
  ["eee", "EEE"],
  ["mc", "MC"],
  ["nss", "NSS"],
  ["ncc", "NCC"],
  ["ooad", "OOAD"],
  ["oops", "OOPS"],
  ["mean", "MEAN"],
  ["tcp/ip", "TCP/IP"],
  ["3d", "3D"],
  ["c++", "C++"],
  [".net", ".NET"],
  ["os", "OS"],
  ["dbms", "DBMS"],
  ["cn", "CN"],
  ["ds", "DS"],
  ["dmgt", "DMGT"],
  ["dlco", "DLCO"],
  ["beee", "BEEE"],
  ["uhv", "UHV"],
  ["eda", "EDA"],
  ["gpu", "GPU"],
  ["mac", "MAC"],
  ["wsn", "WSN"],
  ["wsns", "WSNs"],
  ["r", "R"],
  ["c", "C"],
  ["ci/cd", "CI/CD"],
  ["git", "GIT"],
  ["hdl", "HDL"],
  ["mvc", "MVC"],
  ["nosql", "NoSQL"],
  ["rdds", "RDDs"],
  ["rdd", "RDD"],
  ["np", "NP"],
  ["avl", "AVL"],
  ["ip", "IP"],
  ["lans", "LANs"],
  ["lan", "LAN"],
  ["i", "I"],
  ["ii", "II"],
  ["iii", "III"],
  ["iv", "IV"],
  ["v", "V"],
  ["vi", "VI"]
]);

export function slugify(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function subjectCodeSlug(code) {
  return String(code).toLowerCase().replace(/&/g, "-and-").replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
}

export function courseSlug(doc, course) {
  return `${slugify(course.name)}-${slugify(doc.title)}-p${course.page}`;
}

export function formatTitle(raw) {
  if (!raw) return "";
  const text = String(raw).trim().replace(/\s+/g, " ");
  const hasLower = /[a-z]/.test(text);
  const hasUpper = /[A-Z]/.test(text);
  // Keep already mixed-case strings intact except obvious all-caps runs inside parens.
  if (hasLower && hasUpper && !/\([A-Z0-9\s-]{4,}\)/.test(text)) {
    return text;
  }
  const tokens = text.split(" ");
  return tokens
    .map((token, index) => formatToken(token, index === 0, tokens[index - 1] || ""))
    .join(" ");
}

function formatToken(token, isFirst, prevToken) {
  if (!token) return token;
  if (token === "&" || token === "–" || token === "-") return token;
  const match = token.match(/^([^A-Za-z0-9.]*)(.*?)([^A-Za-z0-9+]*)$/);
  if (!match) return token;
  const [, lead, core, trail] = match;
  if (!core) return token;

  if (core.includes("-") && !ACRONYMS.has(core.toLowerCase())) {
    const parts = core.split("-").map((part, idx) =>
      formatSingleWord(part, isFirst && idx === 0, idx > 0)
    );
    return lead + parts.join("-") + trail;
  }
  if (core.includes("/") && !ACRONYMS.has(core.toLowerCase())) {
    const parts = core.split("/").map((part, idx) =>
      formatSingleWord(part, isFirst || idx > 0, false)
    );
    return lead + parts.join("/") + trail;
  }
  const forceCap = isFirst || lead === "(" || /[:–-]$/.test(prevToken);
  return lead + formatSingleWord(core, forceCap, false) + trail;
}

function formatSingleWord(word, forceCap, afterHyphen) {
  if (!word) return word;
  const lower = word.toLowerCase();
  if (ACRONYMS.has(lower)) return ACRONYMS.get(lower);
  if (!forceCap && !afterHyphen && LOWER_WORDS.has(lower)) return lower;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function getSubjectCategory(title) {
  const t = String(title).toLowerCase();
  if (/(calculus|algebra|differential|math|probability|statistics|discrete|numerical|quantitative|optimization)/.test(t)) return "math";
  if (/(security|cryptography|cyber|forensics|hacking)/.test(t)) return "security";
  if (/(network|tcp|wireless|adhoc|sensor|emwtl|transmission|communication|signals)/.test(t)) return "network";
  if (/(database|dbms|sql|mining|warehousing|big data)/.test(t)) return "data";
  if (/(intelligence|\bai\b|machine learning|\bml\b|deep learning|neural|vision|nlp|natural language|prompt|generative|soft computing|data science|exploratory)/.test(t)) return "ai";
  if (/(cloud|devops|distributed|blockchain|block chain|micro services|web)/.test(t)) return "cloud";
  if (/(logic|organization|architecture|microprocessor|microcontroller|embedded|digital|vlsi|electronic|stld|edc|eca|circuit|hardware)/.test(t)) return "hardware";
  if (/(electrical|beee|power|grid|energy|electromagnetic|control|drives|emf|na\b)/.test(t)) return "electrical";
  if (/(physics|chemistry|chem|nano|quantum|environmental|green|pollution|water)/.test(t)) return "science";
  if (/(management|economics|mefa|entrepreneurship|marketing|financial|human resources|business|supply chain|quality|values|uhv|ethics|constitution)/.test(t)) return "management";
  if (/(graphics|design|ui|augmented|virtual|image processing|prototyping|3d)/.test(t)) return "design";
  if (/(english|verbal|communication skills|paper writing|soft skills)/.test(t)) return "english";
  if (/(programming|data structures|algorithm|java|python|compiler|software|testing|operating|automata|c\+\+|\.net|functional)/.test(t)) return "code";
  return "general";
}

export function parseFileUnits(fileName) {
  const n = String(fileName || "");
  const units = new Set();
  if (/\bunits?\s*[-:]?\s*v\b/i.test(n)) units.add(5);
  const multi = n.match(/\bunits?\s*[-:]?\s*(\d)\s*(?:&|,|and|to|-)\s*(\d)(?:\s*(?:&|,|and)\s*(\d))?/i);
  if (multi) {
    for (let i = 1; i < multi.length; i++) {
      if (multi[i]) units.add(Number(multi[i]));
    }
  }
  for (const m of n.matchAll(/\bunits?\s*[-:]?\s*(\d+)\b/gi)) {
    units.add(Number(m[1]));
  }
  return [...units].sort((a, b) => a - b);
}

export function hasStudyMaterials(degree, reg, catalog) {
  return regulationId(degree, reg) === "btech-r23" && catalog.length > 0;
}

export function getProgrammeSummaries(syllabusDocs, catalog) {
  return programs.map(([degree, regs]) => {
    const docs = syllabusDocs.filter((d) => d.kind === degree);
    const subjectCount = docs.reduce((sum, d) => sum + d.courses.length, 0);
    const hasStudy = regs.some((r) => hasStudyMaterials(degree, r, catalog));
    return {
      degree,
      regulations: regs,
      subjectCount,
      hasStudy,
      hint: hasStudy
        ? `${regs.length} regulations · Notes, question papers & CSE syllabi`
        : `${regs.length} regulations · Postgraduate CSE syllabi`
    };
  });
}

export function getRegulationSummaries(degree, syllabusDocs, catalog) {
  const entry = programs.find(([d]) => d === degree);
  if (!entry) return [];
  return entry[1].map((reg) => {
    const docs = syllabusDocs.filter((d) => d.kind === degree && d.reg === reg);
    const subjectCount = docs.reduce((sum, d) => sum + d.courses.length, 0);
    const hasStudy = hasStudyMaterials(degree, reg, catalog);
    const hints = [];
    if (hasStudy) hints.push(`${catalog.length} study PDFs`);
    if (subjectCount > 0) hints.push(`${subjectCount} syllabus subjects`);
    else if (docs.length > 0) hints.push(`${docs.length} source document`);
    return {
      degree,
      reg,
      id: regulationId(degree, reg),
      hasStudy,
      hasSyllabus: docs.length > 0,
      subjectCount,
      hint: hints.join(" · ") || "Syllabus archive"
    };
  });
}

export function getResourceTypeOptions(degree, reg, syllabusDocs, catalog) {
  const id = regulationId(degree, reg);
  const docs = syllabusDocs.filter((d) => d.kind === degree && d.reg === reg);
  const subjectCount = docs.reduce((sum, d) => sum + d.courses.length, 0);
  const studyReady = hasStudyMaterials(degree, reg, catalog);
  return [
    {
      id: "study",
      label: "Study Materials",
      hint: studyReady ? `${catalog.length} lecture notes, unit PDFs & papers` : "Coming soon · Currently available for B.Tech R23",
      enabled: studyReady,
      comingSoon: !studyReady,
      badge: studyReady ? `${catalog.length} PDFs` : "Coming soon"
    },
    {
      id: "syllabus",
      label: "Syllabus / Topics",
      hint: subjectCount > 0
        ? `${subjectCount} indexed subjects & unit-wise PDF excerpts`
        : `${docs.length} official regulation PDF available`,
      enabled: docs.length > 0,
      comingSoon: false,
      badge: subjectCount > 0 ? `${subjectCount} subjects` : "PDF available"
    },
    {
      id: "tenglish",
      label: "Tenglish Explained PDFs",
      hint: "Coming soon · Bilingual topic explanations in preparation",
      enabled: false,
      comingSoon: true,
      badge: "Coming soon",
      idPath: id
    }
  ];
}

export function getSyllabusEntries(degree, reg, syllabusDocs) {
  const docs = syllabusDocs.filter((d) => d.kind === degree && d.reg === reg);
  const regSlug = regulationId(degree, reg);
  return docs.flatMap((doc) =>
    doc.courses.map((course) => ({
      id: courseSlug(doc, course),
      rawName: course.name,
      title: formatTitle(course.name),
      year: course.year,
      yearKey: course.year ? String(course.year) : "electives",
      sem: course.sem,
      semKey: course.sem ? String(course.sem) : "general",
      page: course.page,
      units: course.units || [],
      docTitle: doc.title,
      docFile: doc.file,
      docUrl: doc.url,
      canonicalPath: `/syllabus/${regSlug}/${courseSlug(doc, course)}/`,
      category: getSubjectCategory(course.name)
    }))
  );
}

export function getSourceDocuments(degree, reg, syllabusDocs) {
  return syllabusDocs.filter((d) => d.kind === degree && d.reg === reg);
}

export function getAvailableYears({ degree, reg, resourceType, syllabusDocs, catalog }) {
  if (!degree || !reg || !resourceType) return [];
  if (resourceType === "study") {
    if (!hasStudyMaterials(degree, reg, catalog)) return [];
    const years = [...new Set(catalog.flatMap((f) => f.paths.map((p) => p[0])))].sort((a, b) => a - b);
    return years.map((y) => {
      const files = catalog.filter((f) => f.paths.some((p) => p[0] === y));
      const subjects = new Set(catalog.flatMap((f) => f.paths.filter((p) => p[0] === y).map((p) => p[3])));
      return {
        key: String(y),
        value: y,
        label: `Year ${y}`,
        hint: `${subjects.size} subjects · ${files.length} PDFs`
      };
    });
  }
  if (resourceType === "syllabus") {
    const entries = getSyllabusEntries(degree, reg, syllabusDocs);
    const numericYears = [...new Set(entries.map((e) => e.year).filter((y) => y != null))].sort((a, b) => a - b);
    if (numericYears.length === 0) return [];
    const list = numericYears.map((y) => {
      const matching = entries.filter((e) => e.year === y);
      const sems = new Set(matching.map((e) => e.semKey));
      return {
        key: String(y),
        value: y,
        label: `Year ${y}`,
        hint: `${matching.length} subjects · ${sems.size} ${sems.size === 1 ? "group" : "semesters"}`
      };
    });
    const unassigned = entries.filter((e) => e.year == null);
    if (unassigned.length > 0) {
      list.push({
        key: "electives",
        value: null,
        label: "Open Electives & General",
        hint: `${unassigned.length} subjects across semesters`
      });
    }
    return list;
  }
  return [];
}

export function getAvailableSemesters({ degree, reg, resourceType, yearKey, syllabusDocs, catalog }) {
  if (!degree || !reg || !resourceType) return [];
  if (resourceType === "study") {
    if (!yearKey) return [];
    const y = Number(yearKey);
    const sems = [...new Set(catalog.flatMap((f) => f.paths.filter((p) => p[0] === y).map((p) => p[1])))].sort((a, b) => a - b);
    return sems.map((s) => {
      const files = catalog.filter((f) => f.paths.some((p) => p[0] === y && p[1] === s));
      const branches = new Set(catalog.flatMap((f) => f.paths.filter((p) => p[0] === y && p[1] === s).map((p) => p[2])));
      return {
        key: String(s),
        value: s,
        label: `Semester ${s}`,
        hint: `${branches.size} branches · ${files.length} PDFs`
      };
    });
  }
  if (resourceType === "syllabus") {
    const years = getAvailableYears({ degree, reg, resourceType, syllabusDocs, catalog });
    const entries = getSyllabusEntries(degree, reg, syllabusDocs).filter((e) =>
      years.length > 0 ? e.yearKey === yearKey : true
    );
    const numericSems = [...new Set(entries.map((e) => e.sem).filter((s) => s != null))].sort((a, b) => a - b);
    if (numericSems.length === 0) return [];
    const list = numericSems.map((s) => {
      const matching = entries.filter((e) => e.sem === s);
      return {
        key: String(s),
        value: s,
        label: `Semester ${s}`,
        hint: `${matching.length} ${matching.length === 1 ? "subject" : "subjects"}`
      };
    });
    const general = entries.filter((e) => e.sem == null);
    if (general.length > 0) {
      list.push({
        key: "general",
        value: null,
        label: "Electives & General",
        hint: `${general.length} ${general.length === 1 ? "subject" : "subjects"}`
      });
    }
    return list;
  }
  return [];
}

export function getAvailableBranches({ degree, reg, resourceType, yearKey, semKey, catalog }) {
  if (resourceType !== "study" || !hasStudyMaterials(degree, reg, catalog) || !yearKey || !semKey) return [];
  const y = Number(yearKey);
  const s = Number(semKey);
  const branches = [...new Set(catalog.flatMap((f) => f.paths.filter((p) => p[0] === y && p[1] === s).map((p) => p[2])))].sort();
  return branches.map((b) => {
    const files = catalog.filter((f) => f.paths.some((p) => p[0] === y && p[1] === s && p[2] === b));
    const subjects = new Set(catalog.flatMap((f) => f.paths.filter((p) => p[0] === y && p[1] === s && p[2] === b).map((p) => p[3])));
    return {
      key: b,
      label: b,
      hint: `${subjects.size} ${subjects.size === 1 ? "subject" : "subjects"} · ${files.length} PDFs`
    };
  });
}

export function getAvailableSubjects({ degree, reg, resourceType, yearKey, semKey, branch, syllabusDocs, catalog }) {
  if (!degree || !reg || !resourceType) return [];
  if (resourceType === "study") {
    if (!hasStudyMaterials(degree, reg, catalog)) return [];
    const y = yearKey ? Number(yearKey) : 0;
    const s = semKey ? Number(semKey) : 0;
    const map = new Map();
    for (const file of catalog) {
      for (const path of file.paths) {
        if (y && path[0] !== y) continue;
        if (s && path[1] !== s) continue;
        if (branch && path[2] !== branch) continue;
        const code = path[3];
        if (!map.has(code)) map.set(code, { code, files: new Map(), units: new Set() });
        const bucket = map.get(code);
        bucket.files.set(file.id, { ...file, context: path });
        for (const u of parseFileUnits(file.name)) bucket.units.add(u);
      }
    }
    return [...map.values()]
      .map((entry) => {
        const title = subjectName(entry.code);
        const files = [...entry.files.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        const unitCount = entry.units.size;
        return {
          id: entry.code,
          code: entry.code,
          title,
          docTitle: `${branch || "R23"} · Study Materials`,
          unitCount,
          pdfCount: files.length,
          files,
          countLabel: unitCount > 0 ? `${unitCount} ${unitCount === 1 ? "unit" : "units"} · ${files.length} PDFs` : `${files.length} ${files.length === 1 ? "PDF" : "PDFs"}`,
          category: getSubjectCategory(title),
          canonicalPath: `/subjects/${subjectCodeSlug(entry.code)}/`
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }
  if (resourceType === "syllabus") {
    const years = getAvailableYears({ degree, reg, resourceType, syllabusDocs, catalog });
    const sems = getAvailableSemesters({ degree, reg, resourceType, yearKey, syllabusDocs, catalog });
    return getSyllabusEntries(degree, reg, syllabusDocs)
      .filter((e) => (years.length > 0 && yearKey ? e.yearKey === yearKey : true))
      .filter((e) => (sems.length > 0 && semKey ? e.semKey === semKey : true))
      .map((e) => ({
        ...e,
        countLabel: `${e.units.length} ${e.units.length === 1 ? "unit" : "units"}`,
        topicText: e.units.map((u) => u.topic).filter(Boolean).join(" ")
      }));
  }
  return [];
}

export function getAvailableUnits({ resourceType, subjectItem }) {
  if (!subjectItem) return [];
  if (resourceType === "syllabus") {
    return (subjectItem.units || []).map((u) => ({
      key: String(u.n),
      n: u.n,
      label: `Unit ${u.n}`,
      topic: formatTitle(u.topic || `Unit ${u.n} Syllabus Topics`),
      page: u.page,
      end: u.end,
      docFile: subjectItem.docFile,
      docUrl: subjectItem.docUrl,
      docTitle: subjectItem.docTitle
    }));
  }
  if (resourceType === "study") {
    const files = subjectItem.files || [];
    const unitBuckets = new Map();
    const generalFiles = [];
    for (const file of files) {
      const nums = parseFileUnits(file.name);
      if (nums.length > 0) {
        for (const n of nums) {
          if (!unitBuckets.has(n)) unitBuckets.set(n, []);
          unitBuckets.get(n).push(file);
        }
      } else {
        generalFiles.push(file);
      }
    }
    if (unitBuckets.size === 0) return [];
    const options = [...unitBuckets.entries()]
      .sort(([a], [b]) => a - b)
      .map(([n, bucketFiles]) => ({
        key: `unit-${n}`,
        n,
        label: `Unit ${n}`,
        topic: `${bucketFiles.length} ${bucketFiles.length === 1 ? "PDF" : "PDFs"} available`,
        files: bucketFiles
      }));
    if (generalFiles.length > 0) {
      options.push({
        key: "general",
        n: null,
        label: "Question Papers & Notes",
        topic: `${generalFiles.length} ${generalFiles.length === 1 ? "PDF" : "PDFs"} available`,
        files: generalFiles
      });
    }
    if (options.length > 1) {
      options.push({
        key: "all",
        n: null,
        label: "All Subject PDFs",
        topic: `${files.length} total PDFs`,
        files
      });
    }
    return options;
  }
  return [];
}

export function computeStepSequence({ degree, reg, resourceType, yearKey, semKey, branch, subject, syllabusDocs, catalog }) {
  const sequence = ["programme"];
  if (!degree) return sequence;
  sequence.push("regulation");
  if (!reg) return sequence;
  sequence.push("type");
  if (!resourceType) return sequence;

  const years = getAvailableYears({ degree, reg, resourceType, syllabusDocs, catalog });
  if (years.length > 0) {
    sequence.push("year");
    if (!yearKey) return sequence;
  }

  const sems = getAvailableSemesters({ degree, reg, resourceType, yearKey, syllabusDocs, catalog });
  if (sems.length > 0) {
    sequence.push("sem");
    if (!semKey) return sequence;
  }

  const branches = getAvailableBranches({ degree, reg, resourceType, yearKey, semKey, catalog });
  if (branches.length > 0) {
    sequence.push("branch");
    if (!branch) return sequence;
  }

  sequence.push("subject");
  if (!subject) return sequence;

  const subjects = getAvailableSubjects({ degree, reg, resourceType, yearKey, semKey, branch, syllabusDocs, catalog });
  const subjectItem = subjects.find((s) => s.id === subject);
  const units = getAvailableUnits({ resourceType, subjectItem });
  if (units.length > 0) {
    sequence.push("unit");
  }
  sequence.push("pdf");
  return sequence;
}

export function reconcileSelections(sel, syllabusDocs, catalog) {
  const next = { ...sel };
  const validProg = programs.find(([d]) => d === next.degree);
  if (!validProg) {
    return { degree: "", reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" };
  }
  if (!validProg[1].includes(next.reg)) {
    return { degree: next.degree, reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" };
  }
  const resOpts = getResourceTypeOptions(next.degree, next.reg, syllabusDocs, catalog);
  const resValid = resOpts.find((o) => o.id === next.resourceType && o.enabled);
  if (!resValid) {
    return { degree: next.degree, reg: next.reg, resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" };
  }

  const years = getAvailableYears({ ...next, syllabusDocs, catalog });
  if (years.length > 0) {
    if (!years.some((y) => y.key === next.yearKey)) {
      next.yearKey = "";
      next.semKey = "";
      next.branch = "";
      next.subject = "";
      next.unitKey = "";
      return next;
    }
  } else {
    next.yearKey = "";
  }

  const sems = getAvailableSemesters({ ...next, syllabusDocs, catalog });
  if (sems.length > 0) {
    if (!sems.some((s) => s.key === next.semKey)) {
      next.semKey = "";
      next.branch = "";
      next.subject = "";
      next.unitKey = "";
      return next;
    }
  } else {
    next.semKey = "";
  }

  const branches = getAvailableBranches({ ...next, catalog });
  if (branches.length > 0) {
    if (!branches.some((b) => b.key === next.branch)) {
      next.branch = "";
      next.subject = "";
      next.unitKey = "";
      return next;
    }
  } else {
    next.branch = "";
  }

  const subjects = getAvailableSubjects({ ...next, syllabusDocs, catalog });
  const subjectItem = subjects.find((s) => s.id === next.subject);
  if (!subjectItem) {
    next.subject = "";
    next.unitKey = "";
    return next;
  }

  const units = getAvailableUnits({ resourceType: next.resourceType, subjectItem });
  if (units.length > 0) {
    if (!units.some((u) => u.key === next.unitKey)) {
      next.unitKey = "";
    }
  } else {
    next.unitKey = "";
  }
  return next;
}

export function buildUrlForState(step, sel, syllabusDocs, catalog) {
  if (step === "saved") return "/?saved=1";
  if (step === "programme" || !sel.degree) return "/";
  if (sel.resourceType === "syllabus") {
    const regSlug = regulationId(sel.degree, sel.reg);
    if ((step === "unit" || step === "pdf") && sel.subject) {
      const unitParam = step === "pdf" && sel.unitKey ? `?unit=${encodeURIComponent(sel.unitKey)}` : "";
      return `/syllabus/${regSlug}/${sel.subject}/${unitParam}`;
    }
    if (["year", "sem", "subject"].includes(step)) {
      const q = new URLSearchParams();
      if (sel.yearKey && ["sem", "subject"].includes(step)) q.set("year", sel.yearKey);
      if (sel.semKey && step === "subject") q.set("sem", sel.semKey);
      const qs = q.toString();
      return `/syllabus/${regSlug}/${qs ? "?" + qs : ""}`;
    }
  }
  const q = new URLSearchParams();
  if (step !== "programme") q.set("step", step);
  if (sel.degree) q.set("programme", sel.degree);
  if (sel.reg) q.set("reg", sel.reg);
  if (sel.resourceType) q.set("type", sel.resourceType);
  if (sel.yearKey) q.set("year", sel.yearKey);
  if (sel.semKey) q.set("sem", sel.semKey);
  if (sel.branch) q.set("branch", sel.branch);
  if (sel.subject) q.set("subject", sel.subject);
  if (sel.unitKey) q.set("unit", sel.unitKey);
  const qs = q.toString();
  return `/${qs ? "?" + qs : ""}`;
}

export function parseInitialLocation(pathname, search, syllabusDocs, catalog) {
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search || "");

  if (params.get("saved") === "1") {
    return {
      step: "saved",
      sel: { degree: "", reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" },
      directSubjectMode: false
    };
  }

  // Handle /syllabus/... routes
  if (cleanPath === "/syllabus") {
    return {
      step: "programme",
      sel: { degree: "", reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" },
      directSubjectMode: false,
      preferredType: "syllabus"
    };
  }

  if (cleanPath.startsWith("/syllabus/")) {
    const parts = cleanPath.slice("/syllabus/".length).split("/").filter(Boolean);
    const regSlug = parts[0];
    const coursePart = parts[1];
    const matched = findRegulationBySlug(regSlug);
    if (matched) {
      const base = {
        degree: matched.degree,
        reg: matched.reg,
        resourceType: "syllabus",
        yearKey: params.get("year") || "",
        semKey: params.get("sem") || "",
        branch: "",
        subject: "",
        unitKey: ""
      };
      if (coursePart) {
        const entries = getSyllabusEntries(matched.degree, matched.reg, syllabusDocs);
        const course = entries.find((e) => e.id === coursePart);
        if (course) {
          const years = getAvailableYears({ ...base, syllabusDocs, catalog });
          const yearKey = years.length > 0 ? course.yearKey : "";
          const sems = getAvailableSemesters({ ...base, yearKey, syllabusDocs, catalog });
          const semKey = sems.length > 0 ? course.semKey : "";
          const unitParam = params.get("unit") || "";
          const hasUnit = unitParam && course.units.some((u) => String(u.n) === unitParam);
          return {
            step: hasUnit ? "pdf" : "unit",
            sel: { ...base, yearKey, semKey, subject: course.id, unitKey: hasUnit ? unitParam : "" },
            directSubjectMode: false
          };
        }
      }
      const years = getAvailableYears({ ...base, syllabusDocs, catalog });
      const sems = getAvailableSemesters({ ...base, syllabusDocs, catalog });
      let step = "year";
      if (years.length === 0) {
        step = sems.length > 0 ? "sem" : "subject";
      } else if (base.yearKey && base.semKey) {
        step = "subject";
      } else if (base.yearKey) {
        const ySems = getAvailableSemesters({ ...base, syllabusDocs, catalog });
        step = ySems.length > 0 ? "sem" : "subject";
      }
      return {
        step,
        sel: reconcileSelections(base, syllabusDocs, catalog),
        directSubjectMode: false
      };
    }
  }

  // Handle /subjects and /subjects/<slug> routes
  if (cleanPath === "/subjects") {
    return {
      step: "year",
      sel: { degree: "B.Tech", reg: "R23", resourceType: "study", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" },
      directSubjectMode: false
    };
  }

  if (cleanPath.startsWith("/subjects/")) {
    const slug = cleanPath.slice("/subjects/".length).split("/")[0];
    const codes = [...new Set(catalog.flatMap((f) => f.paths.map((p) => p[3])))];
    const code = codes.find((c) => subjectCodeSlug(c) === slug);
    if (code) {
      const sampleFile = catalog.find((f) => f.paths.some((p) => p[3] === code));
      const matchingPaths = sampleFile?.paths.filter((p) => p[3] === code) || [];
      const samplePath = matchingPaths.find((p) => p[2] === "CSE") || matchingPaths[0] || [1, 1, "CSE", code];
      const files = catalog
        .filter((f) => f.paths.some((p) => p[3] === code))
        .map((f) => ({ ...f, context: f.paths.find((p) => p[3] === code) }));
      const units = getAvailableUnits({ resourceType: "study", subjectItem: { files } });
      return {
        step: units.length > 0 ? "unit" : "pdf",
        sel: {
          degree: "B.Tech",
          reg: "R23",
          resourceType: "study",
          yearKey: String(samplePath[0]),
          semKey: String(samplePath[1]),
          branch: samplePath[2],
          subject: code,
          unitKey: ""
        },
        directSubjectMode: true
      };
    }
  }

  // Handle root "/" with query params
  const degree = params.get("programme") || "";
  const reg = params.get("reg") || "";
  const resourceType = params.get("type") || "";
  const yearKey = params.get("year") || "";
  const semKey = params.get("sem") || "";
  const branch = params.get("branch") || "";
  const subject = params.get("subject") || "";
  const unitKey = params.get("unit") || "";
  const requestedStep = params.get("step") || "";

  if (!degree) {
    return {
      step: "programme",
      sel: { degree: "", reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" },
      directSubjectMode: false
    };
  }

  const reconciled = reconcileSelections(
    { degree, reg, resourceType, yearKey, semKey, branch, subject, unitKey },
    syllabusDocs,
    catalog
  );
  const seq = computeStepSequence({ ...reconciled, syllabusDocs, catalog });
  const step = requestedStep && seq.includes(requestedStep) ? requestedStep : seq[seq.length - 1];
  return { step, sel: reconciled, directSubjectMode: false };
}

function findRegulationBySlug(slug) {
  for (const [degree, regs] of programs) {
    for (const reg of regs) {
      if (regulationId(degree, reg) === slug) return { degree, reg };
    }
  }
  return null;
}
