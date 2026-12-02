import { REDACTED } from "../../../../core/permissions.js";
import { f$, f2 } from "../../utils.js";
import { CROP_COLORS } from "../../constants.js";
import { SCard } from "../SCard.jsx";

// Landing page: the farm's totals for the year, shortcuts to the jobs done most
// (planning next year, entering costs), and acres by crop.
export function OverviewView({ fields, totals, contractedTotals, perms, activeYear, onGo, onAddField }) {
  const nextYear = String((parseInt(activeYear) || new Date().getFullYear()) + 1);
  const cropAcres = {};
  fields.forEach(f => { const c = f.crop || "Unplanned"; cropAcres[c] = (cropAcres[c] || 0) + (f.acres || 0); });
  const crops = Object.entries(cropAcres).sort((a, b) => b[1] - a[1]);
  const maxAc = crops[0]?.[1] || 1;
  const card = { background: "#fff", border: "1px solid #ccdda8", borderRadius: 8, padding: "16px 18px", boxShadow: "0 1px 4px rgba(30,58,24,0.07)" };
  const action = (icon, title, sub, onClick) => (
    <button onClick={onClick} style={{ ...card, textAlign: "left", cursor: "pointer", display: "flex", gap: 14, alignItems: "center", fontFamily: "'Barlow',sans-serif", width: "100%" }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = "#4a9030"; }} onMouseLeave={e => { e.currentTarget.style.borderColor = "#ccdda8"; }}>
      <span style={{ fontSize: 26 }}>{icon}</span>
      <span style={{ flex: 1 }}>
        <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#1a4010" }}>{title}</span>
        <span style={{ display: "block", fontSize: 12, color: "#7a9260", marginTop: 2 }}>{sub}</span>
      </span>
      <span style={{ fontSize: 18, color: "#4a9030" }}>→</span>
    </button>
  );

  if (fields.length === 0) {
    return (
      <div style={{ ...card, maxWidth: 560, margin: "40px auto", textAlign: "center", padding: 32 }}>
        <div style={{ fontSize: 32 }}>🌾</div>
        <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 20, color: "#1a3010", margin: "8px 0" }}>No fields in {activeYear} yet</div>
        <div style={{ fontSize: 13, color: "#7a9260", marginBottom: 16 }}>Add your fields to start planning crops and costs.</div>
        <button onClick={onAddField} style={{ background: "#4a9030", border: "none", borderRadius: 5, padding: "8px 18px", color: "#fff", fontSize: 13, cursor: "pointer", fontFamily: "'Barlow',sans-serif" }}>+ Add Field</button>
      </div>
    );
  }

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${contractedTotals.bu > 0 ? 6 : 5},1fr)`, gap: 10, marginBottom: 20 }}>
        <SCard label="Acres" val={totals.acres.toFixed(0) + " ac"} color="#2a7010" sub={`${fields.length} field units`} />
        {perms.canViewCosts
          ? <SCard label="Projected Revenue" val={f$(totals.revenue)} color="#1a7010" sub={`$${f2(totals.revenue / (totals.acres || 1))}/ac avg`} />
          : <SCard label="Projected Revenue" val={REDACTED} color="#1a7010" sub="restricted" />}
        {perms.canViewInsurance
          ? <SCard label="Ins. Guarantee" val={f$(totals.guarantee)} color="#7a6010" sub={`$${f2(totals.guarantee / (totals.acres || 1))}/ac avg`} />
          : <SCard label="Ins. Guarantee" val={REDACTED} color="#7a6010" sub="restricted" />}
        {perms.canViewCosts
          ? <SCard label="Total Expenses" val={f$(totals.expenses)} color="#c05010" sub={`$${f2(totals.expenses / (totals.acres || 1))}/ac avg`} />
          : <SCard label="Total Expenses" val={REDACTED} color="#c05010" sub="restricted" />}
        {perms.canViewCosts
          ? <SCard label="Net Income" val={f$(totals.net, true)} color={totals.net >= 0 ? "#1a7010" : "#c02020"} sub="revenue − expenses" />
          : <SCard label="Net Income" val={REDACTED} color="#6a8a50" sub="restricted" />}
        {contractedTotals.bu > 0 && (perms.canViewCosts
          ? <SCard label="Contracted Revenue" val={f$(contractedTotals.revenue)} color="#1e5078" sub={`${contractedTotals.bu.toLocaleString(undefined, { maximumFractionDigits: 0 })} bu forward-sold`} />
          : <SCard label="Contracted Revenue" val={REDACTED} color="#1e5078" sub="restricted" />)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 16, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {action("🌱", `Plan ${nextYear} crops`, "Pick next year's crop for each field — rotation rules and plantbacks are checked for you", () => onGo("rotationPlan"))}
          {perms.canViewCosts && action("💰", "Enter costs", `${activeYear} costs for the whole farm or one entity`, () => onGo("expenses"))}
          {perms.canViewCosts && action("🌾", "Enter harvest", "Record bushels and sale prices", () => onGo("harvest"))}
          {action("📋", "All fields", "Open a field to see its crops, history and costs", () => onGo("table"))}
        </div>
        <div style={card}>
          <div style={{ fontSize: 10, color: "#6a8a50", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>{activeYear} acres by crop</div>
          {crops.map(([c, ac]) => (
            <div key={c} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, padding: "4px 0" }}>
              <span style={{ width: 110, color: "#1a4010", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c}</span>
              <span style={{ flex: 1, background: "#eef3e6", borderRadius: 3, height: 10 }}>
                <span style={{ display: "block", height: 10, borderRadius: 3, width: `${(ac / maxAc) * 100}%`, background: CROP_COLORS[c] || "#6aa040" }} />
              </span>
              <span style={{ width: 64, textAlign: "right", fontFamily: "'IBM Plex Mono',monospace", color: "#527a38" }}>{ac.toFixed(0)} ac</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
