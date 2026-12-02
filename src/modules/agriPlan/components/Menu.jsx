import { useEffect, useRef, useState } from "react";

// Small dropdown menu for the AgriPlan header (⚙ settings, ⋯ export).
// items: [{ label, onClick, hint?, danger? } | "divider"] — falsy entries are skipped.
export function Menu({ label, title, items, align = "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  // Drop falsy items, then dividers at the ends or doubled up.
  const list = items.filter(Boolean).filter((it, i, a) => it !== "divider" || (i > 0 && i < a.length - 1 && a[i - 1] !== "divider"));
  if (!list.length) return null;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)} title={title} aria-haspopup="menu" aria-expanded={open}
        style={{ background: open ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)", border: "1px solid #3a6028", borderRadius: 4,
          padding: "5px 12px", color: "#c8e8a0", fontSize: 12, cursor: "pointer", fontFamily: "'Barlow',sans-serif" }}>
        {label}
      </button>
      {open && (
        <div role="menu" style={{ position: "absolute", top: "calc(100% + 6px)", [align]: 0, zIndex: 50, minWidth: 250,
          background: "#fff", border: "1px solid #c8d4b8", borderRadius: 8, boxShadow: "0 8px 24px rgba(20,40,10,0.18)", padding: 4 }}>
          {list.map((it, i) => it === "divider"
            ? <div key={i} style={{ height: 1, background: "#e0eccc", margin: "4px 6px" }} />
            : <button key={i} role="menuitem" onClick={() => { setOpen(false); it.onClick(); }}
                style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", borderRadius: 5,
                  padding: "8px 12px", cursor: "pointer", fontFamily: "'Barlow',sans-serif", fontSize: 13,
                  color: it.danger ? "#b02020" : "#1a3010" }}
                onMouseEnter={e => { e.currentTarget.style.background = it.danger ? "#fdf0f0" : "#eef5e4"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "none"; }}>
                {it.label}
                {it.hint && <div style={{ fontSize: 11, color: "#7a9260", marginTop: 1 }}>{it.hint}</div>}
              </button>)}
        </div>
      )}
    </div>
  );
}

// Segmented control for the pages inside a section (e.g. Budget: Expenses | Harvest).
export function SubTabs({ tabs, value, onChange }) {
  return (
    <div style={{ display: "inline-flex", background: "#e6eed8", borderRadius: 6, padding: 3, gap: 2, marginBottom: 16 }}>
      {tabs.filter(Boolean).map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)}
          style={{ border: "none", borderRadius: 4, padding: "6px 16px", cursor: "pointer", fontSize: 12, fontFamily: "'Barlow',sans-serif",
            fontWeight: value === v ? 700 : 500, background: value === v ? "#fff" : "transparent", color: value === v ? "#1a4010" : "#527a38",
            boxShadow: value === v ? "0 1px 3px rgba(30,58,24,0.15)" : "none" }}>
          {l}
        </button>
      ))}
    </div>
  );
}
