import { calc, calcFieldActuals, getRate } from "./calc.js";
import { EXP } from "./constants.js";
import { isFieldCropFlagged } from "./rotation.js";

// ── CSV Export ────────────────────────────────────────────────────────────────
// tenantId/fieldHistory/activeYear are only used to compute each tenant's OWN
// real actual-vs-projected figures (calcFieldActuals) — nothing here ever
// reads the hardcoded ACTUALS_2023/BUDGET_2024/etc year-over-year benchmarks,
// which were Flat Acre Farms' own real budget history and had no business
// showing up in another tenant's export. Those are only referenced anymore in
// FieldDetail's "Compare to" tool, gated behind isFlatAcreTenant.
export function exportCSV(fields,tenantId,farmName,fieldHistory={},activeYear,contractedByCrop={}){
  const sep=",";const q=v=>`"${String(v).replace(/"/g,'""')}"`;const rows=[];
  const label=farmName?`${farmName} — `:"";
  rows.push([q(`AGRILOGIX — ${label}FULL FARM INCOME & EXPENSE REPORT`),q(""),q("Date: "+new Date().toLocaleDateString())].join(sep));
  rows.push("");
  const totalAcres=fields.reduce((s,f)=>s+f.acres,0);
  const totRev=fields.reduce((s,f)=>s+calc(f).revenue,0);
  const totExp=fields.reduce((s,f)=>s+calc(f).expenses,0);
  const fieldActuals=fields.map(f=>({f,a:calcFieldActuals(f,fieldHistory,activeYear)}));
  const totActualRev=fieldActuals.reduce((s,{a})=>s+a.actualRevenue,0);
  const totActualExp=fieldActuals.reduce((s,{a})=>s+a.actualExpenses,0);
  const anyActual=fieldActuals.some(({a})=>a.hasAny);
  // Grain marketing contracts, mirrored from AgriScale — a forward
  // commitment (price locked in, not yet necessarily hauled/paid), so kept
  // separate from "Actual" (realized) rather than blended into it. AgriScale
  // stores crop names uppercase (grain commodity names); AgriPlan's crop
  // field is title-case, so the join has to be case-insensitive.
  const ctByCropLower={};Object.entries(contractedByCrop||{}).forEach(([k,v])=>{ctByCropLower[k.toLowerCase()]=v;});
  const totContractedRev=Object.values(contractedByCrop||{}).reduce((s,v)=>s+(parseFloat(v?.contractedRevenue)||0),0);
  const totContractedBu=Object.values(contractedByCrop||{}).reduce((s,v)=>s+(parseFloat(v?.contractedBu)||0),0);

  rows.push(q("=== ACTUAL VS PROJECTED — FARM TOTAL ==="));
  rows.push(["","Projected","Actual","Variance"].map(q).join(sep));
  rows.push([q("Revenue"),totRev.toFixed(2),anyActual?totActualRev.toFixed(2):"",anyActual?(totActualRev-totRev).toFixed(2):""].join(sep));
  rows.push([q("Expenses"),totExp.toFixed(2),anyActual?totActualExp.toFixed(2):"",anyActual?(totActualExp-totExp).toFixed(2):""].join(sep));
  rows.push([q("Net Income"),(totRev-totExp).toFixed(2),anyActual?(totActualRev-totActualExp).toFixed(2):"",anyActual?((totActualRev-totActualExp)-(totRev-totExp)).toFixed(2):""].join(sep));
  if(totContractedBu>0) rows.push([q("Contracted Revenue (forward-sold via AgriScale, not yet realized)"),totContractedRev.toFixed(2)].join(sep));
  rows.push("");

  rows.push(q("=== FIELD DETAIL ==="));
  rows.push(["Entity","Farm","Legal","Common","Field #","Acres","Crop","Bu Guarantee","Price Guarantee","Value/Ac","Ins. Guarantee","Bu Projection","Curr Price","Proj Revenue","Risk",...EXP.map(([,l])=>l),"Total Exp $/Ac","Total Expenses","Net Income","Actual Bushels","Actual Bu/Ac","Actual Revenue","Actual Expenses","Actual Net"].map(q).join(sep));
  fieldActuals.forEach(({f,a})=>{const c=calc(f);rows.push([q(f.entity),q(f.farm),q(f.legal),q(f.common),q(f.fieldNum),f.acres.toFixed(2),q(f.crop),f.income.bushelGuarantee,f.income.priceGuarantee,c.valAcre.toFixed(2),c.guarantee.toFixed(2),f.income.bushelProjection,f.income.currentPrice,c.revenue.toFixed(2),c.risk.toFixed(2),...EXP.map(([k])=>getRate(f,k).toFixed(2)),c.expRate.toFixed(2),c.expenses.toFixed(2),c.net.toFixed(2),a.bushels>0?a.bushels.toFixed(1):"",a.bushels>0&&f.acres>0?(a.bushels/f.acres).toFixed(2):"",a.hasRevenue?a.actualRevenue.toFixed(2):"",a.hasExpenses?a.actualExpenses.toFixed(2):"",a.hasAny?a.actualNet.toFixed(2):""].join(sep));});
  rows.push("");
  rows.push(q("=== CROP SUMMARY — PROJECTED VS ACTUAL ==="));
  rows.push(["Crop","Acres","% of Total","Proj Revenue","Rev $/Ac","Ins Guarantee","Proj Expenses","Exp $/Ac","Proj Net","Net $/Ac","Actual Bushels","Actual Bu/Ac","Actual Revenue","Actual Expenses","Actual Net","Contracted Bushels","Contracted Revenue"].map(q).join(sep));
  const cm={};fieldActuals.forEach(({f,a})=>{if(!cm[f.crop])cm[f.crop]={acres:0,revenue:0,guarantee:0,expenses:0,actRevenue:0,actExpenses:0,actBushels:0,actBuAcres:0,anyActual:false};const c=calc(f);cm[f.crop].acres+=f.acres;cm[f.crop].revenue+=c.revenue;cm[f.crop].guarantee+=c.guarantee;cm[f.crop].expenses+=c.expenses;if(a.hasRevenue)cm[f.crop].actRevenue+=a.actualRevenue;if(a.hasExpenses)cm[f.crop].actExpenses+=a.actualExpenses;if(a.bushels>0){cm[f.crop].actBushels+=a.bushels;cm[f.crop].actBuAcres+=f.acres;}if(a.hasAny)cm[f.crop].anyActual=true;});
  Object.entries(cm).sort((a,b)=>b[1].acres-a[1].acres).forEach(([crop,d])=>{const net=d.revenue-d.expenses;const actNet=d.anyActual?(d.actRevenue-d.actExpenses):null;const ct=ctByCropLower[crop.toLowerCase()];rows.push([q(crop),d.acres.toFixed(1),(d.acres/totalAcres*100).toFixed(1)+"%",d.revenue.toFixed(2),(d.revenue/d.acres).toFixed(2),d.guarantee.toFixed(2),d.expenses.toFixed(2),(d.expenses/d.acres).toFixed(2),net.toFixed(2),(net/d.acres).toFixed(2),d.actBushels>0?d.actBushels.toFixed(1):"",d.actBushels>0?(d.actBushels/d.actBuAcres).toFixed(2):"",d.anyActual?d.actRevenue.toFixed(2):"",d.anyActual?d.actExpenses.toFixed(2):"",actNet!=null?actNet.toFixed(2):"",ct?.contractedBu>0?ct.contractedBu.toFixed(1):"",ct?.contractedBu>0?(ct.contractedRevenue||0).toFixed(2):""].join(sep));});
  rows.push("");
  rows.push(q("=== EXPENSE CATEGORY — PROJECTED VS ACTUAL ==="));
  rows.push(["Category","Projected Total $","Projected $/Ac","Actual Total $","Actual $/Ac","Variance $","% of Rev (Proj)"].map(q).join(sep));
  EXP.forEach(([key,label])=>{
    const projTot=fields.reduce((s,f)=>s+getRate(f,key)*f.acres,0);
    const projAvg=projTot/totalAcres;
    const actTot=fields.reduce((s,f)=>s+(parseFloat(f.actualExpenses?.[key])||0),0);
    const actAvg=totalAcres>0?actTot/totalAcres:0;
    rows.push([q(label),projTot.toFixed(2),projAvg.toFixed(2),actTot>0?actTot.toFixed(2):"",actTot>0?actAvg.toFixed(2):"",actTot>0?(actTot-projTot).toFixed(2):"",(totRev>0?projTot/totRev*100:0).toFixed(1)+"%"].join(sep));
  });
  const blob=new Blob([rows.join("\n")],{type:"text/csv"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`AgriLogix_${(farmName||"Budget").replace(/[^a-z0-9]+/gi,"_")}_${activeYear||""}.csv`;a.click();
}
// ── Print / PDF ───────────────────────────────────────────────────────────────
// See exportCSV's comment — same rule here: tenantId/fieldHistory/activeYear
// only feed calcFieldActuals (each tenant's own real numbers). The old
// hardcoded ACTUALS_2023/BUDGET_2024 year-over-year table is gone from this
// report entirely, replaced by real Actual $ vs Projected $.
export function openPrint(fields,entityFilter,tenantId,farmName,fieldHistory={},activeYear,contractedByCrop={}){
  const title=entityFilter==="all"?(farmName||"Farm Budget"):entityFilter;
  const totAc=fields.reduce((s,f)=>s+f.acres,0);const totRev=fields.reduce((s,f)=>s+calc(f).revenue,0);
  const totGuar=fields.reduce((s,f)=>s+calc(f).guarantee,0);const totExp=fields.reduce((s,f)=>s+calc(f).expenses,0);const totNet=totRev-totExp;
  const fmt=n=>"$"+Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:0});
  const fmtN=n=>n<0?"("+fmt(n)+")":fmt(n);
  const fmtR=n=>"$"+n.toFixed(2);
  const pct=(a,b)=>b>0?(a/b*100).toFixed(1)+"%":"—";
  const fieldActuals=fields.map(f=>({f,a:calcFieldActuals(f,fieldHistory,activeYear)}));
  const totActualRev=fieldActuals.reduce((s,{a})=>s+a.actualRevenue,0);
  const totActualExp=fieldActuals.reduce((s,{a})=>s+a.actualExpenses,0);
  const totActualNet=totActualRev-totActualExp;
  const totActualBushels=fieldActuals.reduce((s,{a})=>s+(a.bushels>0?a.bushels:0),0);
  const totActualBuAcres=fieldActuals.reduce((s,{f,a})=>s+(a.bushels>0?f.acres:0),0);
  const anyActual=fieldActuals.some(({a})=>a.hasAny);
  // Grain marketing contracts, mirrored from AgriScale — see exportCSV's
  // comment above for why this is kept separate from "Actual" (a forward
  // commitment isn't realized production) and why the crop-name join has to
  // be case-insensitive (AgriScale's grain names are uppercase).
  const ctByCropLower={};Object.entries(contractedByCrop||{}).forEach(([k,v])=>{ctByCropLower[k.toLowerCase()]=v;});
  const totContractedRev=Object.values(contractedByCrop||{}).reduce((s,v)=>s+(parseFloat(v?.contractedRevenue)||0),0);
  const totContractedBu=Object.values(contractedByCrop||{}).reduce((s,v)=>s+(parseFloat(v?.contractedBu)||0),0);
  // Crop/entity rollups carry the same actual figures as the field detail
  // table and farm totals above, instead of stopping at projected — so
  // "Actual" isn't only visible per-field, it rolls up everywhere else too.
  const cm={};fieldActuals.forEach(({f,a})=>{if(!cm[f.crop])cm[f.crop]={acres:0,revenue:0,guarantee:0,expenses:0,actRevenue:0,actExpenses:0,actBushels:0,actBuAcres:0,anyActual:false};const c=calc(f);cm[f.crop].acres+=f.acres;cm[f.crop].revenue+=c.revenue;cm[f.crop].guarantee+=c.guarantee;cm[f.crop].expenses+=c.expenses;if(a.hasRevenue)cm[f.crop].actRevenue+=a.actualRevenue;if(a.hasExpenses)cm[f.crop].actExpenses+=a.actualExpenses;if(a.bushels>0){cm[f.crop].actBushels+=a.bushels;cm[f.crop].actBuAcres+=f.acres;}if(a.hasAny)cm[f.crop].anyActual=true;});
  const expTots={};EXP.forEach(([k])=>{expTots[k]=fields.reduce((s,f)=>s+getRate(f,k)*f.acres,0);});
  const actualCatTots={};EXP.forEach(([k])=>{actualCatTots[k]=fields.reduce((s,f)=>s+(parseFloat(f.actualExpenses?.[k])||0),0);});
  const entMap={};fieldActuals.forEach(({f,a})=>{if(!entMap[f.entity])entMap[f.entity]={acres:0,revenue:0,guarantee:0,expenses:0,actRevenue:0,actExpenses:0,anyActual:false};const c=calc(f);entMap[f.entity].acres+=f.acres;entMap[f.entity].revenue+=c.revenue;entMap[f.entity].guarantee+=c.guarantee;entMap[f.entity].expenses+=c.expenses;if(a.hasRevenue)entMap[f.entity].actRevenue+=a.actualRevenue;if(a.hasExpenses)entMap[f.entity].actExpenses+=a.actualExpenses;if(a.hasAny)entMap[f.entity].anyActual=true;});

  const css=`
    @import url('https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&family=Barlow+Condensed:wght@400;500;600;700&display=swap');
    *{margin:0;padding:0;box-sizing:border-box}body{font-family:'Barlow Condensed',sans-serif;font-size:10.5px;color:#111;background:#fff;padding:0}
    @page{margin:14mm 10mm;size:letter landscape}
    .page{padding:6mm 8mm}
    h1{font-family:'Libre Baskerville',serif;font-size:20px;color:#1a3a10;margin-bottom:2px}
    h2{font-family:'Libre Baskerville',serif;font-size:12px;color:#2a5a20;margin:14px 0 5px;border-bottom:2px solid #4a8a30;padding-bottom:3px;text-transform:uppercase;letter-spacing:0.5px}
    .meta{font-size:9.5px;color:#5a7a4a;margin-bottom:10px}
    .sg{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-bottom:14px}
    .sc{border:1px solid #c8dca8;padding:7px 9px;border-radius:3px;background:#f8fcf4}
    .sc .lb{font-size:7.5px;text-transform:uppercase;letter-spacing:0.8px;color:#6a9a50}
    .sc .vl{font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:500;color:#1a3a10;margin-top:1px}
    .sc .sb{font-size:7.5px;color:#8aaa70;margin-top:1px}
    table{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:9.5px}
    thead th{background:#1e3a18;color:#c8e8a0;font-size:8px;text-transform:uppercase;letter-spacing:0.5px;padding:4px 6px;text-align:left}
    thead th.r{text-align:right}thead th.c{text-align:center}
    tbody tr:nth-child(even){background:#f4f9f0}
    td{padding:3.5px 6px;border-bottom:1px solid #e0eccc}
    td.r{text-align:right;font-family:'IBM Plex Mono',monospace;font-size:9px}
    td.neg{color:#b52020}td.pos{color:#1a6a10}td.warn{color:#8a6000}
    tfoot td{background:#e8f4d8;font-weight:600;border-top:2px solid #4a8a30;font-size:10px}
    .pb{page-break-before:always}.nop{page-break-before:avoid}
    .badge{display:inline-block;padding:1px 5px;border-radius:2px;font-size:7.5px;font-weight:600}
    .ent{background:#e8f0d8;color:#2a5a10}
    .dot{display:inline-block;width:5px;height:5px;border-radius:50%;margin-right:3px;vertical-align:middle}
    .dg{background:#3a9a28}.dr{background:#c02020}
    .toolbar{background:#2a5a20;padding:10px 18px;margin-bottom:14px;display:flex;align-items:center;gap:14px}
    .btn{border:none;padding:7px 18px;border-radius:3px;font-size:12px;cursor:pointer;font-family:'Barlow Condensed',sans-serif;font-weight:600}
    @media print{.toolbar{display:none}}
  `;

  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>AgriLogix — ${title}</title><style>${css}</style></head><body>
<div class="toolbar">
  <span style="color:#c8e8a0;font-size:17px;font-weight:700">🌾 AgriLogix — ${title}</span>
  <button class="btn" style="background:#5cb850;color:#fff" onclick="window.print()">🖨 Print / Save PDF</button>
  <button class="btn" style="background:#3a3a3a;color:#ccc" onclick="window.close()">Close</button>
</div>
<div class="page">
<h1>${title}</h1>
<p style="font-family:'Libre Baskerville',serif;font-size:13px;color:#5a7a4a;font-style:italic;margin-bottom:4px">${activeYear||""} Projected Farm Income &amp; Expense Budget</p>
<div class="meta">Generated ${new Date().toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})} &nbsp;·&nbsp; ${fields.length} field units &nbsp;·&nbsp; ${totAc.toFixed(1)} total acres</div>

