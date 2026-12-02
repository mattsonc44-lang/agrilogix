import { CROP_TYPICAL, EXP } from "./constants.js";
import { CROP_EXP_DEFAULTS, CROP_SOLD_PRICES, DEFAULT_RATES, FIELD_APH } from "./farmData/flatAcre.js";
import { ps } from "./planState.js";

export function getCropProfitability(crop, acres, fieldCommon) {
  // ── Expense calculation ──────────────────────────────────────────────────
  const expRate = EXP.reduce((s,[k]) => {
    const rates = ps.expRates||DEFAULT_RATES;
    const crops = ps.cropRates||CROP_EXP_DEFAULTS;
    const cd = crops[crop];
    return s + (cd&&cd[k]!==undefined ? cd[k] : rates[k]??0);
  }, 0);
  const expenses = expRate * acres;

  // ── APH yield lookup — priority: imported APH > manual history > FA/VT hardcoded ──
  let aphYield=null, aphYears=null, aphNote=null;

  // 1. Imported APH (from crop insurance PDF)
  if(ps.aphData && fieldCommon && ps.aphData[fieldCommon]?.[crop]?.aphYield) {
    const d = ps.aphData[fieldCommon][crop];
    aphYield = d.aphYield;
    aphYears = d.aphYears;
    aphNote  = `${aphYield} bu/ac APH (${aphYears||"?"}yr) — imported`;
  }

  // 2. Manual history — average yield for this crop across entered years
  if(!aphYield && ps.fieldHistory?.[fieldCommon]) {
    const yrs = Object.values(ps.fieldHistory[fieldCommon])
      .filter(y => y.crop===crop && y.yield && +y.yield>0);
    if(yrs.length>0){
      aphYield = Math.round(yrs.reduce((s,y)=>s+(+y.yield),0)/yrs.length*10)/10;
      aphYears = yrs.length;
      aphNote  = `${aphYield} bu/ac avg (${aphYears}yr manual history)`;
    }
  }

  // 3. FA/VT hardcoded data (standalone app only)
  if(!aphYield && !ps.isAgriLogixTenant) {
    const fa = FIELD_APH[fieldCommon]?.[crop] || FIELD_APH[fieldCommon+"|"]?.[crop];
    const t  = CROP_TYPICAL[crop];
    if(fa){ aphYield=fa.aph; aphYears=fa.n; aphNote=`${fa.aph} bu/ac APH (${fa.n}yr)`; }
    else if(t){ aphYield=t.buProj; aphNote="Typical (no field APH)"; }
  }

  // No APH — return expense-only result so UI can show expenses without revenue
  if(!aphYield) {
    if(expRate===0) return null;
    return {
      expRate, expenses,
      buGuar:null, priceGuar:null,
      aphNote: "No APH data — add in History & Plan tab",
      guarRevPerAc:null, guarRev:null, guarNet:null, guarNetPerAc:null,
      projRevPerAc:null, projRev:null, projNet:null, projNetPerAc:null,
      soldPrice:null, fieldAph:false,
    };
  }

  // ── Revenue calculation ──────────────────────────────────────────────────
  const t = CROP_TYPICAL[crop];
  // Use tenant-configured prices/coverage first, fall back to CROP_TYPICAL
  // defaults — coverageLevel is your actual elected APH percentage (set via
  // the 💲 Prices editor); 75% only applies until you've set a real value.
  const tp          = ps.cropPrices?.[crop];
  const coverageLevel = tp?.coverageLevel>0 ? tp.coverageLevel : 75;
  const buGuar      = Math.round(aphYield*(coverageLevel/100)*10)/10;
  // Built-in price fallbacks are Flat Acre's numbers — other farms start blank
  // until they enter their own prices in 💲 Prices.
  const builtIn     = ps.flatAcreData || !ps.isAgriLogixTenant;
  const priceGuar   = tp?.priceGuar>0 ? tp.priceGuar : (builtIn ? (t?.priceGuar || 0) : 0);
  const soldPrice   = tp?.projPrice>0 ? tp.projPrice :
                    (builtIn ? (CROP_SOLD_PRICES[crop] || t?.projPrice || 0) : 0);

  const guarRevPerAc = buGuar*priceGuar;
  const guarRev      = guarRevPerAc*acres;
  const projRevPerAc = aphYield*soldPrice;
  const projRev      = projRevPerAc*acres;

  return {
    expRate, expenses,
    buGuar, priceGuar, aphNote, coverageLevel,
    guarRevPerAc, guarRev, guarNet:guarRev-expenses, guarNetPerAc:guarRevPerAc-expRate,
    projRevPerAc, projRev, projNet:projRev-expenses, projNetPerAc:projRevPerAc-expRate,
    soldPrice, fieldAph:true,
  };
}
export function getRate(field,key){
  if(field.expenseOverrides&&field.expenseOverrides[key]!==undefined) return +field.expenseOverrides[key];
  const rates=ps.expRates||DEFAULT_RATES; const crops=ps.cropRates||CROP_EXP_DEFAULTS;
  const cd=crops[field.crop];
  if(cd&&cd[key]!==undefined) return cd[key];
  return (ps.isAgriLogixTenant ? (rates[key]??0) : (rates[key]??DEFAULT_RATES[key]??0));
}
export function getCropDefault(crop,key){
  const rates=ps.expRates||DEFAULT_RATES; const crops=ps.cropRates||CROP_EXP_DEFAULTS;
  const cd=crops[crop];
  return cd&&cd[key]!==undefined?cd[key]:rates[key]??0;
}
export function calc(field){
  if(!field||typeof field!=="object"||!field.income){ return {valAcre:0,guarantee:0,revenue:0,risk:0,expRate:0,expenses:0,net:0}; }
  const{acres,income:i}=field;
  const valAcre=i.bushelGuarantee*i.priceGuarantee;
  const guarantee=valAcre*acres;
  const revenue=i.bushelProjection*i.currentPrice*acres;
  const expRate=EXP.reduce((s,[k])=>s+getRate(field,k),0);
  const expenses=expRate*acres;
  return{valAcre,guarantee,revenue,risk:revenue-guarantee,expRate,expenses,net:revenue-expenses};
}
// Real $ actually spent this field/year, by the same EXP categories the
// projected rates use — entered as a total dollar figure per category (not a
// rate), since that's how a grower actually tracks spend. Lives on the
// per-year field record itself (field.actualExpenses), same as
// expenseOverrides, so it's automatically scoped to whichever year's plan
// you're looking at. Returns null when nothing's been entered yet, so callers
// can cleanly hide the "actual" UI until there's real data.
export function calcActual(field){
  const ae=field?.actualExpenses;
  if(!ae) return null;
  const entries=Object.entries(ae).filter(([,v])=>v!==undefined&&v!==null&&v!==""&&!isNaN(v));
  if(entries.length===0) return null;
  const total=entries.reduce((s,[,v])=>s+(+v||0),0);
  const acres=field?.acres||0;
  return{total,rate:acres>0?total/acres:0,categoriesEntered:entries.length};
}
// Combines calcActual (real $ spent) with actual bushels/revenue (from
// fieldHistory — AgriScale weigh tickets or manually entered) into one
// per-field "how did this actually turn out" figure, for the reports
// (exportCSV / openPrint). Only ever reads real, tenant-entered data — no
// hardcoded benchmark years — so it's safe to show to every tenant.
export function calcFieldActuals(field, fieldHistory, year){
  const ae=calcActual(field);
  const act=fieldHistory?.[field.common]?.[year];
  const bu=parseFloat(act?.bushels)||0;
  const hasRevenue=bu>0;
  const actualRevenue=hasRevenue?bu*(field.income?.currentPrice||0):0;
  const hasAny=!!ae||hasRevenue;
  return{
    actualExpenses:ae?ae.total:0,
    hasExpenses:!!ae,
    actualRevenue,
    hasRevenue,
    actualNet:hasAny?(actualRevenue-(ae?ae.total:0)):null,
    hasAny,
    bushels:bu,
  };
}
