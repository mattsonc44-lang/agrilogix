import { CROP_COLORS } from "./constants.js";

// ── Decimal-safe numeric text input sanitizer ────────────────────────────────
// Plain <input type="number"> is a native browser control whose typing behavior
// varies by OS/browser locale — some locales reject "." as a decimal separator
// entirely, which makes it look like the field only accepts one digit at a time
// and forces you to use the up/down spinner instead. Using type="text" with this
// sanitizer sidesteps that: it strips anything that isn't a digit or a single
// decimal point, so acres like "156.2" always type normally everywhere.
export function decOnly(v) {
  let x = (v || "").replace(/[^0-9.]/g, "");
  const parts = x.split(".");
  if (parts.length > 2) x = parts[0] + "." + parts.slice(1).join("");
  return x;
}
// ── Farm-scoped path helpers ────────────────────────────────────────────────
// AgriPlan supports multiple farming entities per tenant (e.g. "Flat Acre Farms"
// and "Via Terra") the same way FieldLog and AgriScale already do: the "default"
// farm keeps the original unscoped path for backward compatibility, any other
// farm gets its own tenants/{tenantId}/farms/{farmId}/ subtree.
export function apBase(tenantId, farmId) {
  const seg = (farmId && farmId !== "default") ? `farms/${farmId}/` : "";
  return `tenants/${tenantId}/${seg}agriPlan`;
}
export function flBase(tenantId, farmId) {
  const seg = (farmId && farmId !== "default") ? `farms/${farmId}/` : "";
  return `tenants/${tenantId}/${seg}fieldlog`;
}
export const f$=(n,neg)=>{const abs=Math.abs(n);const str="$"+abs.toLocaleString("en-US",{maximumFractionDigits:0});return neg&&n<0?"("+str+")":str;};
export const f2=n=>(+n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
export function cropColor(crop) { return CROP_COLORS[crop] || "#aabbaa"; }
export function getRevKey(field, year) {
  return field.common + '|' + field.legal + '|' + year;
}
