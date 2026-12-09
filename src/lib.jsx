// ==============================================================================
// LIB - bloques de construccion: helpers, iconos, logos, constantes y
//       componentes compartidos. Separado de App.jsx para que respire.
// ==============================================================================
import { useState, useEffect, useRef, useCallback, useMemo } from "react";

export const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
// Fecha YYYY-MM-DD en hora LOCAL (no UTC): en Venezuela (UTC-4), con UTC las
// ventas de la noche se fechaban el día siguiente y "ventas de hoy" salía vacío.
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
export const today = () => ymd(new Date());
export const weekStart = () => { const d=new Date(); d.setDate(d.getDate()-d.getDay()); return ymd(d); };
// Normaliza texto para comparar usuarios: minúsculas y SIN acentos, así
// "René", "rene" y "RENE" se consideran el mismo usuario al iniciar sesión.
export const normText = s => (s||"").trim().toLowerCase().replace(/[áàäâã]/g,"a").replace(/[éèëê]/g,"e").replace(/[íìïî]/g,"i").replace(/[óòöôõ]/g,"o").replace(/[úùüû]/g,"u").replace(/ñ/g,"n");

// Tasa BCV oficial del dia (Bs por USD) desde dolarapi. Devuelve numero o null.
export const fetchTasaBCV = async () => {
  try {
    const res = await fetch("https://ve.dolarapi.com/v1/dolares/oficial", { cache: "no-store" });
    const j = await res.json();
    const r = Number(j?.promedio);
    return r > 0 ? Math.round(r * 100) / 100 : null;
  } catch { return null; }
};

