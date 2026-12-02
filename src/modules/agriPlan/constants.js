export const ALL_CROPS = ["Spring Wheat","Winter Wheat","CC WW","CC HAD","Barley","Durum","Lentils","Chickpeas","Green Peas","Yellow Peas","Austrians","Mustard","Canola","Flax","Corn","Hemp","Chem-Fallow","Soybeans"];
export const EXP = [
  ["cropInsurance","Crop Insurance"],["gasFuelOil","Gas, Fuel & Oil"],["wages","Wages & In-Kind"],
  ["ira","IRA Employee"],["fertilizerChemical","Fertilizer & Chemical"],["equipmentLoans","Equipment Loans & Leases"],
  ["equipmentPurchases","Equipment Purchases"],["landLeases","Land Leases & Purchases"],["groceries","Groceries"],
  ["repairsMaintenance","Repairs & Maintenance"],["utilities","Utilities (Phone, Elec.)"],["propertyTax","Property Tax & Ins."],
  ["seed","Seed & Seed Cleaning"],["professionalFees","Professional Fees"],["misc","Misc (Travel, Meals, etc.)"],
  ["freightCustomHire","Freight & Custom Hire"],["medical","Medical"],["interestOperating","Interest on Operating"],
];
// ── Typical Hi-Line MT guarantee & projection values (used for crop suggestions) ──
export const CROP_TYPICAL = {
  "Spring Wheat":  { buGuar:24,  priceGuar:5.80, buProj:28,  projPrice:6.00 },
  "Winter Wheat":  { buGuar:35,  priceGuar:5.50, buProj:42,  projPrice:5.75 },
  "CC WW":         { buGuar:28,  priceGuar:5.80, buProj:32,  projPrice:6.00 },
  "CC HAD":        { buGuar:24,  priceGuar:6.75, buProj:28,  projPrice:7.00 },
  "Barley":        { buGuar:40,  priceGuar:4.50, buProj:48,  projPrice:5.50 },
  "Durum":         { buGuar:22,  priceGuar:7.00, buProj:26,  projPrice:7.50 },
  "Lentils":       { buGuar:16,  priceGuar:9.00, buProj:20,  projPrice:12.00 },
  "Chickpeas":     { buGuar:16,  priceGuar:13.80,buProj:20,  projPrice:14.00 },
  "Green Peas":    { buGuar:16,  priceGuar:9.00, buProj:22,  projPrice:10.00 },
  "Yellow Peas":   { buGuar:16,  priceGuar:9.00, buProj:22,  projPrice:10.00 },
  "Austrians":     { buGuar:17,  priceGuar:15.00,buProj:22,  projPrice:16.00 },
  "Mustard":       { buGuar:10,  priceGuar:20.00,buProj:13,  projPrice:22.00 },
  "Canola":        { buGuar:20,  priceGuar:12.00,buProj:26,  projPrice:14.00 },
  "Flax":          { buGuar:12,  priceGuar:18.00,buProj:16,  projPrice:20.00 },
};
// ─── ROTATION RULES ───────────────────────────────────────────────────────────
const FIELD_PEAS = new Set(["Austrians","Green Peas","Yellow Peas"]);
// ─── CROP COLOR MAP ───────────────────────────────────────────────────────────
export const CROP_COLORS = {
  "Spring Wheat":"#d4a84b","Winter Wheat":"#c49230","CC WW":"#b87d20","CC HAD":"#e8b840",
  "Barley":"#c8a060","Durum":"#d4b050",
  "Lentils":"#7cb87c","Chickpeas":"#5a9a5a","Austrians":"#4a8a4a","Green Peas":"#6ab86a","Yellow Peas":"#a0c050",
  "Mustard":"#d4c020","Canola":"#c8d020","Flax":"#5090c0",
  "Chem-Fallow":"#c0b8a8","Cover Crop":"#90b870","CRP":"#80a860",
  "Corn":"#e0a830","Hemp":"#6a9060","Sunflowers":"#e8c030",
  "Oats":"#d0b880","Quinoa":"#c0a0d0","Leaders":"#a080c0",
};
// ─── HISTORY VIEW ─────────────────────────────────────────────────────────────
export const HIST_YEARS = ["2015","2016","2017","2018","2019","2020","2021","2022","2023","2024","2025","2026"];
// ── Fertility / soil-test warnings ────────────────────────────────────────────
// Lightweight crop-vs-soil-test conflict check, sourced from the latest FieldLog
// soil test mirrored to tenants/{tenantId}/fieldSoilTests/{safeKey}. Warn-only —
// never blocks a crop selection — matching the plantback-warning treatment above.
export const FERTILITY_PROFILES = {
  "Canola":     { minP: 15, minK: 125, phMin: 5.5, phMax: 7.5, note: "heavy P/K feeder" },
  "Corn":       { minP: 20, minK: 150, phMin: 5.8, phMax: 7.5, note: "heavy feeder" },
  "Sunflower":  { minP: 15, minK: 125, note: "heavy P feeder" },
  "Peas":       { phMin: 6.0, phMax: 7.8, note: "pH-sensitive legume" },
  "Lentils":    { phMin: 6.0, phMax: 7.8, note: "pH-sensitive legume" },
  "Chickpeas":  { phMin: 6.0, phMax: 7.8, note: "pH-sensitive legume" },
  "Alfalfa":    { minK: 150, phMin: 6.5, phMax: 7.8, note: "pH-sensitive, heavy K feeder" },
  "Durum":      { minP: 15 },
  "Wheat":      { minP: 12 },
  "Barley":     { minP: 12 },
};
// ── Crop eligibility, derived live from a field's own history ──────────────
// A crop is eligible if it shows up anywhere in this field's recorded
// history — imported via an APH PDF (aphDataAll) or entered by hand on the
// History & Plan tab / recorded by AgriScale (fieldHistoryAll) — no
// difference between the two, matching how the field is actually farmed.
// With fewer than 2 distinct years of history on file there isn't enough
// signal to rule anything out, so every tenant crop counts as eligible;
// once 2+ years exist, eligibility narrows to whatever's actually shown up.
// This is a pure function of current data — nothing is stored, so there's
// no separate manual list that can drift out of sync with real history.
export const PLAUSIBLE_YEAR = /^(19|20)\d{2}$/; // guards against a stray non-year key (e.g. a mis-parsed APH row or an array index) silently inflating the history count
// ── localStorage helpers ──────────────────────────────────────────────────────
export const DATA_VERSION = "2026-v6";
// ── Expense Defaults Editor ──────────────────────────────────────────────────
export const CROPS_LIST = ["Spring Wheat","Winter Wheat","CC WW","CC HAD","Barley","Durum",
  "Lentils","Chickpeas","Austrians","Green Peas","Yellow Peas","Mustard","Canola","Flax"];
