import { ALL_CROPS, FERTILITY_PROFILES, PLAUSIBLE_YEAR } from "./constants.js";
import { GLOBALLY_INELIGIBLE, HISTORY_DATA } from "./farmData/flatAcre.js";
import { ps } from "./planState.js";

// ── Default rotation rules config (editable, stored in Firebase) ─────────────
// RMA Crop Insurance Rotation Requirements — Montana (per RMA Special Provisions)
// selfGap = years before same crop can be replanted (insurable)
// conflictGap = years before conflicting crops can follow
// Source: RMA Crop Provisions + westernfrontierins.com/crop/rotation-info
export const DEFAULT_ROTATION_CONFIG = {
  // Lentils: 2-yr self gap; any broadleaf in prior year = ineligible
  Lentils:     { selfGap: 2, conflictGap: 1, conflicts: ["Chickpeas","Green Peas","Yellow Peas","Austrians","Mustard","Canola","Flax","Sunflowers"] },
  // Chickpeas: 3-yr self gap (strictest rule — Desi & Kabuli)
  Chickpeas:   { selfGap: 3, conflictGap: 0, conflicts: [] },
  // Austrian Winter Peas: 2-yr self gap; sunflowers 1-yr conflict
  Austrians:   { selfGap: 2, conflictGap: 1, conflicts: ["Green Peas","Yellow Peas","Lentils","Sunflowers"] },
  // Smooth Green Peas: 2-yr self gap; sunflowers & lentils 1-yr conflict
  "Green Peas":  { selfGap: 2, conflictGap: 1, conflicts: ["Yellow Peas","Austrians","Lentils","Sunflowers"] },
  // Smooth Yellow Peas: same as green peas
  "Yellow Peas": { selfGap: 2, conflictGap: 1, conflicts: ["Green Peas","Austrians","Lentils","Sunflowers"] },
  // Mustard: 1-yr self gap; canola, chickpeas, sunflowers conflict
  Mustard:     { selfGap: 1, conflictGap: 1, conflicts: ["Canola","Chickpeas","Sunflowers"] },
  // Canola: Montana = 1-yr rotation; chickpeas, mustard, sunflowers conflict
  Canola:      { selfGap: 1, conflictGap: 1, conflicts: ["Mustard","Chickpeas","Sunflowers"] },
};
// Global rotation config — loaded from Firebase on mount, falls back to DEFAULT
ps.rotationConfig = { ...DEFAULT_ROTATION_CONFIG };
function getRotationConfig() { return ps.rotationConfig; }
export function setRotationConfig(cfg) { ps.rotationConfig = cfg; }
function buildRotationRules(cfg) {
  const rules = {};
  Object.entries(cfg).forEach(([crop, r]) => {
    rules[crop] = (hist, yr) => {
      const y = +yr; const msgs = [];
      // Self gap — no same crop within selfGap years
      for (let i = 1; i <= r.selfGap; i++) {
        if (hist[y-i] === crop) msgs.push(`${crop} in ${y-i} (within ${r.selfGap} yr gap)`);
      }
      // Conflict gap — no conflicting crops within conflictGap years
      if (r.conflictGap > 0) {
        r.conflicts.filter(c => c !== crop).forEach(conflict => {
          for (let i = 1; i <= r.conflictGap; i++) {
            if (hist[y-i] === conflict) msgs.push(`${conflict} in ${y-i} (conflicts with ${crop})`);
          }
        });
      }
      return msgs;
    };
  });
  return rules;
}
// ROTATION_RULES is now a getter so it always uses current config
export function getRotationRules() { return buildRotationRules(ps.rotationConfig); }
export function checkRotationViolations(histData, year) {
  const rules = getRotationRules();
  const violations = [];
  Object.entries(histData).forEach(([key, d]) => {
    const crop = d.history[year];
    if (!crop) return;
    const checker = rules[crop];
    if (!checker) return;
    const msgs = checker(d.history, year);
    if (msgs.length > 0) violations.push({ key, common: d.common, fieldNum: d.fieldNum||"", legal: d.legal||"", acres: d.acres, crop, msgs });
  });
  return violations;
}
// ── Field History + Crop Suggestions ─────────────────────────────────────────
// (Legacy per-field lookup superseded by resolveFieldHistoryEntry below, which
// adds tenant gating around HISTORY_DATA — see that function's comment.)

