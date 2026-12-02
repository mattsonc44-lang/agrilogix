import { useState } from "react";
import { CropSelect } from "../CropSelect.jsx";
import { ALL_CROPS } from "../../constants.js";
import { FA_ELIG, GLOBALLY_INELIGIBLE } from "../../farmData/flatAcre.js";
import { ps } from "../../planState.js";
import { decOnly } from "../../utils.js";

// ── Add Field Form ────────────────────────────────────────────────────────────
export function AddFieldForm({onSave,onCancel}){
  const[d,setD]=useState({farmNumber:"",entity:"",farm:"",legal:"",common:"",fieldNum:"",acres:"",crop:"Spring Wheat",bushelGuarantee:25,priceGuarantee:6.25,bushelProjection:25,currentPrice:6.25,insuranceUnits:[]});
  const[eligibleCrops,setEligibleCrops]=useState(ps.isAgriLogixTenant?[...(ps.tenantCrops||ALL_CROPS)]:[...FA_ELIG]);
  const[newUnitText,setNewUnitText]=useState("");
  const[newUnitAcres,setNewUnitAcres]=useState("");
  const upd=(k,v)=>setD(p=>({...p,[k]:v}));
  const inp=(label,key,type="text")=>(<label style={{display:"flex",flexDirection:"column",gap:4}}>
    <span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>{label}</span>
    <input type={type} value={d[key]} onChange={e=>upd(key,e.target.value)} style={{background:"#ffffff",border:"1px solid #2a4030",borderRadius:4,padding:"7px 10px",color:"#1a3010",fontFamily:type==="number"?"'IBM Plex Mono',monospace":"'Barlow',sans-serif",fontSize:13,outline:"none"}}/>
  </label>);
  return(<div style={{background:"#ffffff",border:"1px solid #ccdda0",borderRadius:10,padding:24,maxWidth:900}}>
    <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#1a4010",marginBottom:20}}>Add New Field</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:12}}>
      <label style={{display:"flex",flexDirection:"column",gap:4}}><span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>Entity</span>
        <input value={d.entity} onChange={e=>upd("entity",e.target.value)} placeholder="e.g. Agri Logix" style={{background:"#ffffff",border:"1px solid #2a4030",borderRadius:4,padding:"7px 10px",color:"#1a3010",fontFamily:"'Barlow',sans-serif",fontSize:13,outline:"none",width:"100%"}}/>
      </label>
      {inp("Farm / Landlord","farm")}{inp("Farm Number","farmNumber")}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:12}}>{inp("Legal Description","legal")}{inp("Common Name *","common")}{inp("Field Number(s)","fieldNum")}</div>
    <div style={{display:"grid",gridTemplateColumns:"120px 1fr",gap:12,marginBottom:12,alignItems:"end"}}>
      {inp("Acres *","acres","number")}
      <label style={{display:"flex",flexDirection:"column",gap:4}}><span style={{fontSize:10,color:"#527a38",textTransform:"uppercase",letterSpacing:0.8}}>Crop *</span><CropSelect value={d.crop} onChange={v=>upd("crop",v)} eligibleCrops={eligibleCrops}/></label>
    </div>
    <div style={{fontSize:11,color:"#527a38",marginBottom:8,textTransform:"uppercase",letterSpacing:0.8}}>— Insurance Unit(s) ──────────────────────────────</div>
    <div style={{marginBottom:16}}>
      <div style={{marginBottom:8}}>
        {(d.insuranceUnits||[]).length===0 && <div style={{fontSize:12,color:"#8a9a7a",fontStyle:"italic",marginBottom:6}}>None</div>}
        {(d.insuranceUnits||[]).map((u,i)=>{
          const uName=typeof u==="string"?u:(u?.name||"");
          const uAcres=typeof u==="string"?"":(u?.acres??"");
          const updUnit=(k,v)=>upd("insuranceUnits",(d.insuranceUnits||[]).map((uu,ix)=>ix!==i?uu:{name:k==="name"?v:uName,acres:k==="acres"?v:uAcres}));
          return(
          <div key={i} style={{display:"flex",gap:6,alignItems:"center",marginBottom:6,background:"#eaf4dc",border:"1px solid #4a8030",borderRadius:6,padding:"6px 8px",maxWidth:420}}>
            <input value={uName} onChange={e=>updUnit("name",e.target.value)}
              style={{flex:2,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 8px",fontSize:13,fontWeight:600,color:"#1a4010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
            <input type="text" inputMode="decimal" value={uAcres} onChange={e=>updUnit("acres",decOnly(e.target.value))} placeholder="Acres"
              style={{flex:1,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 8px",fontSize:13,fontWeight:600,color:"#1a4010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
            <button onClick={()=>upd("insuranceUnits",(d.insuranceUnits||[]).filter((_,ix)=>ix!==i))}
              style={{background:"none",border:"none",color:"#c02020",cursor:"pointer",fontSize:18,lineHeight:1,padding:"0 4px",fontWeight:700}}>×</button>
          </div>
          );
        })}
      </div>
      <div style={{display:"flex",gap:6,maxWidth:420}}>
        <input value={newUnitText} onChange={e=>setNewUnitText(e.target.value)}
          onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const v=newUnitText.trim();if(v){upd("insuranceUnits",[...(d.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]);setNewUnitText("");setNewUnitAcres("");}}}}
          placeholder="e.g. Unit 0102" style={{flex:2,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:12,color:"#1a3010",fontFamily:"'Barlow',sans-serif",outline:"none"}}/>
        <input type="text" inputMode="decimal" value={newUnitAcres} onChange={e=>setNewUnitAcres(decOnly(e.target.value))}
          onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const v=newUnitText.trim();if(v){upd("insuranceUnits",[...(d.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]);setNewUnitText("");setNewUnitAcres("");}}}}
          placeholder="Acres" style={{flex:1,background:"#fff",border:"1px solid #2a4030",borderRadius:4,padding:"6px 9px",fontSize:12,color:"#1a3010",fontFamily:"'IBM Plex Mono',monospace",outline:"none"}}/>
        <button onClick={()=>{const v=newUnitText.trim();if(v){upd("insuranceUnits",[...(d.insuranceUnits||[]),{name:v,acres:newUnitAcres?+newUnitAcres:""}]);setNewUnitText("");setNewUnitAcres("");}}}
          style={{background:"#f0f8e8",border:"1px solid #4a8030",borderRadius:4,padding:"6px 12px",color:"#2a6010",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>+ Add</button>
      </div>
    </div>
    <div style={{fontSize:11,color:"#527a38",marginBottom:8,textTransform:"uppercase",letterSpacing:0.8}}>— Income Projections ──────────────────────────────</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:12,marginBottom:16}}>{inp("Bu Guarantee/Ac","bushelGuarantee","number")}{inp("Guarantee Price","priceGuarantee","number")}{inp("Bu Projection/Ac","bushelProjection","number")}{inp("Projected Price","currentPrice","number")}</div>
    <div style={{fontSize:11,color:"#527a38",marginBottom:8,textTransform:"uppercase",letterSpacing:0.8}}>— Crop Insurance Eligibility ────────────────────</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:6,marginBottom:16}}>
      {(ps.tenantCrops||ALL_CROPS).filter(c=>!(ps.globallyIneligible||GLOBALLY_INELIGIBLE).has(c)).map(c=>{const on=(eligibleCrops||[]).includes(c);return(<label key={c} style={{display:"flex",alignItems:"center",gap:6,padding:"5px 8px",background:on?"#e8f8e0":"#fdf4f4",border:`1px solid ${on?"#2a7a18":"#ddb0b0"}`,borderRadius:4,cursor:"pointer",fontSize:11,color:on?"#1a7010":"#904040"}}>
        <input type="checkbox" checked={on} onChange={()=>setEligibleCrops(p=>on?p.filter(x=>x!==c):[...p,c])} style={{accentColor:"#3a9020"}}/>{c}
      </label>);})}
    </div>
    <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
      <button onClick={onCancel} style={{background:"#fff0f0",border:"1px solid #4a2020",borderRadius:4,padding:"7px 16px",color:"#c02020",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>Cancel</button>
      <button onClick={()=>{if(!d.common||!d.acres||!d.crop)return alert("Name, acres, and crop required.");onSave({...d,acres:+d.acres,income:{bushelGuarantee:+d.bushelGuarantee,priceGuarantee:+d.priceGuarantee,bushelProjection:+d.bushelProjection,currentPrice:+d.currentPrice},eligibleCrops,expenseOverrides:{}});}} style={{background:"#2a7a18",border:"none",borderRadius:4,padding:"7px 18px",color:"#1a7010",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>Save Field</button>
    </div>
  </div>);
}