<div class="sg">
  <div class="sc"><div class="lb">Total Acres</div><div class="vl">${totAc.toFixed(0)}</div><div class="sb">${fields.length} field units</div></div>
  <div class="sc"><div class="lb">Projected Revenue</div><div class="vl">${fmt(totRev)}</div><div class="sb">${fmtR(totRev/totAc)}/ac avg</div></div>
  <div class="sc"><div class="lb">Ins. Guarantee</div><div class="vl">${fmt(totGuar)}</div><div class="sb">${fmtR(totGuar/totAc)}/ac avg</div></div>
  <div class="sc"><div class="lb">Total Expenses</div><div class="vl">${fmt(totExp)}</div><div class="sb">${fmtR(totExp/totAc)}/ac avg</div></div>
  <div class="sc"><div class="lb">Net Income</div><div class="vl" style="color:${totNet>=0?"#1a5a10":"#b52020"}">${fmtN(totNet)}</div><div class="sb">${fmtR(totNet/totAc)}/ac avg</div></div>
</div>

${anyActual?`<h2>Actual — Season to Date</h2>
<div class="sg" style="grid-template-columns:repeat(4,1fr)">
  <div class="sc" style="background:#fdf6ec;border-color:#e0c090"><div class="lb">Actual Revenue</div><div class="vl">${fmt(totActualRev)}</div><div class="sb">vs ${fmt(totRev)} projected</div></div>
  <div class="sc" style="background:#fdf6ec;border-color:#e0c090"><div class="lb">Actual Expenses</div><div class="vl">${fmt(totActualExp)}</div><div class="sb">vs ${fmt(totExp)} projected</div></div>
  <div class="sc" style="background:#fdf6ec;border-color:#e0c090"><div class="lb">Actual Net</div><div class="vl" style="color:${totActualNet>=0?"#1a5a10":"#b52020"}">${fmtN(totActualNet)}</div><div class="sb">vs ${fmtN(totNet)} projected</div></div>
  <div class="sc" style="background:#fdf6ec;border-color:#e0c090"><div class="lb">Variance vs Plan</div><div class="vl" style="color:${(totActualNet-totNet)>=0?"#1a5a10":"#b52020"}">${fmtN(totActualNet-totNet)}</div><div class="sb">actual net − projected net</div></div>
</div>`:""}

