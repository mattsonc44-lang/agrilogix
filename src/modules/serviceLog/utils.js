import { genId } from "../../core/helpers.js";

export const sumCost = a=>(a||[]).reduce((s,r)=>s+(parseFloat(r.cost)||0),0);
export const fmtDate = iso=>{const d=new Date(iso+"T00:00:00");return{day:d.getDate().toString().padStart(2,"0"),mon:d.toLocaleString("en",{month:"short"}).toUpperCase(),yr:d.getFullYear()};};
export const pStatus = p=>p.received?"received":p.ordered?"ordered":"needed";
// The thing that ties two orders together is a shared vendor + vendor-part#
// — e.g. Napa NAPA-123 is the same physical part as O'Reilly OREILLY-321 —
// not a typed name. This finds an existing Parts Inventory item that already
// has ANY of the given pairs saved on it, regardless of what it's named.
export const findInvItemByPairs = (pairs, partsInventory) => {
  for (const pair of pairs || []) {
    const v = (pair?.vendor || "").trim().toLowerCase(), n = (pair?.num || "").trim().toLowerCase();
    if (!n) continue;
    const item = (partsInventory || []).find(i => (i.partNumbers || []).some(pn => (pn.num || "").trim().toLowerCase() === n && (pn.vendor || "").trim().toLowerCase() === v));
    if (item) return item;
  }
  return null;
};
// Links (or creates) the Parts Inventory item that holds every vendor +
// vendor-part# combo entered for this part on the Order Parts screen — the
// order's own vendor, plus any additional ones. `matchedItem` (if already
// found, by number or by name) is reused as-is; otherwise a new item is
// created using `nameForNew` as a purely cosmetic label. Any pair not
// already saved on the item gets appended to its partNumbers[], so nothing
// typed gets dropped — not just the first vendor entered.
export const resolveInvLink = (matchedItem, nameForNew, pairs, partsInventory) => {
  let inv = partsInventory || [];
  let item = matchedItem;
  let changed = false;
  if (!item) {
    item = { id: genId(), name: (nameForNew || "").trim() || "Part", qty: "", minQty: "", notifyLowStock: false, location: "", notes: "", partNumbers: [], fitsVehicleIds: [] };
    inv = [...inv, item];
    changed = true;
  }
  (pairs || []).forEach(pair => {
    const v = (pair?.vendor || "").trim(), n = (pair?.num || "").trim();
    if (!n) return;
    const exists = (item.partNumbers || []).some(pn => (pn.num || "").trim().toLowerCase() === n.toLowerCase() && (pn.vendor || "").trim().toLowerCase() === v.toLowerCase());
    if (exists) return;
    const newPN = { id: genId(), num: n, vendor: v, unitCost: pair.unitCost || "" };
    item = { ...item, partNumbers: [...(item.partNumbers || []), newPN] };
    inv = inv.map(i => i.id === item.id ? item : i);
    changed = true;
  });
  return { invPartId: item.id, partsInventory: changed ? inv : partsInventory };
};
export const today = ()=>new Date().toISOString().slice(0,10);
export const nextInvNum = invs=>{const ns=invs.map(i=>parseInt((i.num||"").replace("INV-",""))||0);return"INV-"+String((ns.length?Math.max(...ns):0)+1).padStart(3,"0");};
const safeLoads = f=>(f&&f.loads)||[];
