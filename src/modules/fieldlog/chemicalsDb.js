import { GLYPHOSATE_BRANDS } from "./constants.js";

// ── Common Hi-Line Herbicide Database (sourced from EPA labels & ND Weed Guide) ──
export const COMMON_CHEMICALS_DB = [
// One entry per real-world brand name (see GLYPHOSATE_BRANDS above) so the
// Settings "Add missing common chemicals" button offers all of them, not
// just "Roundup" — same shared data for every brand, no hand-duplication.
...GLYPHOSATE_BRANDS.map(b => ({
name:`Glyphosate (${b})`, type:"Herbicide",
defaultRate:"1.2", unit:"L/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Canola","Flax","Peas","Lentils","Chickpeas","Corn","Soybeans","Sunflowers","Alfalfa"],
plantback:[
// Glyphosate is non-residual — minimal plantback (hours for annual weeds, 72h for perennials)
// Label: 30 days for any crop NOT listed
]
})),
{
name:"2,4-D LV6 (Ester)", type:"Herbicide",
defaultRate:"0.75", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Corn"],
plantback:[
{crop:"Canola", days:30},
{crop:"Flax", days:30},
{crop:"Peas", days:30},
{crop:"Lentils", days:30},
{crop:"Chickpeas",days:30},
{crop:"Mustard", days:30},
{crop:"Alfalfa", days:30},
{crop:"Soybeans", days:15},
]
},
{
name:"2,4-D Amine", type:"Herbicide",
defaultRate:"0.75", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Flax","Peas","Corn"],
plantback:[
{crop:"Canola", days:30},
{crop:"Lentils", days:30},
{crop:"Chickpeas",days:30},
{crop:"Mustard", days:30},
{crop:"Alfalfa", days:30},
{crop:"Soybeans", days:15},
{crop:"Corn", days:14},
]
},
{
name:"MCPA Amine", type:"Herbicide",
defaultRate:"0.5", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Flax","Peas"],
plantback:[
// Label: crops NOT on MCPA label require 60-day plantback
{crop:"Canola", days:60},
{crop:"Lentils", days:60},
{crop:"Chickpeas",days:60},
{crop:"Corn", days:60},
{crop:"Soybeans", days:60},
{crop:"Sunflowers",days:60},
{crop:"Mustard", days:60},
]
},
{
name:"Ally XP", type:"Herbicide",
defaultRate:"0.1", unit:"oz/ac",
labeledCrops:["Wheat","Durum","Barley"],
plantback:[
// Ally can persist 22+ months in high-pH, low-rainfall soils (Hi-Line concern!)
{crop:"Canola", days:670}, // 22 months
{crop:"Flax", days:670},
{crop:"Lentils", days:670},
{crop:"Chickpeas", days:670},
{crop:"Peas", days:670},
{crop:"Alfalfa", days:670},
{crop:"Mustard", days:670},
{crop:"Sunflowers",days:548}, // 18 months
{crop:"Corn", days:548},
{crop:"Soybeans", days:548},
]
},
{
name:"Glean", type:"Herbicide",
defaultRate:"0.33", unit:"oz/ac",
labeledCrops:["Wheat","Durum","Barley","Oats"],
plantback:[
// Similar persistence to Ally in high-pH soils
{crop:"Canola", days:670},
{crop:"Flax", days:670},
{crop:"Lentils", days:670},
{crop:"Chickpeas", days:670},
{crop:"Peas", days:670},
{crop:"Alfalfa", days:548},
{crop:"Mustard", days:548},
{crop:"Sunflowers",days:365},
{crop:"Corn", days:365},
]
},
{
name:"Dicamba", type:"Herbicide",
defaultRate:"0.5", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Corn"],
plantback:[
// 4 months after 1 pt/A for most sensitive crops
{crop:"Canola", days:120},
{crop:"Flax", days:120},
{crop:"Lentils", days:120},
{crop:"Chickpeas", days:120},
{crop:"Peas", days:120},
{crop:"Sunflowers",days:120},
{crop:"Alfalfa", days:120},
]
},
{
name:"Buctril M", type:"Herbicide",
defaultRate:"1.0", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Flax","Corn"],
plantback:[] // Contact herbicide — minimal soil residue/plantback
},
{
name:"Clopyralid (Stinger)", type:"Herbicide",
defaultRate:"0.33", unit:"pt/ac",
labeledCrops:["Wheat","Durum","Barley","Oats","Canola","Corn","Sunflowers"],
plantback:[
// Legumes are very sensitive to clopyralid
{crop:"Peas", days:365},
{crop:"Lentils", days:365},
{crop:"Chickpeas", days:365},
{crop:"Alfalfa", days:365},
{crop:"Flax", days:365},
]
},
{
name:"Finesse", type:"Herbicide",
defaultRate:"0.5", unit:"oz/ac",
labeledCrops:["Wheat","Durum","Barley","Oats"],
plantback:[
{crop:"Canola", days:670},
{crop:"Flax", days:670},
{crop:"Lentils", days:670},
{crop:"Chickpeas", days:670},
{crop:"Peas", days:548},
{crop:"Alfalfa", days:548},
{crop:"Sunflowers",days:548},
{crop:"Corn", days:365},
]
},
{
name:"Refine M", type:"Herbicide",
defaultRate:"0.5", unit:"oz/ac",
labeledCrops:["Wheat","Durum","Barley","Oats"],
plantback:[
// Shorter plantback than Ally/Glean
{crop:"Canola", days:60},
{crop:"Mustard", days:60},
{crop:"Peas", days:45},
{crop:"Lentils", days:45},
{crop:"Chickpeas", days:45},
{crop:"Flax", days:45},
{crop:"Soybeans", days:45},
{crop:"Corn", days:45},
]
},
{
name:"Muster 75DF", type:"Herbicide",
defaultRate:"0.5", unit:"oz/ac",
labeledCrops:["Wheat","Durum","Barley"],
plantback:[
{crop:"Canola", days:60},
{crop:"Peas", days:45},
{crop:"Lentils", days:45},
{crop:"Chickpeas", days:45},
{crop:"Flax", days:45},
]
},
{
name:"Edge", type:"Herbicide",
defaultRate:"1.25", unit:"pt/ac",
labeledCrops:["Canola","Peas","Lentils","Chickpeas","Soybeans","Sunflowers"],
plantback:[
{crop:"Wheat", days:7},
{crop:"Durum", days:7},
{crop:"Barley", days:7},
{crop:"Oats", days:7},
{crop:"Corn", days:7},
{crop:"Flax", days:7},
]
},
{
name:"Lontrel 360", type:"Herbicide",
defaultRate:"0.2", unit:"L/ac",
labeledCrops:["Canola","Wheat","Durum","Barley","Oats","Corn","Sunflowers"],
plantback:[
{crop:"Peas", days:365},
{crop:"Lentils", days:365},
{crop:"Chickpeas", days:365},
{crop:"Alfalfa", days:365},
{crop:"Flax", days:365},
]
},
{
// Pulled from FMC's current Spartan 4F EPA label (sulfentrazone). Direct
// spray label is Corn/Soybeans/Sunflower — everything below is a ROTATIONAL
// crop planted into ground treated the prior season, not a spray target.
// Durum isn't named anywhere on the label (only "Wheat" is) — rather than
// guess whether it inherits Wheat's interval or the unlisted-crop minimum,
// it's left out here; confirm against the current label before durum.
// Lentils/Chickpeas also aren't named — label's "all other crops" rule
// applies (12-month minimum PLUS a required field bioassay, not just a wait).
name:"Spartan 4F", type:"Herbicide",
defaultRate:"6", unit:"oz/ac",
labeledCrops:["Corn","Soybeans","Sunflowers"],
plantback:[
{crop:"Wheat", days:120},
{crop:"Barley", days:120},
{crop:"Oats", days:360},
{crop:"Canola", days:720},
{crop:"Flax", days:0},
{crop:"Peas", days:0},
{crop:"Lentils", days:360}, // unlisted crop — 12-month minimum + bioassay required, verify against current label
{crop:"Chickpeas", days:360}, // unlisted crop — 12-month minimum + bioassay required, verify against current label
{crop:"Corn", days:300}, // field corn; pop/sweet corn is 540 days on the label
{crop:"Soybeans", days:0},
{crop:"Sunflowers", days:0},
]
},
{
// FMC Spartan Charge (sulfentrazone + carfentrazone-ethyl). Direct spray
// label covers Flax/Peas/Chickpeas/Soybeans/Sunflower. Same Durum caveat as
// Spartan 4F — not named on the label, left out rather than guessed.
name:"Spartan Charge", type:"Herbicide",
defaultRate:"6", unit:"oz/ac",
labeledCrops:["Flax","Peas","Chickpeas","Soybeans","Sunflowers"],
plantback:[
{crop:"Wheat", days:120},
{crop:"Barley", days:120},
{crop:"Oats", days:360},
{crop:"Canola", days:720},
{crop:"Flax", days:0},
{crop:"Peas", days:0},
{crop:"Lentils", days:360}, // not named anywhere on this label — 12-month minimum + bioassay required
{crop:"Chickpeas", days:0}, // labeled together with Dry Shell Peas
{crop:"Corn", days:120},
{crop:"Soybeans", days:0},
{crop:"Sunflowers", days:0},
]
},
{
// Nufarm Panther SC (flumioxazin) — labeled MT/Hi-Line use is a no-till fall
// burndown ahead of Barley, Field Pea, Flax, Lentil, Sunflower, and Spring
// Wheat, at 2-4 fl oz/ac. IMPORTANT: unlike the entries above, this label's
// rotational table is rate-tiered AND several intervals roughly double when
// the ground isn't tilled before the rotational crop goes in — which is the
// normal case for this program, since the labeled use is itself no-till.
// The values below are the longer, more-conservative end of that range, but
// this one genuinely depends on rate applied — always confirm against the
// current label rather than treating this as exact. Canola and Chickpeas
// aren't named on the label at all (8-month minimum + REQUIRED bioassay).
// Durum is not a labeled crop for this product — a sibling Nufarm
// flumioxazin label explicitly excludes durum — so it's left out entirely
// rather than assigned an interval; verify before using anywhere near durum.
name:"Panther SC", type:"Herbicide",
defaultRate:"3", unit:"oz/ac",
labeledCrops:["Wheat","Flax","Peas","Lentils","Corn","Soybeans","Sunflowers"],
plantback:[
{crop:"Wheat", days:30},
{crop:"Barley", days:90},
{crop:"Oats", days:240},
{crop:"Canola", days:240}, // unlisted crop — 8-month minimum + bioassay required, verify against current label
{crop:"Flax", days:90},
{crop:"Peas", days:90},
{crop:"Lentils", days:180},
{crop:"Chickpeas", days:240}, // unlisted crop — 8-month minimum + bioassay required, verify against current label
{crop:"Corn", days:7},
{crop:"Soybeans", days:0},
{crop:"Sunflowers", days:30},
]
},
// ── Mustard program herbicides ── condiment/oilseed mustard has very few
// registered in-crop options, so these are worth calling out on their own.
// Sourced from actual EPA label PDFs (not secondhand summaries) — see specific
// citations below. NOTE: this database's existing "Centurion" and "Tundra"
// entries (further up in CHEMICALS/BUILTIN_CHEM_DATA, not this list) were
// checked while researching this — "Centurion" (clethodim) and "Tundra"
// (bromoxynil+fenoxaprop-P-ethyl+pyrasulfotole) both appear to be Canada/PMRA
// -only registrations, not EPA-registered brand names. Left as-is here rather
// than silently changed since they predate this pass — flagged to Chris directly.
{
// EPA Reg. 5481-646 (AMVAC). Labeled via "Rapeseed Subgroup 20A," which
// explicitly includes mustard seed. Postemergence grass control, needs COC
// or NIS. 4–12 fl oz/ac depending on grass size/species; max 18 fl oz/ac
// per crop year; 60-day PHI; don't apply within 14 days of crop bloom.
// Corn intentionally left off labeledCrops — label only clears "Enlist corn"
// specifically, not field corn generally, and this app doesn't distinguish traits.
name:"Quizalofop (Assure II)", type:"Herbicide",
defaultRate:"8", unit:"fl oz/ac",
labeledCrops:["Canola","Flax","Peas","Lentils","Chickpeas","Soybeans","Sunflowers","Mustard"],
plantback:[
// Label's crop-rotation section: 120 days before ANY crop not on its
// approved-rotation list — cereals aren't on that list ("highly susceptible").
{crop:"Wheat", days:120},
{crop:"Durum", days:120},
{crop:"Barley", days:120},
{crop:"Oats", days:120},
{crop:"Corn", days:120}, // field corn; Enlist corn is cleared for immediate rotation per label
{crop:"Canola", days:0},
{crop:"Flax", days:0},
{crop:"Peas", days:0},
{crop:"Lentils", days:0},
{crop:"Chickpeas", days:0},
{crop:"Soybeans", days:0},
{crop:"Sunflowers", days:0},
{crop:"Mustard", days:0},
]
},
{
// EPA Reg. 070506-00481 "Clethodim 2EC AG Herbicide" — a US-registered
// clethodim brand (unlike "Centurion," see note above). Explicitly lists
// Canola/Flax/Mustard Seed. 75-day PHI on mustard seed; season max 16 fl
// oz/ac on canola/mustard. Foliar grass herbicide — no soil residual, so
// no rotational-crop plantback restriction.
name:"Clethodim (Clethodim 2EC AG)", type:"Herbicide",
defaultRate:"5", unit:"fl oz/ac",
labeledCrops:["Canola","Flax","Mustard"],
plantback:[]
},
{
// EPA Reg. 10163-355, FIFRA §24(c) Special Local Need MT-17-0004 — valid
// ONLY in Montana, expires 12/31/2027 (confirm it's been renewed before
// relying on this). Fall application into standing stubble ahead of yellow
// mustard on min-till/no-till ground, lightly incorporated. Rate varies by
// soil texture: coarse 5.5 lb product/ac, medium 7.5, fine 9.5 (shown here
// is the medium-soil default). Label states spring canola, crambe, chickpea,
// pea, lentil, safflower, sunflower, barley, wheat or durum may follow the
// mustard crop the next year with no extended wait.
name:"Ethalfluralin (Sonalan 10G – MT Special Local Need)", type:"Herbicide",
defaultRate:"7.5", unit:"lbs/ac",
labeledCrops:["Mustard"],
plantback:[]
},
{
// EPA Reg. 62719-250 Treflan HFP — federal crop list explicitly includes
// "Mustard Seed" and "Rapeseed" (preplant soil-incorporated, Group 3).
// Rate intentionally left blank — couldn't find a mustard/rapeseed-specific
// rate row on the label (other crops have their own tables); don't guess,
// confirm against the current label before use. Label also cautions against
// grass/small-grain crops for 12 months after a spring app or 14 after fall,
// but not a mustard-specific rotational table — left out rather than guessed.
name:"Trifluralin (Treflan HFP)", type:"Herbicide",
defaultRate:"", unit:"pt/ac",
labeledCrops:["Mustard"],
plantback:[]
},
// ── Adjuvants ── these ride along with the actual pesticide rather than
// being one themselves — no EPA-labeled crop list or rotational plantback
// the way herbicides have, so labeledCrops/plantback are left empty on
// purpose here instead of guessed. Rates are typical label starting points
// (verified against manufacturer/label sources) — always confirm against
// the adjuvant's own product label and the label of whatever it's mixed with.
// Brands below are each confirmed as belonging to one of the three
// retailers/suppliers active in the Hi-Line area (CHS, Helena Agri-
// Enterprises, Nutrien Ag Solutions/Loveland Products) rather than a
// generic industry list — some well-known adjuvant names (e.g. Class Act
// NG, InterLock, Preference) were deliberately left out because they're
// WinField United brands, not carried by these three.
// — Helena Agri-Enterprises —
{ name:"Nonionic Surfactant (Induce)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"Crop Oil Concentrate (Agri-Dex)", type:"Adjuvant", defaultRate:"1", unit:"gal/100 gal", labeledCrops:[], plantback:[] },
{ name:"Methylated Seed Oil (MSO Premium)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"AMS Replacer / Water Conditioner (Quest)", type:"Adjuvant", defaultRate:"2.5", unit:"gal/100 gal", labeledCrops:[], plantback:[] },
// — Nutrien Ag Solutions (Loveland Products) —
{ name:"Nonionic Surfactant (Activator 90)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"Crop Oil Concentrate (Herbimax)", type:"Adjuvant", defaultRate:"1", unit:"gal/100 gal", labeledCrops:[], plantback:[] },
{ name:"Methylated Seed Oil (MSO Concentrate)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"Penetrating Surfactant (LI 700)", type:"Adjuvant", defaultRate:"1", unit:"pt/ac", labeledCrops:[], plantback:[] },
{ name:"Deposition / Drift & Water Conditioner (Weather Gard Complete)", type:"Adjuvant", defaultRate:"3", unit:"oz/ac", labeledCrops:[], plantback:[] },
// — CHS —
{ name:"90% Nonionic Surfactant (Prefer 90)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"Crop Oil Concentrate (CHS Crop Oil)", type:"Adjuvant", defaultRate:"1", unit:"gal/100 gal", labeledCrops:[], plantback:[] },
{ name:"Methylated Seed Oil (Upland MSO)", type:"Adjuvant", defaultRate:"1", unit:"qt/100 gal", labeledCrops:[], plantback:[] },
{ name:"Liquid Ammonium Sulfate (CHS Liquid AMS)", type:"Adjuvant", defaultRate:"2.5", unit:"gal/100 gal", labeledCrops:[], plantback:[] },
{ name:"Deposition / Drift Control Agent (Petrichor)", type:"Adjuvant", defaultRate:"3", unit:"oz/ac", labeledCrops:[], plantback:[] },
// ── Fungicides & Insecticides ── already selectable elsewhere in the app
// (CHEMICALS/BUILTIN_CHEM_DATA below) but weren't in this common-products
// database yet, so they never showed up in "Load Common Chemicals." Generic
// active ingredients confirmed via EPA label / manufacturer data. Unlike the
// herbicides above, labeledCrops/plantback are intentionally left empty —
// fungicides/insecticides don't carry the same rotational plantback concern
// (they target disease/insects, not weeds), and rather than guess at their
// full labeled-crop list, use the "🔍 Look up label" button after adding one
// to pull real registered-crop/rate data for it. PHI (preharvest interval)
// and REI (re-entry interval) are separate label values this app doesn't
// track — always confirm both on the actual product label.
{ name:"Prothioconazole + Trifloxystrobin (Stratego YLD)", type:"Fungicide", defaultRate:"4", unit:"fl oz/ac", labeledCrops:[], plantback:[] },
{ name:"Pyraclostrobin (Headline)", type:"Fungicide", defaultRate:"6", unit:"fl oz/ac", labeledCrops:[], plantback:[] },
{ name:"Fluxapyroxad + Pyraclostrobin (Priaxor)", type:"Fungicide", defaultRate:"4", unit:"fl oz/ac", labeledCrops:[], plantback:[] },
{ name:"Azoxystrobin + Propiconazole + Benzovindiflupyr (Trivapro)", type:"Fungicide", defaultRate:"13.7", unit:"fl oz/ac", labeledCrops:[], plantback:[] },
{ name:"Propiconazole (Bumper 418 EC)", type:"Fungicide", defaultRate:"4", unit:"fl oz/ac", labeledCrops:[], plantback:[] },
{ name:"Dimethoate", type:"Insecticide", defaultRate:"0.5", unit:"pt/ac", labeledCrops:[], plantback:[] },
{ name:"Lambda-Cyhalothrin (Matador)", type:"Insecticide", defaultRate:"34", unit:"ml/ac", labeledCrops:[], plantback:[] },
];