${totContractedBu>0?`<h2>Contracted — Grain Marketing (AgriScale)</h2>
<div class="sg" style="grid-template-columns:repeat(2,1fr)">
  <div class="sc" style="background:#eef4fb;border-color:#a8c0dc"><div class="lb">Contracted Bushels</div><div class="vl">${totContractedBu.toLocaleString(undefined,{maximumFractionDigits:0})}</div><div class="sb">forward-sold, not yet realized</div></div>
  <div class="sc" style="background:#eef4fb;border-color:#a8c0dc"><div class="lb">Contracted Revenue</div><div class="vl">${fmt(totContractedRev)}</div><div class="sb">locked-in price, not yet paid/hauled</div></div>
</div>`:""}

<h2>Crop Summary</h2>
<table><thead><tr>
  <th>Crop</th><th class="r">Acres</th><th class="r">% Total</th>
  <th class="r">Ins. Guarantee</th><th class="r">Guar $/Ac</th>
  <th class="r">Proj. Revenue</th><th class="r">Rev $/Ac</th>
  <th class="r">Proj. Expenses</th><th class="r">Exp $/Ac</th>
  <th class="r">Proj. Net</th><th class="r">Net $/Ac</th>
  ${anyActual?`<th class="r">Actual Bu/Ac</th><th class="r">Actual Revenue</th><th class="r">Actual Expenses</th><th class="r">Actual Net</th>`:""}
  ${totContractedBu>0?`<th class="r">Contracted Bu</th><th class="r">Contracted Revenue</th>`:""}
