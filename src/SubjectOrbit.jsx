import React, { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { gsap } from "gsap";

/**
 * Pinned 3D carousel: scrolling rotates a ring of subject cards around the Y axis.
 */
export function SubjectOrbit({ subjects, onSubject, scrollToY }) {
  const items = subjects.slice(0, 12);
  const count = items.length;
  const step = 360 / count;
  const area = useRef(null);
  const ring = useRef(null);
  const trigger = useRef(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const tween = gsap.to(ring.current, {
        rotateY: -(360 - step),
        ease: "none",
        scrollTrigger: {
          trigger: area.current,
          start: "top 70px",
          end: () => "+=" + Math.round(window.innerHeight * 2.4),
          pin: true,
          scrub: 0.8,
          snap: { snapTo: 1 / (count - 1), duration: { min: 0.15, max: 0.45 }, ease: "power2.inOut" },
          invalidateOnRefresh: true,
          onUpdate(self) {
            const idx = Math.round(self.progress * (count - 1));
            if (idx !== activeRef.current) {
              activeRef.current = idx;
              setActive(idx);
            }
          }
        }
      });
      trigger.current = tween.scrollTrigger;
      gsap.from(area.current.querySelectorAll(".orbit-card"), {
        opacity: 0,
        z: -300,
        duration: 0.9,
        stagger: 0.05,
        ease: "power3.out",
        scrollTrigger: { trigger: area.current, start: "top 85%", once: true }
      });
      return () => {
        trigger.current = null;
      };
    }, area);
    return () => media.revert();
  }, [count, step]);

  function goTo(idx) {
    const next = (idx + count) % count;
    const st = trigger.current;
    if (st) {
      const y = st.start + (st.end - st.start) * (next / (count - 1));
      if (scrollToY) scrollToY(y);
      else gsap.to(window, { scrollTo: y, duration: 0.6, ease: "power2.inOut" });
    } else {
      activeRef.current = next;
      setActive(next);
    }
  }

  const current = items[active];

  return (
    <section className="orbit-section" ref={area} aria-labelledby="orbit-title">
      <div className="shell orbit-head">
        <div>
          <p className="section-label">3D SUBJECT ORBIT</p>
          <h2 id="orbit-title">Scroll to spin <em>the collection.</em></h2>
        </div>
        <p className="orbit-hint"><ChevronDown size={16} aria-hidden="true" /> Keep scrolling — or use the arrows</p>
      </div>

      <div className="orbit-stage">
        <div className="orbit-tilt">
        <div className="orbit-ring" ref={ring} style={{ "--count": count }}>
          {items.map((s, i) => (
            <button
              key={s.code}
              type="button"
              className={"orbit-card" + (i === active ? " is-front" : "")}
              style={{ "--angle": i * step + "deg" }}
              tabIndex={i === active ? 0 : -1}
              aria-label={`Open ${s.name} study materials`}
              onClick={() => onSubject(s.code)}
            >
              <span className="orbit-code">{s.code}</span>
              <strong>{s.name}</strong>
              <span className="orbit-meta"><FileText size={14} aria-hidden="true" /> {s.count} PDFs</span>
            </button>
          ))}
        </div>
        </div>
        <div className="orbit-floor" aria-hidden="true" />
      </div>

      <div className="shell orbit-panel" aria-live="polite">
        <button type="button" className="orbit-nav" aria-label="Previous subject" onClick={() => goTo(active - 1)}>
          <ChevronLeft size={20} />
        </button>
        <div className="orbit-now">
          <span>{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          <strong>{current?.name}</strong>
          <small>Years {current?.years.join(", ")} · {current?.count} PDFs</small>
        </div>
        <button type="button" className="btn btn-primary orbit-open" onClick={() => current && onSubject(current.code)}>
          Open subject <ArrowRight size={17} className="btn-arrow" aria-hidden="true" />
        </button>
        <button type="button" className="orbit-nav" aria-label="Next subject" onClick={() => goTo(active + 1)}>
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
