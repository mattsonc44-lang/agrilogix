import { useState, useMemo } from "react";
import { cropColor, f$ } from "../../utils.js";

// ── Harvest: every crop and field at once ──────────────────────────────────
// Top: one row per crop (acres, projected vs recorded yield, revenue).
// Click a crop (or use the filters) to narrow the field list below. Bushels
// can be typed per field, or — with one crop selected — as a total that's
// split across those fields by acres. Saved into fieldHistory
// (source:"manual"), the same record AgriScale weigh tickets fill.
export function FarmHarvestView({ fields, activeYear, fieldHistory, onApplyHarvest }) {
  const entities = [...new Set(fields.map(f => f.entity).filter(Boolean))];
  const [cropFilter, setCropFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [pending, setPending] = useState({}); // field.common -> bushels (string)
  const [splitTotal, setSplitTotal] = useState("");
  const [saved, setSaved] = useState(false);

  const recorded = f => parseFloat(fieldHistory?.[f.common]?.[activeYear]?.bushels) || 0;
  const source = f => fieldHistory?.[f.common]?.[activeYear]?.source;
  const num = v => { const n = parseFloat(String(v).replace(/[,\s]/g, "")); return isFinite(n) ? n : null; };
  const buOf = f => pending[f.common] !== undefined ? (num(pending[f.common]) ?? 0) : recorded(f);
  const projBuAc = f => +f.income?.bushelProjection || 0;
  const price = f => +f.income?.currentPrice || 0;

  const inEntity = entityFilter === "all" ? fields : fields.filter(f => f.entity === entityFilter);
  const crops = useMemo(() => {
    const m = {};
    inEntity.forEach(f => { const c = f.crop || "Unplanned"; (m[c] = m[c] || []).push(f); });
    return Object.entries(m).sort((a, b) => b[1].reduce((s, f) => s + f.acres, 0) - a[1].reduce((s, f) => s + f.acres, 0));
  }, [inEntity]);
  const shown = cropFilter === "all" ? inEntity : inEntity.filter(f => (f.crop || "Unplanned") === cropFilter);

  const sum = (list, fn) => list.reduce((s, f) => s + fn(f), 0);
  const stats = list => {
    const acres = sum(list, f => f.acres);
    const done = list.filter(f => buOf(f) > 0);
    const doneAcres = sum(done, f => f.acres);
    const bu = sum(done, buOf);
    return {
      n: list.length, acres, doneN: done.length, doneAcres, bu,
      buAc: doneAcres > 0 ? bu / doneAcres : null,
      projBuAc: acres > 0 ? sum(list, f => projBuAc(f) * f.acres) / acres : null,
      revenue: sum(done, f => buOf(f) * price(f)),
    };
  };
  const total = stats(inEntity);

  const change = (f, v) => setPending(p => {
    const n = { ...p };
    const parsed = num(v);
    if (String(v).trim() === "" && !recorded(f)) delete n[f.common];
    else if (parsed !== null && Math.abs(parsed - recorded(f)) < 0.005) delete n[f.common];
    else n[f.common] = v;
    return n;
  });
  const applySplit = () => {
    const t = num(splitTotal); const acres = sum(shown, f => f.acres);
    if (!t || !acres) return;
    setPending(p => { const n = { ...p }; shown.forEach(f => { n[f.common] = String(Math.round(t / acres * f.acres * 100) / 100); }); return n; });
    setSplitTotal("");
  };
  const pendingCount = Object.values(pending).filter(v => num(v) !== null).length; // a box cleared mid-edit doesn't count
  const save = () => {
    const updates = {};
    Object.entries(pending).forEach(([common, v]) => { const n = num(v); if (n !== null) updates[common] = n; });
    if (Object.keys(updates).length) onApplyHarvest(updates);
    setPending({}); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };

  const mono = { fontFamily: "'IBM Plex Mono',monospace", textAlign: "right" };
  const th = { padding: "7px 10px", fontSize: 9, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, textAlign: "right", whiteSpace: "nowrap" };
  const yieldColor = (a, p) => a == null || !p ? "#527a38" : a >= p ? "#1a6010" : "#c05010";
  const pill = (active, onClick, label, color) => (
    <button onClick={onClick} style={{ padding: "5px 12px", borderRadius: 14, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'Barlow',sans-serif",
      border: `1px solid ${active ? (color || "#2a7010") : "#ccdda0"}`, background: active ? (color || "#2a7010") : "#fff", color: active ? "#fff" : "#5a7a48" }}>{label}</button>
  );

  if (!fields.length) return <div style={{ padding: 40, textAlign: "center", color: "#7a9260" }}>Add fields first.</div>;

  return (
    <div style={{ maxWidth: 1100 }}>
      <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, color: "#1a3010" }}>{activeYear} harvest</div>
      <div style={{ fontSize: 12, color: "#7a9260", margin: "3px 0 14px" }}>
        {total.doneN} of {total.n} fields recorded · {total.doneAcres.toFixed(0)} of {total.acres.toFixed(0)} ac
        {total.buAc != null && <> · {Math.round(total.bu).toLocaleString()} bu</>}
        {total.revenue > 0 && <> · {f$(total.revenue)} at your projected prices</>}
      </div>

      {entities.length > 1 && (
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
          {pill(entityFilter === "all", () => setEntityFilter("all"), "Whole farm")}
          {entities.map(e => <span key={e}>{pill(entityFilter === e, () => setEntityFilter(e), e)}</span>)}
        </div>
      )}

      {/* By crop — click a row to filter the fields below */}
      <div style={{ background: "#fff", border: "1px solid #ccdda8", borderRadius: 8, overflow: "auto", marginBottom: 16 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ background: "#1e3a18", color: "#c8e8a0" }}>
            <th style={{ ...th, textAlign: "left" }}>Crop</th><th style={th}>Fields</th><th style={th}>Acres</th>
            <th style={th}>Recorded</th><th style={th}>Bushels</th><th style={th}>Bu/ac</th><th style={th}>Projected bu/ac</th><th style={th}>Revenue</th>
          </tr></thead>
          <tbody>
            {crops.map(([c, list]) => {
              const s = stats(list); const active = cropFilter === c;
              return (
                <tr key={c} onClick={() => setCropFilter(active ? "all" : c)} title={active ? "Show all crops" : `Show only ${c}`}
                  style={{ cursor: "pointer", borderBottom: "1px solid #eef3e6", background: active ? "#eef6e2" : undefined }}>
                  <td style={{ padding: "6px 10px" }}>
                    <span style={{ background: cropColor(c), color: "#fff", borderRadius: 3, padding: "2px 9px", fontSize: 11, fontWeight: 700 }}>{c}</span>
                  </td>
                  <td style={{ ...mono, padding: "6px 10px" }}>{s.n}</td>
                  <td style={{ ...mono, padding: "6px 10px" }}>{s.acres.toFixed(0)}</td>
                  <td style={{ padding: "6px 10px", textAlign: "right" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 60, height: 6, background: "#eef3e6", borderRadius: 3, display: "inline-block" }}>
                        <span style={{ display: "block", height: 6, borderRadius: 3, background: "#5a9a3a", width: `${s.acres ? s.doneAcres / s.acres * 100 : 0}%` }} />
                      </span>
                      <span style={{ fontSize: 11, color: "#527a38", minWidth: 34 }}>{s.doneN}/{s.n}</span>
                    </span>
                  </td>
                  <td style={{ ...mono, padding: "6px 10px" }}>{s.bu > 0 ? Math.round(s.bu).toLocaleString() : "—"}</td>
                  <td style={{ ...mono, padding: "6px 10px", fontWeight: 700, color: yieldColor(s.buAc, s.projBuAc) }}>{s.buAc != null ? s.buAc.toFixed(1) : "—"}</td>
                  <td style={{ ...mono, padding: "6px 10px", color: "#7a9260" }}>{s.projBuAc ? s.projBuAc.toFixed(1) : "—"}</td>
                  <td style={{ ...mono, padding: "6px 10px", color: "#1a6010" }}>{s.revenue > 0 ? f$(s.revenue) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot><tr style={{ background: "#f2f7ea", fontWeight: 700, borderTop: "2px solid #c8d4b8" }}>
            <td style={{ padding: "7px 10px" }}>All crops</td>
            <td style={{ ...mono, padding: "7px 10px" }}>{total.n}</td>
            <td style={{ ...mono, padding: "7px 10px" }}>{total.acres.toFixed(0)}</td>
            <td style={{ ...mono, padding: "7px 10px", fontSize: 11 }}>{total.doneN}/{total.n}</td>
            <td style={{ ...mono, padding: "7px 10px" }}>{total.bu > 0 ? Math.round(total.bu).toLocaleString() : "—"}</td>
            <td style={{ ...mono, padding: "7px 10px" }} colSpan={2} />
            <td style={{ ...mono, padding: "7px 10px", color: "#1a6010" }}>{total.revenue > 0 ? f$(total.revenue) : "—"}</td>
          </tr></tfoot>
        </table>
      </div>

      {/* Crop filter + field list */}
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        <span style={{ fontSize: 10, color: "#6a8a50", textTransform: "uppercase", letterSpacing: 0.8, marginRight: 4 }}>Fields</span>
        {pill(cropFilter === "all", () => setCropFilter("all"), "All crops")}
        {crops.map(([c]) => <span key={c}>{pill(cropFilter === c, () => setCropFilter(cropFilter === c ? "all" : c), c, cropColor(c))}</span>)}
        {cropFilter !== "all" && shown.length > 1 && (
          <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#527a38" }}>
            Split a total across these {shown.length} fields:
            <input value={splitTotal} onChange={e => setSplitTotal(e.target.value)} inputMode="decimal" placeholder="total bu"
              onKeyDown={e => { if (e.key === "Enter") applySplit(); }}
              style={{ width: 100, ...mono, border: "1px solid #b8d09a", borderRadius: 4, padding: "4px 8px", fontSize: 12 }} />
            <button onClick={applySplit} disabled={!num(splitTotal)} style={{ background: "#fff", border: "1px solid #5a9040", borderRadius: 4, padding: "4px 10px", fontSize: 12, cursor: "pointer", color: "#2a6a18" }}>Split by acres</button>
          </span>
        )}
      </div>

      <div style={{ background: "#fff", border: "1px solid #ccdda8", borderRadius: 8, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ background: "#1e3a18", color: "#c8e8a0" }}>
            <th style={{ ...th, textAlign: "left" }}>Field</th>
            {entities.length > 1 && entityFilter === "all" && <th style={{ ...th, textAlign: "left" }}>Entity</th>}
            {cropFilter === "all" && <th style={{ ...th, textAlign: "left" }}>Crop</th>}
            <th style={th}>Acres</th><th style={th}>Bushels</th><th style={th}>Bu/ac</th><th style={th}>Projected</th><th style={th}>Revenue</th>
          </tr></thead>
          <tbody>
            {shown.map((f, i) => {
              const bu = buOf(f); const p = pending[f.common];
              const buAc = bu > 0 && f.acres > 0 ? bu / f.acres : null;
              const shownVal = p !== undefined ? p : (recorded(f) ? String(Math.round(recorded(f) * 100) / 100) : "");
              return (
                <tr key={f.id} style={{ background: i % 2 ? "#fff" : "#f9fbf6", borderBottom: "1px solid #eef3e6" }}>
                  <td style={{ padding: "5px 10px", fontWeight: 600, color: "#1a3010" }}>
                    {f.common}{f.fieldNum && String(f.fieldNum).trim() ? <span style={{ fontWeight: 400, fontSize: 10, color: "#7a9a60" }}> #{f.fieldNum}</span> : null}
                    {source(f) && source(f) !== "manual" && p === undefined && <span title="From AgriScale weigh tickets" style={{ marginLeft: 6, fontSize: 9, color: "#2a5a8a", background: "#e6f0fa", borderRadius: 8, padding: "1px 6px", fontWeight: 600 }}>scale</span>}
                  </td>
                  {entities.length > 1 && entityFilter === "all" && <td style={{ padding: "5px 10px", color: "#527a38" }}>{f.entity}</td>}
                  {cropFilter === "all" && <td style={{ padding: "5px 10px" }}>{f.crop ? <span style={{ background: cropColor(f.crop), color: "#fff", borderRadius: 3, padding: "1px 7px", fontSize: 10, fontWeight: 600 }}>{f.crop}</span> : <span style={{ color: "#c8d0bc" }}>—</span>}</td>}
                  <td style={{ ...mono, padding: "5px 10px" }}>{f.acres.toFixed(1)}</td>
                  <td style={{ padding: "4px 10px", textAlign: "right" }}>
                    <input value={shownVal} onChange={e => change(f, e.target.value)} onFocus={e => e.target.select()} inputMode="decimal" placeholder="—"
                      style={{ width: 100, ...mono, fontSize: 12, border: `1px solid ${p !== undefined ? "#e0a030" : "#d4e0c4"}`, background: p !== undefined ? "#fff8e6" : "#fff", borderRadius: 4, padding: "4px 8px", outline: "none" }} />
                  </td>
                  <td style={{ ...mono, padding: "5px 10px", fontWeight: 600, color: yieldColor(buAc, projBuAc(f)) }}>{buAc != null ? buAc.toFixed(1) : "—"}</td>
                  <td style={{ ...mono, padding: "5px 10px", color: "#7a9260" }}>{projBuAc(f) ? projBuAc(f).toFixed(1) : "—"}</td>
                  <td style={{ ...mono, padding: "5px 10px", color: "#1a6010" }}>{bu > 0 && price(f) ? f$(bu * price(f)) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ position: "sticky", bottom: 0, marginTop: 12, display: "flex", alignItems: "center", gap: 10, padding: "10px 0", background: "#f1f5eb" }}>
        <button onClick={save} disabled={!pendingCount}
          style={{ background: pendingCount ? "#2a7a18" : "#aac890", border: "none", borderRadius: 5, padding: "8px 20px", fontSize: 13, fontWeight: 600, cursor: pendingCount ? "pointer" : "default", color: "#fff", fontFamily: "'Barlow',sans-serif" }}>
          {pendingCount ? `Save ${pendingCount} field${pendingCount !== 1 ? "s" : ""}` : saved ? "✓ Saved" : "Save changes"}
        </button>
        {Object.keys(pending).length > 0 && <button onClick={() => setPending({})} style={{ background: "none", border: "1px solid #c8d4b8", borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "#527a38", fontFamily: "'Barlow',sans-serif" }}>Discard</button>}
        <span style={{ fontSize: 11, color: "#8a9a70" }}>Bu/ac is green at or above projection, orange below. Revenue uses each field's projected price.</span>
      </div>
    </div>
  );
}
