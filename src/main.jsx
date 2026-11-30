import { HomeGuide, ShareLibrary } from "./HomeGuide.jsx";
import { HomeHero, SubjectMarquee } from "./HomeHero.jsx";
import { SubjectOrbit } from "./SubjectOrbit.jsx";
import { HomeCta, HomeFaq } from "./HomeExtras.jsx";
import { BrandBadge, PromoPopup } from "./BrandBadge.jsx";
import { SubjectSearch } from "./SubjectSearch.jsx";
import { BRAND } from "./site-config.js";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  Atom,
  BookOpen,
  Bookmark,
  BrainCircuit,
  Briefcase,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  Grid2X2,
  Languages,
  Layers3,
  List,
  ListChecks,
  MessageSquareText,
  Network,
  PenTool,
  ArrowUp,
  Search,
  ShieldCheck,
  X,
  Zap
} from "lucide-react";
import { gsap } from "gsap";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { Observer } from "gsap/Observer";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import first from "./catalog-0.json";
import second from "./catalog-1.json";
import third from "./catalog-2.json";
import fourth from "./catalog-3.json";
import syllabusDocs from "./syllabus.json";
import { regulationId } from "./library-options.mjs";
import { subjectName } from "./subject-names.mjs";
import {
  buildUrlForState,
  computeStepSequence,
  formatTitle,
  getAvailableBranches,
  getAvailableSemesters,
  getAvailableSubjects,
  getAvailableUnits,
  getAvailableYears,
  getProgrammeSummaries,
  getRegulationSummaries,
  getResourceTypeOptions,
  getSourceDocuments,
  getSubjectCategory,
  parseInitialLocation,
  reconcileSelections,
  slugify,
  subjectCodeSlug
} from "./library-data.mjs";
import "./style.css";
import "./home-3d.css";

gsap.registerPlugin(
  ScrollTrigger,
  ScrollSmoother,
  ScrollToPlugin,
  SplitText,
  Flip,
  Observer,
  DrawSVGPlugin,
  MotionPathPlugin,
  MorphSVGPlugin
);

if (import.meta.env.DEV) window.__gsap = { gsap, ScrollTrigger };

const SITE_TITLE ="NEC Study Materials | B.Tech Notes, CSE Syllabus & Unit PDFs";

const catalog = [...first, ...second, ...third, ...fourth].sort((a, b) =>
  a.name.localeCompare(b.name, undefined, { numeric: true })
);
const logo = import.meta.env.BASE_URL + "nec-logo.png";
const campus = import.meta.env.BASE_URL + "campus.jpg";
const pageSize = 12;
const yearCounts = Object.fromEntries(
  [1, 2, 3, 4].map((y) => [y, catalog.filter((file) => file.paths.some((path) => path[0] === y)).length])
);
const catalogStats = [
  [catalog.length, "PDFs in the catalog"],
  [new Set(catalog.flatMap((file) => file.paths.map((path) => path[2]))).size, "Branches with materials"],
  [Object.values(yearCounts).filter(Boolean).length, "Years with materials"]
];