</tr></thead><tbody>
${Object.entries(cm).sort((a,b)=>b[1].acres-a[1].acres).map(([crop,d])=>{const net=d.revenue-d.expenses;const ni=net>=0?"pos":"neg";const actNet=d.anyActual?(d.actRevenue-d.actExpenses):null;const ct=ctByCropLower[crop.toLowerCase()];return`<tr>
  <td><strong>${crop}</strong></td>
  <td class="r">${d.acres.toFixed(1)}</td><td class="r">${pct(d.acres,totAc)}</td>
  <td class="r">${fmt(d.guarantee)}</td><td class="r">${fmtR(d.guarantee/d.acres)}</td>
  <td class="r">${fmt(d.revenue)}</td><td class="r">${fmtR(d.revenue/d.acres)}</td>
  <td class="r">${fmt(d.expenses)}</td><td class="r">${fmtR(d.expenses/d.acres)}</td>
  <td class="r ${ni}">${fmtN(net)}</td><td class="r ${ni}">${fmtR(net/d.acres)}</td>
  ${anyActual?`<td class="r">${d.actBushels>0?(d.actBushels/d.actBuAcres).toFixed(1):"—"}</td><td class="r">${d.anyActual?fmt(d.actRevenue):"—"}</td><td class="r">${d.anyActual?fmt(d.actExpenses):"—"}</td><td class="r ${actNet==null?"":actNet>=0?"pos":"neg"}">${actNet!=null?fmtN(actNet):"—"}</td>`:""}
  ${totContractedBu>0?`<td class="r">${ct?.contractedBu>0?ct.contractedBu.toLocaleString(undefined,{maximumFractionDigits:0}):"—"}</td><td class="r">${ct?.contractedBu>0?fmt(ct.contractedRevenue||0):"—"}</td>`:""}
</tr>`;}).join("")}
</tbody><tfoot><tr>
  <td><strong>TOTAL</strong></td><td class="r"><strong>${totAc.toFixed(1)}</strong></td><td class="r">100%</td>
  <td class="r"><strong>${fmt(totGuar)}</strong></td><td class="r">${fmtR(totGuar/totAc)}</td>
  <td class="r"><strong>${fmt(totRev)}</strong></td><td class="r">${fmtR(totRev/totAc)}</td>
  <td class="r"><strong>${fmt(totExp)}</strong></td><td class="r">${fmtR(totExp/totAc)}</td>
  <td class="r ${totNet>=0?"pos":"neg"}"><strong>${fmtN(totNet)}</strong></td><td class="r ${totNet>=0?"pos":"neg"}">${fmtR(totNet/totAc)}</td>
  ${anyActual?`<td class="r"><strong>${totActualBushels>0?(totActualBushels/totActualBuAcres).toFixed(1):"—"}</strong></td><td class="r"><strong>${fmt(totActualRev)}</strong></td><td class="r"><strong>${fmt(totActualExp)}</strong></td><td class="r ${totActualNet>=0?"pos":"neg"}"><strong>${fmtN(totActualNet)}</strong></td>`:""}
  ${totContractedBu>0?`<td class="r"><strong>${totContractedBu.toLocaleString(undefined,{maximumFractionDigits:0})}</strong></td><td class="r"><strong>${fmt(totContractedRev)}</strong></td>`:""}
