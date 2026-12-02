// Sentinel selCustId used for equipment with no customerId set — without this,
// equipment added with "— No customer —" (the default) had no bucket in the
// sidebar or Fleet Overview grid and was effectively unreachable after saving,
// even though it was saved correctly (see NO_CUSTOMER usages below).
export const NO_CUSTOMER = "__none__";
// ── Constants ─────────────────────────────────────────────────────
export const ICONS = {Truck:"🚛",Tractor:"🚜",Combine:"🌾","Grain Cart":"⚙️",Semi:"🚛",Trailer:"📦",Sprayer:"💧",Pickup:"🛻","ATV/UTV":"🏎️",Generator:"⚡",Other:"🔧"};
const SVC_TYPES = ["Oil Change","Filter Replacement","Tire Service","Brake Service","Hydraulic Service","Belt/Chain Replacement","Coolant Service","Fuel System","Battery/Electrical","Inspection","Repair","Other"];
const EQUIP_TYPES = ["Truck","Tractor","Combine","Grain Cart","Semi","Trailer","Sprayer","Pickup","ATV/UTV","Generator","Other"];
export const PRI_COLOR = {high:"#dc2626",medium:"#d97706",low:"#16a34a"};
