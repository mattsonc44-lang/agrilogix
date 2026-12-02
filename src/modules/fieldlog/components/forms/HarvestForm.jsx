import { CROPS, DELIVERY_LOCATIONS } from "../../constants.js";
import { S, T } from "../../theme.js";

export function HarvestForm({v,set,cropList=CROPS,perms}){
const canCost=perms?perms.canViewCosts:true;
const totalBu = v.yieldPerAc && v.acres
? (parseFloat(v.yieldPerAc)*parseFloat(v.acres)).toFixed(0)
: v.totalBushels||"";

return(
<div>
{/* Crop + equipment */}
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Crop Harvested</label>
<select style={S.input} value={v.crop||""} onChange={e=>set({...v,crop:e.target.value})}>
<option value="">Select crop…</option>
{cropList.map(c=><option key={c}>{c}</option>)}
</select>
</div>
<div style={S.row}>
<label style={S.label}>Combine / Equipment</label>
<input style={S.input} type="text" placeholder="e.g. JD S780" value={v.equipment||""} onChange={e=>set({...v,equipment:e.target.value})}/>
</div>
</div>

{/* Yield */}
<div style={{background:"#F8F6EC",border:`1px solid #E0CFA0`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<p style={{margin:"0 0 12px",fontSize:"11px",color:"#7A6020",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🌾 Yield</p>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Yield (bu / ac)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 45" value={v.yieldPerAc||""} onChange={e=>set({...v,yieldPerAc:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Total Bushels</label>
<input style={S.input} type="number" step="1" placeholder="Auto-calc or enter" value={v.totalBushels||totalBu||""} onChange={e=>set({...v,totalBushels:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Moisture (%)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 14.5" value={v.moisture||""} onChange={e=>set({...v,moisture:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Test Weight (lbs/bu)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 60" value={v.testWeight||""} onChange={e=>set({...v,testWeight:e.target.value})}/>
</div>
</div>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Dockage (%)</label>
<input style={S.input} type="number" step="0.1" placeholder="e.g. 2.5" value={v.dockage||""} onChange={e=>set({...v,dockage:e.target.value})}/>
</div>
<div style={S.row}>
<label style={S.label}>Grade</label>
<input style={S.input} type="text" placeholder="e.g. 1CW, 2CWRS" value={v.grade||""} onChange={e=>set({...v,grade:e.target.value})}/>
</div>
</div>
</div>

{/* Delivery */}
<div style={{background:"#F0F5F8",border:`1px solid #A8C4D8`,borderRadius:"8px",padding:"14px",marginBottom:"14px"}}>
<p style={{margin:"0 0 12px",fontSize:"11px",color:"#2A5070",textTransform:"uppercase",letterSpacing:"0.9px",fontWeight:700}}>🚛 Delivery</p>
<div style={S.g2}>
<div style={S.row}>
<label style={S.label}>Delivered To</label>
<select style={S.input} value={v.deliveredTo||""} onChange={e=>set({...v,deliveredTo:e.target.value})}>
<option value="">Select location…</option>
{DELIVERY_LOCATIONS.map(l=><option key={l}>{l}</option>)}
</select>
{v.deliveredTo==="Other"&&<input style={{...S.input,marginTop:"6px"}} type="text" placeholder="Location name" value={v.deliveredToCustom||""} onChange={e=>set({...v,deliveredToCustom:e.target.value})}/>}
</div>
{canCost?(<div style={S.row}>
<label style={S.label}>Price ($/bu)</label>
<input style={S.input} type="number" step="0.01" placeholder="e.g. 7.25" value={v.price||""} onChange={e=>set({...v,price:e.target.value})}/>
</div>):(<div style={S.row}>
<label style={S.label}>Price ($/bu)</label>
<div style={{...S.input,display:"flex",alignItems:"center",color:T.faint,background:"#F0EEE6"}}>🔒 Restricted</div>
</div>)}
</div>
{/* Revenue calc */}
{canCost&&v.price&&(v.totalBushels||totalBu)&&(
<div style={{background:"#FFFFFF",border:`1px solid #A8C4D8`,borderRadius:"6px",padding:"10px 12px",display:"flex",gap:"20px",flexWrap:"wrap"}}>
<div><span style={{fontSize:"11px",color:T.muted}}>Est. Revenue</span><div style={{fontWeight:700,fontSize:"17px",color:T.blue}}>${(parseFloat(v.price)*(parseFloat(v.totalBushels||totalBu))).toLocaleString("en-US",{maximumFractionDigits:0})}</div></div>
<div><span style={{fontSize:"11px",color:T.muted}}>@ {v.price}/bu</span><div style={{fontSize:"13px",color:T.muted}}>{Number(v.totalBushels||totalBu).toLocaleString()} bu</div></div>
</div>
)}
</div>

{/* AgriScale note */}
<div style={{background:"#F0F8F5",border:`1px solid #A0C8B0`,borderRadius:"6px",padding:"10px 12px",fontSize:"12px",color:"#2A5040",display:"flex",gap:"8px",alignItems:"center"}}>
<span style={{fontSize:"16px"}}>⚖️</span>
<span>AgriScale connected — use <strong>⚖️ Loads</strong> on the home screen to import harvest totals, or enable Auto sync in Settings.</span>
</div>
</div>
);
}