</tr></tfoot></table>

<h2>Expense Category — Projected vs Actual</h2>
<table><thead><tr>
  <th>Category</th>
  <th class="r">Projected Total $</th><th class="r">Projected $/Ac</th>
  <th class="r">Actual Total $</th><th class="r">Actual $/Ac</th>
  <th class="r">Variance $</th><th class="r">% of Rev (Proj)</th>
</tr></thead><tbody>
${EXP.map(([key,label])=>{
  const tot=expTots[key];const avg=tot/totAc;const actTot=actualCatTots[key];const actAvg=totAc>0?actTot/totAc:0;const hasAct=actTot>0;const diff=actTot-tot;const cls=diff>0?"neg":diff<0?"pos":"";
  return`<tr>
    <td>${label}</td>
    <td class="r">${fmt(tot)}</td><td class="r">${fmtR(avg)}</td>
    <td class="r">${hasAct?fmt(actTot):"—"}</td><td class="r">${hasAct?fmtR(actAvg):"—"}</td>
    <td class="r ${hasAct?cls:""}">${hasAct?`${diff>=0?"+":""}${fmtR(diff)}`:"—"}</td>
    <td class="r">${pct(tot,totRev)}</td>
  </tr>`;}).join("")}
</tbody><tfoot><tr>
  <td><strong>TOTAL</strong></td>
  <td class="r"><strong>${fmt(totExp)}</strong></td>
  <td class="r"><strong>${fmtR(totExp/totAc)}</strong></td>
  <td class="r"><strong>${anyActual?fmt(totActualExp):"—"}</strong></td>
  <td class="r"><strong>${anyActual&&totAc>0?fmtR(totActualExp/totAc):"—"}</strong></td>
  <td class="r ${anyActual?((totActualExp-totExp)>0?"neg":"pos"):""}"><strong>${anyActual?fmtN(totActualExp-totExp):"—"}</strong></td>
  <td class="r"><strong>${pct(totExp,totRev)}</strong></td>
