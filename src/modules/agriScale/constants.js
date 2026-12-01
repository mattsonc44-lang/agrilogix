// ── Permission mapping from Agri Logix roles — now shared across modules,
// see core/permissions.js (was previously local to just this file).

// ── Constants ─────────────────────────────────────────────────────
export const FALLBACK_GRAIN = { name:"WHEAT", bushel_lbs:60, color:"#c0b8ac" };
export const DEFAULT_TRUCKS = [
{ id:"t1", name:"WHITE", hex:"#f0f0f0", border:"#aaa", text:"#333" },
{ id:"t2", name:"RED", hex:"#e74c3c", border:"#c0392b", text:"#fff" },
{ id:"t3", name:"GREEN", hex:"#27ae60", border:"#219653", text:"#fff" },
{ id:"t4", name:"BLUE", hex:"#2980b9", border:"#1a6895", text:"#fff" },
{ id:"t5", name:"BLACK", hex:"#2c3e50", border:"#1a252f", text:"#fff" },
{ id:"t6", name:"YELLOW", hex:"#f1c40f", border:"#d4ac0d", text:"#333" },
];
export const UNITS = ["LBS","TONS","BU"];
export const DEFAULT_FIELDS = [
{ id:1, name:"FIELD 1", loads:[], acres:0, costs:{}, grainPrice:"", landlord:"", cropShare:"", insCoverageLevel:"", insGuaranteedYield:"", insPriceElection:"", insType:"", insInsuredAcres:"" },
];
export const DEFAULT_BINS = [
{ id:101, name:"BIN 1", capacityBu:50000, storedLbs:0, grainName:"WHEAT" },
];
export const GRAIN_COLORS = ["#c8a060","#7ab870","#a0c8e0","#e8c070","#c0a8e0","#80c8a8"];
