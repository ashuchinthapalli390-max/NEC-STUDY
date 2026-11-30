import React, { useLayoutEffect, useRef } from "react";
import { ArrowRight, BookOpen, ListChecks, Plus, Search } from "lucide-react";
import { gsap } from "gsap";

// Keep in sync with the FAQPage JSON-LD in index.html (search engines require visible matching content).
export const FAQS = [
  ["What is NEC Study Materials?", "A free, student-made library of R23 B.Tech lecture notes, unit PDFs and question papers, plus CSE syllabi with unit-wise downloads, for Narasaraopeta Engineering College students."],
  ["Which regulations are covered?", "Study materials cover B.Tech R23. CSE syllabi cover B.Tech R16, R19, R20, R23 and R26 (first year), and M.Tech R19, R24 and R25."],
  ["How do I find notes for my subject?", "Type the subject name in the search at the top of the page, or follow the steps: B.Tech → R23 → Study materials → year → semester → branch → subject."],
  ["Can I download just one unit of the syllabus?", "Yes. Open a CSE syllabus subject, choose a unit and press Download PDF. You get a small PDF with only the pages for that unit."],
  ["Where are my saved PDFs stored?", "Bookmarks are stored in your browser on this device. Open Saved in the header to see them again. Nothing is uploaded."],
  ["Is this the official college website?", "No. NEC Study Materials is an independent student project. Syllabus pages link to the college’s original source documents."]
];

export function HomeFaq() {
  const area = useRef(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(area.current.querySelectorAll(".faq-item"), {
        y: 40,
        rotateX: -35,
        opacity: 0,
        transformPerspective: 900,
        transformOrigin: "50% 0%",
        stagger: 0.07,
        duration: 0.7,
        ease: "power3.out",
        scrollTrigger: { trigger: area.current, start: "top 78%", once: true }
      });
    }, area);
    return () => media.revert();
  }, []);
  return (
    <section className="shell faq" id="faq" ref={area} aria-labelledby="faq-title">
      <div className="faq-intro">
        <p className="section-label">QUESTIONS</p>
        <h2 id="faq-title">Good to <em>know.</em></h2>
        <p>Everything about finding, saving and downloading your study PDFs.</p>
      </div>
      <div className="faq-list">
        {FAQS.map(([q, a], i) => (
          <details
            className="faq-item"
            key={q}
            onToggle={(e) => {
              if (!e.currentTarget.open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
              gsap.fromTo(e.currentTarget.querySelector("p"), { height: 0, opacity: 0, y: -6 }, { height: "auto", opacity: 1, y: 0, duration: 0.4, ease: "power2.out" });
            }}
          >
            <summary>
              <span><span className="faq-num">{String(i + 1).padStart(2, "0")}</span>{q}</span>
              <Plus size={16} aria-hidden="true" />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function HomeCta({ onBrowse, onSearch, onSyllabus }) {
  const area = useRef(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        area.current.querySelector(".cta-card"),
        { rotateX: 28, scale: 0.88, y: 60, transformPerspective: 1200, transformOrigin: "50% 100%" },
        { rotateX: 0, scale: 1, y: 0, ease: "none", scrollTrigger: { trigger: area.current, start: "top bottom", end: "top 45%", scrub: true } }
      );
    }, area);
    return () => media.revert();
  }, []);
  return (
    <section className="shell cta" ref={area} aria-labelledby="cta-title">
      <div className="cta-card">
        <div className="cta-rings" aria-hidden="true"><i /><i /><i /></div>
        <p className="section-label">EXAM SOON?</p>
        <h2 id="cta-title">Start with your subject. <em>Revise in minutes.</em></h2>
        <div className="cta-actions">
          <button type="button" className="btn btn-primary" onClick={onBrowse}>
            <BookOpen size={18} aria-hidden="true" /> Browse notes <ArrowRight size={17} className="btn-arrow" aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-light" onClick={onSearch}>
            <Search size={17} aria-hidden="true" /> Search a subject
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSyllabus}>
            <ListChecks size={17} aria-hidden="true" /> Open CSE syllabus
          </button>
        </div>
        <ul className="cta-soon" aria-label="Planned study tools">
          <li>Practice quizzes <small>Coming soon</small></li>
          <li>Revision flashcards <small>Coming soon</small></li>
          <li>Tenglish explained PDFs <small>Coming soon</small></li>
        </ul>
      </div>
    </section>
  );
}
