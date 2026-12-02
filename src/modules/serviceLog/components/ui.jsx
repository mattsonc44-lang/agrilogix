// ── Modal helpers ─────────────────────────────────────────────────
export function Mo({title,onClose,onSave,saveLabel,children,large}){
  return(<div className="sl"><div className="modal-overlay" onClick={onClose}><div className={`modal ${large?"":""}` } style={{maxWidth:large?"700px":"560px"}} onClick={e=>e.stopPropagation()}><div className="modal-hdr"><div className="modal-title">{title}</div><button className="modal-close" onClick={onClose}>✕</button></div><div className="modal-body">{children}</div><div className="modal-footer"><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSave}>{saveLabel||"Save"}</button></div></div></div></div>);
}
export function Fg({label,full,children}){return(<div className={`form-group ${full?"form-full":""}`}><label className="form-lbl">{label}</label>{children}</div>);}
export function Fi(props){return(<input className="form-input" {...props}/>);}
export function Fs({children,...props}){return(<select className="form-select" {...props}>{children}</select>);}
export function Fr({children}){return(<div className="form-row">{children}</div>);}
