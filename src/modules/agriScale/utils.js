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
// ── Helpers ───────────────────────────────────────────────────────
export const fmtWt = (lbs, unit, bushelLbs=60) => {
if(unit==="TONS") return { value:(lbs/2000).toFixed(2), label:"TONS" };
if(unit==="BU") return { value:(lbs/(bushelLbs||60)).toFixed(1), label:"BU" };
return { value:lbs.toLocaleString("en-US",{maximumFractionDigits:0}), label:"LBS" };
};
