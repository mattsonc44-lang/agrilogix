import { useState } from "react";
import { fbSaveRotationRules } from "../../firebase.js";
import { ps } from "../../planState.js";
import { DEFAULT_ROTATION_CONFIG, setRotationConfig } from "../../rotation.js";
import { cropColor } from "../../utils.js";

// ── Rotation Rules Editor Component ──────────────────────────────────────────
export function RotationRulesEditor({ onClose }) {
  const [config, setConfig] = useState(() => JSON.parse(JSON.stringify(ps.rotationConfig)));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const ALL_CONFLICT_CROPS = ["Lentils","Chickpeas","Green Peas","Yellow Peas","Austrians","Mustard","Canola","Sunflowers"];
  const crops = Object.keys(config);

  const updateSelfGap = (crop, val) => {
    setConfig(c => ({ ...c, [crop]: { ...c[crop], selfGap: Math.max(0, parseInt(val)||0) }}));
  };
  const updateConflictGap = (crop, val) => {
    setConfig(c => ({ ...c, [crop]: { ...c[crop], conflictGap: Math.max(0, parseInt(val)||0) }}));
  };
  const toggleConflict = (crop, conflict) => {
    setConfig(c => {
      const cur = c[crop].conflicts;
      const updated = cur.includes(conflict) ? cur.filter(x=>x!==conflict) : [...cur, conflict];
      return { ...c, [crop]: { ...c[crop], conflicts: updated }};
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setRotationConfig(config);
    try {
      await fbSaveRotationRules(config);
      setSaved(true);
      setTimeout(() => { setSaved(false); setSaving(false); onClose(); }, 1000);
    } catch(e) {
      console.error("Failed to save rules:", e);
      setSaving(false);
    }
  };

  const handleReset = () => setConfig(JSON.parse(JSON.stringify(DEFAULT_ROTATION_CONFIG)));

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:3000}}>
      <div style={{background:"#fff",borderRadius:12,padding:28,width:640,maxHeight:"85vh",overflow:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.25)",border:"1px solid #ccdda0"}}>
        {/* Header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <div>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:20,color:"#1a3010"}}>Rotation Rules</div>
            <div style={{fontSize:11,color:"#7a9260",marginTop:2}}>Changes save to database and apply across all devices</div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={handleReset} style={{background:"#f8fbf5",border:"1px solid #ccdda0",borderRadius:5,padding:"6px 14px",fontSize:11,cursor:"pointer",color:"#7a9260"}}>Reset to Default</button>
            <button onClick={handleSave} disabled={saving} style={{background:saved?"#4a9030":"#2a7a18",border:"none",borderRadius:5,padding:"6px 18px",fontSize:12,cursor:"pointer",color:"#fff",fontWeight:600}}>
              {saving?"Saving...":saved?"✓ Saved":"Save & Apply"}
            </button>
            <button onClick={onClose} style={{background:"none",border:"1px solid #ccdda0",borderRadius:5,padding:"6px 12px",fontSize:12,cursor:"pointer",color:"#7a9260"}}>✕</button>
          </div>
        </div>

        {/* Rules table */}
        {crops.map(crop => {
          const r = config[crop];
          return (
            <div key={crop} style={{marginBottom:16,padding:14,background:"#f8fbf5",borderRadius:8,border:"1px solid #ddecc0"}}>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
                <span style={{background:cropColor(crop),color:"#fff",padding:"3px 12px",borderRadius:4,fontSize:13,fontWeight:700,minWidth:100,textAlign:"center"}}>{crop}</span>
                <div style={{display:"flex",alignItems:"center",gap:16}}>
                  <label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#3a6020"}}>
                    <span>No {crop} within</span>
                    <input type="number" min={0} max={10} value={r.selfGap}
                      onChange={e=>updateSelfGap(crop, e.target.value)}
                      style={{width:44,textAlign:"center",background:"#fff",border:"1px solid #b8d09a",borderRadius:4,padding:"4px 6px",fontSize:13,fontFamily:"'IBM Plex Mono',monospace",fontWeight:600,color:"#1a3010"}}/>
                    <span>yr{r.selfGap!==1?"s":""}</span>
                  </label>
                  {r.conflictGap >= 0 && (
                    <label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#3a6020"}}>
                      <span>Conflicts within</span>
                      <input type="number" min={0} max={10} value={r.conflictGap}
                        onChange={e=>updateConflictGap(crop, e.target.value)}
                        style={{width:44,textAlign:"center",background:"#fff",border:"1px solid #b8d09a",borderRadius:4,padding:"4px 6px",fontSize:13,fontFamily:"'IBM Plex Mono',monospace",fontWeight:600,color:"#1a3010"}}/>
                      <span>yr{r.conflictGap!==1?"s":""}</span>
                    </label>
                  )}
                </div>
              </div>
              {/* Conflict crops */}
              {r.conflictGap > 0 && (
                <div>
                  <div style={{fontSize:10,color:"#7a9260",marginBottom:6,textTransform:"uppercase",letterSpacing:0.6}}>Conflicting prior crops:</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                    {ALL_CONFLICT_CROPS.filter(c=>c!==crop).map(c=>{
                      const on = r.conflicts.includes(c);
                      return(
                        <label key={c} style={{display:"flex",alignItems:"center",gap:5,padding:"4px 9px",background:on?"#e8f8e0":"#fff",border:`1px solid ${on?"#4a9030":"#ccdda0"}`,borderRadius:4,cursor:"pointer",fontSize:11,color:on?"#1a7010":"#7a9260"}}>
                          <input type="checkbox" checked={on} onChange={()=>toggleConflict(crop,c)} style={{margin:0}}/>
                          <span style={{background:cropColor(c),color:"#fff",padding:"1px 5px",borderRadius:2,fontSize:9,fontWeight:600}}>{c}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <div style={{fontSize:10,color:"#b0b8a8",marginTop:4,fontStyle:"italic"}}>
          These rules apply to the rotation violation checker and crop suggestions. Update each spring when you receive new guidelines from your insurance agent.
        </div>
      </div>
    </div>
  );
}