</tr></tfoot></table>

${Object.keys(entMap).length>1?`<h2>Entity Summary</h2>
<table><thead><tr><th>Entity</th><th class="r">Acres</th><th class="r">Proj. Revenue</th><th class="r">Rev $/Ac</th><th class="r">Ins. Guarantee</th><th class="r">Proj. Expenses</th><th class="r">Exp $/Ac</th><th class="r">Proj. Net</th><th class="r">Net $/Ac</th>${anyActual?`<th class="r">Actual Revenue</th><th class="r">Actual Expenses</th><th class="r">Actual Net</th>`:""}</tr></thead><tbody>
${Object.entries(entMap).map(([ent,d])=>{const net=d.revenue-d.expenses;const actNet=d.anyActual?(d.actRevenue-d.actExpenses):null;return`<tr><td><strong>${ent}</strong></td><td class="r">${d.acres.toFixed(1)}</td><td class="r">${fmt(d.revenue)}</td><td class="r">${fmtR(d.revenue/d.acres)}</td><td class="r">${fmt(d.guarantee)}</td><td class="r">${fmt(d.expenses)}</td><td class="r">${fmtR(d.expenses/d.acres)}</td><td class="r ${net>=0?"pos":"neg"}">${fmtN(net)}</td><td class="r ${net>=0?"pos":"neg"}">${fmtR(net/d.acres)}</td>${anyActual?`<td class="r">${d.anyActual?fmt(d.actRevenue):"—"}</td><td class="r">${d.anyActual?fmt(d.actExpenses):"—"}</td><td class="r ${actNet==null?"":actNet>=0?"pos":"neg"}">${actNet!=null?fmtN(actNet):"—"}</td>`:""}</tr>`;}).join("")}
</tbody></table>`:""}