// Empareja el nombre que leyó la IA en la foto del ticket con un producto real
// del inventario (por si el vendedor escribió el nombre distinto/abreviado).
// Si no hay un parecido razonable, devuelve null y el personal lo elige a mano.
export const fuzzyMatchProduct = (rawName, inventory) => {
  const n = normText(rawName);
  if (!n) return null;
  const candidates = inventory.filter(p => !p.isService && getStock(p) > 0);
  let exact = candidates.find(p => normText(p.name) === n);
  if (exact) return exact;
  let contains = candidates.find(p => n.includes(normText(p.name)) || normText(p.name).includes(n));
  if (contains) return contains;
  // Solapamiento de palabras (>=1 palabra de 3+ letras en comun)
  const words = n.split(/\s+/).filter(w => w.length >= 3);
  let best = null, bestScore = 0;
  for (const p of candidates) {
    const pw = normText(p.name).split(/\s+/).filter(w => w.length >= 3);
    const score = words.filter(w => pw.includes(w)).length;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return bestScore > 0 ? best : null;
};

export const useIsMobile = () => {
  const [m, setM] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setM(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return m;
};

// Instalación como app (PWA): captura el evento del navegador para ofrecer instalar
export const useInstallPrompt = () => {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(() =>
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true)
  );
  useEffect(() => {
    const onPrompt = e => { e.preventDefault(); setDeferred(e); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch {}
    setDeferred(null);
  };
  return { canInstall: !!deferred, installed, isIOS, install };
};

// ── SVG Icons ─────────────────────────────────────────────────────────────────
export const Svg = ({d,s=20}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
export const IHome   = () => <Svg d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>;
export const IBox    = () => <Svg d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>;
export const IChart  = () => <Svg d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>;
export const IWeek   = () => <Svg d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>;
export const IPlus   = () => <Svg d="M12 4v16m8-8H4" s={18}/>;
export const ITrash  = () => <Svg d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" s={16}/>;
export const IEdit   = () => <Svg d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" s={16}/>;
export const IClose  = () => <Svg d="M6 18L18 6M6 6l12 12" s={18}/>;
export const ICheck  = () => <Svg d="M5 13l4 4L19 7" s={18}/>;
export const ILogout = () => <Svg d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" s={18}/>;

export const IStats  = () => <Svg d="M16 8v8m-4-5v5m-4-2v2M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>;
export const IGear   = () => <Svg d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z"/>;
export const IPerson = () => <Svg d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>;
export const ICash   = () => <Svg d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/>;
export const ICard   = () => <Svg d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/>;
export const IUsers  = () => <Svg d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>;
export const ISend   = () => <Svg d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" s={18}/>;
export const IKey    = () => <Svg d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/>;
export const IDeposit= () => <Svg d="M19 14l-7 7m0 0l-7-7m7 7V3"/>;


export const TEAL = "#0e7a8c";
export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
input,select{outline:none}button{cursor:pointer}
::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:#080c14}::-webkit-scrollbar-thumb{background:#1a3a3e;border-radius:4px}
.card{background:#071418;border:1px solid #0d2a30;border-radius:16px;padding:22px}
.card-sm{background:#071418;border:1px solid #0d2a30;border-radius:12px;padding:16px}
.nav-btn{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;border:none;background:transparent;color:#2a5a60;font-family:'Outfit',sans-serif;font-size:14px;font-weight:500;transition:background .2s,color .2s;width:100%;text-align:left;cursor:pointer}
.nav-btn:hover{background:#081e22;color:#6abbc8}
.nav-btn.active{background:#0c2e35;color:#2dcfe8;box-shadow:inset 0 0 0 1px #1a5060}
.btn-p{background:linear-gradient(135deg,#0a6070,#0e7a8c);color:#fff;border:none;border-radius:10px;padding:10px 20px;font-family:'Outfit',sans-serif;font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px;transition:all .2s;cursor:pointer}
.btn-p:hover{opacity:.9;transform:translateY(-1px)}
.btn-g{background:transparent;border:1px solid #0d2a30;color:#2a5a60;border-radius:8px;padding:7px 14px;font-family:'Outfit',sans-serif;font-size:13px;transition:all .2s;cursor:pointer}
.btn-g:hover{border-color:#1a5060;color:#6abbc8}
.btn-d{background:#2a1010;border:1px solid #4a1a1a;color:#f87171;border-radius:8px;padding:7px 11px;font-family:'Outfit',sans-serif;font-size:13px;cursor:pointer}
.btn-d:hover{background:#3a1414}
.field{display:flex;flex-direction:column;gap:6px;min-width:0}
.field label{font-size:11px;color:#78939f;font-weight:600;text-transform:uppercase;letter-spacing:.07em}
.field input,.field select{background:#050e10;border:1px solid #0d2a30;border-radius:8px;padding:10px 13px;color:#e2e8f4;font-family:'Outfit',sans-serif;font-size:14px;transition:border .2s;width:100%;min-width:0;box-sizing:border-box}
.field input:focus,.field select:focus{border-color:#0e7a8c}
.field select option{background:#071418}
table{width:100%;border-collapse:collapse}
th{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#6b8c95;font-weight:600;padding:10px 14px;text-align:left;border-bottom:1px solid #081820}
td{padding:11px 14px;border-bottom:1px solid #071015;font-size:14px}
tr:last-child td{border-bottom:none}
tr:hover td{background:#061215}
.ov{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:100;display:flex;align-items:center;justify-content:center;padding:20px}
.modal{background:#071c22;border:1px solid #0d2a30;border-radius:20px;padding:28px;width:100%;max-width:500px;max-height:85vh;overflow-y:auto}
.badge{display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:600}
.bb{background:#0d2a38;color:#2dcfe8}.bg{background:#0f2820;color:#34d399}.ba{background:#2a1e08;color:#fbbf24}.br{background:#2a0c0c;color:#f87171}.bv{background:#1e1440;color:#a78bfa}
.prod-card{background:#071418;border:1px solid #0d2a30;border-radius:12px;padding:13px 14px;cursor:pointer;transition:border-color .18s,background .18s;text-align:left;color:#e2e8f4;font-family:'Outfit',sans-serif;width:100%}
.prod-card:hover{border-color:#1a5060;background:#091c22}
.prod-card.sel{border-color:#0e7a8c;background:#071e25}
.qty-btn{background:#081820;border:1px solid #0d2a40;color:#e2e8f4;width:36px;height:36px;border-radius:8px;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s}
.qty-btn:hover{background:#0d2a40}
@keyframes popin{0%{transform:scale(.85);opacity:0}60%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
.popin{animation:popin .3s ease forwards}
@keyframes fadein{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
.fadein{animation:fadein .22s ease forwards}
.profile-card{background:#071418;border:1px solid #0d2a30;border-radius:20px;padding:32px 28px;cursor:pointer;transition:all .25s;display:flex;flex-direction:column;align-items:center;gap:14px;min-width:180px}
.profile-card:hover{transform:translateY(-6px);border-color:#1a5060;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.period-btn{background:transparent;border:1px solid #0d2a30;border-radius:20px;padding:5px 16px;font-family:'Outfit',sans-serif;font-size:12px;color:#78939f;cursor:pointer;transition:all .2s}
.period-btn.active{background:#0c2e35;border-color:#1a5060;color:#2dcfe8}
/* Responsive grids */
.rg2{display:grid;grid-template-columns:1fr 1fr;gap:13px}
.rg3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:13px}
.rg4{display:grid;grid-template-columns:repeat(4,1fr);gap:13px}
@media(max-width:767px){
  .rg2{grid-template-columns:1fr}
  .rg3{grid-template-columns:1fr 1fr}
  .rg4{grid-template-columns:1fr 1fr}
}

/* ── Mobile bottom nav ── */
.mob-nav{display:none}
.mob-header{display:none}
@media(max-width:767px){
  .desk-sidebar{display:none!important}
  .mob-nav{display:flex;align-items:stretch;position:fixed;bottom:0;left:0;right:0;background:#050f12;border-top:1px solid #0a2028;z-index:50;padding:4px 0 max(4px,env(safe-area-inset-bottom))}
  .mob-nav-scroll{flex:1;min-width:0;display:flex;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
  .mob-nav-scroll::-webkit-scrollbar{display:none}
  .mob-nav-item{flex:0 0 auto!important;min-width:58px}
  .mob-nav-mas{flex:0 0 auto!important;min-width:54px;border-left:1px solid #0a2028}
  .mob-header{display:flex;align-items:center;justify-content:space-between;background:#050f12;border-bottom:1px solid #0a2028;padding:calc(env(safe-area-inset-top,0px) + 10px) 16px 10px;position:sticky;top:0;z-index:40}
  .mob-nav-btn{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;border:none;background:transparent;color:#78939f;font-family:'Outfit',sans-serif;font-size:10px;cursor:pointer;transition:color .2s}
  .mob-nav-btn.active{color:#2dcfe8}
  .mob-nav-btn svg{width:22px;height:22px}
  .mob-main{padding:14px 12px 80px!important}
  .card{padding:14px!important}
  .card-sm{padding:11px!important}
  table{font-size:12px}
  th,td{padding:8px 10px!important}
  [style*="1fr 1fr"]{grid-template-columns:1fr!important}
  [style*="1fr 1fr 1fr"]{grid-template-columns:1fr 1fr!important}
  [style*="repeat(3,1fr)"]{grid-template-columns:1fr 1fr!important}
  [style*="repeat(4,1fr)"]{grid-template-columns:1fr 1fr!important}
  [style*="1fr auto"]{grid-template-columns:1fr!important}
  /* Tablas anchas: scroll horizontal en vez de aplastarse */
  .card{overflow-x:auto!important}
  .card table{min-width:560px}
  /* Modales comodos en pantallas chicas */
  .ov{padding:10px}
  .modal{padding:18px!important;border-radius:16px;max-height:92vh}
  h1{font-size:22px!important}
  .profile-card{min-width:140px;padding:22px 18px}
}
`;

// ══════════════════════════════════════════════════════════════════════════════
export const fmtUSD = (n=0) => "$"+Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
export const fmtBs  = (n=0,r=36) => "Bs "+Number(n*r).toLocaleString("es-VE",{minimumFractionDigits:2,maximumFractionDigits:2});
export const getStock = p => p.isService ? 999 : (p.serials ? p.serials.length : (p.stock || 0));

// Codigos internos generados para unidades sin serial (ajustes y cantidad rapida)
export const isAutoCode = s => /^(AJ-|U-)/.test(s);
export const genAutoCodes = n => Array.from({length:n}, (_,i) => `U-${Date.now().toString(36)}${i}`);
export const fmtSerials = arr => {
  if (!arr?.length) return "—";
  const real = arr.filter(s => !isAutoCode(s));
  const auto = arr.length - real.length;
  return [...real, ...(auto ? [`${auto} sin código`] : [])].join(", ");
};

// ── Metodos de pago (Venezuela): cada uno con su moneda ──────────────────────
// Bs entra por Pago Movil y Transferencia; USD por Efectivo y Zelle; USDT aparte.
export const METHOD_INFO = {
  efectivo:      {label:"Efectivo",      icon:"💵", cur:"USD"},
  zelle:         {label:"Zelle",         icon:"💸", cur:"USD"},
  usdt:          {label:"USDT",          icon:"₮",  cur:"USDT"},
  puntoventa:    {label:"Punto de venta",icon:"💳", cur:"Bs"},  // POS / tarjeta en Bs
  pagoMovil:     {label:"Pago Móvil",    icon:"📱", cur:"Bs"},
  transferencia: {label:"Transferencia", icon:"🏦", cur:"Bs"},
  cashea:        {label:"Cashea",        icon:"🛒", cur:"USD"}, // compra a crédito (BNPL)
};
// Ventas viejas usan ids legacy: cash → efectivo, bank → pagoMovil
export const normMethod = m => m==="cash" ? "efectivo" : m==="bank" ? "pagoMovil" : (m || "efectivo");
export const methodCur  = m => METHOD_INFO[normMethod(m)]?.cur || "USD";
export const methodLbl  = m => { const i = METHOD_INFO[normMethod(m)]; return i ? `${i.icon} ${i.label}` : m; };

// Suma entradas de dinero por metodo y moneda (ventas directas + abonos de apartados
// + inicial y cuotas cobradas de Cashea). El financiado de Cashea NUNCA entra aquí:
// solo cuenta como caja la inicial el día de la venta y cada cuota el día que se cobra.
export const moneyIn = (salesList, ordersList, fromDate, toDate, casheaList=[]) => {
  const inRange = d => d && d >= fromDate && d <= toDate;
  const acc = {}; // {metodo: {usd, bs}}
  const add = (method, usd, bs) => {
    const m = normMethod(method);
    if (!acc[m]) acc[m] = {usd:0, bs:0};
    acc[m].usd += usd; acc[m].bs += bs;
  };
  salesList.forEach(s => { if (inRange(s.date)) add(s.paymentMethod, s.total, s.totalBs ?? 0); });
  ordersList.forEach(o => (o.payments||[]).forEach(p => {
    if (inRange(p.date)) add(p.method, p.amount, p.amountBs ?? 0);
  }));
  (casheaList||[]).forEach(c => {
    if (c.estado==="CANCELADA") return;
    if (inRange(c.fecha) && (c.inicialUsd||0) > 0) add(c.inicialMetodo, c.inicialUsd, c.inicialBs ?? 0);
    (c.cuotas||[]).forEach(q => {
      if (q.estado==="PAGADA_CLIENTE" && inRange(q.fechaPago)) add(q.metodo, q.montoUsd, q.montoBs ?? 0);
    });
  });
  let totUSD = 0, totBs = 0, totUSDT = 0;
  Object.entries(acc).forEach(([m,v]) => {
    const cur = methodCur(m);
    if (cur === "Bs") totBs += v.bs || 0;
    else if (cur === "USDT") totUSDT += v.usd;
    else totUSD += v.usd;
  });
  return {byMethod: acc, totUSD, totBs, totUSDT};
};

export const orderPaid    = o => (o.payments||[]).reduce((s,p)=>s+p.amount,0);
export const orderBalance = o => Math.max(0, (o.total||0) - orderPaid(o));

// ── CASHEA (compra ahora, paga después) ──────────────────────────────────────
// Config editable. La comisión y la inicial NO se calculan solas: el % es
// configurable y la inicial la escribe el cajero (la app solo arma las cuotas).
export const DEFAULT_CASHEA_CONFIG = { comisionPct: 4, comisionBase: "total", diasCuota: 14, diasGracia: 2 };
export const CASHEA_LINEAS = ["PRINCIPAL","COTIDIANA","ONLINE","LINK"];
// Estados de cuota con su color y etiqueta.
export const CUOTA_EST = {
  PENDIENTE:        {lbl:"Pendiente",        color:"#8aa0b8"},
  PAGADA_CLIENTE:   {lbl:"Pagada",           color:"#34d399"},
  VENCIDA:          {lbl:"Vencida",          color:"#f87171"},
  ASUMIDA_CASHEA:   {lbl:"Asumida Cashea",   color:"#60a5fa"},
  LIQUIDADA_BALANCE:{lbl:"Liquidada balance",color:"#a78bfa"},
};
// Suma/resta de días sobre una fecha YYYY-MM-DD (mediodía para evitar saltos de zona).
export const addDays = (dateStr, n) => { const d = new Date((dateStr||today())+"T12:00"); d.setDate(d.getDate()+Number(n||0)); return d.toISOString().slice(0,10); };
export const round2 = n => Math.round((Number(n)||0)*100)/100;
// Arma el plan de cuotas con centavos enteros: la última absorbe el redondeo.
export function buildCuotas(financiado, numCuotas, fechaVenta, diasCuota=14) {
  const n = Math.max(1, Math.floor(Number(numCuotas)||1));
  const cents = Math.round((Number(financiado)||0)*100);
  const base = Math.floor(cents / n);
  const cuotas = [];
  for (let i=1; i<=n; i++) {
    const montoCents = i<n ? base : cents - base*(n-1);
    cuotas.push({
      numero:i, vence:addDays(fechaVenta, diasCuota*i), montoUsd: montoCents/100,
      estado:"PENDIENTE", fechaPago:null, metodo:null, referencia:null, banco:null,
      moneda:"USD", montoBs:null, tasaBcv:null, balanceId:null,
    });
  }
  return cuotas;
}
// Comisión de una venta Cashea según su base (total o financiado) y %.
export const comisionDe = (c, cfg=DEFAULT_CASHEA_CONFIG) =>
  round2(((cfg.comisionBase==="financiado" ? (c.financiadoUsd||0) : (c.totalUsd||0)) * (c.comisionPct ?? cfg.comisionPct)) / 100);
// Cuotas que aún se deben (no pagadas por el cliente ni liquidadas en balance).
export const casheaPorCobrar = c => (c.cuotas||[]).filter(q => ["PENDIENTE","VENCIDA","ASUMIDA_CASHEA"].includes(q.estado));
export const casheaSaldo = c => casheaPorCobrar(c).reduce((s,q)=>s+(q.montoUsd||0),0);
// ¿Una cuota PENDIENTE ya pasó los días de gracia? (para marcarla VENCIDA).
export const cuotaVencida = (q, gracia=2) => q.estado==="PENDIENTE" && q.vence && addDays(q.vence, gracia) < today();
// Estado general de la venta a partir de sus cuotas.
export const casheaEstado = c => {
  if (c.estado==="CANCELADA") return "CANCELADA";
  const qs = c.cuotas||[];
  if (qs.length && qs.every(q => ["PAGADA_CLIENTE","LIQUIDADA_BALANCE"].includes(q.estado))) return "COMPLETADA";
  return "ACTIVA";
};

// Umbral de reposicion por producto (configurable; 3 por defecto)
export const lowAt = p => p.minStock ?? 3;
export const isLow = p => !p.isService && getStock(p) <= lowAt(p);

// ── Telefonos internacionales ─────────────────────────────────────────────────
export const CC_LIST = [
  ["+58","🇻🇪 Venezuela"],["+57","🇨🇴 Colombia"],["+1","🇺🇸 USA/Canadá"],["+52","🇲🇽 México"],
  ["+34","🇪🇸 España"],["+55","🇧🇷 Brasil"],["+51","🇵🇪 Perú"],["+56","🇨🇱 Chile"],
  ["+54","🇦🇷 Argentina"],["+593","🇪🇨 Ecuador"],["+507","🇵🇦 Panamá"],["+506","🇨🇷 Costa Rica"],
  ["+591","🇧🇴 Bolivia"],["+595","🇵🇾 Paraguay"],["+598","🇺🇾 Uruguay"],["+53","🇨🇺 Cuba"],
];
export const splitPhone = value => {
  const m = (value || "").match(/^(\+\d{1,3})\s*(.*)$/);
  return m ? [m[1], m[2]] : ["+58", value || ""];
};
export function PhoneInput({ value, onChange }) {
  const [cc, num] = splitPhone(value);
  const ccValid = CC_LIST.some(c => c[0] === cc) ? cc : "+58";
  return (
    <div style={{display:"flex",gap:6}}>
      <select value={ccValid} onChange={e=>onChange(num ? `${e.target.value} ${num}` : e.target.value + " ")}
        style={{width:120,flexShrink:0}}>
        {CC_LIST.map(([c,l]) => <option key={c} value={c}>{l} {c}</option>)}
      </select>
      <input style={{flex:1,minWidth:0}} type="tel" placeholder="412 1234567" value={num}
        onChange={e=>onChange(`${ccValid} ${e.target.value.replace(/[^\d\s-]/g,"")}`)}/>
    </div>
  );
}
export const phoneDigits = p => (p || "").replace(/\D/g, "");

// Comprimir imagen antes de guardar — Firestore limita cada documento a 1MB,
// una foto de camara sin comprimir rompe la sincronizacion silenciosamente.
export const compressImage = (file, maxDim = 640, quality = 0.72) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = reject;
    img.src = ev.target.result;
  };
  r.onerror = reject;
  r.readAsDataURL(file);
});

export const CATS = ["Montura","Lente","Lente de contacto","Accesorio","Servicio","Otro"];
export const FRAME_TYPES = ["Clásica","Metálica","Sin aro","Deportiva","Aviador","Redonda","Cuadrada","Ojo de gato","Wraparound","Otro"];
export const CRYSTAL_TYPES = ["Monofocal","Progresivo","Bifocal","Antirreflejante","Fotocromático","Polarizado","UV400","Blue-Cut","Otro"];
export const LAB_LIST = ["Sin laboratorio","LUX","INDO","HOYA","Shamir","Essilor","Kodak","Zeiss","Rodenstock","Otro"];

export const DEFAULT_PAYMENTS = { usdt:{address:"",network:"TRC20"}, zelle:{email:"",phone:"",name:""}, bank:{bank:"",account:"",phone:"",name:""} };
export const DEFAULT_PROFILES_DATA = { owner:{name:"P.G",email:"",phone:""}, rene:{name:"René",email:"",phone:""}, local:{name:"Tienda",email:"",phone:""} };
export const DEFAULT_DYN_PROFILES = [
  {id:"owner",        name:"P.G",       role:"admin", color:"#0e7a8c", pin:"1290", storeName:null,          address:null,     phone:"", email:"", description:"Propietario", photo:null},
  {id:"rene",         name:"René",      role:"admin", color:"#10b981", pin:"2607", storeName:null,          address:null,     phone:"", email:"", description:"Socio",       photo:null},
  {id:"store_chinita",name:"OptiLatina",role:"store", color:"#f59e0b", pin:"0000", storeName:"Optilatina",  address:"Chinita",phone:"", email:"", description:"",            photo:null},
];
export const PROFILES = DEFAULT_DYN_PROFILES;
export const PROFIT_SPLIT = { owner:0.55, rene:0.45 };
// ── Permisos por perfil ───────────────────────────────────────────────────────
// Solo los socios (propietario y René) ven el reparto de ganancias 55/45.
export const isSocio      = p => p?.id === "owner" || p?.id === "rene";
export const isOwner      = p => p?.id === "owner";
// Contaduría y Asesoría Financiera (rol "contador") y Gerencia (rol "gerente").
export const isAccountant = p => p?.role === "contador";
export const isManager    = p => p?.role === "gerente";
// Gestión (contaduría o gerencia): mismo acceso amplio, pero sin el reparto 55/45.
export const isGestion    = p => isAccountant(p) || isManager(p);
export const COMMISSION_DEFAULT = 3; // % por venta normal (editable por trabajador)
export const JORNADA_DEFAULT = 7;    // % por venta en jornada (editable por trabajador)
// Ve toda la asesoría financiera (gastos, distribuidores, comisiones, márgenes).
export const canSeeFinance   = p => isSocio(p) || isGestion(p);
// Edita la configuración financiera (gastos fijos, comisiones). Dueño, contadora y gerente SÍ; René NO.
export const canEditFinance  = p => isOwner(p) || isGestion(p);
// Edita inventario: precios y subir mercancía. Dueño, René, contadora y gerente.
export const canEditInventory= p => isOwner(p) || p?.id === "rene" || isGestion(p);
// Edita el % de comisión de los trabajadores: socios, contadora y gerente.
export const canEditCommission= p => isSocio(p) || isGestion(p);
// Etiqueta del cargo según el rol.
export const roleLabel = p => isAccountant(p) ? "Contaduría y Asesoría Financiera" : isManager(p) ? "Gerente de tienda" : p?.readOnly ? "Revisión" : "Administrador";

// Logo components — SVG inline (no depende de archivos externos)
export const LOGO_B64 = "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";
// Logo de la FRANQUICIA OptiLatina (circular dorado/azul) — identidad principal de la app
// El PNG del logo tiene esquinas transparentes e interior claro: a tamaño pequeño
// sobre el fondo oscuro se veía turbio y "no se miraba". Lo montamos sobre un
// disco crema (como una moneda) para que SIEMPRE resalte, en header, sidebar y login.
export const Logo = ({s=34}) => {
  const pad = Math.max(1, Math.round(s*0.06));
  return (
    <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:s,height:s,borderRadius:"50%",background:"#f4f2ec",padding:pad,boxSizing:"border-box",flexShrink:0,boxShadow:"0 0 0 1px #ffffff14"}}>
      <img src="/icon-192.png?v=9" alt="OptiLatina" style={{width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover",display:"block"}}/>
    </span>
  );
};
// Logo de la DISTRIBUIDORA (lentes) — marca secundaria, acompaña a la franquicia
export const LogoDist = ({s=26}) => <img src={`data:image/jpeg;base64,${LOGO_B64}`} alt="Distribuidora" style={{width:s,height:s,borderRadius:s*.22,objectFit:"cover"}}/>;
export const LOGO2_B64 = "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";
export const Logo2 = ({s=44}) => <img src={`data:image/jpeg;base64,${LOGO2_B64}`} style={{width:s,height:s,borderRadius:s*.15,objectFit:"cover"}}/>;

// ── Avisos no bloqueantes (toasts) — reemplazan los alert() nativos ──────────
// toast(msg, "error"|"ok"|"info") muestra una tarjeta abajo que se va sola.
// Si el <Toaster/> no está montado, cae de respaldo al alert nativo.
export let _toast = null;
export const toast = (msg, type="info") => {
  if (_toast) _toast(msg, type);
  else { try { window.alert(msg); } catch {} }
};
export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    _toast = (msg, type) => {
      const id = uid();
      setItems(a => [...a, { id, msg, type }]);
      setTimeout(() => setItems(a => a.filter(x => x.id !== id)), type === "error" ? 5000 : 3000);
    };
    return () => { _toast = null; };
  }, []);
  if (!items.length) return null;
  const col = t => t === "error" ? {bg:"#2a1008",bd:"#6a2a10",fg:"#fca5a5",ic:"⚠️"}
              : t === "ok"    ? {bg:"#07251a",bd:"#14503a",fg:"#6ee7b7",ic:"✓"}
              :                 {bg:"#071822",bd:"#12405a",fg:"#8fd3e8",ic:"ℹ️"};
  return (
    <div style={{position:"fixed",left:0,right:0,bottom:"calc(env(safe-area-inset-bottom,0px) + 18px)",zIndex:5000,display:"flex",flexDirection:"column",alignItems:"center",gap:8,padding:"0 14px",pointerEvents:"none"}}>
      {items.map(t => { const c = col(t.type); return (
        <div key={t.id} onClick={()=>setItems(a=>a.filter(x=>x.id!==t.id))}
          style={{pointerEvents:"auto",cursor:"pointer",maxWidth:460,background:c.bg,border:`1px solid ${c.bd}`,color:c.fg,borderRadius:12,padding:"12px 16px",fontFamily:"'Outfit',sans-serif",fontSize:13.5,lineHeight:1.45,boxShadow:"0 8px 30px rgba(0,0,0,.45)",display:"flex",gap:9,alignItems:"flex-start"}}>
          <span style={{fontSize:15,flexShrink:0}}>{c.ic}</span><span>{t.msg}</span>
        </div>
      ); })}
    </div>
  );
}

export const PAY_METHODS = [
  {id:"efectivo",      label:"Efectivo",       icon:"💵"},
  {id:"usdt",          label:"USDT",           icon:"🔐"},
  {id:"zelle",         label:"Zelle",          icon:"💳"},
  {id:"puntoventa",    label:"Punto de venta", icon:"💳"},
  {id:"transferencia", label:"Transferencia",  icon:"🏦"},
  {id:"pagoMovil",     label:"Pago Móvil",    icon:"📱"},
];
export const EXPENSE_CATS = [
  {id:"alquiler",   label:"Alquiler",        icon:"🏠", dueDay:15, schedule:"Día 15 de cada mes",    defaultAmt:null},
  {id:"nomina",     label:"Nómina",          icon:"👥", dueDay:null, schedule:"Día 1 y 15 de cada mes ($300 c/u · $600 mensual)", defaultAmt:300},
  {id:"redes",      label:"Redes sociales",  icon:"📲", dueDay:15, schedule:"Día 15 de cada mes",    defaultAmt:null},
  {id:"condominio", label:"Condominio",      icon:"🏢", dueDay:-1, schedule:"Último día del mes",    defaultAmt:null},
  {id:"wifi",       label:"WiFi",            icon:"📶", dueDay:-1, schedule:"Último día del mes",    defaultAmt:null},
  {id:"otro",       label:"Otro",            icon:"📋", dueDay:null, schedule:null,                  defaultAmt:null},
];

// Gastos fijos EDITABLES por el usuario (se guardan en la nube como setting).
// Cada uno: título, monto/meta mensual, y ventana de vencimiento (del día X al Y).
// Se siembran con los de siempre; el usuario los edita, agrega o borra.
export const DEFAULT_FIXED = [
  {id:"alquiler",   title:"Alquiler",       icon:"🏠", amount:0,   dueFrom:1,  dueTo:5},
  {id:"nomina",     title:"Nómina",         icon:"👥", amount:600, dueFrom:1,  dueTo:15},
  {id:"redes",      title:"Redes sociales", icon:"📲", amount:0,   dueFrom:15, dueTo:15},
  {id:"condominio", title:"Condominio",     icon:"🏢", amount:0,   dueFrom:28, dueTo:31},
  {id:"wifi",       title:"WiFi",           icon:"📶", amount:0,   dueFrom:28, dueTo:31},
];
// Texto legible del vencimiento: "del 1 al 5" o "el día 15".
export const dueLabel = f => {
  if (f.dueFrom==null && f.dueTo==null) return "";
  if (f.dueFrom!=null && f.dueTo!=null && f.dueFrom!==f.dueTo) return `Vence del ${f.dueFrom} al ${f.dueTo}`;
  const d = f.dueFrom ?? f.dueTo;
  return `Vence el día ${d}`;
};
export const IMoney = () => <Svg d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>;
export const ITag   = () => <Svg d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" s={16}/>;
export const IBarcode=() => <Svg d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" s={16}/>;
export const IEye    = () => <Svg d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" s={18}/>;
export const IRefresh= () => <Svg d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" s={16}/>;

// Boton "Actualizar": recarga los datos de la nube y busca version nueva de la app
export function RefreshBtn({ refreshData, label = true, style = {} }) {
  const [st, setSt] = useState("idle"); // idle | busy | ok | err
  const go = async () => {
    if (st === "busy") return;
    setSt("busy");
    const ok = await refreshData();
    setSt(ok ? "ok" : "err");
    setTimeout(() => setSt("idle"), 2500);
  };
  return (
    <button className="btn-g" onClick={go} title="Recargar datos de la nube"
      style={{display:"flex",alignItems:"center",gap:6,justifyContent:"center",fontSize:12, ...style}}>
      <span style={{display:"inline-flex",animation:st==="busy"?"spin 1s linear infinite":"none"}}><IRefresh/></span>
      {label && (st==="busy" ? "Actualizando…" : st==="ok" ? "✓ Actualizado" : st==="err" ? "Sin conexión" : "Actualizar")}
    </button>
  );
}
export const ILock   = () => <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#e8c96a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>;
export const IEyeOff = () => <Svg d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" s={18}/>;

// Distribuidores guardados (contactos para enviar el pedido de reposición).
// Sembrados con lo leído de los recibos — el usuario revisa/edita/agrega.
export const DEFAULT_DISTRIBUTORS = [
  {id:"d_innova",   name:"Innova Vision",  contact:"Rixio",  phone:"04147418755", email:"innovavisionca@gmail.com"},
  {id:"d_optiam",   name:"Optiamérica",    contact:"Rixio",  phone:"04145363320", email:""},
  {id:"d_optiview", name:"Optiview 2020",  contact:"",       phone:"04140728411", email:""},
  {id:"d_ziba",     name:"ZIBA",           contact:"Blanca", phone:"04246988395", email:"blancamontilla1972@gmail.com"},
];

// Perfil "conserje" de solo lectura para revisión/mantenimiento del sistema.
// Ve todo (rol admin) pero `readOnly` bloquea cualquier escritura. No aparece en
// el login por formulario; se entra por sesión (uso interno de mantenimiento).
export const REVISOR = {
  id:"revisor", name:"Revisión", role:"admin", readOnly:true, color:"#8aa0c8",
  storeName:null, address:null, phone:"", email:"", description:"Conserje · solo lectura (mantenimiento)", photo:null,
};
