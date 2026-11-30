import React, { useLayoutEffect, useRef } from "react";
import { ArrowRight, Bookmark, BookOpen, FileText, ListChecks, Sparkles } from "lucide-react";
import { gsap } from "gsap";
import { SubjectSearch } from "./SubjectSearch.jsx";
import { programs } from "./library-options.mjs";

const SHEETS = [
  ["DBMS", "UNIT 03", "Normalization"],
  ["OS", "UNIT 02", "CPU Scheduling"],
  ["DS", "UNIT 04", "Trees & Graphs"],
  ["JAVA", "UNIT 01", "OOP Basics"],
  ["CN", "UNIT 05", "Transport Layer"],
  ["ML", "UNIT 02", "Regression"],
  ["C", "UNIT 01", "Pointers"]
];

/**
 * Home hero: animated 3D PDF stack, global subject/syllabus search and quick-flow buttons.
 */
export function HomeHero({ subjects, syllabusRegs, totalPdfs, savedCount, onSubject, onFlow, onSaved, onBrowse, onSyllabus }) {
  const area = useRef(null);
  const input = useRef(null);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(area);
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .from(q(".hero-kicker"), { y: 14, opacity: 0, duration: 0.5 })
        .from(q(".hero-line > span"), { yPercent: 110, rotateX: -70, opacity: 0, duration: 0.9, stagger: 0.09 }, "-=0.25")
        .from(q(".hero-lead, .ss-hero, .hero-actions > *, .reg-group"), { y: 18, opacity: 0, duration: 0.55, stagger: 0.06 }, "-=0.5")
        .from(q(".sheet"), { z: 520, y: -90, opacity: 0, rotateZ: 14, duration: 1.05, stagger: { each: 0.08, from: "end" }, ease: "expo.out" }, 0.2)
        .from(q(".float-chip"), { scale: 0.4, opacity: 0, duration: 0.6, stagger: 0.1, ease: "back.out(2)" }, "-=0.5");

      // Scroll: fan the pages apart inside their own column (never over the headline) and turn the stack in 3D
      const sheets = q(".sheet");
      const wide = window.matchMedia("(min-width: 981px)").matches;
      const scroll = gsap.timeline({
        scrollTrigger: { trigger: area.current, start: "top top", end: "bottom top", scrub: 0.6 }
      });
      // Explicit start values: the intro tween is still mid-flight when this is created,
      // so plain .to() would record the "flying in" positions (z: 520) as the start.
      const base = { immediateRender: false, ease: "none" };
      scroll
        .fromTo(sheets, { z: (i) => i * 16, x: 0, rotateZ: 0 }, {
          ...base,
          z: (i) => i * (wide ? 30 : 18),
          x: (i) => (i - (sheets.length - 1) / 2) * (wide ? 10 : 6),
          rotateZ: (i) => (i - 3) * 4
        }, 0)
        .fromTo(q(".stack"), { rotateZ: -36, rotateX: 58 }, { ...base, rotateZ: -20, rotateX: 50 }, 0)
        .fromTo(q(".stack-scene"), { yPercent: 0, scale: 1, opacity: 1 }, { ...base, yPercent: wide ? 10 : 4, scale: 0.9, opacity: 0.55 }, 0)
        .fromTo(q(".float-chip"), { opacity: 1 }, { ...base, opacity: 0 }, 0)
        .fromTo(q(".hero-copy"), { yPercent: 0 }, { ...base, yPercent: -8 }, 0)
        .to(q(".hero-floor"), { backgroundPositionY: "+=240px", ease: "none" }, 0);

      // Pointer tilt
      const tiltX = gsap.quickTo(q(".stack-tilt")[0], "rotateX", { duration: 0.7, ease: "power3" });
      const tiltY = gsap.quickTo(q(".stack-tilt")[0], "rotateY", { duration: 0.7, ease: "power3" });
      const chips = q(".float-chip");
      function move(e) {
        const r = area.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tiltY(x * 16);
        tiltX(-y * 12);
        chips.forEach((chip, i) => gsap.to(chip, { x: x * (18 + i * 10), y: y * (14 + i * 8), duration: 0.8, overwrite: "auto" }));
      }
      area.current.addEventListener("pointermove", move);
      return () => area.current?.removeEventListener("pointermove", move);
    }, area);
    return () => media.revert();
  }, []);

  return (
    <section className="hero" ref={area} aria-labelledby="hero-title">
      <div className="hero-floor" aria-hidden="true" />
      <div className="hero-glow" aria-hidden="true" />
      <div className="shell hero-grid">
        <div className="hero-copy">
          <p className="hero-kicker">
            <Sparkles size={14} aria-hidden="true" /> Free R23 library · NEC Narasaraopet
          </p>
          <h1 id="hero-title" className="hero-title">
            <span className="hero-line"><span>All your NEC</span></span>
            <span className="hero-line"><span>study materials,</span></span>
            <span className="hero-line"><span><em>one scroll away.</em></span></span>
          </h1>
          <p className="hero-lead">
            {totalPdfs}+ unit notes, question papers and CSE syllabi for B.Tech &amp; M.Tech. Search a subject or pick your regulation — you’re two taps from the PDF.
          </p>

          <SubjectSearch
            ref={input}
            variant="hero"
            subjects={subjects}
            syllabusRegs={syllabusRegs}
            onSubject={onSubject}
            onFlow={onFlow}
          />

          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onBrowse}>
              <BookOpen size={19} aria-hidden="true" /> <span className="btn-label">Browse notes</span>
              <ArrowRight size={17} className="btn-arrow" aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-light btn-lg" onClick={onSyllabus}>
              <ListChecks size={19} aria-hidden="true" /> <span className="btn-label">Syllabus</span>
            </button>
            <button type="button" className="btn btn-ghost btn-lg btn-saved" onClick={onSaved}>
              <Bookmark size={18} aria-hidden="true" /> <span className="btn-label">Saved</span>
              {savedCount > 0 && <span className="btn-pill">{savedCount}</span>}
            </button>
          </div>

          <div className="reg-picker" aria-label="Select regulation">
            <p className="reg-title">Select regulation</p>
            {programs.map(([degree, regs]) => (
              <div className={"reg-group " + (degree === "B.Tech" ? "is-btech" : "is-mtech")} key={degree} role="group" aria-label={degree + " regulations"}>
                <span className="reg-degree">{degree}</span>
                <div className="reg-chips">
                  {regs.map((reg) => (
                    <button key={reg} type="button" onClick={() => onFlow({ degree, reg })} aria-label={`${degree} ${reg}`}>
                      {reg}
                      {degree === "B.Tech" && reg === "R23" && <span className="reg-tag">Notes</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack-scene" aria-hidden="true">
          <div className="stack-tilt">
            <div className="stack">
              {SHEETS.map(([code, unit, topic], i) => (
                <div className="sheet" key={code} style={{ "--i": i }}>
                  <div className="sheet-head"><b>{code}</b><span>{unit}</span></div>
                  <strong>{topic}</strong>
                  <i /><i /><i className="short" /><i /><i className="short" />
                  <div className="sheet-foot"><span>PDF</span><span>R23</span></div>
                </div>
              ))}
            </div>
          </div>
          <span className="float-chip chip-a"><FileText size={14} /> Unit 01–05</span>
          <span className="float-chip chip-b"><Bookmark size={14} /> Saved for revision</span>
          <span className="float-chip chip-c"><ListChecks size={14} /> 8 regulations</span>
        </div>
      </div>
      <div className="hero-scroll-cue" aria-hidden="true"><span /> Scroll to explore</div>
    </section>
  );
}

/** Infinite marquee of subject names. */
export function SubjectMarquee({ subjects, onSubject }) {
  const row = subjects.slice(0, 18);
  return (
    <div className="marquee" aria-label="Popular subjects">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div className="marquee-group" key={copy} aria-hidden={copy === 1 || undefined}>
            {row.map((s) => (
              <a
                key={s.code}
                href={`/subjects/${s.slug}/`}
                tabIndex={copy === 1 ? -1 : undefined}
                onClick={(e) => { e.preventDefault(); onSubject(s.code); }}
              >
                <b>{s.code}</b> {s.name}
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
