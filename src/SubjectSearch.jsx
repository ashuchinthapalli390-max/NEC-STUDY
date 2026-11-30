import React, { forwardRef, useId, useMemo, useState } from "react";
import { CornerDownLeft, FileText, ListChecks, Search, X } from "lucide-react";

/**
 * Subject + syllabus search with a keyboard-navigable suggestion list.
 * variant "hero" = large search on the home page, "header" = compact search in the top bar.
 */
export const SubjectSearch = forwardRef(function SubjectSearch(
  { subjects, syllabusRegs, onSubject, onFlow, variant = "hero", placeholder, onPicked },
  inputRef
) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const pool = [
      ...subjects.map((s) => ({
        kind: "subject",
        key: "s-" + s.code,
        title: s.name,
        meta: `${s.code} · R23 notes & PDFs`,
        run: () => onSubject(s.code),
        hay: `${s.name} ${s.code} notes pdf`
      })),
      ...syllabusRegs.map((r) => ({
        kind: "syllabus",
        key: "r-" + r.degree + r.reg,
        title: `${r.degree} ${r.reg} CSE syllabus`,
        meta: "Unit-wise syllabus PDFs",
        run: () => onFlow({ degree: r.degree, reg: r.reg, resourceType: "syllabus" }),
        hay: `${r.degree} ${r.reg} cse syllabus topics units`
      }))
    ];
    if (!terms.length) return pool.filter((p) => p.kind === "subject").slice(0, 6);
    return pool.filter((p) => terms.every((t) => p.hay.toLowerCase().includes(t))).slice(0, 7);
  }, [query, subjects, syllabusRegs, onSubject, onFlow]);

  function pick(item) {
    if (!item) return;
    setOpen(false);
    setQuery("");
    inputRef?.current?.blur();
    item.run();
    onPicked?.();
  }

  function onKey(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef?.current?.blur();
    }
  }

  const current = open ? results[active] : null;

  return (
    <div
      className={`ss ss-${variant}`}
      role="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label className="ss-box">
        <Search size={variant === "hero" ? 19 : 17} aria-hidden="true" />
        <span className="sr-only">Search subjects and syllabi</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-activedescendant={current ? listId + current.key : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          enterKeyHint="search"
          placeholder={placeholder || "Search DBMS, OS, R20 syllabus…"}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={onKey}
        />
        {query ? (
          <button
            type="button"
            className="ss-clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef?.current?.focus();
            }}
          >
            <X size={15} />
          </button>
        ) : (
          <kbd>Ctrl K</kbd>
        )}
      </label>
      {open && (
        <ul className="ss-results" id={listId} role="listbox" aria-label="Search suggestions">
          {!query && (
            <li className="ss-label" role="presentation">
              Popular subjects
            </li>
          )}
          {results.length === 0 && (
            <li className="ss-empty" role="presentation">
              No match yet — try a subject code like “OS”.
            </li>
          )}
          {results.map((item, i) => (
            <li
              key={item.key}
              id={listId + item.key}
              role="option"
              aria-selected={i === active}
              className={i === active ? "is-active" : ""}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(item)}
            >
              <span className={"ss-icon " + item.kind}>
                {item.kind === "subject" ? <FileText size={16} /> : <ListChecks size={16} />}
              </span>
              <span className="ss-copy">
                <strong>{item.title}</strong>
                <small>{item.meta}</small>
              </span>
              {i === active && <CornerDownLeft size={15} className="ss-enter" aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
