// Spoken tank mixes — "Liberty at 1.35 litres, Centurion 75 mls, 10 gallons
// of water" → rows the Spraying form and Tank Mix presets understand.
// Used by Add Activity (spoken notes, incl. Home's 🎤 Speak an activity) and
// by Products → Tank Mixes (🎤 Speak a tank mix).
import { CHEMICALS } from "./constants.js";
import { genId } from "./utils.js";

export const CHEM_UNITS = ["oz/ac", "fl oz/ac", "ml/ac", "L/ac", "lbs/ac", "pt/ac", "qt/ac", "qt/100 gal", "g/ac"];

const norm = s => (s || "").toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9.,]+/g, " ").replace(/\s+/g, " ").trim();
const words = s => norm(s).replace(/[.,]/g, " ").split(" ").filter(w => w.length > 1);
const GENERIC = new Set(["glyphosate", "amine", "ec", "df", "yld", "super", "plus", "max", "the", "and", "of"]);

// Spoken/abbreviated unit → one of CHEM_UNITS ("" when unknown).
export function normalizeUnit(u) {
  const s = norm(u).replace(/\s+/g, " ");
  if (!s) return "";
  if (CHEM_UNITS.map(x => x.toLowerCase()).includes(s)) return CHEM_UNITS.find(x => x.toLowerCase() === s);
  if (/100/.test(s) && /(qt|quart)/.test(s)) return "qt/100 gal";
  if (/(fl|fluid)/.test(s)) return "fl oz/ac";
  if (/^(ml|mls|millilit|mil)/.test(s)) return "ml/ac";
  if (/^(l|ls|lit|ltr)/.test(s)) return "L/ac";
  if (/^(lb|lbs|pound)/.test(s)) return "lbs/ac";
  if (/^(pt|pint)/.test(s)) return "pt/ac";
  if (/^(qt|quart)/.test(s)) return "qt/ac";
  if (/^(g|gram)/.test(s)) return "g/ac";
  if (/^(oz|ounce)/.test(s)) return "oz/ac";
  return "";
}

// Spoken chemical name → a My Products name, a built-in name, or Other.
export function resolveChemical(name, myChems = []) {
  const said = norm(name);
  if (!said) return null;
  const pools = [(myChems || []).map(c => c.name).filter(Boolean), CHEMICALS.filter(c => c !== "Other")];
  for (const pool of pools) {
    const exact = pool.find(n => norm(n) === said);
    if (exact) return { chemical: exact };
  }
  const sw = new Set(words(name));
  for (const pool of pools) {
    let best = null, bestScore = 0;
    for (const n of pool) {
      const nw = words(n).filter(w => !GENERIC.has(w));
      if (!nw.length) continue;
      const hits = nw.filter(w => sw.has(w) || [...sw].some(s => s.length > 3 && (w.startsWith(s) || s.startsWith(w)))).length;
      const score = hits / nw.length + (hits ? 0.01 * hits : 0);
      if (hits && score > bestScore) { best = n; bestScore = score; }
    }
    if (best) return { chemical: best };
  }
  // "glyphosate" / "roundup" alone → the first glyphosate entry
  if (/glyphosate|roundup/.test(said)) {
    const g = (myChems || []).find(c => /glyphosate|roundup/i.test(c.name))?.name || CHEMICALS.find(c => /^Glyphosate/.test(c));
    if (g) return { chemical: g };
  }
  return { chemical: "Other", chemicalName: String(name).trim() };
}

// Which saved preset (if any) the words name — whole preset name said.
export function findPreset(text, presets = []) {
  const t = ` ${norm(text).replace(/[.,]/g, " ")} `;
  return [...(presets || [])].filter(p => norm(p.name))
    .sort((a, b) => norm(b.name).length - norm(a.name).length)
    .find(p => t.includes(` ${norm(p.name).replace(/[.,]/g, " ")} `)) || null;
}

export function tankMixSchemaPrompt(myChems = [], presets = []) {
  const mine = (myChems || []).map(c => c.name).filter(Boolean);
  const names = [...new Set([...mine, ...CHEMICALS.filter(c => c !== "Other")])];
  const presetLine = (presets || []).length
    ? `\nSaved tank mixes (if they name one, put its exact name in "preset"): ${presets.map(p => p.name).join(", ")}.`
    : "";
  return `{"preset":"","waterVol":"","purpose":"","tankMix":[{"chemical":"","rate":"","unit":""}]}
For tankMix: one entry per product they mention. Use the exact name from this list when it's the same product: ${names.join(", ")}. Otherwise write the product name as they said it. "rate" is the number only. "unit" is one of: ${CHEM_UNITS.join(", ")}. waterVol is gallons of water per acre, number only.${presetLine}`;
}

// AI reply (already JSON-parsed) + the spoken words → {waterVol, purpose,
// tankMix rows, preset}. A named preset is the starting point; products said
// on top of it are added, or update the rate of the one already in it.
export function resolveTankMix(parsed, transcript, products = {}) {
  const myChems = products.chemicals || [];
  const presets = products.tankMixPresets || [];
  const preset = (parsed?.preset && (presets.find(p => norm(p.name) === norm(parsed.preset)) || findPreset(parsed.preset, presets)))
    || findPreset(transcript, presets);
  const rows = preset ? (preset.chemicals || []).map(c => ({ ...c, id: genId() })) : [];
  for (const c of Array.isArray(parsed?.tankMix) ? parsed.tankMix : []) {
    const name = c?.chemical || c?.chemicalName;
    const r = resolveChemical(name, myChems);
    if (!r) continue;
    const saved = myChems.find(m => m.name === r.chemical);
    const rate = String(c.rate ?? c.oz ?? "").replace(/[^0-9.]/g, "");
    const unit = normalizeUnit(c.unit) || saved?.unit || "L/ac";
    const key = x => (x.chemical === "Other" ? norm(x.chemicalName) : x.chemical);
    const existing = rows.find(x => key(x) === key(r));
    if (existing) { if (rate) { existing.oz = rate; existing.unit = unit; } continue; }
    rows.push({ id: genId(), ...r, oz: rate || saved?.defaultRate || "", unit });
  }
  const water = String(parsed?.waterVol ?? "").replace(/[^0-9.]/g, "");
  return {
    preset,
    waterVol: water || preset?.waterVol || "",
    purpose: (typeof parsed?.purpose === "string" && parsed.purpose.trim()) || preset?.purpose || "",
    tankMix: rows,
  };
}

export const parseJsonReply = text => {
  try { const m = (text || "").match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; } catch (_) { return null; }
};

// Ask the assistant to read a spoken tank mix. Falls back to just the preset
// named in the words when the assistant can't be reached.
export async function parseSpokenTankMix(transcript, products, token, context = "") {
  let parsed = null;
  try {
    const resp = await fetch("/.netlify/functions/ai-parse", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        prompt: `A farmer said: "${transcript}"\n${context}\nExtract the spray tank mix into this JSON schema. Return ONLY raw JSON with no markdown:\n${tankMixSchemaPrompt(products?.chemicals, products?.tankMixPresets)}\nAlso include "name": a short name for this mix if they gave one, and "notes": their words tidied into one or two sentences.`,
      }),
    });
    if (resp.ok) parsed = parseJsonReply((await resp.json()).text);
  } catch (_) { parsed = null; }
  return { parsed, ...resolveTankMix(parsed, transcript, products), ok: !!parsed };
}