// Subject index used by the hero search, marquee, orbit and footer
const subjectIndex = (() => {
  const map = new Map();
  for (const file of catalog) {
    for (const p of file.paths) {
      const code = p[3];
      if (!code || code.includes("/")) continue;
      if (!map.has(code)) map.set(code, { files: new Set(), years: new Set() });
      map.get(code).files.add(file.id);
      map.get(code).years.add(p[0]);
    }
  }
  const seenNames = new Set();
  return [...map.entries()]
    .map(([code, v]) => ({
      code,
      name: subjectName(code),
      count: v.files.size,
      years: [...v.years].sort(),
      slug: subjectCodeSlug(code)
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .filter((s) => (seenNames.has(s.name) ? false : seenNames.add(s.name)));
})();
const yearChips = [1, 2, 3, 4].filter((y) => yearCounts[y]).map((y) => ({ year: y, count: yearCounts[y] }));
const syllabusRegs = (() => {
  const map = new Map();
  for (const doc of syllabusDocs) {
    if (!doc.courses?.length) continue;
    const key = doc.kind + " " + doc.reg;
    const prev = map.get(key) || { degree: doc.kind, reg: doc.reg, courses: 0 };
    prev.courses += doc.courses.length;
    map.set(key, prev);
  }
  return [...map.values()].sort((a, b) => a.degree.localeCompare(b.degree) || b.reg.localeCompare(a.reg));
})();
const EMPTY_SEL = { degree: "", reg: "", resourceType: "", yearKey: "", semKey: "", branch: "", subject: "", unitKey: "" };

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const showSize = (n) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(1) + " MB");

const CATEGORY_ICONS = {
  math: Calculator,
  code: Code2,
  data: Database,
  network: Network,
  security: ShieldCheck,
  ai: BrainCircuit,
  hardware: Cpu,
  cloud: Cloud,
  science: Atom,
  electrical: Zap,
  management: Briefcase,
  design: PenTool,
  english: MessageSquareText,
  general: BookOpen
};

const RESOURCE_ICONS = {
  study: FileText,
  syllabus: ListChecks,
  tenglish: Languages
};

const STEP_LABELS = {
  programme: "Homepage",
  regulation: "Regulation",
  type: "Resource Type",
  year: "Year",
  sem: "Semester",
  branch: "Branch",
  subject: "Subject",
  unit: "Unit",
  pdf: "PDFs",
  saved: "Saved"
};

let pdfLibPromise = null;
const pdfSourceCache = new Map();

function loadPdfLib() {
  return (pdfLibPromise ||= new Promise((resolve, reject) => {
    if (window.PDFLib?.PDFDocument) {
      resolve(window.PDFLib.PDFDocument);
      return;
    }
    const script = document.createElement("script");
    script.src = "/pdf-lib.min.js";
    script.onload = () => resolve(window.PDFLib.PDFDocument);
    script.onerror = () => {
      pdfLibPromise = null;
      reject(Error("PDF library unavailable"));
    };
    document.head.append(script);
  }));
}

async function downloadUnitPdfExcerpt({ file, start, end, filename, onStatus }) {
  onStatus("Preparing the selected syllabus pages…");
  try {
    const PDFDocument = await loadPdfLib();
    if (!pdfSourceCache.has(file)) {
      pdfSourceCache.set(
        file,
        fetch(file)
          .then(async (r) => {
            if (!r.ok) throw Error("Source unavailable");
            return PDFDocument.load(await r.arrayBuffer());
          })
          .catch((err) => {
            pdfSourceCache.delete(file);
            throw err;
          })
      );
    }
    const source = await pdfSourceCache.get(file);
    const excerpt = await PDFDocument.create();
    const pages = Array.from({ length: Number(end) - Number(start) + 1 }, (_, i) => Number(start) - 1 + i);
    for (const page of await excerpt.copyPages(source, pages)) {
      excerpt.addPage(page);
    }
    excerpt.setTitle(filename);
    const url = URL.createObjectURL(new Blob([await excerpt.save()], { type: "application/pdf" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filename}.pdf`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    onStatus("Your unit PDF is ready.");
  } catch {
    onStatus("Couldn’t prepare this excerpt. Use View PDF to open the source page, or download the full syllabus.");
  }
}

function makeInitialNavState() {
  const initial = parseInitialLocation(window.location.pathname, window.location.search, syllabusDocs, catalog);
  return {
    step: initial.step,
    sel: initial.sel,
    subjectQuery: "",
    pdfQuery: "",
    subjectTrack: "all",
    subjectLayout: "grid",
    pdfLayout: "grid",
    pdfPage: 1,
    directSubjectMode: Boolean(initial.directSubjectMode),
    preferredType: initial.preferredType || "",
    returnSnapshot: null
  };
}

function getLogicalParentStep(state) {
  if (state.step === "saved") {
    return state.returnSnapshot?.step || "programme";
  }
  const seq = computeStepSequence({ ...state.sel, syllabusDocs, catalog });
  const idx = seq.indexOf(state.step);
  if (idx > 0) return seq[idx - 1];
  return "programme";
}

function App() {
  const prefersReducedMotion = useReducedMotion();
  const [navState, setNavState] = useState(makeInitialNavState);
  const [saved, setSaved] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem("nec-leap-saved") || "[]"));
    } catch {
      return new Set();
    }
  });
  const [preview, setPreview] = useState(null);
  const [excerptBusy, setExcerptBusy] = useState(false);
  const [excerptStatus, setExcerptStatus] = useState("");
  const [showTop, setShowTop] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const headerSearchRef = useRef(null);
  const mobileSearchRef = useRef(null);

  // Reveal the app once React has committed (index.html shows a loader and hides the crawler fallback until then).
  useEffect(() => {
    document.documentElement.classList.add("app-ready");
  }, []);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const root = useRef(null);
  const searchInput = useRef(null);
  const cardsRef = useRef(null);
  const flipState = useRef(null);
  const dialog = useRef(null);
  const smoother = useRef(null);
  const navRef = useRef(navState);
  navRef.current = navState;

  const {
    step,
    sel,
    subjectQuery,
    pdfQuery,
    subjectTrack,
    subjectLayout,
    pdfLayout,
    pdfPage,
    directSubjectMode,
    preferredType
  } = navState;

  const showHomeExtras = step === "programme";

  const getScrollTop = () => (smoother.current ? smoother.current.scrollTop() : window.scrollY);
  const setScrollTop = (y) => {
    if (smoother.current) smoother.current.scrollTop(y, false);
    else window.scrollTo(0, y);
  };

  function go(target) {
    const el = document.querySelector(target);
    if (!el) return;
    if (reduceMotion()) el.scrollIntoView();
    else if (target === "#top") {
      if (smoother.current) smoother.current.scrollTo(0, true);
      else gsap.to(window, { duration: 0.65, scrollTo: 0, ease: "power2.out" });
    } else if (smoother.current) {
      smoother.current.scrollTo(el, true, "top 88px");
    } else {
      gsap.to(window, { duration: 0.65, scrollTo: { y: el, offsetY: 88 }, ease: "power2.out" });
    }
  }

  function syncCurrentHistory(nextNav) {
    const current = window.history.state;
    const base = current?.app === "nec" ? current : { app: "nec", depth: 0, prevStep: null, scrollY: 0 };
    window.history.replaceState({ ...base, nav: nextNav, scrollY: getScrollTop() }, "");
  }

  function pushNav(nextNav, { scrollToLibrary = false } = {}) {
    const current = window.history.state;
    const currentDepth = current?.app === "nec" ? current.depth : 0;
    const prevNav = navRef.current;
    window.history.replaceState(
      {
        app: "nec",
        depth: currentDepth,
        prevStep: current?.prevStep ?? null,
        nav: prevNav,
        scrollY: getScrollTop()
      },
      ""
    );
    const nextUrl = buildUrlForState(nextNav.step, nextNav.sel, syllabusDocs, catalog);
    window.history.pushState(
      {
        app: "nec",
        depth: currentDepth + 1,
        prevStep: prevNav.step,
        nav: nextNav,
        scrollY: 0
      },
      "",
      nextUrl
    );
    setExcerptStatus("");
    setNavState(nextNav);
    if (scrollToLibrary) {
      requestAnimationFrame(() => go("#library"));
    } else {
      requestAnimationFrame(() => {
        const libEl = document.getElementById("library");
        if (libEl) {
          const rect = libEl.getBoundingClientRect();
          if (rect.top < -80 || rect.top > window.innerHeight * 0.65) {
            go("#library");
          }
        }
      });
    }
  }

  function updateNavInPlace(updater) {
    setNavState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      syncCurrentHistory(next);
      return next;
    });
  }

  function handleBack() {
    setExcerptStatus("");
    if (step === "saved") {
      const target = navState.returnSnapshot;
      const h = window.history.state;
      if (h?.app === "nec" && h.depth > 0 && target && h.prevStep === target.step) {
        window.history.back();
        return;
      }
      if (target) {
        pushNav(target);
      } else {
        pushNav({ ...navState, step: "programme", returnSnapshot: null });
      }
      return;
    }

    const parentStep = getLogicalParentStep(navState);
    const h = window.history.state;
    if (h?.app === "nec" && h.depth > 0 && h.prevStep === parentStep) {
      window.history.back();
      return;
    }

    const nextDirectMode = parentStep === "unit" ? directSubjectMode : false;
    pushNav({
      ...navState,
      step: parentStep,
      directSubjectMode: nextDirectMode
    });
  }

  // Initialize history & handle browser Back/Forward
  useEffect(() => {
    if (window.history.state?.app !== "nec") {
      window.history.replaceState(
        {
          app: "nec",
          depth: 0,
          prevStep: null,
          nav: navRef.current,
          scrollY: 0
        },
        "",
        window.location.pathname + window.location.search
      );
    }
    function onPopState(event) {
      if (event.state?.app === "nec" && event.state.nav) {
        setExcerptStatus("");
        setNavState(event.state.nav);
        const targetY = Number(event.state.scrollY) || 0;
        requestAnimationFrame(() => setScrollTop(targetY));
      } else {
        const parsed = makeInitialNavState();
        setExcerptStatus("");
        setNavState(parsed);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Derived dataset options
  const programmeOptions = useMemo(() => getProgrammeSummaries(syllabusDocs, catalog), []);
  const regulationOptions = useMemo(
    () => (sel.degree ? getRegulationSummaries(sel.degree, syllabusDocs, catalog) : []),
    [sel.degree]
  );
  const resourceTypeOptions = useMemo(
    () => (sel.degree && sel.reg ? getResourceTypeOptions(sel.degree, sel.reg, syllabusDocs, catalog) : []),
    [sel.degree, sel.reg]
  );
  const yearOptions = useMemo(
    () => getAvailableYears({ ...sel, syllabusDocs, catalog }),
    [sel.degree, sel.reg, sel.resourceType]
  );
  const semOptions = useMemo(
    () => getAvailableSemesters({ ...sel, syllabusDocs, catalog }),
    [sel.degree, sel.reg, sel.resourceType, sel.yearKey]
  );
  const branchOptions = useMemo(
    () => getAvailableBranches({ ...sel, catalog }),
    [sel.degree, sel.reg, sel.resourceType, sel.yearKey, sel.semKey]
  );
  const allSubjects = useMemo(() => {
    if (directSubjectMode && sel.resourceType === "study" && sel.subject) {
      const files = catalog
        .filter((f) => f.paths.some((p) => p[3] === sel.subject))
        .map((f) => ({ ...f, context: f.paths.find((p) => p[3] === sel.subject) }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const title = subjectName(sel.subject);
      return [
        {
          id: sel.subject,
          code: sel.subject,
          title,
          docTitle: "R23 · Study Materials",
          pdfCount: files.length,
          files,
          countLabel: `${files.length} ${files.length === 1 ? "PDF" : "PDFs"}`,
          category: getSubjectCategory(title),
          canonicalPath: `/subjects/${subjectCodeSlug(sel.subject)}/`
        }
      ];
    }
    return getAvailableSubjects({ ...sel, syllabusDocs, catalog });
  }, [sel.degree, sel.reg, sel.resourceType, sel.yearKey, sel.semKey, sel.branch, sel.subject, directSubjectMode]);

  const subjectTracks = useMemo(() => {
    if (sel.resourceType !== "syllabus") return [];
    const counts = new Map();
    for (const s of allSubjects) {
      counts.set(s.docTitle, (counts.get(s.docTitle) || 0) + 1);
    }
    if (counts.size <= 1) return [];
    return [["all", `All (${allSubjects.length})`], ...[...counts.entries()].map(([t, c]) => [t, `${t} (${c})`])];
  }, [allSubjects, sel.resourceType]);

  const filteredSubjects = useMemo(() => {
    const terms = subjectQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return allSubjects.filter((item) => {
      if (subjectTracks.length > 0 && subjectTrack !== "all" && item.docTitle !== subjectTrack) return false;
      if (terms.length === 0) return true;
      const hay = `${item.title} ${item.code || ""} ${item.docTitle || ""} ${item.topicText || ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [allSubjects, subjectQuery, subjectTrack, subjectTracks.length]);

  const selectedSubjectItem = useMemo(
    () => allSubjects.find((s) => s.id === sel.subject) || null,
    [allSubjects, sel.subject]
  );

  const unitOptions = useMemo(
    () => getAvailableUnits({ resourceType: sel.resourceType, subjectItem: selectedSubjectItem }),
    [sel.resourceType, selectedSubjectItem]
  );

  const selectedUnitItem = useMemo(
    () => unitOptions.find((u) => u.key === sel.unitKey) || null,
    [unitOptions, sel.unitKey]
  );

  const sourceDocs = useMemo(
    () => (sel.degree && sel.reg && sel.resourceType === "syllabus" ? getSourceDocuments(sel.degree, sel.reg, syllabusDocs) : []),
    [sel.degree, sel.reg, sel.resourceType]
  );

  // Study Materials / Saved PDF list
  const pdfResult = useMemo(() => {
    let baseFiles = [];
    if (step === "saved") {
      baseFiles = catalog
        .filter((f) => saved.has(f.id))
        .map((f) => ({ ...f, context: f.paths[0] }));
    } else if (sel.resourceType === "study" && selectedSubjectItem) {
      if (selectedUnitItem) {
        baseFiles = selectedUnitItem.files || [];
      } else {
        baseFiles = selectedSubjectItem.files || [];
      }
    }
    const terms = pdfQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return baseFiles;
    return baseFiles.filter((f) => {
      const ctx = f.context || [0, 0, "", ""];
      const text = `${f.name} Year ${ctx[0]} Sem ${ctx[1]} ${ctx[2]} ${subjectName(ctx[3])}`.toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [step, saved, sel.resourceType, selectedSubjectItem, selectedUnitItem, pdfQuery]);

  const totalPdfPages = Math.max(1, Math.ceil(pdfResult.length / pageSize));
  const currentPdfPage = Math.min(pdfPage, totalPdfPages);
  const visiblePdfs = pdfResult.slice((currentPdfPage - 1) * pageSize, currentPdfPage * pageSize);

  // Selection handlers (preserve valid children, clear invalid children)
  function chooseProgramme(degree) {
    const changed = sel.degree !== degree;
    const candidate = changed
      ? reconcileSelections({ ...sel, degree, reg: sel.reg, resourceType: sel.resourceType || preferredType }, syllabusDocs, catalog)
      : sel;
    const nextSel = { ...candidate, degree };
    if (changed && !nextSel.resourceType && preferredType) {
      nextSel.resourceType = preferredType;
    }
    pushNav({
      ...navState,
      step: "regulation",
      sel: nextSel,
      directSubjectMode: false
    });
  }

  function chooseRegulation(reg) {
    const changed = sel.reg !== reg;
    const base = {
      ...sel,
      reg,
      resourceType: sel.resourceType || preferredType
    };
    const nextSel = changed ? reconcileSelections(base, syllabusDocs, catalog) : base;
    if (!nextSel.resourceType && preferredType) {
      const opts = getResourceTypeOptions(nextSel.degree, nextSel.reg, syllabusDocs, catalog);
      if (opts.some((o) => o.id === preferredType && o.enabled)) {
        nextSel.resourceType = preferredType;
      }
    }
    // When the visitor came for a specific resource type (e.g. "CSE syllabus"), skip the type step.
    let nextStep = "type";
    if (preferredType && nextSel.resourceType === preferredType) {
      const seq = computeStepSequence({ ...nextSel, syllabusDocs, catalog });
      const typeIdx = seq.indexOf("type");
      if (typeIdx >= 0 && seq[typeIdx + 1]) nextStep = seq[typeIdx + 1];
    }
    pushNav({
      ...navState,
      step: nextStep,
      sel: nextSel,
      directSubjectMode: false
    });
  }

  function chooseResourceType(typeId) {
    const changed = sel.resourceType !== typeId;
    const nextSel = changed
      ? reconcileSelections({ ...sel, resourceType: typeId }, syllabusDocs, catalog)
      : { ...sel, resourceType: typeId };
    const years = getAvailableYears({ ...nextSel, syllabusDocs, catalog });
    const sems = getAvailableSemesters({ ...nextSel, syllabusDocs, catalog });
    let nextStep = "subject";
    if (years.length > 0) nextStep = "year";
    else if (sems.length > 0) nextStep = "sem";
    pushNav({
      ...navState,
      step: nextStep,
      sel: nextSel,
      subjectQuery: changed ? "" : subjectQuery,
      pdfQuery: changed ? "" : pdfQuery,
      subjectTrack: "all",
      directSubjectMode: false
    });
  }

  function chooseYear(yearKey) {
    const changed = sel.yearKey !== yearKey;
    const nextSel = changed
      ? reconcileSelections({ ...sel, yearKey }, syllabusDocs, catalog)
      : { ...sel, yearKey };
    const sems = getAvailableSemesters({ ...nextSel, syllabusDocs, catalog });
    const branches = getAvailableBranches({ ...nextSel, catalog });
    let nextStep = "subject";
    if (sems.length > 0) nextStep = "sem";
    else if (branches.length > 0) nextStep = "branch";
    pushNav({
      ...navState,
      step: nextStep,
      sel: nextSel,
      subjectQuery: changed ? "" : subjectQuery,
      pdfQuery: changed ? "" : pdfQuery,
      subjectTrack: "all",
      pdfPage: 1,
      directSubjectMode: false
    });
  }

  function chooseSemester(semKey) {
    const changed = sel.semKey !== semKey;
    const nextSel = changed
      ? reconcileSelections({ ...sel, semKey }, syllabusDocs, catalog)
      : { ...sel, semKey };
    const branches = getAvailableBranches({ ...nextSel, catalog });
    const nextStep = branches.length > 0 ? "branch" : "subject";
    pushNav({
      ...navState,
      step: nextStep,
      sel: nextSel,
      subjectQuery: changed ? "" : subjectQuery,
      pdfQuery: changed ? "" : pdfQuery,
      subjectTrack: "all",
      pdfPage: 1,
      directSubjectMode: false
    });
  }

  function chooseBranch(branch) {
    const changed = sel.branch !== branch;
    const nextSel = changed
      ? reconcileSelections({ ...sel, branch }, syllabusDocs, catalog)
      : { ...sel, branch };
    pushNav({
      ...navState,
      step: "subject",
      sel: nextSel,
      subjectQuery: changed ? "" : subjectQuery,
      pdfQuery: changed ? "" : pdfQuery,
      pdfPage: 1,
      directSubjectMode: false
    });
  }

  function chooseSubject(subjectId) {
    const changed = sel.subject !== subjectId;
    const subjectItem = allSubjects.find((s) => s.id === subjectId);
    const units = getAvailableUnits({ resourceType: sel.resourceType, subjectItem });
    const nextSel = {
      ...sel,
      subject: subjectId,
      unitKey: changed ? "" : sel.unitKey
    };
    pushNav({
      ...navState,
      step: units.length > 0 ? "unit" : "pdf",
      sel: nextSel,
      pdfQuery: changed ? "" : pdfQuery,
      pdfPage: 1,
      directSubjectMode: false
    });
  }

  function chooseUnit(unitKey) {
    const changed = sel.unitKey !== unitKey;
    pushNav({
      ...navState,
      step: "pdf",
      sel: { ...sel, unitKey },
      pdfQuery: changed ? "" : pdfQuery,
      pdfPage: 1
    });
  }

  function openSaved() {
    if (step === "saved") {
      go("#library");
      return;
    }
    pushNav(
      {
        ...navState,
        step: "saved",
        pdfPage: 1,
        returnSnapshot: { ...navState }
      },
      { scrollToLibrary: true }
    );
  }

  function openDirectSubject(code) {
    const sampleFile = catalog.find((f) => f.paths.some((p) => p[3] === code));
    const matchingPaths = sampleFile?.paths.filter((p) => p[3] === code) || [];
    const samplePath = matchingPaths.find((p) => p[2] === "CSE") || matchingPaths[0] || [1, 1, "CSE", code];
    const files = catalog
      .filter((f) => f.paths.some((p) => p[3] === code))
      .map((f) => ({ ...f, context: f.paths.find((p) => p[3] === code) }));
    const units = getAvailableUnits({ resourceType: "study", subjectItem: { files } });
    pushNav(
      {
        ...navState,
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
        directSubjectMode: true,
        pdfQuery: "",
        pdfPage: 1,
        preferredType: "",
        returnSnapshot: null
      },
      { scrollToLibrary: true }
    );
  }

  function openDirectRoute(targetStep, targetSel = {}) {
    const baseSel = {
      degree: "",
      reg: "",
      resourceType: "",
      yearKey: "",
      semKey: "",
      branch: "",
      subject: "",
      unitKey: "",
      ...targetSel
    };
    pushNav(
      {
        ...navState,
        step: targetStep,
        sel: baseSel,
        directSubjectMode: false,
        subjectQuery: "",
        pdfQuery: "",
        pdfPage: 1,
        preferredType: "",
        returnSnapshot: null
      },
      { scrollToLibrary: true }
    );
  }

  // Jump straight to the deepest valid step for a partial selection (used by quick-flow buttons)
  function openFlow(partial) {
    const nextSel = reconcileSelections({ ...EMPTY_SEL, ...partial }, syllabusDocs, catalog);
    const seq = computeStepSequence({ ...nextSel, syllabusDocs, catalog });
    pushNav(
      {
        ...navState,
        step: seq[seq.length - 1],
        sel: nextSel,
        directSubjectMode: false,
        subjectQuery: "",
        pdfQuery: "",
        subjectTrack: "all",
        pdfPage: 1,
        preferredType: "",
        returnSnapshot: null
      },
      { scrollToLibrary: true }
    );
  }

  function openStudyNotes() {
    openFlow({ degree: "B.Tech", reg: "R23", resourceType: "study" });
  }

  function openSyllabus() {
    pushNav(
      {
        ...navState,
        step: "regulation",
        sel: { ...EMPTY_SEL, degree: "B.Tech" },
        directSubjectMode: false,
        subjectQuery: "",
        pdfQuery: "",
        pdfPage: 1,
        preferredType: "syllabus",
        returnSnapshot: null
      },
      { scrollToLibrary: true }
    );
  }

  function scrollToY(y) {
    if (smoother.current) smoother.current.scrollTo(y, true);
    else if (reduceMotion()) window.scrollTo(0, y);
    else gsap.to(window, { duration: 0.6, scrollTo: y, ease: "power2.inOut" });
  }

  // Focus the search in the top bar (desktop) or open the drop-down search bar (mobile).
  function openHeaderSearch() {
    const input = headerSearchRef.current;
    if (input && input.offsetParent !== null) {
      input.focus({ preventScroll: true });
      return true;
    }
    setMobileSearch(true);
    setTimeout(() => mobileSearchRef.current?.focus({ preventScroll: true }), 40);
    return true;
  }

  function goHomeSection(selector) {
    if (step !== "programme") {
      openDirectRoute("programme", {});
      setTimeout(() => go(selector), 350);
    } else {
      go(selector);
    }
  }

  function save(id) {
    setSaved((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("nec-leap-saved", JSON.stringify([...next]));
      } catch {}
      return next;
    });
  }

  function changePdfLayout(next) {
    if (next === pdfLayout) return;
    if (!reduceMotion() && cardsRef.current) {
      flipState.current = Flip.getState(cardsRef.current.querySelectorAll(".pdf-card"));
    }
    updateNavInPlace({ pdfLayout: next });
  }

  useLayoutEffect(() => {
    if (!flipState.current) return;
    const anim = Flip.from(flipState.current, { duration: 0.34, ease: "power2.inOut", absolute: true, scale: true });
    flipState.current = null;
    return () => anim.kill();
  }, [pdfLayout]);

  // Core GSAP setup (header progress bar, hero title, smoother)
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add(
      { motion: "(prefers-reduced-motion: no-preference)", desktop: "(min-width: 900px)" },
      ({ conditions }) => {
        if (!conditions.motion) return;
        if (conditions.desktop) {
          smoother.current = ScrollSmoother.create({
            wrapper: ".smooth-wrap",
            content: ".smooth-content",
            smooth: 0.8
          });
        }
        let heading = null;
        const titleEl = root.current?.querySelector("h1#library-title");
        if (titleEl) {
          heading = SplitText.create(titleEl, { type: "words", wordsClass: "hero-word" });
          gsap.from(heading.words, { yPercent: 36, opacity: 0, stagger: 0.06, duration: 0.65, ease: "power3.out" });
        }
        gsap.to(".reading-progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
        return () => {
          heading?.revert();
          smoother.current?.kill();
          smoother.current = null;
        };
      },
      root
    );
    return () => media.revert();
  }, []);

  // Home overview animations when homepage sections are present
  useLayoutEffect(() => {
    if (!showHomeExtras) return;
    const media = gsap.matchMedia();
    media.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const plate = root.current?.querySelector(".campus-plate");
        const stats = root.current?.querySelector(".catalog-stats");
        const storyEl = root.current?.querySelector(".catalog-story");
        if (plate) {
          // 3D "tilt up" reveal while scrolling
          gsap.fromTo(
            plate,
            { rotateX: 32, rotateY: -14, scale: 0.84, transformPerspective: 1100, transformOrigin: "50% 100%" },
            {
              rotateX: 0,
              rotateY: 0,
              scale: 1,
              ease: "none",
              scrollTrigger: { trigger: plate, start: "top bottom", end: "center 55%", scrub: true }
            }
          );
          const img = plate.querySelector("img");
          if (img) {
            gsap.fromTo(
              img,
              { scale: 1.25, yPercent: -6 },
              { scale: 1.02, yPercent: 6, ease: "none", scrollTrigger: { trigger: plate, start: "top bottom", end: "bottom top", scrub: true } }
            );
          }
        }
        if (stats) {
          gsap.from(".catalog-stat", {
            opacity: 0,
            y: 40,
            rotateX: -60,
            transformOrigin: "50% 0%",
            duration: 0.8,
            stagger: 0.09,
            ease: "power3.out",
            scrollTrigger: { trigger: stats, start: "top 88%", once: true }
          });
        }
        for (const counter of root.current?.querySelectorAll("[data-count]") || []) {
          gsap.from(counter, {
            textContent: 0,
            snap: { textContent: 1 },
            duration: 1.15,
            ease: "power2.out",
            scrollTrigger: { trigger: counter, start: "top 91%", once: true }
          });
        }
        let story = null;
        if (storyEl) {
          story = SplitText.create(storyEl, { type: "words", wordsClass: "story-word" });
          gsap.from(story.words, {
            color: "#737779",
            stagger: 0.075,
            ease: "none",
            scrollTrigger: { trigger: storyEl, start: "top 91%", end: "bottom 60%", scrub: true }
          });
        }
        if (root.current?.querySelector(".orbit-path")) {
          gsap.from(".orbit-path", { drawSVG: 0, duration: 1.5, ease: "power2.out" });
          gsap.to(".orbit-point", {
            motionPath: { path: ".orbit-path", align: ".orbit-path", alignOrigin: [0.5, 0.5] },
            duration: 4,
            ease: "sine.inOut",
            repeat: 1,
            yoyo: true
          });
          gsap.to(".orbit-star", {
            morphSVG: "M40 28 C44 37 48 42 58 46 C48 50 44 55 40 64 C36 55 32 50 22 46 C32 42 36 37 40 28 Z",
            duration: 1.4,
            repeat: 3,
            yoyo: true,
            ease: "sine.inOut"
          });
        }
        // Section headings: words rise out of a 3D tilt as they scroll into view
        const headings = [];
        for (const h of root.current?.querySelectorAll(".orbit-head h2, .guide-title h2, .faq-intro h2, .cta h2, .feature-stack h2") || []) {
          const split = SplitText.create(h, { type: "words", wordsClass: "reveal-word" });
          headings.push(split);
          gsap.from(split.words, {
            yPercent: 90,
            rotateX: -60,
            opacity: 0,
            transformPerspective: 600,
            transformOrigin: "50% 100%",
            stagger: 0.06,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: h, start: "top 85%", once: true }
          });
        }
        // Blocks: lift + tilt in on scroll
        for (const el of root.current?.querySelectorAll(
          ".library-heading, .guided, .orbit-panel, .catalog-overview > .section-label, .guide-meter, .faq-intro p, .marquee"
        ) || []) {
          gsap.from(el, {
            y: 46,
            rotateX: -14,
            opacity: 0,
            transformPerspective: 1000,
            transformOrigin: "50% 0%",
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true }
          });
        }
        return () => {
          story?.revert();
          headings.forEach((s) => s.revert());
        };
      },
      root
    );
    return () => media.revert();
  }, [showHomeExtras]);

  // Keyboard shortcut Ctrl/Cmd + K
  useEffect(() => {
    function shortcut(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openHeaderSearch();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [step, pdfResult.length, currentPdfPage, pdfLayout, subjectLayout, filteredSubjects.length]);

  useEffect(() => {
    if (preview && !dialog.current?.open) dialog.current?.showModal();
  }, [preview]);

  const contextTrail = useMemo(() => {
    if (step === "saved") return ["Saved Materials"];
    const parts = [];
    if (sel.degree && step !== "programme") parts.push(sel.degree);
    if (sel.reg && !["programme", "regulation"].includes(step)) parts.push(sel.reg);
    if (sel.resourceType && !["programme", "regulation", "type"].includes(step)) {
      const opt = resourceTypeOptions.find((o) => o.id === sel.resourceType);
      if (opt) parts.push(opt.label);
    }
    if (sel.yearKey && !["programme", "regulation", "type", "year"].includes(step)) {
      parts.push(sel.yearKey === "electives" ? "Open Electives" : `Year ${sel.yearKey}`);
    }
    if (sel.semKey && !["programme", "regulation", "type", "year", "sem"].includes(step)) {
      parts.push(sel.semKey === "general" ? "Electives" : `Sem ${sel.semKey}`);
    }
    if (sel.branch && !["programme", "regulation", "type", "year", "sem", "branch"].includes(step)) {
      parts.push(sel.branch);
    }
    if (selectedSubjectItem && ["unit", "pdf"].includes(step)) {
      parts.push(selectedSubjectItem.title);
    }
    if (selectedUnitItem && step === "pdf") {
      parts.push(selectedUnitItem.label);
    }
    return parts;
  }, [step, sel, resourceTypeOptions, selectedSubjectItem, selectedUnitItem]);

  const parentStepLabel = STEP_LABELS[getLogicalParentStep(navState)] || "Back";

  const stepMeta = {
    programme: {
      heading: "Select your programme",
      sub: "Start by choosing your academic programme to explore study notes and CSE syllabi."
    },
    regulation: {
      heading: `Select ${sel.degree} regulation`,
      sub: "Choose your curriculum regulation to view available study materials and syllabi."
    },
    type: {
      heading: "Select resource type",
      sub: `Choose what you would like to browse for ${sel.degree} ${sel.reg}.`
    },
    year: {
      heading: "Select academic year",
      sub: "Choose an academic year to filter matching semesters and subjects."
    },
    sem: {
      heading: "Select semester",
      sub: "Choose your semester to view available branches and subjects."
    },
    branch: {
      heading: "Select your branch",
      sub: "Only subjects and PDFs matching your selected branch are shown."
    },
    subject: {
      heading: "Select a subject",
      sub:
        sel.resourceType === "syllabus"
          ? "Pick a subject to inspect its units, topics, and printable PDF excerpts."
          : "Pick a subject to browse its unit notes and question papers."
    },
    unit: {
      heading: selectedSubjectItem?.title || "Select a unit",
      sub:
        sel.resourceType === "syllabus"
          ? "Select a unit to view its syllabus topics and unit-specific PDF actions."
          : "Select a unit or complete collection to open its study PDFs."
    },
    pdf: {
      heading:
        sel.resourceType === "syllabus"
          ? `${selectedSubjectItem?.title || "Syllabus"} · ${selectedUnitItem?.label || ""}`
          : `${selectedSubjectItem?.title || "Study Materials"}${selectedUnitItem ? ` · ${selectedUnitItem.label}` : ""}`,
      sub:
        sel.resourceType === "syllabus"
          ? "View the source syllabus page or download a unit-only PDF excerpt."
          : "Preview in-page or download any PDF to your device."
    },
    saved: {
      heading: "Saved materials",
      sub: "Your bookmarked study PDFs stored locally on this device."
    }
  }[step];

  // Keep the browser tab title in sync with the current step (better UX + shareable titles)
  // Titles mirror the pre-rendered pages from scripts/ so search engines see the same title after JS runs.
  useEffect(() => {
    let title = `${stepMeta.heading} | NEC Study Materials`;
    if (step === "programme") title = SITE_TITLE;
    else if (step === "saved") title = "Saved materials | NEC Study Materials";
    else if (selectedSubjectItem && (step === "unit" || step === "pdf")) {
      const unit = step === "pdf" && selectedUnitItem?.n ? ` Unit ${selectedUnitItem.n}` : "";
      title =
        sel.resourceType === "syllabus"
          ? `${selectedSubjectItem.title}${unit} – ${sel.degree} ${sel.reg} CSE syllabus | NEC Study Materials`
          : `${selectedSubjectItem.title}${unit} notes & PDFs (R23) | NEC Study Materials`;
    } else if (sel.resourceType === "syllabus" && sel.reg) {
      title = `${sel.degree} ${sel.reg} CSE syllabus | NEC Study Materials`;
    } else if (sel.resourceType === "study") {
      title = "R23 B.Tech notes & PDFs by year | NEC Study Materials";
    }
    document.title = title;
  }, [step, stepMeta.heading, sel, selectedSubjectItem, selectedUnitItem]);

  const cardMotion = (i) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.22, delay: Math.min(i * 0.02, 0.16), ease: [0.22, 1, 0.36, 1] }
        };

  return (
    <div ref={root}>
      <a className="skip" href="#library">
        Skip to library
      </a>
      <header className="site-header">
        <div className="shell header-row">
          <a
            className="brand"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              if (step !== "programme") {
                openDirectRoute("programme", {});
              } else {
                go("#top");
              }
            }}
          >
            <img src={logo} alt="Narasaraopeta Engineering College logo" />
            <span>
              <strong>NEC Study Materials</strong>
              <small>B.TECH LIBRARY</small>
            </span>
          </a>
          <div className="header-search">
            <SubjectSearch
              ref={headerSearchRef}
              variant="header"
              placeholder="Search subjects or syllabus…"
              subjects={subjectIndex}
              syllabusRegs={syllabusRegs}
              onSubject={openDirectSubject}
              onFlow={openFlow}
            />
          </div>
          <nav aria-label="Main navigation">
            <div className="nav-links">
              <a
                href="/subjects/"
                className="nav-optional"
                onClick={(e) => {
                  e.preventDefault();
                  openStudyNotes();
                }}
              >
                Notes
              </a>
              <a
                href="/syllabus/"
                className="nav-optional"
                onClick={(e) => {
                  e.preventDefault();
                  openSyllabus();
                }}
              >
                Syllabus
              </a>
              <a
                href="/#faq"
                className="nav-optional"
                onClick={(e) => {
                  e.preventDefault();
                  goHomeSection("#faq");
                }}
              >
                FAQ
              </a>
              <a
                href="#library"
                onClick={(e) => {
                  e.preventDefault();
                  if (step === "saved") handleBack();
                  go("#library");
                }}
              >
                Library
              </a>
            </div>
            <button
              type="button"
              className="search-toggle"
              aria-label={mobileSearch ? "Close search" : "Search subjects"}
              aria-expanded={mobileSearch}
              onClick={() => (mobileSearch ? setMobileSearch(false) : openHeaderSearch())}
            >
              {mobileSearch ? <X size={18} /> : <Search size={18} />}
            </button>
            <button type="button" className="saved-button" onClick={openSaved} aria-pressed={step === "saved"}>
              <Bookmark size={16} aria-hidden="true" />
              <span className="saved-label">Saved</span>
              {saved.size > 0 && <span className="saved-count">{saved.size}</span>}
            </button>
          </nav>
        </div>
        {mobileSearch && (
          <div className="mobile-search">
            <div className="shell">
              <SubjectSearch
                ref={mobileSearchRef}
                variant="header"
                placeholder="Search subjects or syllabus…"
                subjects={subjectIndex}
                syllabusRegs={syllabusRegs}
                onSubject={openDirectSubject}
                onFlow={openFlow}
                onPicked={() => setMobileSearch(false)}
              />
            </div>
          </div>
        )}
        <div className="reading-progress" />
      </header>

      <div className="smooth-wrap">
        <div className="smooth-content">
          <main id="top">
            <div className="context-bar">
              <div className="shell">
                <span>Narasaraopeta Engineering College</span>
                <span>
                  B.Tech <i /> M.Tech
                </span>
              </div>
            </div>

            {showHomeExtras && (
              <>
                <HomeHero
                  subjects={subjectIndex}
                  syllabusRegs={syllabusRegs}
                  totalPdfs={catalog.length}
                  savedCount={saved.size}
                  onSubject={openDirectSubject}
                  onFlow={openFlow}
                  onSaved={openSaved}
                  onBrowse={openStudyNotes}
                  onSyllabus={openSyllabus}
                />
                <SubjectMarquee subjects={subjectIndex} onSubject={openDirectSubject} />
              </>
            )}

            <section id="library" className="shell library" aria-labelledby="library-title">
              <div className="library-heading">
                <div>
                  <div className="section-label">THE PDF LIBRARY</div>
                  {showHomeExtras ? (
                    <h2 id="library-title" className="lib-title-sm">
                      Browse step by step.
                    </h2>
                  ) : (
                    <h1 id="library-title">NEC Study Materials</h1>
                  )}
                  <p>
                    {step === "saved"
                      ? "Your bookmarked PDFs, ready whenever you revisit."
                      : "Browse Narasaraopeta Engineering College R23 lecture notes, unit PDFs, and official CSE syllabi step by step."}
                  </p>
                </div>
              </div>

              <div className="guided">
                {step !== "programme" && (
                  <div className="selection-topbar">
                    <button
                      type="button"
                      className="back-button"
                      onClick={handleBack}
                      aria-label={`Back to ${parentStepLabel}`}
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                      <span>Back</span>
                    </button>
                    {contextTrail.length > 0 && (
                      <p className="selection-context" aria-label="Current selection">
                        {contextTrail.join(" · ")}
                      </p>
                    )}
                  </div>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    className="step-body"
                    key={`${step}-${sel.degree}-${sel.reg}-${sel.resourceType}-${sel.yearKey}-${sel.semKey}-${sel.branch}-${sel.subject}-${sel.unitKey}`}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -5 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="step-header">
                      <div>
                        <h2>{stepMeta.heading}</h2>
                        <p className="step-subtitle">{stepMeta.sub}</p>
                      </div>
                    </div>

                    {/* 1. PROGRAMME (HOMEPAGE) */}
                    {step === "programme" && (
                      <div className="choice-grid programme-grid">
                        {programmeOptions.map((item, idx) => {
                          const isSelected = sel.degree === item.degree;
                          return (
                            <m.button
                              key={item.degree}
                              type="button"
                              className={`select-card ${isSelected ? "is-selected" : ""}`}
                              aria-pressed={isSelected}
                              onClick={() => chooseProgramme(item.degree)}
                              {...cardMotion(idx)}
                            >
                              <span className="card-icon-badge" aria-hidden="true">
                                <GraduationCap size={20} />
                              </span>
                              <span className="card-text">
                                <strong>{item.degree}</strong>
                                <small>{item.hint}</small>
                              </span>
                              <span className="card-end">
                                {isSelected && (
                                  <span className="selected-pill">
                                    <Check size={13} aria-hidden="true" /> Selected
                                  </span>
                                )}
                                <ChevronRight size={19} aria-hidden="true" />
                              </span>
                            </m.button>
                          );
                        })}
                      </div>
                    )}

                    {/* 2. REGULATION */}
                    {step === "regulation" && (
                      <div className="choice-grid regulation-grid">
                        {regulationOptions.map((item, idx) => {
                          const isSelected = sel.reg === item.reg;
                          return (
                            <m.button
                              key={item.reg}
                              type="button"
                              className={`select-card ${isSelected ? "is-selected" : ""}`}
                              aria-pressed={isSelected}
                              onClick={() => chooseRegulation(item.reg)}
                              {...cardMotion(idx)}
                            >
                              <span className="card-icon-badge" aria-hidden="true">
                                <Layers3 size={19} />
                              </span>
                              <span className="card-text">
                                <strong>{item.reg}</strong>
                                <small>{item.hint}</small>
                              </span>
                              <span className="card-end">
                                {isSelected && (
                                  <span className="selected-pill">
                                    <Check size={13} aria-hidden="true" /> Selected
                                  </span>
                                )}
                                <ChevronRight size={19} aria-hidden="true" />
                              </span>
                            </m.button>
                          );
                        })}
                      </div>
                    )}

                    {/* 3. RESOURCE TYPE */}
                    {step === "type" && (
                      <div className="resource-type-grid" role="group" aria-label="Resource types">
                        {resourceTypeOptions.map((opt, idx) => {
                          const Icon = RESOURCE_ICONS[opt.id] || FileText;
                          const isSelected = sel.resourceType === opt.id && opt.enabled;
                          return (
                            <m.button
                              key={opt.id}
                              type="button"
                              className={`resource-button ${isSelected ? "is-selected" : ""}`}
                              disabled={!opt.enabled}
                              aria-pressed={opt.enabled ? isSelected : undefined}
                              onClick={() => opt.enabled && chooseResourceType(opt.id)}
                              {...cardMotion(idx)}
                            >
                              <span className="resource-top">
                                <span className="card-icon-badge" aria-hidden="true">
                                  <Icon size={20} />
                                </span>
                                {isSelected ? (
                                  <span className="selected-pill">
                                    <Check size={13} aria-hidden="true" /> Selected
                                  </span>
                                ) : (
                                  <span className={`resource-badge ${opt.comingSoon ? "is-soon" : ""}`}>
                                    {opt.badge}
                                  </span>
                                )}
                              </span>
                              <span className="resource-copy">
                                <strong>{opt.label}</strong>
                                <small>{opt.hint}</small>
                              </span>
                            </m.button>
                          );
                        })}
                      </div>
                    )}

                    {/* 4. ACADEMIC YEAR */}
                    {step === "year" && (
                      <>
                        {yearOptions.length > 0 ? (
                          <div className="choice-grid">
                            {yearOptions.map((item, idx) => {
                              const isSelected = sel.yearKey === item.key;
                              return (
                                <m.button
                                  key={item.key}
                                  type="button"
                                  className={`select-card ${isSelected ? "is-selected" : ""}`}
                                  aria-pressed={isSelected}
                                  onClick={() => chooseYear(item.key)}
                                  {...cardMotion(idx)}
                                >
                                  <span className="card-icon-badge" aria-hidden="true">
                                    <GraduationCap size={19} />
                                  </span>
                                  <span className="card-text">
                                    <strong>{item.label}</strong>
                                    <small>{item.hint}</small>
                                  </span>
                                  <span className="card-end">
                                    {isSelected && (
                                      <span className="selected-pill">
                                        <Check size={13} aria-hidden="true" /> Selected
                                      </span>
                                    )}
                                    <ChevronRight size={19} aria-hidden="true" />
                                  </span>
                                </m.button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="step-unavailable">No indexed year entries are available for this regulation.</p>
                        )}
                        {sel.resourceType === "syllabus" && sourceDocs.length > 0 && (
                          <SourceDocuments docs={sourceDocs} onPreview={setPreview} />
                        )}
                      </>
                    )}

                    {/* 5. SEMESTER */}
                    {step === "sem" && (
                      <>
                        <div className="choice-grid">
                          {semOptions.map((item, idx) => {
                            const isSelected = sel.semKey === item.key;
                            return (
                              <m.button
                                key={item.key}
                                type="button"
                                className={`select-card ${isSelected ? "is-selected" : ""}`}
                                aria-pressed={isSelected}
                                onClick={() => chooseSemester(item.key)}
                                {...cardMotion(idx)}
                              >
                                <span className="card-icon-badge" aria-hidden="true">
                                  <Layers3 size={19} />
                                </span>
                                <span className="card-text">
                                  <strong>{item.label}</strong>
                                  <small>{item.hint}</small>
                                </span>
                                <span className="card-end">
                                  {isSelected && (
                                    <span className="selected-pill">
                                      <Check size={13} aria-hidden="true" /> Selected
                                    </span>
                                  )}
                                  <ChevronRight size={19} aria-hidden="true" />
                                </span>
                              </m.button>
                            );
                          })}
                        </div>
                        {sel.resourceType === "syllabus" && yearOptions.length === 0 && sourceDocs.length > 0 && (
                          <SourceDocuments docs={sourceDocs} onPreview={setPreview} />
                        )}
                      </>
                    )}

                    {/* 6. BRANCH */}
                    {step === "branch" && (
                      <div className="choice-grid">
                        {branchOptions.map((item, idx) => {
                          const isSelected = sel.branch === item.key;
                          return (
                            <m.button
                              key={item.key}
                              type="button"
                              className={`select-card ${isSelected ? "is-selected" : ""}`}
                              aria-pressed={isSelected}
                              onClick={() => chooseBranch(item.key)}
                              {...cardMotion(idx)}
                            >
                              <span className="card-icon-badge" aria-hidden="true">
                                <FolderOpen size={19} />
                              </span>
                              <span className="card-text">
                                <strong>{item.label}</strong>
                                <small>{item.hint}</small>
                              </span>
                              <span className="card-end">
                                {isSelected && (
                                  <span className="selected-pill">
                                    <Check size={13} aria-hidden="true" /> Selected
                                  </span>
                                )}
                                <ChevronRight size={19} aria-hidden="true" />
                              </span>
                            </m.button>
                          );
                        })}
                      </div>
                    )}

                    {/* 7. SUBJECTS */}
                    {step === "subject" && (
                      <div className="subject-stage">
                        <div className="subject-toolbar">
                          <div className="search-box">
                            <Search size={18} aria-hidden="true" />
                            <input
                              ref={searchInput}
                              type="search"
                              aria-label="Filter subjects or syllabus topics"
                              placeholder="Search subjects or unit topics…"
                              value={subjectQuery}
                              onChange={(e) => updateNavInPlace({ subjectQuery: e.target.value })}
                            />
                            {subjectQuery ? (
                              <button
                                type="button"
                                className="icon-button"
                                aria-label="Clear subject search"
                                onClick={() => {
                                  updateNavInPlace({ subjectQuery: "" });
                                  searchInput.current?.focus();
                                }}
                              >
                                <X size={17} />
                              </button>
                            ) : (
                              <kbd>Ctrl / ⌘ K</kbd>
                            )}
                          </div>
                          <div className="toolbar-right">
                            <span className="count-pill" aria-live="polite">
                              {filteredSubjects.length} {filteredSubjects.length === 1 ? "subject" : "subjects"}
                            </span>
                            <div className="view-toggle" role="group" aria-label="Subject layout">
                              <button
                                type="button"
                                aria-label="Grid view"
                                aria-pressed={subjectLayout === "grid"}
                                onClick={() => updateNavInPlace({ subjectLayout: "grid" })}
                              >
                                <Grid2X2 size={17} />
                              </button>
                              <button
                                type="button"
                                aria-label="List view"
                                aria-pressed={subjectLayout === "list"}
                                onClick={() => updateNavInPlace({ subjectLayout: "list" })}
                              >
                                <List size={18} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {subjectTracks.length > 0 && (
                          <div className="track-chips" role="group" aria-label="Document collection filter">
                            {subjectTracks.map(([key, label]) => (
                              <button
                                key={key}
                                type="button"
                                className="track-chip"
                                aria-pressed={subjectTrack === key}
                                onClick={() => updateNavInPlace({ subjectTrack: key })}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}

                        {filteredSubjects.length > 0 ? (
                          <div className={`subject-grid ${subjectLayout}`}>
                            {filteredSubjects.map((item, idx) => {
                              const Icon = CATEGORY_ICONS[item.category] || BookOpen;
                              const isSelected = sel.subject === item.id;
                              return (
                                <m.button
                                  key={item.id}
                                  type="button"
                                  className={`subject-card ${subjectLayout} ${isSelected ? "is-selected" : ""}`}
                                  aria-pressed={isSelected}
                                  onClick={() => chooseSubject(item.id)}
                                  {...cardMotion(idx)}
                                >
                                  <div className="subject-card-top">
                                    <span className="card-icon-badge" aria-hidden="true">
                                      <Icon size={19} />
                                    </span>
                                    <span className="subject-tag">{item.code || item.docTitle}</span>
                                    {isSelected && (
                                      <span className="selected-pill">
                                        <Check size={13} aria-hidden="true" /> Selected
                                      </span>
                                    )}
                                  </div>
                                  <div className="subject-card-body">
                                    <h3 title={item.title}>{item.title}</h3>
                                    {item.docTitle && item.code && <p>{item.docTitle}</p>}
                                  </div>
                                  <div className="subject-card-foot">
                                    <span>{item.countLabel}</span>
                                    <span className="subject-arrow">
                                      Open <ChevronRight size={16} aria-hidden="true" />
                                    </span>
                                  </div>
                                </m.button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="empty">
                            <BookOpen size={28} />
                            <h3>No matching subjects</h3>
                            <p>Try clearing the search query or picking another semester.</p>
                            {subjectQuery && (
                              <button
                                type="button"
                                className="text-button"
                                onClick={() => updateNavInPlace({ subjectQuery: "" })}
                              >
                                Clear subject search
                              </button>
                            )}
                          </div>
                        )}

                        {sel.resourceType === "syllabus" &&
                          yearOptions.length === 0 &&
                          semOptions.length === 0 &&
                          sourceDocs.length > 0 && <SourceDocuments docs={sourceDocs} onPreview={setPreview} />}
                      </div>
                    )}

                    {/* 8. UNIT SELECTION */}
                    {step === "unit" && selectedSubjectItem && (
                      <div className="unit-stage">
                        {sel.resourceType === "syllabus" && (
                          <div className="subject-source-bar">
                            <span>
                              Source: <strong>{selectedSubjectItem.docTitle}</strong> · Page {selectedSubjectItem.page}
                            </span>
                            <div className="library-pdf-actions">
                              <button
                                type="button"
                                className="library-pdf-button"
                                onClick={() =>
                                  setPreview({
                                    mode: "syllabus",
                                    name: `${selectedSubjectItem.title} (${selectedSubjectItem.docTitle})`,
                                    src: `${selectedSubjectItem.docFile}#page=${selectedSubjectItem.page}`,
                                    file: selectedSubjectItem.docFile,
                                    url: selectedSubjectItem.docUrl
                                  })
                                }
                              >
                                <Eye size={16} aria-hidden="true" />
                                View PDF
                              </button>
                              <a
                                className="library-pdf-button"
                                data-action="download"
                                href={selectedSubjectItem.docFile}
                                download
                              >
                                <Download size={16} aria-hidden="true" />
                                Download Full Syllabus
                              </a>
                            </div>
                          </div>
                        )}

                        <div className="unit-grid">
                          {unitOptions.map((u, idx) => {
                            const isSelected = sel.unitKey === u.key;
                            return (
                              <m.button
                                key={u.key}
                                type="button"
                                className={`unit-button ${isSelected ? "is-selected" : ""}`}
                                aria-pressed={isSelected}
                                onClick={() => chooseUnit(u.key)}
                                {...cardMotion(idx)}
                              >
                                <span className="unit-button-head">
                                  <span className="unit-pill">
                                    {u.n ? `UNIT ${String(u.n).padStart(2, "0")}` : "COLLECTION"}
                                  </span>
                                  {isSelected ? (
                                    <span className="selected-pill">
                                      <Check size={13} aria-hidden="true" /> Selected
                                    </span>
                                  ) : (
                                    <ChevronRight size={18} aria-hidden="true" />
                                  )}
                                </span>
                                <strong className="unit-title">{u.label}</strong>
                                <small className="unit-topic">{u.topic}</small>
                                {u.page && (
                                  <span className="unit-pages">
                                    {u.end === u.page ? `Page ${u.page}` : `Pages ${u.page}–${u.end}`}
                                  </span>
                                )}
                              </m.button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 9A. SYLLABUS SELECTED UNIT -> PDF DETAIL */}
                    {step === "pdf" && sel.resourceType === "syllabus" && selectedSubjectItem && selectedUnitItem && (
                      <div className="unit-detail-panel">
                        <div className="unit-detail-card">
                          <div className="unit-detail-copy">
                            <span className="unit-pill">UNIT {String(selectedUnitItem.n).padStart(2, "0")}</span>
                            <h3>{selectedUnitItem.topic}</h3>
                            <p>
                              {selectedSubjectItem.title} · {sel.degree} {sel.reg} ·{" "}
                              {selectedUnitItem.end === selectedUnitItem.page
                                ? `Page ${selectedUnitItem.page}`
                                : `Pages ${selectedUnitItem.page}–${selectedUnitItem.end}`}{" "}
                              in {selectedSubjectItem.docTitle}
                            </p>
                          </div>
                          <div className="library-pdf-actions">
                            <button
                              type="button"
                              className="library-pdf-button"
                              onClick={() =>
                                setPreview({
                                  mode: "syllabus",
                                  name: `${selectedSubjectItem.title} · ${selectedUnitItem.label}`,
                                  src: `${selectedUnitItem.docFile}#page=${selectedUnitItem.page}`,
                                  file: selectedUnitItem.docFile,
                                  start: selectedUnitItem.page,
                                  end: selectedUnitItem.end,
                                  excerptName: `${regulationId(sel.degree, sel.reg)}-${slugify(selectedSubjectItem.rawName)}-unit-${selectedUnitItem.n}`,
                                  url: selectedUnitItem.docUrl
                                })
                              }
                            >
                              <Eye size={16} aria-hidden="true" />
                              View PDF
                            </button>
                            <button
                              type="button"
                              className="library-pdf-button"
                              data-action="download"
                              disabled={excerptBusy}
                              onClick={async () => {
                                setExcerptBusy(true);
                                const filename = `${regulationId(sel.degree, sel.reg)}-${slugify(selectedSubjectItem.rawName)}-unit-${selectedUnitItem.n}`;
                                await downloadUnitPdfExcerpt({
                                  file: selectedUnitItem.docFile,
                                  start: selectedUnitItem.page,
                                  end: selectedUnitItem.end,
                                  filename,
                                  onStatus: setExcerptStatus
                                });
                                setExcerptBusy(false);
                              }}
                            >
                              <Download size={16} aria-hidden="true" />
                              Download PDF
                            </button>
                          </div>
                          {excerptStatus && (
                            <p className="action-status" role="status">
                              {excerptStatus}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 9B. STUDY MATERIALS OR SAVED -> PDF RESULTS */}
                    {(step === "saved" || (step === "pdf" && sel.resourceType === "study")) && (
                      <div className="pdf-stage">
                        <div className="subject-toolbar">
                          <div className="search-box">
                            <Search size={18} aria-hidden="true" />
                            <input
                              ref={searchInput}
                              type="search"
                              aria-label="Search PDFs"
                              placeholder="Search by title, subject, or unit…"
                              value={pdfQuery}
                              onChange={(e) => updateNavInPlace({ pdfQuery: e.target.value, pdfPage: 1 })}
                            />
                            {pdfQuery ? (
                              <button
                                type="button"
                                className="icon-button"
                                aria-label="Clear PDF search"
                                onClick={() => {
                                  updateNavInPlace({ pdfQuery: "", pdfPage: 1 });
                                  searchInput.current?.focus();
                                }}
                              >
                                <X size={17} />
                              </button>
                            ) : (
                              <kbd>Ctrl / ⌘ K</kbd>
                            )}
                          </div>
                          <div className="toolbar-right">
                            <span className="count-pill" aria-live="polite">
                              {pdfResult.length} {pdfResult.length === 1 ? "material" : "materials"}
                            </span>
                            <div className="view-toggle" role="group" aria-label="PDF layout">
                              <button
                                type="button"
                                aria-label="Grid view"
                                aria-pressed={pdfLayout === "grid"}
                                onClick={() => changePdfLayout("grid")}
                              >
                                <Grid2X2 size={17} />
                              </button>
                              <button
                                type="button"
                                aria-label="List view"
                                aria-pressed={pdfLayout === "list"}
                                onClick={() => changePdfLayout("list")}
                              >
                                <List size={18} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {visiblePdfs.length > 0 ? (
                          <div className={`cards ${pdfLayout}`} ref={cardsRef}>
                            {visiblePdfs.map((f) => {
                              const ctx = f.context || [0, 0, "", ""];
                              const isSaved = saved.has(f.id);
                              return (
                                <article className="pdf-card" key={f.id} data-flip-id={f.id}>
                                  <div className="card-top">
                                    <div className="pdf-icon">
                                      <FileText size={20} />
                                    </div>
                                    <span>Study materials · PDF</span>
                                    <button
                                      type="button"
                                      className={`icon-button bookmark ${isSaved ? "is-saved" : ""}`}
                                      onClick={() => save(f.id)}
                                      aria-label={`${isSaved ? "Remove bookmark for " : "Bookmark "}${f.name}`}
                                      aria-pressed={isSaved}
                                    >
                                      <Bookmark size={18} />
                                    </button>
                                  </div>
                                  <div className="card-copy">
                                    <h3>{formatTitle(f.name)}</h3>
                                    <div className="library-pdf-actions">
                                      <button
                                        type="button"
                                        className="library-pdf-button"
                                        onClick={() => setPreview({ mode: "drive", ...f })}
                                        aria-label={`View PDF: ${f.name}`}
                                      >
                                        <Eye size={15} aria-hidden="true" />
                                        View PDF
                                      </button>
                                      <a
                                        className="library-pdf-button"
                                        data-action="download"
                                        href={`https://drive.google.com/uc?export=download&id=${f.id}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        aria-label={`Download PDF: ${f.name}`}
                                      >
                                        <Download size={15} aria-hidden="true" />
                                        Download PDF
                                      </a>
                                    </div>
                                    <p>
                                      {subjectName(ctx[3])}
                                      {ctx[4] ? ` · ${ctx[4]}` : ""}
                                    </p>
                                  </div>
                                  <div className="card-bottom">
                                    <span>
                                      Year {ctx[0]} · Sem {ctx[1]} · {ctx[2]}
                                    </span>
                                    <span>{showSize(f.size)}</span>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="empty">
                            <BookOpen size={28} />
                            <h3>{step === "saved" ? "No saved materials yet" : "No matching PDFs"}</h3>
                            <p>
                              {step === "saved"
                                ? "Tap the bookmark icon on any PDF to keep it here for quick revision."
                                : "Try a different search query or go back one step."}
                            </p>
                            {pdfQuery && (
                              <button
                                type="button"
                                className="text-button"
                                onClick={() => updateNavInPlace({ pdfQuery: "", pdfPage: 1 })}
                              >
                                Clear search
                              </button>
                            )}
                          </div>
                        )}

                        {totalPdfPages > 1 && (
                          <div className="pagination" aria-label="Pagination">
                            <button
                              type="button"
                              aria-label="Previous page"
                              disabled={currentPdfPage === 1}
                              onClick={() => {
                                updateNavInPlace({ pdfPage: currentPdfPage - 1 });
                                go("#library");
                              }}
                            >
                              <ChevronLeft size={18} />
                            </button>
                            <span>
                              Page {currentPdfPage} of {totalPdfPages}
                            </span>
                            <button
                              type="button"
                              aria-label="Next page"
                              disabled={currentPdfPage === totalPdfPages}
                              onClick={() => {
                                updateNavInPlace({ pdfPage: currentPdfPage + 1 });
                                go("#library");
                              }}
                            >
                              <ChevronRight size={18} />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </m.div>
                </AnimatePresence>
              </div>
            </section>

            {showHomeExtras && (
              <>
                <SubjectOrbit subjects={subjectIndex} onSubject={openDirectSubject} scrollToY={scrollToY} />

                <section className="shell catalog-overview" aria-labelledby="overview-title">
                  <div className="section-label" id="overview-title">
                    CATALOG COVERAGE
                  </div>
                  <div className="catalog-stats">
                    {catalogStats.map(([value, label]) => (
                      <div className="catalog-stat" key={label}>
                        <strong data-count={value}>{value}</strong>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="catalog-support">
                    <div>
                      <div className="section-label">ABOUT THE LIBRARY</div>
                      <p className="catalog-story">
                        Find the PDFs for your branch and semester, then save the ones you want to revisit.
                      </p>
                    </div>
                    <figure className="campus-plate">
                      <div className="campus-photo">
                        <img
                          src={campus}
                          alt="Aerial view of the Narasaraopeta Engineering College campus"
                          fetchPriority="high"
                        />
                        <svg className="orbit" viewBox="0 0 440 250" aria-hidden="true">
                          <path
                            className="orbit-path"
                            d="M 18 213 C 72 200 75 96 189 135 S 324 201 421 69"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <circle className="orbit-point" cx="18" cy="213" r="4" fill="#50e48e" />
                          <path
                            className="orbit-star"
                            d="M40 35 C43 42 44 43 51 46 C44 49 43 50 40 57 C37 50 36 49 29 46 C36 43 37 42 40 35 Z"
                            transform="translate(363 17)"
                            fill="#50e48e"
                          />
                        </svg>
                      </div>
                      <figcaption>
                        <strong>
                          Narasaraopeta
                          <br />
                          Engineering College
                        </strong>
                        <span>B.Tech / R23</span>
                      </figcaption>
                    </figure>
                  </div>
                </section>

                <HomeGuide
                  catalog={catalog}
                  onBrowse={() => go("#library")}
                  onSaved={openSaved}
                  onSelectSubject={openDirectSubject}
                />

                <HomeFaq />

                <HomeCta
                  onBrowse={openStudyNotes}
                  onSearch={openHeaderSearch}
                  onSyllabus={openSyllabus}
                />
              </>
            )}
          </main>

          <footer>
            <div className="shell footer-grid">
              <div className="footer-brand">
                <strong>NEC Study Materials</strong>
                <p>
                  Free R23 notes, unit PDFs and CSE syllabi for Narasaraopeta Engineering College students. An independent
                  student project.
                </p>
              </div>
              <nav aria-label="Study notes by year">
                <div>
                  <h3>Notes by year</h3>
                  <ul>
                    {yearChips.map((y) => (
                      <li key={y.year}>
                        <a
                          href={`/?step=sem&programme=B.Tech&reg=R23&type=study&year=${y.year}`}
                          onClick={(e) => {
                            e.preventDefault();
                            openFlow({ degree: "B.Tech", reg: "R23", resourceType: "study", yearKey: String(y.year) });
                          }}
                        >
                          Year {y.year} · {y.count} PDFs
                        </a>
                      </li>
                    ))}
                    <li>
                      <a
                        href="/subjects/"
                        onClick={(e) => {
                          e.preventDefault();
                          openStudyNotes();
                        }}
                      >
                        All subjects
                      </a>
                    </li>
                  </ul>
                </div>
              </nav>
              <nav aria-label="Popular subjects">
                <div>
                  <h3>Popular subjects</h3>
                  <ul>
                    {subjectIndex.slice(0, 6).map((s) => (
                      <li key={s.code}>
                        <a
                          href={`/subjects/${s.slug}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            openDirectSubject(s.code);
                          }}
                        >
                          {s.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
              <nav aria-label="CSE syllabus by regulation">
                <div>
                  <h3>CSE syllabus</h3>
                  <ul>
                    {syllabusRegs.map((r) => (
                      <li key={r.degree + r.reg}>
                        <a
                          href={`/syllabus/${regulationId(r.degree, r.reg)}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            openFlow({ degree: r.degree, reg: r.reg, resourceType: "syllabus" });
                          }}
                        >
                          {r.degree} {r.reg}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>
            </div>
            <div className="shell footer-bottom">
              <span>
                © {new Date().getFullYear()} NEC Study Materials · Made by{" "}
                <a href={BRAND.portfolioUrl} target="_blank" rel="noopener">
                  {BRAND.maker}
                </a>{" "}
                · Powered by{" "}
                <a href={BRAND.agencyUrl} target="_blank" rel="noopener">
                  {BRAND.agency}
                </a>
              </span>
              <div>
                <a href="https://necleap.vercel.app/NECHOME.HTML" target="_blank" rel="noreferrer">
                  Source catalog <ExternalLink size={13} />
                </a>
                <a
                  href="https://www.nrtec.in/nec-in-the-list-of-best-engineering-colleges-in-guntur-district/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Campus photo <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <BrandBadge stats={{ pdfs: catalog.length, subjects: subjectIndex.length, regs: syllabusRegs.length }} />
      <PromoPopup />
      <button
        type="button"
        className={`to-top ${showTop ? "is-visible" : ""}`}
        aria-label="Back to top"
        tabIndex={showTop ? 0 : -1}
        onClick={() => go("#top")}
      >
        <ArrowUp size={19} />
      </button>
      <ShareLibrary />

      <dialog
        ref={dialog}
        onClose={() => {
          setPreview(null);
          setExcerptStatus("");
        }}
        aria-labelledby="preview-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {preview && (
          <section className="preview">
            <div className="preview-head">
              <div>
                <div className="section-label">PDF PREVIEW</div>
                <h2 id="preview-title">{preview.name}</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                autoFocus
                aria-label="Close preview"
                onClick={() => dialog.current.close()}
              >
                <X size={22} />
              </button>
            </div>
            <iframe
              title={`${preview.name} PDF preview`}
              src={preview.mode === "syllabus" ? preview.src : `https://drive.google.com/file/d/${preview.id}/preview`}
            />
            <div className="library-pdf-actions">
              {preview.mode === "syllabus" ? (
                <>
                  <a className="library-pdf-button" href={preview.src} target="_blank" rel="noreferrer">
                    <ExternalLink size={15} aria-hidden="true" />
                    Open PDF in new tab
                  </a>
                  {preview.start ? (
                    <button
                      type="button"
                      className="library-pdf-button"
                      data-action="download"
                      disabled={excerptBusy}
                      onClick={async () => {
                        setExcerptBusy(true);
                        await downloadUnitPdfExcerpt({
                          file: preview.file,
                          start: preview.start,
                          end: preview.end,
                          filename: preview.excerptName,
                          onStatus: setExcerptStatus
                        });
                        setExcerptBusy(false);
                      }}
                    >
                      <Download size={15} aria-hidden="true" />
                      Download PDF
                    </button>
                  ) : (
                    <a className="library-pdf-button" data-action="download" href={preview.file} download>
                      <Download size={15} aria-hidden="true" />
                      Download PDF
                    </a>
                  )}
                </>
              ) : (
                <>
                  <a className="library-pdf-button" href={preview.url} target="_blank" rel="noreferrer">
                    <ExternalLink size={15} aria-hidden="true" />
                    Open in Google Drive
                  </a>
                  <a
                    className="library-pdf-button"
                    data-action="download"
                    href={`https://drive.google.com/uc?export=download&id=${preview.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download size={15} aria-hidden="true" />
                    Download PDF
                  </a>
                </>
              )}
            </div>
            {excerptStatus && (
              <p className="action-status preview-status" role="status">
                {excerptStatus}
              </p>
            )}
          </section>
        )}
      </dialog>
    </div>
  );
}

function SourceDocuments({ docs, onPreview }) {
  return (
    <div className="source-docs">
      <h3>Complete source documents</h3>
      <div className="source-grid">
        {docs.map((doc) => (
          <article className="source-card" key={doc.file}>
            <div className="source-card-head">
              <strong>{doc.title}</strong>
              <a className="source-origin" href={doc.url} target="_blank" rel="noreferrer">
                College original <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
            <div className="library-pdf-actions">
              <button
                type="button"
                className="library-pdf-button"
                onClick={() =>
                  onPreview({
                    mode: "syllabus",
                    name: `${doc.kind} ${doc.reg} · ${doc.title}`,
                    src: doc.file,
                    file: doc.file,
                    url: doc.url
                  })
                }
              >
                <Eye size={15} aria-hidden="true" />
                View PDF
              </button>
              <a className="library-pdf-button" data-action="download" href={doc.file} download>
                <Download size={15} aria-hidden="true" />
                Download PDF
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <LazyMotion features={domAnimation}>
    <App />
  </LazyMotion>
);