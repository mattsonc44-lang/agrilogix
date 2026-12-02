// ── CSS matching standalone exactly ───────────────────────────────
export const SL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Barlow:wght@300;400;500;600&display=swap');
  .sl *,.sl *::before,.sl *::after{box-sizing:border-box;}
  .sl{--bg:linear-gradient(160deg, #182420 0%, #101815 55%, #0B120F 100%);--bg2:#ffffff;--bg3:#e8eaed;--panel:#ffffff;--border:#d1d5db;--border2:#b8bec8;--amber:#d97706;--amber-dim:#b45309;--red:#dc2626;--green:#16a34a;--text:#374151;--text-dim:#6b7280;--text-bright:#111827;--text-on-dark:#F2F0E8;--text-on-dark-dim:#9BA79C;background:var(--bg);color:var(--text);font-family:'Barlow',sans-serif;font-size:14px;display:flex;flex-direction:column;min-height:calc(100vh - 50px);}
  .sl .accent-bar{height:4px;flex-shrink:0;background:linear-gradient(90deg, #4FA95C, #C9A227);}
  .sl .topbar{display:flex;align-items:center;justify-content:space-between;padding:0 20px;height:56px;box-sizing:border-box;border-bottom:1px solid var(--border);flex-shrink:0;gap:12px;background:#fff;}
  .sl .topbar-brand{display:flex;align-items:baseline;gap:10px;}
  .sl .topbar-eyebrow{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:3px;color:var(--amber);text-transform:uppercase;}
  .sl .topbar-title{font-family:'Rajdhani',sans-serif;font-size:24px;font-weight:700;color:var(--text-bright);letter-spacing:1px;line-height:1;}
  .sl .topbar-title span{color:var(--amber);}
  .sl .topbar-stats{display:flex;gap:20px;}
  .sl .ts-val{font-family:'Rajdhani',sans-serif;font-size:17px;font-weight:700;color:var(--amber);line-height:1;}
  .sl .ts-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;color:var(--text-dim);text-transform:uppercase;}
  .sl .layout{display:flex;flex:1;overflow:hidden;min-height:0;}
  .sl .sidebar{width:230px;flex-shrink:0;border-right:1px solid var(--border);display:flex;flex-direction:column;background:#f8f9fa;overflow:hidden;}
  .sl .sidebar-hdr{padding:10px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}
  .sl .sidebar-lbl{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--text-dim);text-transform:uppercase;}
  .sl .sidebar-search{padding:7px 10px;flex-shrink:0;border-bottom:1px solid var(--border);}
  .sl .sidebar-search input{width:100%;background:#fff;border:1px solid var(--border);border-radius:4px;padding:5px 9px;color:var(--text-bright);font-family:'Barlow',sans-serif;font-size:13px;outline:none;}
  .sl .sidebar-search input:focus{border-color:var(--amber);}
  .sl .sidebar-list{overflow-y:auto;flex:1;padding:4px 0;}
  .sl .si{display:flex;align-items:center;gap:8px;padding:8px 14px;cursor:pointer;transition:background .12s;border-left:3px solid transparent;}
  .sl .si:hover{background:#eef0f3;}
  .sl .si.active{background:rgba(217,119,6,.1);border-left-color:var(--amber);}
  .sl .si-icon{font-size:14px;width:20px;text-align:center;flex-shrink:0;}
  .sl .si-info{flex:1;min-width:0;}
  .sl .si-name{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;color:var(--text-bright);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;}
  .sl .si.active .si-name{color:var(--amber);}
  .sl .si-sub{font-size:12px;color:var(--text-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .sl .si-count{font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--text-dim);background:var(--bg3);padding:1px 5px;border-radius:10px;flex-shrink:0;}
  .sl .si.active .si-count{background:rgba(217,119,6,.15);color:var(--amber);}
  .sl .sidebar-div{height:1px;background:var(--border);margin:4px 0;}
  .sl .sidebar-add{margin:6px 10px 8px;padding:7px;border:1px dashed #b8bec8;border-radius:4px;background:none;color:var(--text-dim);font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px;transition:border-color .15s,color .15s;flex-shrink:0;}
  .sl .sidebar-add:hover{border-color:var(--amber);color:var(--amber);}
  .sl .main{flex:1;display:flex;flex-direction:column;overflow:hidden;}
  .sl .tab-bar{display:flex;border-bottom:1px solid var(--border);flex-shrink:0;background:#fff;overflow-x:auto;scrollbar-width:none;}
  .sl .tab-bar::-webkit-scrollbar{display:none;}
  .sl .tab-btn{padding:9px 16px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:600;color:var(--text-dim);cursor:pointer;border:none;background:none;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .15s,border-color .15s;white-space:nowrap;}
  .sl .tab-btn:hover{color:var(--text);}
  .sl .tab-btn.active{color:var(--amber);border-bottom-color:var(--amber);}
  .sl .tab-badge{display:inline-block;background:var(--amber);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:8px;margin-left:4px;vertical-align:middle;}
  .sl .tab-badge.red{background:var(--red);}
  .sl .tab-badge.green{background:var(--green);}
  .sl .main-content{flex:1;overflow-y:auto;padding:22px;position:relative;}
  .sl .main-watermark{position:absolute;right:-70px;bottom:-70px;width:320px;height:320px;background-image:url(/icons/icon-512.png);background-size:contain;background-repeat:no-repeat;opacity:0.06;pointer-events:none;}
  .sl .overview-title{font-family:'Rajdhani',sans-serif;font-size:22px;font-weight:700;color:var(--text-on-dark);margin-bottom:4px;position:relative;}
  .sl .overview-sub{font-size:13px;color:var(--text-on-dark-dim);margin-bottom:16px;position:relative;}
  .sl .summary-bar{display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap;}
  .sl .summary-stat{background:var(--panel);border:1px solid var(--border);border-radius:4px;padding:10px 14px;flex:1;min-width:80px;}
  .sl .summary-stat-val{font-family:'Rajdhani',sans-serif;font-size:20px;font-weight:700;color:var(--amber);line-height:1;}
  .sl .summary-stat-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;color:var(--text-dim);text-transform:uppercase;margin-top:3px;}
  .sl .fleet-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;}
  .sl .vehicle-card{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:16px;cursor:pointer;transition:border-color .15s,transform .1s;position:relative;overflow:hidden;}
  .sl .vehicle-card::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:var(--amber);opacity:0;transition:opacity .15s;}
  .sl .vehicle-card:hover{border-color:#9ca3af;transform:translateY(-2px);box-shadow:0 4px 12px rgba(0,0,0,.08);}
  .sl .vehicle-card:hover::before{opacity:1;}
  .sl .vc-type{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;color:var(--amber);text-transform:uppercase;margin-bottom:4px;}
  .sl .vc-name{font-family:'Rajdhani',sans-serif;font-size:17px;font-weight:700;color:var(--text-bright);margin-bottom:2px;}
  .sl .vc-sub{font-size:12px;color:var(--text-dim);margin-bottom:10px;}
  .sl .vc-meta{display:flex;gap:12px;flex-wrap:wrap;}
  .sl .vc-stat-lbl{font-size:9px;letter-spacing:1px;text-transform:uppercase;color:var(--text-dim);font-family:'Share Tech Mono',monospace;}
  .sl .vc-stat-val{font-size:13px;font-weight:600;color:var(--text);}
  .sl .vc-last{margin-top:8px;font-size:11px;color:var(--text-dim);}
  .sl .vic{background:var(--panel);border:1px solid var(--border);border-radius:6px;margin-bottom:18px;overflow:hidden;}
  .sl .vic-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid var(--border);flex-wrap:wrap;}
  .sl .vic-identity{display:flex;align-items:center;gap:12px;}
  .sl .vic-icon{width:44px;height:44px;border-radius:6px;background:rgba(217,119,6,.1);border:1px solid rgba(217,119,6,.25);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;}
  .sl .vic-vname{font-family:'Rajdhani',sans-serif;font-size:20px;font-weight:700;color:var(--text-bright);line-height:1;margin-bottom:2px;}
  .sl .vic-badge{display:inline-block;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--amber-dim);background:rgba(217,119,6,.1);padding:2px 7px;border-radius:3px;}
  .sl .vic-actions{display:flex;gap:6px;flex-shrink:0;}
  .sl .vic-specs{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));}
  .sl .vic-spec{padding:10px 16px;border-right:1px solid var(--border);border-bottom:1px solid var(--border);}
  .sl .vic-spec-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--text-dim);margin-bottom:3px;}
  .sl .vic-spec-val{font-size:13px;font-weight:600;color:var(--text-bright);font-family:'Rajdhani',sans-serif;}
  .sl .vic-notes{padding:8px 16px;font-size:12px;color:var(--text-dim);font-style:italic;border-top:1px solid var(--border);}
  /* Todo */
  .sl .todo-item{display:flex;align-items:flex-start;gap:10px;padding:10px 14px;background:var(--panel);border:1px solid var(--border);border-left:3px solid var(--red);border-radius:6px;margin-bottom:6px;}
  .sl .todo-item.done{opacity:.65;}
  .sl .todo-item.pri-medium{border-left-color:var(--amber);}
  .sl .todo-item.pri-low{border-left-color:var(--green);}
  /* Service records */
  .sl .service-list{display:flex;flex-direction:column;gap:8px;}
  .sl .sr{background:var(--panel);border:1px solid var(--border);border-left:3px solid var(--amber-dim);border-radius:4px;padding:12px 16px;display:grid;grid-template-columns:50px 1fr auto;gap:12px;align-items:start;transition:border-color .15s;}
  .sl .sr:hover{border-left-color:var(--amber);}
  .sl .sr-day{font-family:'Rajdhani',sans-serif;font-size:22px;font-weight:700;color:var(--amber);line-height:1;text-align:center;}
  .sl .sr-mon{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;color:var(--text-dim);text-transform:uppercase;text-align:center;}
  .sl .sr-yr{font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--text-dim);text-align:center;}
  .sl .sr-type{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:var(--text-bright);margin-bottom:2px;}
  .sl .sr-notes{font-size:12px;color:var(--text-dim);line-height:1.4;margin-bottom:5px;}
  .sl .sr-tags{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:3px;}
  .sl .sr-tag{font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--text-dim);background:#e8eaed;padding:2px 6px;border-radius:3px;}
  .sl .sr-part{font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--amber-dim);background:rgba(180,83,9,.08);padding:2px 6px;border-radius:3px;border:1px solid rgba(180,83,9,.2);display:inline-block;margin:1px 2px 1px 0;}
  .sl .sr-right{display:flex;flex-direction:column;align-items:flex-end;gap:5px;}
  .sl .sr-cost{font-family:'Share Tech Mono',monospace;font-size:13px;color:var(--green);}
  .sl .sr-inv-tag{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1px;text-transform:uppercase;background:rgba(22,163,74,.1);color:#16a34a;border:1px solid rgba(22,163,74,.25);padding:2px 6px;border-radius:10px;}
  .sl .invoice-bar{display:flex;align-items:center;justify-content:space-between;background:rgba(217,119,6,.08);border:1px solid rgba(217,119,6,.2);border-radius:6px;padding:10px 14px;margin-bottom:12px;flex-wrap:wrap;gap:8px;}
  .sl .invoice-bar-msg{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:600;color:var(--amber-dim);}
  /* ORDER PARTS TABLE */
  .sl .po-add-bar{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px;padding:12px 14px;background:var(--panel);border:1px solid var(--border);border-radius:6px;}
  .sl .po-add-bar .form-group{margin:0;flex:1;min-width:100px;}
  .sl .po-filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding:10px 12px;background:var(--panel);border:1px solid var(--border);border-radius:6px;align-items:flex-end;position:sticky;top:0;z-index:10;}
  .sl .po-summary{display:flex;gap:12px;margin-bottom:14px;flex-wrap:wrap;}
  .sl .po-stat{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:8px 14px;min-width:80px;}
  .sl .po-stat-val{font-family:'Share Tech Mono',monospace;font-size:18px;font-weight:700;}
  .sl .po-stat-lbl{font-size:11px;color:var(--text-dim);margin-top:2px;}
  .sl .po-stat.needed .po-stat-val{color:var(--red);}
  .sl .po-stat.ordered .po-stat-val{color:var(--amber);}
  .sl .po-stat.received .po-stat-val{color:var(--green);}
  .sl .po-table-wrap{overflow-x:auto;background:var(--panel);border:1px solid var(--border);border-radius:6px;}
  .sl .po-table{width:100%;border-collapse:collapse;font-size:13px;}
  .sl .po-table th{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--text-dim);padding:8px 10px;text-align:left;border-bottom:2px solid var(--border);background:#f8f9fa;}
  .sl .po-table td{padding:10px 11px;border-bottom:1px solid var(--border);vertical-align:middle;}
  .sl .po-table tr:last-child td{border-bottom:none;}
  .sl .po-table tr:hover td{background:rgba(0,0,0,.02);}
  .sl .po-row-needed{background:#fff5f5;}
  .sl .po-row-ordered{background:#fffbeb;}
  .sl .po-row-received{background:#f0fdf4;}
  .sl .po-status-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}
  .sl .po-status-dot.needed{background:var(--red);}
  .sl .po-status-dot.ordered{background:var(--amber);}
  .sl .po-status-dot.received{background:var(--green);}
  .sl .po-partnum{font-family:'Share Tech Mono',monospace;color:var(--amber-dim);}
  /* Invoice */
  .sl .inv-list{display:flex;flex-direction:column;gap:10px;}
  .sl .inv-card{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:14px 18px;}
  .sl .inv-num{font-family:'Share Tech Mono',monospace;font-size:13px;color:var(--amber-dim);font-weight:700;}
  .sl .inv-customer{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:var(--text-bright);}
  .sl .inv-status-badge{display:inline-block;font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:1px;text-transform:uppercase;padding:2px 8px;border-radius:10px;}
  .sl .inv-status-badge.draft{background:rgba(107,114,128,.12);color:#6b7280;}
  .sl .inv-status-badge.sent{background:rgba(217,119,6,.12);color:var(--amber-dim);}
  .sl .inv-status-badge.paid{background:rgba(22,163,74,.12);color:#16a34a;}
  /* Parts inv */
  .sl .inv-row{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:12px 14px;margin-bottom:8px;}
  .sl .inv-name{font-weight:700;font-size:14px;color:var(--text-bright);margin-bottom:2px;}
  .sl .inv-meta{font-size:12px;color:var(--text-dim);display:flex;gap:10px;flex-wrap:wrap;}
  .sl .inv-low{font-size:10px;font-weight:700;color:var(--red);background:rgba(220,38,38,.08);padding:2px 6px;border-radius:4px;}
  /* Vendor */
  .sl .vendor-card{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:14px 16px;margin-bottom:10px;}
  /* Hist */
  .sl .hist-row{background:var(--panel);border:1px solid var(--border);border-radius:6px;padding:10px 14px;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;}
  /* Admin */
  .sl .admin-sec{background:var(--panel);border:1px solid var(--border);border-radius:6px;margin-bottom:14px;overflow:hidden;}
  .sl .admin-sec-hdr{padding:12px 16px;border-bottom:1px solid var(--border);}
  .sl .admin-sec-title{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;color:var(--text-bright);}
  .sl .admin-sec-body{padding:14px 16px;display:flex;flex-direction:column;gap:0;}
  .sl .toggle-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--bg3);}
  .sl .toggle-row:last-child{border-bottom:none;}
  .sl .toggle-name{font-size:13px;font-weight:600;color:var(--text-bright);}
  .sl .toggle-hint{font-size:12px;color:var(--text-dim);}
  .sl .toggle-sw{width:40px;height:22px;border-radius:11px;background:#d1d5db;cursor:pointer;position:relative;transition:background .2s;border:none;flex-shrink:0;}
  .sl .toggle-sw.on{background:var(--amber);}
  .sl .toggle-knob{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s;box-shadow:0 1px 2px rgba(0,0,0,.2);}
  .sl .toggle-sw.on .toggle-knob{transform:translateX(18px);}
  /* Report */
  .sl .report-table{width:100%;border-collapse:collapse;font-size:13px;}
  .sl .report-table th{font-family:'Share Tech Mono',monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;color:var(--text-dim);padding:8px 10px;text-align:left;border-bottom:2px solid var(--border);background:#f8f9fa;}
  .sl .report-table td{padding:9px 10px;border-bottom:1px solid var(--border);color:var(--text);vertical-align:top;}
  .sl .report-table .td-vehicle{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;color:var(--text-bright);}
  .sl .report-table .td-type{font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--amber);}
  .sl .report-table .td-cost{font-family:'Share Tech Mono',monospace;font-size:13px;color:var(--green);text-align:right;}
  .sl .report-table .td-notes{font-size:12px;color:var(--text-dim);max-width:280px;}
  .sl .report-table .td-date{font-family:'Share Tech Mono',monospace;font-size:11px;color:var(--text-dim);white-space:nowrap;}
  /* Bar chart */
  .sl .bar-row{margin-bottom:7px;}
  .sl .bar-lbl{display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px;}
  .sl .bar-bg{background:var(--bg3);border-radius:3px;height:8px;overflow:hidden;}
  .sl .bar-fill{height:100%;border-radius:3px;background:var(--amber);}
  /* Buttons */
  .sl .btn{display:inline-flex;align-items:center;gap:5px;padding:7px 14px;border-radius:4px;font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;letter-spacing:.5px;cursor:pointer;border:none;transition:background .15s;}
  .sl .btn-primary{background:var(--amber);color:#fff;}
  .sl .btn-primary:hover{background:#e58a00;}
  .sl .btn-ghost{background:#fff;color:var(--text);border:1px solid var(--border);box-shadow:0 1px 2px rgba(0,0,0,.05);}
  .sl .btn-ghost:hover{border-color:var(--amber);color:var(--amber);}
  .sl .btn-danger{background:rgba(220,38,38,.1);color:var(--red);border:1px solid rgba(220,38,38,.3);}
  .sl .btn-sm{padding:4px 9px;font-size:13px;}
  .sl .btn-xs{padding:2px 7px;font-size:11px;}
  /* Form */
  .sl .form-group{display:flex;flex-direction:column;gap:4px;}
  .sl .form-lbl{font-family:'Share Tech Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--text-dim);}
  .sl .form-input,.sl .form-select,.sl .form-textarea{background:var(--bg3);border:1px solid var(--border2);border-radius:4px;padding:7px 10px;color:var(--text-bright);font-family:'Barlow',sans-serif;font-size:13px;outline:none;transition:border-color .15s;width:100%;}
  .sl .form-input:focus,.sl .form-select:focus,.sl .form-textarea:focus{border-color:var(--amber);}
  .sl .form-textarea{resize:vertical;min-height:70px;}
  /* Empty */
  .sl .empty{text-align:center;padding:50px 20px;color:var(--text-dim);}
  .sl .empty-icon{font-size:42px;margin-bottom:10px;}
  .sl .empty-title{font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:600;margin-bottom:5px;color:var(--text);}
  /* Modal */
  .sl .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.4);backdrop-filter:blur(4px);z-index:200;display:flex;align-items:center;justify-content:center;padding:16px;}
  .sl .modal{background:var(--bg2);border:1px solid var(--border2);border-radius:8px;width:100%;max-width:560px;max-height:92vh;overflow-y:auto;}
  .sl .modal-hdr{padding:16px 20px 12px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;}
  .sl .modal-title{font-family:'Rajdhani',sans-serif;font-size:18px;font-weight:700;color:var(--text-bright);}
  .sl .modal-close{background:none;border:none;color:var(--text-dim);cursor:pointer;font-size:18px;}
  .sl .modal-body{padding:16px 20px;display:flex;flex-direction:column;gap:12px;}
  .sl .modal-footer{padding:12px 20px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:8px;}
  .sl .form-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
  .sl .form-full{grid-column:1/-1;}
  .sl .reminder-entry{display:grid;grid-template-columns:minmax(120px,1.8fr) minmax(90px,110px) minmax(90px,110px) 26px;gap:8px;align-items:center;margin-bottom:5px;}
  .sl .wo-part-row{border:1px solid var(--border);border-radius:4px;padding:8px;margin-bottom:6px;background:#fbfbfa;}
  .sl .wo-part-row-top{display:flex;gap:6px;align-items:center;margin-bottom:6px;}
  .sl .wo-part-row-bottom{display:grid;grid-template-columns:1fr 1fr 55px 70px 64px;gap:6px;align-items:center;}
  .sl .wo-part-line-total{font-family:'Share Tech Mono',monospace;font-size:12px;color:var(--amber-dim);text-align:right;}
  .sl .wo-part-total{display:flex;justify-content:flex-end;align-items:baseline;gap:8px;font-size:12px;color:var(--text-dim);margin-top:2px;}
  .sl .wo-part-total b{font-family:'Rajdhani',sans-serif;font-size:16px;color:var(--text-bright);}
  .sl .sr-parts{margin-top:5px;border-top:1px dashed var(--border2);padding-top:5px;}
  .sl .sr-part-row{padding:3px 0;border-bottom:1px solid var(--border);}
  .sl .sr-part-row:last-of-type{border-bottom:none;}
  .sl .sr-part-main{display:flex;justify-content:space-between;align-items:baseline;gap:8px;}
  .sl .sr-part-desc{font-size:12px;font-weight:600;color:var(--text-bright);}
  .sl .sr-part-amt{font-family:'Share Tech Mono',monospace;font-size:12px;color:var(--text);white-space:nowrap;}
  .sl .sr-part-sub{font-family:'Share Tech Mono',monospace;font-size:10px;color:var(--amber-dim);}
  .sl .sr-parts-total{display:flex;justify-content:flex-end;gap:6px;font-size:11px;color:var(--text-dim);margin-top:4px;padding-top:4px;border-top:1px solid var(--border);}
  .sl .sr-parts-total b{font-family:'Rajdhani',sans-serif;font-size:13px;color:var(--text-bright);}
  @media(max-width:640px){.sl .sidebar{width:190px;}.sl .sr{grid-template-columns:1fr auto;}.sl .sr-day,.sl .sr-mon,.sl .sr-yr{display:none;}.sl .form-row{grid-template-columns:1fr;}.sl .reminder-entry{grid-template-columns:1fr;}.sl .wo-part-row-bottom{grid-template-columns:1fr 1fr;}}
  @media(max-width:480px){.sl .sidebar{display:none;}.sl .main-content{padding:14px;}}
`;