// ── Chemical plantback restrictions ──────────────────────────────────────────
// Single source of truth for "is `crop` still chemically restricted on this
// field" — shared by the FieldDetail warning banner, the CropSelect dropdown,
// and the History tab's crop-suggestion scoring, so all three read the exact
// same FieldLog-sourced spray/plantback data the same way instead of each
// re-deriving it (which is how the dropdown and suggestions ended up with no
// plantback awareness at all before this).
export function getPlantbackWarnings(fieldRestrictions, fieldCommon, crop) {
  if (!crop || !fieldRestrictions || !fieldCommon) return [];
  const safeKey = fieldCommon.replace(/[.#$[\]\/]/g, '_').replace(/\s+/g, '_');
  const fieldData = fieldRestrictions[safeKey];
  if (!fieldData?.chemicals) return [];
  const today = Date.now();
  const warnings = [];
  for (const [chemName, { date, plantback }] of Object.entries(fieldData.chemicals)) {
    // Normalize crop names for lookup (e.g. "Spring Wheat" vs "Wheat")
    const days = plantback[crop]
      ?? plantback[crop.replace("Spring ", "").replace("Winter ", "").replace("CC ", "")]
      ?? null;
    if (!days) continue;
    const daysAgo = Math.floor((today - new Date(date).getTime()) / 86400000);
    const daysRemaining = days - daysAgo;
    if (daysRemaining > 0) {
      const appliedDate = new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      warnings.push({ chemName, daysAgo, daysRemaining, appliedDate, totalDays: days });
    }
  }
  return warnings.sort((a, b) => b.daysRemaining - a.daysRemaining);
}
export function getFertilityWarning(crop, soilTest) {
  if (!crop || !soilTest) return [];
  const profile = FERTILITY_PROFILES[crop]
    || FERTILITY_PROFILES[crop?.replace("Spring ", "").replace("Winter ", "").replace("CC ", "")];
  if (!profile) return [];
  const warnings = [];
  const ph = parseFloat(soilTest.ph);
  const p = parseFloat(soilTest.phosphorus);
  const k = parseFloat(soilTest.potassium);
  if (!isNaN(ph) && profile.phMin != null && ph < profile.phMin) warnings.push(`pH ${ph} is below ${crop}'s preferred range (${profile.phMin}–${profile.phMax})`);
  if (!isNaN(ph) && profile.phMax != null && ph > profile.phMax) warnings.push(`pH ${ph} is above ${crop}'s preferred range (${profile.phMin}–${profile.phMax})`);
  if (!isNaN(p) && profile.minP != null && p < profile.minP) warnings.push(`Phosphorus ${p}ppm is low for ${crop} (${profile.note || "a heavier feeder"})`);
  if (!isNaN(k) && profile.minK != null && k < profile.minK) warnings.push(`Potassium ${k}ppm is low for ${crop} (${profile.note || "a heavier feeder"})`);
  return warnings;
}
// ── Field history lookup (manual entries take priority over the legacy seed
// table) — extracted from FieldHistoryTab so FieldDetail's header CropSelect
// can run the same rotation-rule check the History tab already runs, instead
// of the crop picker having zero awareness of rotation/insurance conflicts.
//
// HISTORY_DATA is real historical crop data for exactly one tenant (Chris's
// own Flat Acre Farms / Via Terra operation, imported from their workbook —
// field/farm names like "Ray", "Englund", "Nuxoll Land", etc. are THEIR real
// land, not sample data). It must never be used as a fallback for any other
// tenant — a different customer with a field also named e.g. "Home Place"
// would otherwise silently inherit Flat Acre's actual rotation history for
// it. Gated the same way the one-time workbook importer already is, via
// ps.flatAcreData. Every other tenant gets real answers only:
// their own manually-entered / APH-imported history, or nothing yet.
export function resolveFieldHistoryEntry(field, manualHistory, tenantId) {
  // Merge manual entries with APH-imported years, same priority order as the
  // farm-wide "All History" view (HistoryView) uses: manual wins, APH fills
  // gaps. Previously this only looked at manualHistory, so anything that
  // read history through here — rotation-rule checks, the crop picker's
  // warnings, crop-suggestion scoring — was blind to imported APH data even
  // though "All History" (and crop eligibility) already accounted for it,
  // making a field's own numbers disagree with the farm-wide view for the
  // same field.
  const history = {};
  const aphEntry = (ps.aphData && ps.aphData[field.common]) || {};
  Object.entries(aphEntry).forEach(([crop, cropData]) => {
    Object.keys(cropData?.years || {}).forEach(y => { history[y] = crop; });
  });
  Object.entries(manualHistory || {}).forEach(([y, data]) => { if (data?.crop) history[y] = data.crop; });
  if (Object.keys(history).length > 0) {
    return { common: field.common, farm: field.farm, fieldNum: field.fieldNum, acres: field.acres, history };
  }
  // Legacy fallback only if this field has NEITHER manual entries NOR any
  // imported APH data yet, AND only for the one tenant this seed data
  // actually belongs to.
  if (!ps.flatAcreData) return null;
  const keyFn = field.common + '|' + field.fieldNum;
  if (HISTORY_DATA[keyFn]) return HISTORY_DATA[keyFn];
  const keyLegal = field.common + '|' + field.legal;
  if (HISTORY_DATA[keyLegal]) return HISTORY_DATA[keyLegal];
  const byCommon = Object.values(HISTORY_DATA).filter(d =>
    d.common.toLowerCase() === field.common.toLowerCase()
  );
  if (byCommon.length === 1) return byCommon[0];
  if (byCommon.length > 1) {
    const fnMatch = byCommon.find(d => d.fieldNum === field.fieldNum);
    if (fnMatch) return fnMatch;
    return byCommon.reduce((best, d) =>
      Math.abs(d.acres - field.acres) < Math.abs(best.acres - field.acres) ? d : best
    );
  }
  return null;
}
export function computeEligibleCrops(field, fieldHistoryAll, aphDataAll, tenantCropsList) {
  const allCrops = tenantCropsList && tenantCropsList.length > 0 ? tenantCropsList : ALL_CROPS;
  if (!field?.common) return { crops: [...allCrops], years: [] };
  const manualHist = (fieldHistoryAll && fieldHistoryAll[field.common]) || {};
  const manualYears = Object.keys(manualHist).filter(y => manualHist[y]?.crop && PLAUSIBLE_YEAR.test(y));
  const aphEntry = (aphDataAll && aphDataAll[field.common]) || {};
  const aphCrops = Object.keys(aphEntry).filter(c => aphEntry[c]?.years && Object.keys(aphEntry[c].years).some(y => PLAUSIBLE_YEAR.test(y)));
  const yearsSeen = new Set(manualYears);
  aphCrops.forEach(c => Object.keys(aphEntry[c].years || {}).filter(y => PLAUSIBLE_YEAR.test(y)).forEach(y => yearsSeen.add(y)));
  const years = [...yearsSeen].sort();
  if (years.length <= 1) return { crops: [...allCrops], years }; // not enough history yet — stay permissive
  const grown = new Set(aphCrops);
  manualYears.forEach(y => { const c = manualHist[y]?.crop; if (c) grown.add(c); });
  return { crops: allCrops.filter(c => grown.has(c)), years };
}
// Shared "is this field currently planted to something outside its eligible
// list" flag — same computed/legacy split as computeEligibleCrops, reused by
// the fields table, farm sidebar, and CSV/print exports so none of them ever
// disagree with what the crop picker itself considers eligible. Region/policy
// exclusions (GLOBALLY_INELIGIBLE) stay a hard flag; "no history yet" is a
// soft flag only — see computeEligibleCrops and CropSelect.
export function isFieldCropFlagged(f, fieldHistoryAll) {
  if ((ps.globallyIneligible || GLOBALLY_INELIGIBLE).has(f.crop)) return true;
  if (ps.isAgriLogixTenant) return !computeEligibleCrops(f, fieldHistoryAll, ps.aphData, ps.tenantCrops).crops.includes(f.crop);
  return !((f.eligibleCrops) || []).includes(f.crop);
}
export function getCropSuggestions(historyEntry, activeYear, fieldRestrictions, fieldCommon) {
  if (!historyEntry) return [];
  const hist = historyEntry.history;
  const nextYr = String(+activeYear + 1);

  // Build list of eligible crops with reasoning
  const suggestions = [];
  // Logged-in farms get suggestions from their own crop list (⚙ Settings →
  // Crop list); the standalone app keeps its original list.
  const eligibleBase = (ps.isAgriLogixTenant && ps.tenantCrops?.length) ? ps.tenantCrops : ["Spring Wheat","Winter Wheat","CC WW","CC HAD","Barley","Durum",
    "Lentils","Chickpeas","Green Peas","Yellow Peas","Austrians","Mustard","Canola","Flax"];

  for (const crop of eligibleBase) {
    if ((ps.globallyIneligible||GLOBALLY_INELIGIBLE).has(crop)) continue;
    const checker = getRotationRules()[crop];
    const violations = checker ? checker(hist, nextYr) : [];
    const rotationEligible = violations.length === 0;
    const plantback = getPlantbackWarnings(fieldRestrictions, fieldCommon, crop);
    const plantbackViolations = plantback.map(w =>
      `${w.chemName} applied ${w.appliedDate} — ${w.daysRemaining} day${w.daysRemaining !== 1 ? "s" : ""} of plantback remaining`
    );

    // Score: prefer crops not used recently, penalize violations
    const lastUsed = Object.keys(hist).filter(y => hist[y] === crop).sort().pop();
    const yearsAgo = lastUsed ? +nextYr - +lastUsed : 99;

    suggestions.push({
      crop,
      rotationEligible,
      eligible: rotationEligible && plantbackViolations.length === 0,
      violations,
      plantbackViolations,
      lastUsed: lastUsed || null,
      yearsAgo,
    });
  }

  // Sort: eligible first, then by years-ago desc (longest rotation first)
  return suggestions.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    return b.yearsAgo - a.yearsAgo;
  });
}
// ── Field Trends (multi-year yield + profitability) ────────────────────────────
// Yield comes from data already loaded client-side (manual history + imported
// APH, merged the same way resolveFieldHistoryEntry does) — no extra fetch.
// Net income needs each historical year's own field snapshot (expense rates
// and income figures are stored per-year), so this is the one tab in
// FieldDetail that fetches multiple years of data instead of just the active one.
export function getYieldForYear(field, fieldHistory, year){
  const manual = fieldHistory?.[field.common]?.[year];
  if(manual){
    const y = parseFloat(manual.yieldPerAc ?? manual.yield);
    if(!isNaN(y) && y>0) return y;
  }
  const aphEntry = (ps.aphData && field.common && ps.aphData[field.common]) || {};
  for(const crop of Object.keys(aphEntry)){
    const yd = aphEntry[crop]?.years?.[year];
    const y = parseFloat(yd?.yield);
    if(!isNaN(y) && y>0) return y;
  }
  return null;
}
