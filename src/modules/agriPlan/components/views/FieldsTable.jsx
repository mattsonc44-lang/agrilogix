import { useState, useMemo } from "react";
import { PERMS, REDACTED } from "../../../../core/permissions.js";
import { calc, calcActual } from "../../calc.js";
import { isFieldCropFlagged } from "../../rotation.js";
import { f$ } from "../../utils.js";

// ── Fields Table ──────────────────────────────────────────────────────────────
export function FieldsTable({fields,onSelect,onExportCSV,onPrint,seedLogs={},fieldHistory={},activeYear,perms}){
  const p=perms||PERMS.owner;
  const[sortKey,setSortKey]=useState("farm");const[sortDir,setSortDir]=useState(1);
  const sorted=useMemo(()=>[...fields].sort((a,b)=>{
    let av,bv;
    if(sortKey==="revenue"){av=calc(a).revenue;bv=calc(b).revenue;}
    else if(sortKey==="net"){av=calc(a).net;bv=calc(b).net;}
    else if(sortKey==="acres"){av=a.acres;bv=b.acres;}
    else{av=(a.farm||"")+(a.common||"");bv=(b.farm||"")+(b.common||"");return sortDir*av.localeCompare(bv,undefined,{numeric:true,sensitivity:"base"});}
    return sortDir*(av>bv?1:av<bv?-1:0);
  }),[fields,sortKey,sortDir]);
  const ts=k=>{if(sortKey===k)setSortDir(d=>-d);else{setSortKey(k);setSortDir(1);}};
  const Th=({label,k,right})=>(<th onClick={()=>ts(k)} style={{padding:"8px 10px",fontSize:10,color:sortKey===k?"#1a7010":"#6a8a50",textTransform:"uppercase",letterSpacing:0.8,cursor:"pointer",textAlign:right?"right":"left",background:"#ffffff",borderBottom:"2px solid #2a4030",fontWeight:500,whiteSpace:"nowrap"}}>{label}{sortKey===k?(sortDir>0?" ↑":" ↓"):""}</th>);
  const totRev=fields.reduce((s,f)=>s+calc(f).revenue,0);const totExp=fields.reduce((s,f)=>s+calc(f).expenses,0);const totNet=totRev-totExp;const totAc=fields.reduce((s,f)=>s+f.acres,0);
  // Budget-overrun alert — computed here (not on the Home dashboard) because
  // this is the one place the full expense-rate engine (getRate/EXP/crop
  // defaults/overrides) already lives; duplicating it elsewhere would drift.
  const overBudget=useMemo(()=>{
    if(!p.canViewCosts) return [];
    return fields.map(f=>{const c=calc(f);const a=calcActual(f);return a&&a.total>c.expenses?{f,variance:a.total-c.expenses}:null;})
      .filter(Boolean).sort((x,y)=>y.variance-x.variance);
  },[fields,p.canViewCosts]);
  return(<div>
    {overBudget.length>0&&(
      <div style={{background:"#fff4f0",border:"1px solid #e0a090",borderRadius:8,padding:"10px 14px",marginBottom:14,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <span style={{fontSize:16}}>⚠️</span>
        <span style={{fontSize:12,fontWeight:700,color:"#8a3020"}}>{overBudget.length} field{overBudget.length!==1?"s":""} over budget</span>
        <span style={{fontSize:11,color:"#8a5030"}}>{overBudget.slice(0,4).map(o=>`${o.f.common} (+${f$(o.variance)})`).join(", ")}{overBudget.length>4?` + ${overBudget.length-4} more`:""}</span>
      </div>
    )}
    <div style={{display:"flex",alignItems:"center",marginBottom:16,gap:10}}>
      <div style={{fontFamily:"'Playfair Display',serif",fontSize:18,color:"#1a4010"}}>All Fields</div>
      <div style={{fontSize:12,color:"#7a9260"}}>— {fields.length} units · {totAc.toFixed(0)} ac</div>
      {p.canReport&&<div style={{marginLeft:"auto",display:"flex",gap:8}}>
        <button onClick={onExportCSV} style={{background:"#1a3a20",border:"1px solid #2a5030",borderRadius:4,padding:"6px 14px",color:"#2a7010",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>↓ Export CSV</button>
        <button onClick={onPrint} title="Prints every field, regardless of the current search/entity filter" style={{background:"#d4e4f4",border:"1px solid #2a3a5a",borderRadius:4,padding:"6px 14px",color:"#70a0c0",fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>🖨 Print All Fields</button>
      </div>}
    </div>
    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
      <thead><tr>
        <Th label="Ent" k="entity"/><Th label="Farm" k="farm"/><Th label="Field" k="common"/>
        <th style={{padding:"8px 10px",fontSize:10,color:"#6a8a50",textTransform:"uppercase",letterSpacing:0.8,background:"#ffffff",borderBottom:"2px solid #2a4030"}}>Crop</th>
        <Th label="Acres" k="acres" right/><Th label="Revenue" k="revenue" right/><Th label="Expenses" k="expenses" right/><Th label="Net" k="net" right/>
      </tr></thead>
      <tbody>
        {sorted.map((f,i)=>{const c=calc(f);const inelig=isFieldCropFlagged(f,fieldHistory);const hasOv=Object.keys(f.expenseOverrides||{}).length>0;
          return(<tr key={f.id} onClick={()=>onSelect(f)} style={{background:i%2===0?"#f6f9f0":"#ffffff",cursor:"pointer"}} onMouseEnter={e=>e.currentTarget.style.background="#e4f0d4"} onMouseLeave={e=>e.currentTarget.style.background=i%2===0?"#f6f9f0":"#ffffff"}>
            <td style={{padding:"7px 10px",borderBottom:"1px solid #d8e2c8"}}><span style={{background:"#d4ecc0",padding:"1px 5px",borderRadius:2,fontSize:9,color:"#2a7010"}}>{(f.entity||"").slice(0,3).toUpperCase()||"—"}</span></td>
            <td style={{padding:"7px 10px",color:"#3a6028",borderBottom:"1px solid #d8e2c8"}}>{f.farm}</td>
            <td style={{padding:"7px 10px",color:"#1a4010",borderBottom:"1px solid #d8e2c8",minWidth:160}}>{f.common}{f.fieldNum&&<span style={{fontSize:10,color:"#6a8a50"}}> #{f.fieldNum}</span>}{hasOv&&<span title="Has field overrides" style={{marginLeft:5,fontSize:9,color:"#8a6010"}}>★</span>}</td>
            <td style={{padding:"7px 10px",borderBottom:"1px solid #d8e2c8"}}>
              <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"1px 7px",background:inelig?"#fff0f0":"#dce8c6",borderRadius:3,fontSize:11,color:inelig?"#c02020":"#2a7010"}}><span style={{width:5,height:5,borderRadius:"50%",background:inelig?"#c02020":"#3a9020"}}/>{f.crop}</span>
              {(seedLogs[f.common]||[]).length>0&&<span style={{marginLeft:4,fontSize:9,background:"#c8f0a8",color:"#1a5010",padding:"1px 5px",borderRadius:2,fontWeight:700,verticalAlign:"middle"}}>🌱</span>}
            </td>
            <td style={{padding:"7px 10px",color:"#3a6028",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #d8e2c8"}}>{f.acres.toFixed(1)}</td>
            <td style={{padding:"7px 10px",color:p.canViewCosts?"#1a7010":"#8a9a7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #d8e2c8"}}>
              {p.canViewCosts?f$(c.revenue):REDACTED}
              {p.canViewCosts&&(()=>{
                const act=fieldHistory?.[f.common]?.[activeYear];
                if(!act||!act.bushels) return null;
                const projBu=(f.income?.bushelProjection||0)*f.acres;
                const diff=projBu>0?Math.round((act.bushels-projBu)/projBu*100):null;
                return (
                  <div title={`${Math.round(act.bushels).toLocaleString()} bu actual from AgriScale`}
                    style={{fontSize:9,fontWeight:600,marginTop:2,color:diff==null?"#6a8a50":diff>=0?"#2a8010":"#c05010"}}>
                    ✓ {act.yieldPerAc||Math.round(act.bushels/(f.acres||1))} bu/ac actual{diff!=null&&<> ({diff>=0?"+":""}{diff}%)</>}
                  </div>
                );
              })()}
            </td>
            <td style={{padding:"7px 10px",color:p.canViewCosts?"#c05010":"#8a9a7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #d8e2c8"}}>{p.canViewCosts?f$(c.expenses):REDACTED}</td>
            <td style={{padding:"7px 10px",color:p.canViewCosts?(c.net>=0?"#1a7010":"#c02020"):"#8a9a7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,borderBottom:"1px solid #d8e2c8"}}>{p.canViewCosts?f$(c.net,true):REDACTED}</td>
          </tr>);
        })}
      </tbody>
      <tfoot><tr style={{background:"#e4f0d0"}}>
        <td colSpan={4} style={{padding:"9px 10px",fontSize:12,color:"#7aaa60",fontWeight:600}}>TOTALS — {fields.length} field units</td>
        <td style={{padding:"9px 10px",color:"#9aaa7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:600}}>{totAc.toFixed(0)} ac</td>
        <td style={{padding:"9px 10px",color:p.canViewCosts?"#1a7010":"#9aaa7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:600}}>{p.canViewCosts?f$(totRev):REDACTED}</td>
        <td style={{padding:"9px 10px",color:p.canViewCosts?"#c05010":"#9aaa7a",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:600}}>{p.canViewCosts?f$(totExp):REDACTED}</td>
        <td style={{padding:"9px 10px",textAlign:"right",fontFamily:"'IBM Plex Mono',monospace",fontSize:12,fontWeight:600,color:p.canViewCosts?(totNet>=0?"#1a7010":"#c02020"):"#9aaa7a"}}>{p.canViewCosts?f$(totNet,true):REDACTED}</td>
      </tr></tfoot>
    </table>
  </div>);
}
