// ── Constants ─────────────────────────────────────────────────────────
export const CROPS = ["Wheat","Durum","Barley","Oats","Canola","Flax","Peas","Lentils","Chickpeas","Mustard","Corn","Soybeans","Sunflowers","Alfalfa","Hay","Other"];
// Tenant's AgriPlan crop list, set by FieldLogModule once loaded. Kept behind
// functions (not an exported `let`) because ES module imports are read-only.
let _tenantCrops = null;
export function setSharedCropList(list){ _tenantCrops = list && list.length ? list : null; }
export function getCropList(){ return _tenantCrops || CROPS; }
export const FERT_BLENDS = ["28-0-0 (UAN)","46-0-0 (Urea)","11-52-0 (MAP)","18-46-0 (DAP)","0-0-60 (Potash)","10-26-26","34-0-0 (AN)","12-40-0","Custom Blend"];
// Glyphosate is off-patent — the same active ingredient is sold under many
// trade names, and which one a grower actually has in the shed varies by
// retailer/co-op. Listed once here (not hand-duplicated per brand) so every
// brand shares identical compliance data — add a name to this list and it
// automatically gets its own selectable entry everywhere below.
export const GLYPHOSATE_BRANDS = ["Roundup PowerMax","Roundup WeatherMax","Touchdown Total","Duramax","RT3","Bronco","Cornerstone Plus","Credit Xtreme","Buccaneer Plus"];
export const CHEMICALS = [...GLYPHOSATE_BRANDS.map(b=>`Glyphosate (${b})`),"2,4-D Amine","MCPA Amine","Lontrel 360","Infinity","Odyssey","Axial","Puma Super","Buctril M","Muster 75DF","Centurion","Tundra","Refine M","Bumper 418 EC","Stratego YLD","Headline","Priaxor","Trivapro","Dimethoate","Matador","Other"];
// ── Built-in chemical compliance data (always active, no setup needed) ────────
// Source: EPA labels, ND/MT Weed Control Guides. Always verify actual label.
// Non-selective — any standing crop is a concern. Label allows preharvest/burndown only.
const GLYPHOSATE_DATA = {
labeledCrops: [], // Empty = warn for every crop (crops can't have glyphosate in-season)
note: "Non-selective. Only labeled for preharvest/burndown — not safe on growing crops."
};
export const BUILTIN_CHEM_DATA = {
...Object.fromEntries(GLYPHOSATE_BRANDS.map(b=>[`Glyphosate (${b})`, GLYPHOSATE_DATA])),
"2,4-D Amine": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Flax","Peas","Corn"],
plantback: { Canola:30, Lentils:30, Chickpeas:30, Mustard:30, Alfalfa:30, Soybeans:15 }
},
"2,4-D LV6 (Ester)": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Corn"],
plantback: { Canola:30, Flax:30, Peas:30, Lentils:30, Chickpeas:30, Mustard:30, Alfalfa:30 }
},
"MCPA Amine": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Flax","Peas"],
plantback: { Canola:60, Lentils:60, Chickpeas:60, Corn:60, Soybeans:60, Sunflowers:60 }
},
"Ally XP": {
labeledCrops: ["Wheat","Durum","Barley"],
plantback: { Canola:670, Flax:670, Lentils:670, Chickpeas:670, Peas:670, Alfalfa:670, Mustard:670, Sunflowers:548, Corn:548, Soybeans:548 }
},
"Glean": {
labeledCrops: ["Wheat","Durum","Barley","Oats"],
plantback: { Canola:670, Flax:670, Lentils:670, Chickpeas:670, Peas:670, Alfalfa:548, Sunflowers:365, Corn:365 }
},
"Finesse": {
labeledCrops: ["Wheat","Durum","Barley","Oats"],
plantback: { Canola:670, Flax:670, Lentils:670, Chickpeas:670, Peas:548, Alfalfa:548, Sunflowers:548, Corn:365 }
},
"Dicamba": {
labeledCrops: ["Wheat","Durum","Corn"],
plantback: { Canola:120, Flax:120, Lentils:120, Chickpeas:120, Peas:120, Sunflowers:120, Alfalfa:120 }
},
"Buctril M": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Flax","Corn"]
},
"Lontrel 360": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Canola","Corn","Sunflowers"],
plantback: { Peas:365, Lentils:365, Chickpeas:365, Alfalfa:365, Flax:365 }
},
"Clopyralid (Stinger)": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Canola","Corn","Sunflowers"],
plantback: { Peas:365, Lentils:365, Chickpeas:365, Alfalfa:365, Flax:365 }
},
"Refine M": {
labeledCrops: ["Wheat","Durum","Barley","Oats"],
plantback: { Canola:60, Mustard:60, Peas:45, Lentils:45, Chickpeas:45, Flax:45, Soybeans:45, Corn:45 }
},
"Muster 75DF": {
labeledCrops: ["Wheat","Durum","Barley"],
plantback: { Canola:60, Peas:45, Lentils:45, Chickpeas:45, Flax:45 }
},
"Infinity": {
labeledCrops: ["Wheat","Durum","Barley","Oats"]
},
"Odyssey": {
labeledCrops: ["Peas","Lentils","Chickpeas"]
},
"Axial": {
labeledCrops: ["Wheat","Durum","Barley","Canola","Peas","Lentils","Chickpeas","Flax","Mustard"]
},
"Puma Super": {
labeledCrops: ["Wheat","Durum","Barley","Oats","Canola","Flax","Peas","Lentils","Chickpeas","Mustard"]
},
"Centurion": {
labeledCrops: ["Canola","Flax","Peas","Lentils","Chickpeas","Sunflowers","Soybeans","Mustard"]
},
"Tundra": {
labeledCrops: ["Wheat","Durum","Barley","Oats"]
},
};
// Bump this whenever chemical names/schema change — forces all tenants to reset products
export const PRODUCTS_VERSION = "2";
// ── Crop rotation rules (based on crop insurance eligibility, Hi-Line MT) ─────
// selfGap: years you must wait before planting same crop again
// conflictGap: years you must wait after a conflicting crop
export const CROP_ROTATION_RULES = {
"Lentils": { selfGap:2, conflictGap:1, conflicts:["Chickpeas","Green Peas","Yellow Peas","Austrians"] },
"Chickpeas": { selfGap:3, conflictGap:0, conflicts:[] },
"Austrians": { selfGap:2, conflictGap:1, conflicts:["Chickpeas","Lentils","Green Peas","Yellow Peas"] },
"Green Peas": { selfGap:2, conflictGap:1, conflicts:["Chickpeas","Lentils","Yellow Peas","Austrians"] },
"Yellow Peas": { selfGap:2, conflictGap:1, conflicts:["Chickpeas","Lentils","Green Peas","Austrians"] },
"Mustard": { selfGap:1, conflictGap:1, conflicts:["Canola","Sunflowers"] },
"Canola": { selfGap:1, conflictGap:1, conflicts:["Mustard","Sunflowers"] },
"Flax": { selfGap:2, conflictGap:0, conflicts:[] },
};
export const ACTIVITY_META = {
seeding: {label:"Seeding", icon:"🌱",color:"#C07010"},
spraying: {label:"Spraying", icon:"💧",color:"#1E5078"},
scouting: {label:"Scouting", icon:"🔍",color:"#2A7A3A"},
rockPicking: {label:"Rock Picking", icon:"🪨",color:"#9A7060"},
tillage: {label:"Tillage", icon:"⚙️", color:"#6B8F71"},
harvest: {label:"Harvest", icon:"🌾",color:"#C09010"},
soilTest: {label:"Soil Test", icon:"🧪",color:"#7A5A3A"},
other: {label:"Other", icon:"📋",color:"#888888"},
};
const DEMO_FIELDS = [
{id:"demo1",name:"Home Quarter",acres:"160",legalDesc:"NW-12-34-15-W4",boundary:[]},
{id:"demo2",name:"North Flat", acres:"320",legalDesc:"N½-18-34-15-W4",boundary:[]},
];
const DEMO_ACTIVITIES = [
{id:"a1",fieldId:"demo1",type:"seeding", date:"2025-05-10T07:30",data:{crop:"Wheat",seedRate:"90",totalSeed:"14400",fertBlend:"11-52-0 (MAP)",fertRate:"40",totalFert:"6400",equipment:"JD 1910 Air Cart",depth:"1.5"},notes:"Good conditions, 12°C, calm wind"},
{id:"a2",fieldId:"demo1",type:"spraying", date:"2025-05-06T06:00",data:{waterVol:"10",equipment:"Case 4430",purpose:"Pre-seed burnoff",tankMix:[{id:"c1",chemical:"Glyphosate (Roundup PowerMax)",oz:"16",unit:"oz/ac"},{id:"c2",chemical:"2,4-D Amine",oz:"12",unit:"oz/ac"}]},notes:"Wind NW 8 km/h"},
{id:"a3",fieldId:"demo2",type:"rockPicking",date:"2025-04-22T09:15",data:{details:"Full pass with rock picker and rock cart"},notes:"Removed 6 loads"},
{id:"a4",fieldId:"demo1",type:"seeding", date:"2024-05-08T07:00",data:{crop:"Peas",seedRate:"160",totalSeed:"25600",fertBlend:"11-52-0 (MAP)",fertRate:"20",totalFert:"3200",inoculantProduct:"Nodulator PRO",inoculantRate:"4 oz/cwt",equipment:"JD 1910 Air Cart",depth:"2"},notes:""},
];
// Module-level (not just inside ProductsModal) so ChemicalPickerModal — a
// separate top-level component — can also read it.
export const CHEM_TYPES = ["Herbicide","Fungicide","Insecticide","Adjuvant","Other"];
// ── Seeding Form ──────────────────────────────────────────────────────
export const PULSE_CROPS = ["Peas","Lentils","Chickpeas","Soybeans"];
// ── Scouting Form ─────────────────────────────────────────────────────
export const WEED_SPECIES = ["Wild Oats","Cleavers","Kochia","Foxtail","Thistle","Buckwheat","Mustard","Lamb's Quarters","Stinkweed","Dandelion","Other"];
export const DISEASE_LIST = ["Sclerotinia","Fusarium","Root Rot","Leaf Spot","Stripe Rust","Stem Rust","Powdery Mildew","Clubroot","Ergot","Blackleg","Other"];
export const INSECT_LIST = ["Bertha Armyworm","Diamondback Moth","Flea Beetle","Aphids","Grasshoppers","Cutworm","Wheat Midge","Wireworm","Lygus Bug","Other"];
export const RATING_5 = ["1 — None / Excellent","2 — Trace / Good","3 — Moderate / Fair","4 — High / Poor","5 — Severe / Very Poor"];
export const RATING_3 = ["Low","Medium","High"];
export const GROWTH_STAGES= ["Germination","Seedling (1-2 leaf)","3-4 Leaf","Tillering","Stem Elongation","Boot","Heading / Flowering","Milk","Dough","Ripening","Harvest Ready"];
// ── Harvest Form ──────────────────────────────────────────────────────
export const DELIVERY_LOCATIONS = ["Local Elevator","Co-op","Farm Storage — Bin 1","Farm Storage — Bin 2","Farm Storage — Bin 3","Direct to Buyer","Other"];
// ── Crop Rotation View ────────────────────────────────────────────────
export const CROP_COLORS = {
"Wheat":"#D4A820","Durum":"#C89018","Barley":"#B8A030","Oats":"#C8B840",
"Canola":"#90B020","Flax":"#6080B0","Peas":"#60A060","Lentils":"#A87840",
"Chickpeas":"#C8A060","Mustard":"#D0B020","Corn":"#E0C030","Soybeans":"#80A040",
"Sunflowers":"#E0A020","Alfalfa":"#50A060","Hay":"#90A840","Fallow":"#C0B8A8",
"Other":"#A09080",
};
