import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Globe, Info, Layers, ListChecks, Sparkles, X } from "lucide-react";
import { gsap } from "gsap";
import { BRAND, PROMO } from "./site-config.js";
import "./brand.css";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const host = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * Fixed watermark: "South Dev · Powered by CodeXa Agency". Click to open maker + site details.
 */
export function BrandBadge({ stats }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const panel = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    }
    function esc(e) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !panel.current) return;
    panel.current.querySelector(".bb-close")?.focus({ preventScroll: true });
    if (reduce()) return;
    const tl = gsap.timeline();
    tl.from(panel.current, { y: 24, scale: 0.92, rotateX: -18, opacity: 0, transformPerspective: 900, transformOrigin: "0% 100%", duration: 0.45, ease: "back.out(1.5)" })
      .from(panel.current.querySelectorAll(".bb-anim"), { y: 12, opacity: 0, stagger: 0.05, duration: 0.35, ease: "power2.out" }, "-=0.2");
    return () => tl.kill();
  }, [open]);

  return (
    <div className="brand-badge" ref={wrap}>
      {open && (
        <section className="bb-panel" ref={panel} role="dialog" aria-labelledby="bb-title">
          <button type="button" className="bb-close" aria-label="Close details" onClick={() => { setOpen(false); trigger.current?.focus(); }}>
            <X size={16} />
          </button>
          <div className="bb-maker bb-anim">
            <span className="bb-avatar" aria-hidden="true">SD</span>
            <div>
              <p className="bb-kicker">Designed &amp; built by</p>
              <h3 id="bb-title">{BRAND.maker}</h3>
              <small>{BRAND.makerRole}</small>
            </div>
          </div>
          <a className="bb-link bb-primary bb-anim" href={BRAND.portfolioUrl} target="_blank" rel="noopener">
            <Globe size={16} aria-hidden="true" />
            <span><strong>Portfolio</strong><small>{host(BRAND.portfolioUrl)}</small></span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <a className="bb-link bb-anim" href={BRAND.agencyUrl} target="_blank" rel="noopener">
            <Sparkles size={16} aria-hidden="true" />
            <span><strong>Powered by {BRAND.agency}</strong><small>{host(BRAND.agencyUrl)}</small></span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>

          <div className="bb-site bb-anim">
            <p className="bb-kicker"><Info size={12} aria-hidden="true" /> About this site</p>
            <strong>{BRAND.site}</strong>
            <p>Free R23 B.Tech notes, unit PDFs, question papers and CSE syllabi for Narasaraopeta Engineering College students.</p>
            <ul className="bb-stats">
              <li><BookOpen size={14} aria-hidden="true" /><b>{stats.pdfs}</b> PDFs</li>
              <li><Layers size={14} aria-hidden="true" /><b>{stats.subjects}</b> subjects</li>
              <li><ListChecks size={14} aria-hidden="true" /><b>{stats.regs}</b> syllabi</li>
            </ul>
            <small className="bb-note">Independent student project · not the official college website · v{BRAND.version} · Updated {BRAND.updated}</small>
          </div>
        </section>
      )}
      <button
        type="button"
        ref={trigger}
        className={"bb-trigger" + (open ? " is-open" : "")}
        aria-expanded={open}
        aria-label={`${BRAND.maker} · Powered by ${BRAND.agency} — show details`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="bb-avatar sm" aria-hidden="true">SD</span>
        <span className="bb-text">
          <strong>{BRAND.maker}</strong>
          <small>Powered by {BRAND.agency}</small>
        </span>
      </button>
    </div>
  );
}

/**
 * "New update" ad popup shown once per browser session after the site opens.
 */
export function PromoPopup() {
  const dialog = useRef(null);
  const card = useRef(null);
  const [show, setShow] = useState(false);
  const key = "nec-promo-" + PROMO.id;

  useEffect(() => {
    if (!PROMO.enabled) return;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    const t = setTimeout(() => setShow(true), PROMO.delayMs);
    return () => clearTimeout(t);
  }, []);

  useLayoutEffect(() => {
    if (!show || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    if (reduce()) return;
    const tl = gsap.timeline();
    tl.from(card.current, { y: 60, rotateX: 35, scale: 0.85, opacity: 0, transformPerspective: 1000, transformOrigin: "50% 100%", duration: 0.7, ease: "expo.out" })
      .from(card.current.querySelectorAll(".promo-anim"), { y: 16, opacity: 0, stagger: 0.07, duration: 0.45, ease: "power3.out" }, "-=0.4");
    return () => tl.kill();
  }, [show]);

  function close() {
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
    if (reduce() || !card.current) {
      dialog.current?.close();
      return;
    }
    gsap.to(card.current, { y: 30, scale: 0.94, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: () => dialog.current?.close() });
  }

  if (!show) return null;
  return (
    <dialog
      className="promo"
      ref={dialog}
      aria-labelledby="promo-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={() => setShow(false)}
      onClick={(e) => { if (e.target === dialog.current) close(); }}
    >
      <div className="promo-card" ref={card}>
        <div className="promo-orbs" aria-hidden="true"><i /><i /><i /></div>
        <button type="button" className="promo-x" aria-label="Close" onClick={close}><X size={18} /></button>
        <span className="promo-badge promo-anim"><Sparkles size={13} aria-hidden="true" /> {PROMO.badge}</span>
        <p className="promo-ad promo-anim">Sponsored · {BRAND.agency}</p>
        <h2 id="promo-title" className="promo-anim">{PROMO.title}</h2>
        <p className="promo-from promo-anim">{PROMO.from}</p>
        <p className="promo-body promo-anim">{PROMO.body}</p>
        <div className="promo-actions promo-anim">
          <a className="btn btn-primary" href={PROMO.url} target="_blank" rel="noopener" onClick={close}>
            {PROMO.cta} <ArrowUpRight size={17} className="btn-arrow" aria-hidden="true" />
          </a>
          <button type="button" className="btn btn-ghost" onClick={close} autoFocus>Maybe later</button>
        </div>
      </div>
    </dialog>
  );
}
