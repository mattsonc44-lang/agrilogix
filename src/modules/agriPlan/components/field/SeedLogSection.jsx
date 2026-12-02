import { useState } from "react";

// ── Seed Log Section (shown in FieldDetail) ───────────────────────────────────
export function SeedLogSection({ fieldName, plannedCrop, logs, tenantId }) {
  const [expanded, setExpanded] = useState(null); // index of expanded log

  if (!logs.length) {
    return tenantId ? (
      <div style={{background:"#f8f4ee",border:"1px dashed #c8b870",borderRadius:6,
        padding:"8px 14px",marginBottom:12,display:"flex",alignItems:"center",gap:8,
        fontSize:12,color:"#8a7040"}}>
        <span>🌱</span>
        <span>No seeding logged in AgriField yet for {new Date().getFullYear()}.</span>
      </div>
    ) : null;
  }

  const row = (label, value) => value ? (
    <div style={{display:"flex",gap:8,padding:"3px 0",borderBottom:"1px solid #e8f0d8"}}>
      <span style={{fontSize:11,color:"#7a9260",minWidth:130,flexShrink:0}}>{label}</span>
      <span style={{fontSize:11,color:"#1a3010",fontWeight:500}}>{value}</span>
    </div>
  ) : null;

  return (
    <div style={{marginBottom:14}}>
      {logs.map((log, i) => {
        const cropNames = log.crops.map(c=>c.crop).filter(Boolean).join(", ");
        const matches = !plannedCrop || cropNames.toLowerCase().includes((plannedCrop||"").toLowerCase());
        const isOpen = expanded === i;
        const bg = matches ? "#eaf8e0" : "#fff8e0";
        const border = matches ? "#5cb850" : "#c8a030";

        return (
          <div key={i} style={{border:`1px solid ${border}`,borderRadius:7,marginBottom:8,overflow:"hidden"}}>
            {/* Summary row — always visible */}
            <div style={{background:bg,padding:"8px 14px",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span style={{fontSize:15}}>🌱</span>
              <strong style={{fontSize:12,color:matches?"#1a6010":"#7a5000"}}>
                Seeded {new Date(log.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}
              </strong>
              {log.crops.map((c,j) => (
                <span key={j} style={{background:matches?"#c8f0b0":"#f0dea0",padding:"1px 8px",
                  borderRadius:3,fontSize:11,fontWeight:700,color:matches?"#1a5010":"#6a4000"}}>
                  {c.crop}{c.variety?` — ${c.variety}`:""}{c.seedRate?` @ ${c.seedRate} lbs/ac`:""}
                </span>
              ))}
              {!matches && plannedCrop && (
                <span style={{fontSize:11,color:"#8a6000",fontStyle:"italic"}}>⚠ Plan shows {plannedCrop}</span>
              )}
              {/* Expand/collapse link */}
              <button onClick={()=>setExpanded(isOpen?null:i)} style={{
                marginLeft:"auto",background:"none",border:"none",cursor:"pointer",
                fontSize:11,color:matches?"#2a7a18":"#8a5000",fontFamily:"'Barlow',sans-serif",
                fontWeight:600,textDecoration:"underline",padding:0,flexShrink:0
              }}>
                {isOpen ? "▲ Hide details" : "▼ Full log"}
              </button>
            </div>

            {/* Full detail — expanded */}
            {isOpen && (
              <div style={{padding:"12px 16px",background:"#fff",fontSize:12}}>
                {/* Seed */}
                {log.crops.length > 0 && (
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,
                      color:"#5a8a40",marginBottom:4}}>🌾 Seed</div>
                    {log.crops.map((c,j) => (
                      <div key={j} style={{marginBottom:4}}>
                        {row("Crop", c.crop)}
                        {row("Variety", c.variety)}
                        {row("Seed Rate", c.seedRate ? `${c.seedRate} lbs/ac` : null)}
                        {row("Total Seed", c.totalSeed ? `${c.totalSeed} lbs` : null)}
                      </div>
                    ))}
                  </div>
                )}

                {/* Fertilizer */}
                {log.ferts?.length > 0 && (
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,
                      color:"#5a8a40",marginBottom:4}}>🧪 Fertilizer</div>
                    {log.ferts.map((f,j) => (
                      <div key={j} style={{marginBottom:4}}>
                        {row("Blend", f.blend||f.custom)}
                        {row("Rate", f.rate ? `${f.rate} lbs/ac` : null)}
                        {row("Total", f.total ? `${f.total} lbs` : null)}
                        {row("Placement", f.placement)}
                      </div>
                    ))}
                  </div>
                )}

                {/* Inoculants */}
                {log.inoculants?.length > 0 && (
                  <div style={{marginBottom:10}}>
                    <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,
                      color:"#5a8a40",marginBottom:4}}>💉 Inoculant</div>
                    {log.inoculants.map((n,j) => (
                      <div key={j} style={{marginBottom:4}}>
                        {row("Product", n.product)}
                        {row("Rate", n.rate)}
                      </div>
                    ))}
                  </div>
                )}

                {/* Equipment & conditions */}
                <div>
                  <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,
                    color:"#5a8a40",marginBottom:4}}>⚙️ Equipment & Conditions</div>
                  {row("Equipment", log.equipment)}
                  {row("Seeding Depth", log.depth ? `${log.depth}"` : null)}
                  {row("Notes", log.notes)}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
