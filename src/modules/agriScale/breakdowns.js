// ── Breakdown by Insurance Unit / Field / Crop — used by both the on-screen
// REPORT tab and the printable report. Each load already carries its own
// insuranceUnit, fieldId (via the field it's stored on) and grainName/grainBushelLbs
// at the time it was recorded, so this is a straight group-and-sum with no lookups.
function buildUnitFieldCropBreakdown(fields) {
// Field-level totals first — this is the whole field's bushels/acres regardless
// of how its loads split across insurance units or crops, so "field bu/ac" means
// the same thing on every row for that field rather than a per-unit fraction.
const fieldTotals = {};
const unitAcresByField = {};
(fields||[]).forEach(field=>{
const totBu = (field.loads||[]).filter(Boolean).reduce((s,l)=>s+l.net/(l.grainBushelLbs||60),0);
const acres = parseFloat(field.acres)||0;
fieldTotals[field.name] = { totBu, acres, yieldPerAc: acres>0 ? totBu/acres : null };
// Insurance units are stored as {name,acres} (older data may just be plain name strings —
// those have no acres info, so unit-level yield falls back to "—" for them).
const uMap = {};
(field.insuranceUnits||[]).forEach(u=>{
if(typeof u==="string" || !u?.name) return;
const a = parseFloat(u.acres)||0;
if(a>0) uMap[u.name] = a;
});
unitAcresByField[field.name] = uMap;
});
const rows = {};
(fields||[]).forEach(field=>{
(field.loads||[]).filter(Boolean).forEach(load=>{
const unit = (load.insuranceUnit && load.insuranceUnit!=="none") ? load.insuranceUnit : "None";
const crop = load.grainName || "—";
const key = `${field.name}||${unit}||${crop}`;
if(!rows[key]) rows[key] = {
fieldName:field.name, unit, crop, loads:0, totLbs:0, totBu:0, grainPrice:field.grainPrice, acres:parseFloat(field.acres)||0,
fieldYieldPerAc: fieldTotals[field.name]?.yieldPerAc ?? null,
unitAcres: unitAcresByField[field.name]?.[unit] ?? null,
};
rows[key].loads += 1;
rows[key].totLbs += load.net;
rows[key].totBu += load.net/(load.grainBushelLbs||60);
});
});
Object.values(rows).forEach(r=>{ r.unitYieldPerAc = (r.unitAcres>0) ? r.totBu/r.unitAcres : null; });
return Object.values(rows).sort((a,b)=>
(a.fieldName||"").localeCompare(b.fieldName||"", undefined,{numeric:true,sensitivity:"base"})
|| a.unit.localeCompare(b.unit)
|| a.crop.localeCompare(b.crop)
);
}
// ── Breakdown by Insurance Unit, THEN Field — same underlying load data as
// buildUnitFieldCropBreakdown above, just re-grouped so the insurance unit is
// the top-level heading and each field that fed into it is a sub-row beneath
// it, with its own bushels/acres/yield. Fields with no insurance unit set are
// left out entirely (that's what "Summary by Field" above already covers).
// Grouping only works if the same unit name is typed identically on every
// field that belongs to it (e.g. "Unit 4021-A" everywhere) — this is a
// straight string match, there is no separate "unit" record to link to.
export function buildUnitBreakdown(fields) {
const units = {};
(fields||[]).forEach(field=>{
// acres this field contributes to each of its named units
const unitAcresMap = {};
(field.insuranceUnits||[]).forEach(u=>{
if(typeof u==="string" || !u?.name) return;
const a = parseFloat(u.acres)||0;
if(a>0) unitAcresMap[u.name] = a;
});
// this field's loads grouped by unit+crop
const fieldRows = {};
(field.loads||[]).filter(Boolean).forEach(load=>{
const unit = (load.insuranceUnit && load.insuranceUnit!=="none") ? load.insuranceUnit : "None";
if(unit==="None") return;
const crop = load.grainName || "—";
const key = `${unit}||${crop}`;
if(!fieldRows[key]) fieldRows[key] = { unit, crop, loads:0, totLbs:0, totBu:0 };
fieldRows[key].loads += 1;
fieldRows[key].totLbs += load.net;
fieldRows[key].totBu += load.net/(load.grainBushelLbs||60);
});
Object.values(fieldRows).forEach(r=>{
if(!units[r.unit]) units[r.unit] = { unit:r.unit, totBu:0, totLoads:0, fields:[] };
const u = units[r.unit];
u.totBu += r.totBu;
u.totLoads += r.loads;
u.fields.push({
fieldName: field.name, crop:r.crop, loads:r.loads, totLbs:r.totLbs, totBu:r.totBu,
unitAcres: unitAcresMap[r.unit] ?? null, grainPrice: field.grainPrice,
});
});
});
Object.values(units).forEach(u=>{
// Sum each distinct field's unit-acres once (a field with 2 crop rows under
// the same unit shouldn't have its acres counted twice).
const acresByField = {};
u.fields.forEach(f=>{ if(f.unitAcres!=null) acresByField[f.fieldName]=f.unitAcres; });
const acresVals = Object.values(acresByField);
u.totAcres = acresVals.length ? acresVals.reduce((s,a)=>s+a,0) : null;
u.unitYieldPerAc = (u.totAcres && u.totAcres>0) ? u.totBu/u.totAcres : null;
u.fields.sort((a,b)=>
a.fieldName.localeCompare(b.fieldName, undefined,{numeric:true,sensitivity:"base"})
|| a.crop.localeCompare(b.crop)
);
// Per-crop subtotal within this unit — e.g. "Total Spring Wheat for Unit A
// North", separate from "Total Barley for Unit A North", since a unit can
// carry more than one crop across its fields.
const cropMap = {};
u.fields.forEach(f=>{ cropMap[f.crop] = (cropMap[f.crop]||0) + f.totBu; });
u.crops = Object.entries(cropMap).sort((a,b)=>a[0].localeCompare(b[0])).map(([crop,totBu])=>({crop,totBu}));
});
return Object.values(units).sort((a,b)=>a.unit.localeCompare(b.unit, undefined,{numeric:true,sensitivity:"base"}));
}
