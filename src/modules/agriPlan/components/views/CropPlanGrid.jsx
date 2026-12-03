import { useState, useMemo } from "react";
import { PERMS } from "../../../../core/permissions.js";
import { getCropProfitability } from "../../calc.js";
import { PlanCropPicker } from "../PlanCropPicker.jsx";
import { ALL_CROPS } from "../../constants.js";
import { ps } from "../../planState.js";
import { findSameField } from "../../planYear.js";
import { getCropSuggestions, getFertilityWarning, getRotationRules, getYieldForYear, resolveFieldHistoryEntry } from "../../rotation.js";
import { cropColor, f$ } from "../../utils.js";

const HISTORY_COLS = 4; // past years shown, ending with the active year

// ── Crop Plan ──────────────────────────────────────────────────────────────
// One grid: each field's crops for the last few years, then next year's plan.
// The plan column is next year's real plan: once next year exists, picking a
// crop saves it there right away. Before that, each field shows the rotation
// suggestion (dashed) and "Save plan" creates next year from this one.
export function CropPlanGrid({ fields, nextFields, nextYearExists, fieldHistory, activeYear, fieldRestrictions, soilTests, tenantId, onPlan, onOpenField, onOpenYear, perms }) {
  const p = perms || PERMS.owner;
  const nextYear = String(+activeYear + 1);
  const histYears = Array.from({ length: HISTORY_COLS }, (_, i) => String(+activeYear - HISTORY_COLS + 1 + i));
  const cropOpts = ps.tenantCrops || ALL_CROPS;
  const soilKey = c => (c || "").replace(/[.#$[\]/]/g, "_").replace(/\s+/g, "_");
  const [draft, setDraft] = useState({}); // fieldId -> crop picked before next year exists
  const [search, setSearch] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const rows = useMemo(() => fields.map(f => {
    const entry = resolveFieldHistoryEntry(f, fieldHistory[f.common] || {}, tenantId);
    // This year's crop counts as history for next year's rotation, even if it
    // was never typed into the field's history list.
    const history = { ...(entry?.history || {}) };
    if (f.crop && !history[activeYear]) history[activeYear] = f.crop;
    const histEntry = Object.keys(history).length ? { ...(entry || {}), common: f.common, history } : null;
    const suggestions = getCropSuggestions(histEntry, activeYear, fieldRestrictions, f.common);
    const top = suggestions.find(s => s.eligible) || null;
    const saved = nextYearExists ? findSameField(nextFields || [], f) : null;
    return { field: f, history, histEntry, top, saved, soil: (soilTests || {})[soilKey(f.common)] || null };
  }), [fields, fieldHistory, activeYear, fieldRestrictions, soilTests, tenantId, nextFields, nextYearExists]);

  // What the plan cell shows, and whether it's saved or only suggested.
  const planFor = r => {
    if (nextYearExists) return { crop: r.saved?.crop || "", suggested: false };
    if (draft[r.field.id] !== undefined) return { crop: draft[r.field.id], suggested: false };
    return { crop: r.top?.crop || "", suggested: true };
  };
  const warningFor = (r, crop) => {
    if (!crop) return null;
    const checker = getRotationRules()[crop];
    const v = checker ? checker(r.history, nextYear) : [];
    return [v[0], ...getFertilityWarning(crop, r.soil)].filter(Boolean).join(" · ") || null;
  };
  const entryFor = (r, crop) => ({ common: r.field.common, fieldNum: r.field.fieldNum, acres: r.field.acres, crop });

  const pick = (r, crop) => {
    if (nextYearExists) onPlan([entryFor(r, crop)]);
    else setDraft(d => ({ ...d, [r.field.id]: crop }));
  };
  const saveAll = () => onPlan(rows.map(r => entryFor(r, planFor(r).crop)));
  const fillBlanks = () => {
    const blanks = rows.filter(r => !planFor(r).crop && r.top).map(r => entryFor(r, r.top.crop));
    if (blanks.length) onPlan(blanks);
  };

  const q = search.trim().toLowerCase();
  const shown = rows.filter(r => (!q || `${r.field.common} ${r.field.farm} ${r.field.entity}`.toLowerCase().includes(q))
    && (!onlyFlagged || warningFor(r, planFor(r).crop)));
  const groups = [];
  shown.forEach(r => {
    const g = r.field.entity || "Fields";
    if (!groups.length || groups[groups.length - 1].name !== g) groups.push({ name: g, rows: [] });
    groups[groups.length - 1].rows.push(r);
  });

  // Summary of the plan as it stands
  const planned = rows.map(r => ({ r, ...planFor(r) }));
  const plannedCount = planned.filter(x => x.crop).length;
  const flagged = planned.filter(x => warningFor(x.r, x.crop)).length;
  const blanksWithSuggestion = nextYearExists ? rows.filter(r => !planFor(r).crop && r.top).length : 0;
  const acresByCrop = {};
  planned.forEach(({ r, crop }) => { if (crop) acresByCrop[crop] = (acresByCrop[crop] || 0) + (+r.field.acres || 0); });
  let netTotal = null;
  if (p.canViewCosts) {
    netTotal = 0;
    let any = false;
    planned.forEach(({ r, crop }) => { const pr = crop ? getCropProfitability(crop, r.field.acres, r.field.common) : null; if (pr?.projNet != null && (pr.projRev || pr.expenses)) { netTotal += pr.projNet; any = true; } });
    if (!any) netTotal = null;
  }

  const th = { padding: "7px 10px", textAlign: "left", fontSize: 9, textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 700, whiteSpace: "nowrap" };
  const chip = (crop, faded) => crop
    ? <span style={{ background: cropColor(crop), padding: "2px 8px", borderRadius: 3, fontSize: 10, color: "#fff", fontWeight: 600, opacity: faded ? 0.75 : 1, whiteSpace: "nowrap" }}>{crop}</span>
    : <span style={{ color: "#c8d0bc", fontSize: 11 }}>—</span>;

  if (!fields.length) return <div style={{ padding: 40, textAlign: "center", color: "#7a9260" }}>Add fields first — the crop plan is built from your field list.</div>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 22, color: "#1a3010" }}>{nextYear} crop plan</div>
          <div style={{ fontSize: 12, color: "#7a9260", marginTop: 3 }}>
            {nextYearExists
              ? <>Changes save to the {nextYear} plan right away. {plannedCount} of {rows.length} fields planned{flagged ? `, ${flagged} with a rotation warning` : ""}.</>
              : <>Dashed crops are suggestions from your rotation rules — change any of them, then save. Nothing is saved until you do.</>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {!nextYearExists && <button onClick={saveAll} style={{ background: "#2a7a18", border: "none", borderRadius: 5, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "#fff", fontFamily: "'Barlow',sans-serif" }}>Save {nextYear} plan</button>}
          {nextYearExists && blanksWithSuggestion > 0 && <button onClick={fillBlanks} style={{ background: "#fff", border: "1px solid #5a9040", borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "#2a6a18", fontFamily: "'Barlow',sans-serif" }}>Fill {blanksWithSuggestion} blank{blanksWithSuggestion !== 1 ? "s" : ""} with suggestions</button>}
          {nextYearExists && <button onClick={onOpenYear} style={{ background: "none", border: "1px solid #c8d4b8", borderRadius: 5, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "#527a38", fontFamily: "'Barlow',sans-serif" }}>Open {nextYear} →</button>}
        </div>
      </div>

      {/* Plan summary */}
      {plannedCount > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 12, fontSize: 11, color: "#527a38" }}>
          <span style={{ textTransform: "uppercase", letterSpacing: 0.6, fontSize: 9, marginRight: 4 }}>{nextYear}{nextYearExists ? "" : " (draft)"}</span>
          {Object.entries(acresByCrop).sort((a, b) => b[1] - a[1]).map(([c, ac]) => (
            <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#fff", border: "1px solid #dde8cc", borderRadius: 12, padding: "2px 9px 2px 4px" }}>
              {chip(c)}<span style={{ fontFamily: "'IBM Plex Mono',monospace" }}>{ac.toFixed(0)} ac</span>
            </span>
          ))}
          {netTotal != null && <span style={{ marginLeft: "auto", fontFamily: "'IBM Plex Mono',monospace", fontWeight: 700, color: netTotal >= 0 ? "#1a6010" : "#c02020" }}>Est. net {f$(netTotal, true)}</span>}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <input placeholder="🔍 Find a field…" value={search} onChange={e => setSearch(e.target.value)}
          style={{ border: "1px solid #c8d4b8", borderRadius: 4, padding: "5px 10px", fontSize: 12, fontFamily: "'Barlow',sans-serif", width: 220 }} />
        <label style={{ fontSize: 12, color: "#527a38", display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
          <input type="checkbox" checked={onlyFlagged} onChange={e => setOnlyFlagged(e.target.checked)} /> Only fields with a warning
        </label>
      </div>

      <div style={{ background: "#fff", border: "1px solid #ccdda8", borderRadius: 8, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ background: "#1e3a18", color: "#c8e8a0" }}>
            <th style={th}>Field</th>
            {histYears.map(y => <th key={y} style={{ ...th, color: y === activeYear ? "#fff" : undefined }}>{y}{y === activeYear ? " (now)" : ""}</th>)}
            <th style={{ ...th, background: "#2a5a18", color: "#fff" }}>{nextYear} plan</th>
            {p.canViewCosts && <th style={{ ...th, background: "#2a5a18", color: "#fff", textAlign: "right" }}>Est. net</th>}
          </tr></thead>
          <tbody>
            {groups.map(g => [
              groups.length > 1 && (
                <tr key={"g-" + g.name}><td colSpan={histYears.length + 2 + (p.canViewCosts ? 1 : 0)} style={{ background: "#eef4e4", padding: "5px 10px", fontSize: 10, fontWeight: 700, color: "#3a6020", textTransform: "uppercase", letterSpacing: 0.8 }}>
                  {g.name} <span style={{ fontWeight: 500, color: "#7a9260" }}>· {g.rows.reduce((s, r) => s + (+r.field.acres || 0), 0).toFixed(0)} ac</span>
                </td></tr>
              ),
              ...g.rows.map(r => {
                const { crop, suggested } = planFor(r);
                const warn = warningFor(r, crop);
                const prof0 = p.canViewCosts && crop ? getCropProfitability(crop, r.field.acres, r.field.common) : null;
                // No APH yield for this crop, or no prices and no costs → show — rather than $0.
                const prof = prof0 && prof0.projNet != null && (prof0.projRev || prof0.expenses) ? prof0 : null;
                return (
                  <tr key={r.field.id} style={{ borderBottom: "1px solid #eef3e6" }}>
                    <td style={{ padding: "6px 10px", minWidth: 170 }}>
                      <button onClick={() => onOpenField(r.field)} title="Open field" style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontWeight: 600, color: "#1a3010", fontSize: 12, fontFamily: "'Barlow',sans-serif", textAlign: "left" }}>
                        {r.field.common}{r.field.fieldNum && String(r.field.fieldNum).trim() ? <span style={{ fontSize: 10, color: "#7a9a60", fontWeight: 400 }}> #{r.field.fieldNum}</span> : null}
                      </button>
                      <div style={{ fontSize: 10, color: "#8a9a70" }}>
                        {(+r.field.acres || 0).toFixed(0)} ac{r.field.farm ? ` · ${r.field.farm}` : ""}
                        {r.soil && <span title={`Soil test ${r.soil.date ? new Date(r.soil.date).toLocaleDateString() : ""}`}> · pH {r.soil.ph || "—"} P {r.soil.phosphorus || "—"} K {r.soil.potassium || "—"}</span>}
                      </div>
                    </td>
                    {histYears.map(y => {
                      const c = r.history[y];
                      const yld = c ? getYieldForYear(r.field, fieldHistory, y) : null;
                      return (
                        <td key={y} style={{ padding: "6px 10px", background: y === activeYear ? "#f8fbf3" : undefined }}>
                          {chip(c, y !== activeYear)}
                          {yld && <div style={{ fontSize: 9, color: "#8a9a70", marginTop: 2 }}>{yld} bu/ac</div>}
                        </td>
                      );
                    })}
                    <td style={{ padding: "5px 10px", background: "#f4f9ec" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <PlanCropPicker value={crop} onChange={c => pick(r, c)} suggested={suggested && !!crop}
                          cropOpts={cropOpts} acres={r.field.acres} fieldCommon={r.field.common}
                          warnFor={c => warningFor(r, c)} canViewCosts={p.canViewCosts} />
                        {warn && <span title={warn} style={{ fontSize: 12, cursor: "help" }}>⚠️</span>}
                      </div>
                      {warn && <div style={{ fontSize: 9, color: "#a06010", marginTop: 2, maxWidth: 240 }}>{warn}</div>}
                      {!warn && nextYearExists && !crop && r.top && <div style={{ fontSize: 9, color: "#8a9a70", marginTop: 2 }}>suggested: {r.top.crop}</div>}
                    </td>
                    {p.canViewCosts && (
                      <td style={{ padding: "5px 10px", background: "#f4f9ec", textAlign: "right", fontFamily: "'IBM Plex Mono',monospace", whiteSpace: "nowrap" }}>
                        {prof
                          ? <><div style={{ fontSize: 12, fontWeight: 700, color: prof.projNet >= 0 ? "#1a6010" : "#c02020" }}>{f$(prof.projNet, true)}</div>
                              <div style={{ fontSize: 9, color: "#8a9a70" }}>guar {f$(prof.guarNet, true)}</div></>
                          : <span title={prof0?.aphNote || "No price or cost data"} style={{ color: "#a8b498", fontSize: 10, cursor: "help" }}>—{prof0 && prof0.projNet == null ? <div style={{ fontSize: 9 }}>no APH yet</div> : null}</span>}
                      </td>
                    )}
                  </tr>
                );
              }),
            ])}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 10, color: "#8a9a70", marginTop: 8, fontStyle: "italic" }}>
        ⚠️ marks a rotation-rule or soil-fertility conflict — it's a warning only, nothing is blocked.
        {p.canViewCosts && " Est. net uses your APH and 💲 crop prices (Settings); fields without them show —."}
      </div>
    </div>
  );
}
