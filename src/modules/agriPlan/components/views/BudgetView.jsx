import { useState, useMemo } from "react";
import { calc, calcFieldActuals, getRate } from "../../calc.js";
import { EXP } from "../../constants.js";
import { ps } from "../../planState.js";
import { f$, f2 } from "../../utils.js";

// ── Budget: costs for the year, budget and actual side by side ──────────────
// Enter a category's total for the whole farm (or one entity); it's split
// across those fields by acres. Budget totals become each field's $/ac
// (expenseOverrides); actual totals become each field's real $ spent
// (actualExpenses). Nothing is saved until "Save changes".
export function BudgetView({ fields, activeYear, fieldHistory, onApplyBudget, onApplyActual, onUseDefaults, onEditDefaults }) {
  const entities = [...new Set(fields.map(f => f.entity).filter(Boolean))];
  const [scope, setScope] = useState("all");
  const [pending, setPending] = useState({}); // "budget:key" | "actual:key" -> string total
  const [savedMsg, setSavedMsg] = useState(false);

  const scoped = scope === "all" ? fields : fields.filter(f => f.entity === scope);
  const acres = scoped.reduce((s, f) => s + (+f.acres || 0), 0);
  const ids = useMemo(() => new Set(scoped.map(f => f.id)), [scoped]);

  const rows = useMemo(() => EXP.map(([key, label]) => {
    const budget = scoped.reduce((s, f) => s + getRate(f, key) * (+f.acres || 0), 0);
    const actual = scoped.reduce((s, f) => s + (parseFloat(f.actualExpenses?.[key]) || 0), 0);
    const hasActual = scoped.some(f => f.actualExpenses?.[key] !== undefined && f.actualExpenses?.[key] !== "");
    const entered = scoped.filter(f => f.expenseOverrides?.[key] !== undefined).length;
    const source = entered === 0 ? "default" : entered === scoped.length ? "entered" : "mixed";
    return { key, label, budget, actual, hasActual, entered, source };
  }), [scoped]);

  const num = v => { const n = parseFloat(String(v).replace(/[$,\s]/g, "")); return isFinite(n) ? n : null; };
  const pendingVal = (kind, key) => pending[`${kind}:${key}`];
  const valueOf = (kind, r) => { const p = pendingVal(kind, r.key); return p !== undefined ? num(p) ?? 0 : (kind === "budget" ? r.budget : r.actual); };
  const change = (kind, r, v) => setPending(p => {
    const n = { ...p }; const cur = kind === "budget" ? r.budget : r.actual; const parsed = num(v);
    if (String(v).trim() === "") delete n[`${kind}:${r.key}`];
    else if (parsed !== null && Math.abs(parsed - cur) < 0.5 && !(kind === "actual" && !r.hasActual && parsed === 0)) delete n[`${kind}:${r.key}`];
    else n[`${kind}:${r.key}`] = v;
    return n;
  });
  const pendingCount = Object.keys(pending).length;

  const save = () => {
    const budget = {}, actual = {};
    Object.entries(pending).forEach(([k, v]) => {
      const [kind, key] = k.split(":"); const total = num(v);
      if (total === null || !acres) return;
      // Budget is a $/ac rate (to the cent); actual keeps the exact rate so the
      // fields' shares add back up to the total that was typed.
      if (kind === "budget") budget[key] = Math.round((total / acres) * 100) / 100;
      else actual[key] = total / acres;
    });
    if (Object.keys(budget).length) onApplyBudget(ids, budget);
    if (Object.keys(actual).length) onApplyActual(ids, actual);
    setPending({}); setSavedMsg(true); setTimeout(() => setSavedMsg(false), 2500);
  };

  const totBudget = rows.reduce((s, r) => s + valueOf("budget", r), 0);
  const totActual = rows.reduce((s, r) => s + valueOf("actual", r), 0);
  const anyActual = rows.some(r => r.hasActual) || Object.keys(pending).some(k => k.startsWith("actual:"));
  const revBudget = scoped.reduce((s, f) => s + calc(f).revenue, 0);
  const acts = scoped.map(f => calcFieldActuals(f, fieldHistory, activeYear));
  const revActual = acts.reduce((s, a) => s + (a.hasRevenue ? a.actualRevenue : 0), 0);
  const harvested = acts.filter(a => a.hasRevenue).length;
  const hasDefaults = Object.values(ps.expRates || {}).some(v => +v > 0) || Object.keys(ps.cropRates || {}).length > 0;

  const cell = { padding: "6px 12px", textAlign: "right", fontFamily: "'IBM Plex Mono',monospace", fontSize: 12 };
  const th = { padding: "8px 12px", fontSize: 9, textTransform: "uppercase", letterSpacing: 0.7, fontWeight: 700, textAlign: "right", whiteSpace: "nowrap" };
  const input = (kind, r) => {
    const p = pendingVal(kind, r.key);
    const cur = kind === "budget" ? r.budget : r.actual;
    const shown = p !== undefined ? p : (kind === "actual" && !r.hasActual ? "" : Math.round(cur).toLocaleString("en-US"));
    return (
      <input value={shown} inputMode="decimal" placeholder={kind === "actual" ? "—" : "0"}
        onChange={e => change(kind, r, e.target.value)}
        onFocus={e => e.target.select()}
        style={{ width: 110, textAlign: "right", border: `1px solid ${p !== undefined ? "#e0a030" : "#d4e0c4"}`, background: p !== undefined ? "#fff8e6" : (kind === "actual" ? "#fdfaf5" : "#fff"),
          borderRadius: 4, padding: "5px 8px", fontSize: 12, fontFamily: "'IBM Plex Mono',monospace", color: "#1a3010", outline: "none" }} />
    );
  };
  const tag = r => {
    const t = { default: ["Default", "#eef3e6", "#5a7a40", "From ⚙ Settings → Default costs per acre (farm or crop)"],
      entered: ["Entered", "#e6f0fa", "#2a5a8a", "Entered for these fields"],
      mixed: [`${r.entered} of ${scoped.length} entered`, "#fdf3e0", "#8a5a10", "Some fields have their own amount, the rest use the default"] }[r.source];
    return <span title={t[3]} style={{ background: t[1], color: t[2], borderRadius: 10, padding: "1px 8px", fontSize: 10, fontWeight: 600, whiteSpace: "nowrap" }}>{t[0]}</span>;
  };

  if (!fields.length) return <div style={{ padding: 40, textAlign: "center", color: "#7a9260" }}>Add fields first — costs are split across your fields by acres.</div>;

  return (
    <div style={{ maxWidth: 1000 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, color: "#1a3010" }}>{activeYear} costs</div>
          <div style={{ fontSize: 12, color: "#7a9260", marginTop: 3, maxWidth: 620 }}>
            Type a category's total for {scope === "all" ? "the whole farm" : scope}. It's split across {scope === "all" ? "every field" : `${scope}'s fields`} by acres
            ({acres.toFixed(0)} ac). Budget is your plan; actual is what was really spent.
          </div>
        </div>
        {onEditDefaults && <button onClick={onEditDefaults} title="Starting $/ac for every field, by crop" style={{ background: "#fff", border: "1px solid #c8d4b8", borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "#527a38", fontFamily: "'Barlow',sans-serif" }}>⚙️ Default costs per acre</button>}
      </div>

      {entities.length > 1 && (
        <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
          {[["all", "Whole farm", fields], ...entities.map(e => [e, e, fields.filter(f => f.entity === e)])].map(([v, l, fs]) => (
            <button key={v} onClick={() => { if (pendingCount && !window.confirm("Discard unsaved changes?")) return; setPending({}); setScope(v); }}
              style={{ padding: "6px 14px", borderRadius: 5, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'Barlow',sans-serif",
                background: scope === v ? "#2a7010" : "#e8f0d8", color: scope === v ? "#fff" : "#2a7010" }}>
              {l} <span style={{ fontWeight: 400, opacity: 0.8 }}>· {fs.reduce((s, f) => s + (+f.acres || 0), 0).toFixed(0)} ac</span>
            </button>
          ))}
        </div>
      )}

      {!hasDefaults && rows.every(r => r.budget === 0) && (
        <div style={{ background: "#fffbe8", border: "1px solid #ecd890", borderRadius: 6, padding: "8px 12px", fontSize: 12, color: "#7a6010", marginBottom: 12 }}>
          No costs yet. Type totals below{onEditDefaults && <>, or set <button onClick={onEditDefaults} style={{ background: "none", border: "none", padding: 0, color: "#2a5a8a", textDecoration: "underline", cursor: "pointer", fontSize: 12 }}>default costs per acre</button> by crop</>}.
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #ccdda8", borderRadius: 8, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#1e3a18", color: "#c8e8a0" }}>
            <th style={{ ...th, textAlign: "left" }}>Category</th>
            <th style={{ ...th, textAlign: "left" }}>Source</th>
            <th style={th}>Budget $</th>
            <th style={th}>$/ac</th>
            <th style={{ ...th, background: "#3a2a18", color: "#f0d0a8" }}>Actual $</th>
            <th style={{ ...th, background: "#3a2a18", color: "#f0d0a8" }}>vs budget</th>
          </tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const b = valueOf("budget", r), a = valueOf("actual", r);
              const showA = r.hasActual || pendingVal("actual", r.key) !== undefined;
              const diff = showA ? a - b : null;
              return (
                <tr key={r.key} style={{ background: i % 2 ? "#fff" : "#f9fbf6", borderBottom: "1px solid #eef3e6" }}>
                  <td style={{ padding: "6px 12px", fontSize: 12, color: "#1a3010", fontWeight: 500 }}>{r.label}</td>
                  <td style={{ padding: "6px 12px" }}>
                    {tag(r)}
                    {r.entered > 0 && <button onClick={() => { if (window.confirm(`Go back to the default ${r.label} cost for these ${r.entered} field(s)?`)) onUseDefaults(ids, r.key); }}
                      title="Remove the entered amount and use the default" style={{ marginLeft: 6, background: "none", border: "none", padding: 0, color: "#7a9260", cursor: "pointer", fontSize: 10, textDecoration: "underline" }}>use default</button>}
                  </td>
                  <td style={cell}>{input("budget", r)}</td>
                  <td style={{ ...cell, color: "#7a9260" }}>{acres ? f2(b / acres) : "—"}</td>
                  <td style={{ ...cell, background: "#fdfaf5" }}>{input("actual", r)}</td>
                  <td style={{ ...cell, background: "#fdfaf5", color: diff == null ? "#c8d0bc" : diff > 0.5 ? "#c02020" : "#1a6010" }}>
                    {diff == null ? "—" : `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${f$(Math.abs(diff))}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot style={{ fontWeight: 700 }}>
            <tr style={{ borderTop: "2px solid #c8d4b8", background: "#f2f7ea" }}>
              <td colSpan={2} style={{ padding: "8px 12px", fontSize: 12 }}>Total costs</td>
              <td style={{ ...cell, color: "#c05010" }}>{f$(totBudget)}</td>
              <td style={{ ...cell, color: "#c05010" }}>{acres ? f2(totBudget / acres) : "—"}</td>
              <td style={{ ...cell, color: "#c05010", background: "#f8f1e6" }}>{anyActual ? f$(totActual) : "—"}</td>
              <td style={{ ...cell, background: "#f8f1e6", color: totActual - totBudget > 0.5 ? "#c02020" : "#1a6010" }}>{anyActual ? `${totActual > totBudget ? "+" : "−"}${f$(Math.abs(totActual - totBudget))}` : "—"}</td>
            </tr>
            <tr style={{ background: "#f2f7ea" }}>
              <td colSpan={2} style={{ padding: "6px 12px", fontSize: 12 }}>Revenue <span style={{ fontWeight: 400, fontSize: 10, color: "#7a9260" }}>{harvested ? `actual = harvest recorded on ${harvested} of ${scoped.length} fields` : "actual fills in as harvest is recorded"}</span></td>
              <td style={{ ...cell, color: "#1a6010" }}>{f$(revBudget)}</td>
              <td style={{ ...cell, color: "#7a9260" }}>{acres ? f2(revBudget / acres) : "—"}</td>
              <td style={{ ...cell, color: "#1a6010", background: "#f8f1e6" }}>{harvested ? f$(revActual) : "—"}</td>
              <td style={{ ...cell, background: "#f8f1e6" }} />
            </tr>
            <tr style={{ background: "#e8f2dc" }}>
              <td colSpan={2} style={{ padding: "8px 12px", fontSize: 13 }}>Net</td>
              <td style={{ ...cell, fontSize: 13, color: revBudget - totBudget >= 0 ? "#1a6010" : "#c02020" }}>{f$(revBudget - totBudget, true)}</td>
              <td style={{ ...cell, color: "#7a9260" }}>{acres ? f2((revBudget - totBudget) / acres) : "—"}</td>
              <td style={{ ...cell, fontSize: 13, background: "#f3eadc", color: revActual - totActual >= 0 ? "#1a6010" : "#c02020" }}>{harvested || anyActual ? f$(revActual - totActual, true) : "—"}</td>
              <td style={{ ...cell, background: "#f3eadc" }} />
            </tr>
          </tfoot>
        </table>
      </div>

      <div style={{ position: "sticky", bottom: 0, marginTop: 12, display: "flex", alignItems: "center", gap: 10, padding: "10px 0", background: "#f1f5eb" }}>
        <button onClick={save} disabled={!pendingCount}
          style={{ background: pendingCount ? "#2a7a18" : "#aac890", border: "none", borderRadius: 5, padding: "8px 20px", fontSize: 13, fontWeight: 600, cursor: pendingCount ? "pointer" : "default", color: "#fff", fontFamily: "'Barlow',sans-serif" }}>
          {pendingCount ? `Save ${pendingCount} change${pendingCount !== 1 ? "s" : ""}` : savedMsg ? "✓ Saved" : "Save changes"}
        </button>
        {pendingCount > 0 && <button onClick={() => setPending({})} style={{ background: "none", border: "1px solid #c8d4b8", borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "#527a38", fontFamily: "'Barlow',sans-serif" }}>Discard</button>}
        <span style={{ fontSize: 11, color: "#8a9a70" }}>Changed amounts are highlighted. Saving sets each field's share by acres — one field can still be changed on its own Costs tab.</span>
      </div>
    </div>
  );
}