<div class="pb"></div>

<h2>Field Detail — All Fields</h2>
<table><thead><tr>
  <th>Ent</th><th>Farm / Landlord</th><th>Field Name</th><th class="c">Field #</th>
  <th class="r">Acres</th><th>Crop</th>
  <th class="r">Bu Proj</th>${anyActual?`<th class="r">Actual Bu/Ac</th>`:""}<th class="r">Price</th>
  <th class="r">Ins. Guarantee</th><th class="r">Guar $/Ac</th>
  <th class="r">Revenue</th><th class="r">Rev $/Ac</th>
  <th class="r">Expenses</th><th class="r">Exp $/Ac</th>
  <th class="r">Net Income</th>${anyActual?`<th class="r">Actual Net</th>`:""}
</tr></thead><tbody>
${[...fields].sort((a,b)=>(a.farm||"").localeCompare(b.farm||"",undefined,{numeric:true,sensitivity:"base"})||(a.common||"").localeCompare(b.common||"",undefined,{numeric:true,sensitivity:"base"})).map(f=>{const c=calc(f);const a=calcFieldActuals(f,fieldHistory,activeYear);const inelig=isFieldCropFlagged(f,fieldHistory);const ni=c.net>=0?"pos":"neg";return`<tr>
  <td><span class="badge ent">${(f.entity||"").slice(0,8)||"—"}</span></td>
  <td>${f.farm}</td>
  <td><strong>${f.common}</strong></td>
  <td style="font-size:8.5px;color:#5a7a5a;text-align:center">${f.fieldNum}</td>
  <td class="r">${f.acres.toFixed(1)}</td>
  <td><span class="dot ${inelig?"dr":"dg"}"></span>${f.crop}</td>
  <td class="r">${f.income.bushelProjection}</td>${anyActual?`<td class="r">${a.bushels>0&&f.acres>0?(a.bushels/f.acres).toFixed(1):"—"}</td>`:""}
  <td class="r">$${f.income.currentPrice}</td>
  <td class="r">${fmt(c.guarantee)}</td>
  <td class="r">${fmtR(c.valAcre)}</td>
  <td class="r">${fmt(c.revenue)}</td>
  <td class="r">${fmtR(c.revenue/f.acres)}</td>
  <td class="r">${fmt(c.expenses)}</td>
  <td class="r">${fmtR(c.expRate)}</td>
  <td class="r ${ni}">${fmtN(c.net)}</td>${anyActual?`<td class="r ${a.hasAny?(a.actualNet>=0?"pos":"neg"):""}">${a.hasAny?fmtN(a.actualNet):"—"}</td>`:""}
</tr>`;}).join("")}
</tbody><tfoot><tr>
  <td colspan="4"><strong>TOTALS</strong></td>
  <td class="r"><strong>${totAc.toFixed(1)}</strong></td>
  <td colspan="${anyActual?4:3}"></td>
  <td class="r"><strong>${fmt(totGuar)}</strong></td><td class="r">${fmtR(totGuar/totAc)}</td>
  <td class="r"><strong>${fmt(totRev)}</strong></td><td class="r">${fmtR(totRev/totAc)}</td>
  <td class="r"><strong>${fmt(totExp)}</strong></td><td class="r">${fmtR(totExp/totAc)}</td>
  <td class="r ${totNet>=0?"pos":"neg"}"><strong>${fmtN(totNet)}</strong></td>${anyActual?`<td class="r ${totActualNet>=0?"pos":"neg"}"><strong>${fmtN(totActualNet)}</strong></td>`:""}
</tr></tfoot></table>
</div></body></html>`;

  const w=window.open("","_blank");w.document.write(html);w.document.close();
}
export function loadChartJs(){
  return new Promise((resolve,reject)=>{
    if(window.Chart){ resolve(window.Chart); return; }
    const existing = document.getElementById("chartjs-lib");
    if(existing){ existing.addEventListener("load", ()=>resolve(window.Chart)); return; }
    const s = document.createElement("script");
    s.id = "chartjs-lib";
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    s.onload = ()=>resolve(window.Chart);
    s.onerror = ()=>reject(new Error("Could not load charting library — check your connection"));
    document.head.appendChild(s);
  });
}
