/* Competitions: one place for the names of every competition a club plays, in English and Arabic.
   league = the club's league, cup = King's Cup, acle = AFC Champions League Elite,
   acl2 = AFC Champions League Two, super = Saudi Super Cup. */
(()=>{
const RND={r64:["Round of 64","دور الـ64"],r32:["Round of 32","دور الـ32"],r16:["Round of 16","دور الـ16"],qf:["Quarter-final","ربع النهائي"],sf:["Semi-final","نصف النهائي"],f:["Final","النهائي"],po:["Play-off","الملحق"]};
const C={
 cup:{en:"King's Cup",ar:"كأس الملك",short:"Cup",shortAr:"الكأس",tag:"CUP",shape:"diamond"},
 acle:{en:"AFC Champions League Elite",ar:"دوري أبطال آسيا للنخبة",short:"ACL Elite",shortAr:"آسيا للنخبة",tag:"ACL",shape:"hex"},
 acl2:{en:"AFC Champions League Two",ar:"دوري أبطال آسيا 2",short:"ACL Two",shortAr:"آسيا 2",tag:"ACL2",shape:"hex"},
 super:{en:"Saudi Super Cup",ar:"كأس السوبر السعودي",short:"Super Cup",shortAr:"السوبر",tag:"SUPER",shape:"tri"}};
const rnd=m=>{const r=m.round;if(r==null||r==="")return null;if(RND[r])return RND[r];
  if(/^\d+$/.test(String(r)))return m.comp==="league"?["Round "+r,"الجولة "+r]:["Matchday "+r,"الجولة "+r];return [String(r),String(r)];};
window.COMPS=C;
window.CMP=m=>{const r=rnd(m);
  if(!C[m.comp])return {key:"league",league:true,en:"League",ar:"الدوري",short:"R"+m.round,shortAr:"الجولة "+m.round,tag:"R"+m.round,shape:"circle",r,
    full:["League round "+m.round,"الدوري · الجولة "+m.round]};
  const c=C[m.comp];
  return {key:m.comp,league:false,...c,r,full:[c.en+(r?" · "+r[0]:""),c.ar+(r?" · "+r[1]:"")]};};
/* a marker shape for each competition, centred on x,y with radius s */
window.CMPSHAPE=(m,x,y,s,attrs)=>{const sh=(C[m.comp]||{}).shape||"circle";
  if(sh==="diamond")return `<rect x="${x-s*.95}" y="${y-s*.95}" width="${s*1.9}" height="${s*1.9}" rx="3" transform="rotate(45 ${x} ${y})" ${attrs}/>`;
  if(sh==="hex"){const p=[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i;return (x+s*1.12*Math.cos(a)).toFixed(1)+","+(y+s*1.12*Math.sin(a)).toFixed(1);}).join(" ");return `<polygon points="${p}" ${attrs}/>`;}
  if(sh==="tri")return `<polygon points="${x},${y-s*1.25} ${x+s*1.2},${y+s*.85} ${x-s*1.2},${y+s*.85}" ${attrs}/>`;
  return `<circle cx="${x}" cy="${y}" r="${s}" ${attrs}/>`;};
})();
/* a plain round badge with the club's initial, for clubs whose badge is not saved (clubs from abroad) */
window.BADGE=(t,en)=>{const n=String(t).replace(/^ال/,"").trim().charAt(0)||"?",e=String(en||"").replace(/^Al[\s-]+/i,"").slice(0,3).toUpperCase();
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#27333e" stroke="#c9b48a" stroke-width="4"/><text x="50" y="52" font-family="Arial" font-size="40" font-weight="700" fill="#fdc366" text-anchor="middle" dominant-baseline="middle">${n}</text><text x="50" y="80" font-family="Arial" font-size="15" font-weight="700" fill="#c9d2d8" text-anchor="middle">${e}</text></svg>`);};
/* a small emblem for each cup competition, drawn on a coloured disc: a trophy for the King's Cup,
   a star for the Asian Champions League, a crown for the Super Cup. Centred on x,y, radius r. */
(()=>{const ICON={
 cup:{c:"#b8892c",d:"M-3.6 -4h7.2v1.6c0 2.3-1.5 3.9-3.6 3.9s-3.6-1.6-3.6-3.9z M-3.6 -3.2h-1.6c0 1.6.8 2.6 2 2.8 M3.6 -3.2h1.6c0 1.6-.8 2.6-2 2.8 M0 1.5v1.6 M-2.2 4h4.4",fill:"M-3.6 -4h7.2v1.6c0 2.3-1.5 3.9-3.6 3.9s-3.6-1.6-3.6-3.9z M-2.2 3.2h4.4v1.2h-4.4z"},
 acle:{c:"#2a6f97",star:true},
 acl2:{c:"#3f8fa8",star:true},
 super:{c:"#7a5195",fill:"M-4.6 3.2l-.8-6 3 2.4 2.4-4 2.4 4 3-2.4-.8 6z"}};
const STAR=(()=>{let p="";for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?2.1:4.8;p+=(i?"L":"M")+(rr*Math.cos(a)).toFixed(2)+" "+(rr*Math.sin(a)).toFixed(2);}return p+"Z";})();
window.CMPBADGE=(m,x,y,r)=>{const I=ICON[m.comp];if(!I)return "";const k=(r/7).toFixed(3);
  const inner=I.star?`<path d="${STAR}" fill="#fff"/>`:m.comp==="cup"?`<path d="${I.fill}" fill="#fff"/><path d="${I.d}" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`:`<path d="${I.fill}" fill="#fff"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><circle r="7" fill="${I.c}" stroke="#fff" stroke-width="1.6"/>${inner}</g>`;};
window.CMPCOL=k=>(ICON[k]||{}).c||"#27333e";})();
/* a floodlight for cup nights: a light bar above the match and a beam in the competition's colour,
   drawn above a marker centred at x,y. k scales it (1 = timeline size). */
window.CMPLIGHT=(m,x,y,k=1)=>{const c=CMPCOL(m.comp),gid="fl"+String(m.id||m.comp).replace(/\W/g,"");
  const t=(dx,dy)=>`${(x+dx*k).toFixed(1)} ${(y+dy*k).toFixed(1)}`;
  return `<defs><linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>`+
   `<path d="M${t(-4,-8)} L${t(-17,-46)} L${t(17,-46)} L${t(4,-8)} Z" fill="url(#${gid})"/>`+
   `<rect x="${(x-9*k).toFixed(1)}" y="${(y-50*k).toFixed(1)}" width="${(18*k).toFixed(1)}" height="${(4*k).toFixed(1)}" rx="${(2*k).toFixed(1)}" fill="${c}"/>`+
   [-6,-2,2,6].map(o=>`<circle cx="${(x+o*k).toFixed(1)}" cy="${(y-48*k).toFixed(1)}" r="${(1.1*k).toFixed(2)}" fill="#fff"/>`).join("");};
/* SAFF status notice: when the updater could not read saff.com.sa, say so at the top of the page,
   and say which results are provisional (from Wikipedia or entered by hand) until SAFF confirms them. */
window.SOFA_WIDGET = { // Sofascore's own widgets (embed codes from widgets.sofascore.com), shown only while SAFF is down
  spl: {
    standings: { src: "https://widgets.sofascore.com/embed/tournament/3708/season/99275/standings?widgetTitle=Saudi+Pro+League&showCompetitionLogo=true&widgetTheme=light", h: 1043, w: 768 },
    fixtures: { src: "https://widgets.sofascore.com/embed/fixtures?eventIds=17528395,17528407,17530853,17530848,17528396,17530849,17528408,17528398,17528406&showCompetitionLogo=true&widgetTitle=Saudi+Pro+League&widgetTheme=light", h: 1086, w: 480 },
    cup: { src: "https://widgets.sofascore.com/embed/fixtures?eventIds=17527364,17527366,17527420,17527365,17527419,17527418,17527417,17527502&showCompetitionLogo=true&widgetTitle=King%27s+Cup&widgetTheme=light", h: 990, w: 480, kind: "Fixtures" },
    asia: { src: "https://widgets.sofascore.com/embed/fixtures?eventIds=16864585,16864583,16864587,16864588,16864593,16864076&showCompetitionLogo=true&widgetTitle=AFC+Champions+League&widgetTheme=light", h: 820, w: 480, kind: "Fixtures" } },
  fdl: {
    standings: { src: "https://widgets.sofascore.com/embed/tournament/47092/season/99452/standings?widgetTitle=Saudi+First+Division+League&showCompetitionLogo=true&widgetTheme=light", h: 1043, w: 768 },
    fixtures: { src: "https://widgets.sofascore.com/embed/fixtures?eventIds=16652093,16652090,16652091,16652092,16652094,16652096,16652095,16652089,16652097&showCompetitionLogo=true&widgetTitle=Saudi+First+Division+League&widgetTheme=light", h: 1086, w: 480 },
    cup: { src: "https://widgets.sofascore.com/embed/fixtures?eventIds=17527364,17527366,17527420,17527365,17527419,17527418,17527417,17527502&showCompetitionLogo=true&widgetTitle=King%27s+Cup&widgetTheme=light", h: 990, w: 480, kind: "Fixtures" } } }; // Sofascore's own standings widget (iframe src from widgets.sofascore.com), shown only while SAFF is down
(()=>{
function notice(){
  const D=window.LEAGUE_DATA; if(!D||!D.saff||!D.saff.down||document.getElementById("saffdown"))return;
  const t=new Date(new Date(D.saff.since).getTime()+3*36e5), hm=t.toISOString().slice(11,16), day=t.toISOString().slice(0,10);
  const today=new Date(Date.now()+3*36e5).toISOString().slice(0,10);
  const ME=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],MA=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  const d=+day.slice(8),m=+day.slice(5,7)-1, whenE=day===today?hm:`${d} ${ME[m]}, ${hm}`, whenA=day===today?hm:`${d} ${MA[m]} ${hm}`;
  const S=D.seasons&&D.seasons[D.current], prov=S?S.matches.filter(x=>x.provisional||x.manualScore).length:0;
  const lg=/data-spl|league=spl/.test(location.search+([...document.scripts].map(s=>s.src).join(" ")))?"spl":"fdl", w=(window.SOFA_WIDGET||{})[lg];
  const ago=Math.max(0,Math.round((Date.now()-new Date(D.saff.since).getTime())/6e4)), H=Math.floor(ago/60),M=ago%60,
    arN=(n,one,two,few,many)=>n===1?one:n===2?two:n<=10?`${n} ${few}`:`${n} ${many}`,
    dur=[H?`${H} h ${M} min`:`${M} min`,(H?arN(H,"ساعة","ساعتين","ساعات","ساعة")+(M?" و":""):"")+(M||!H?arN(M,"دقيقة","دقيقتين","دقائق","دقيقة"):"")];
  /* SAFF site status line: a heartbeat for each check until the site went down, a flat line while it was off,
     and, once SAFF relaunched with a new design (D.saff.relaunch), a dashed blue line: the new site is live but
     its results have not caught up with the board yet */
  const tR=D.saff.relaunch?new Date(D.saff.relaunch).getTime():0, tr=tR?new Date(tR+3*36e5):null,
    rDay=tr?tr.toISOString().slice(0,10):"", rhm=tr?tr.toISOString().slice(11,16):"",
    rE=tr?(rDay===today?rhm:`${+rDay.slice(8)} ${ME[+rDay.slice(5,7)-1]}, ${rhm}`):"", rA=tr?(rDay===today?rhm:`${+rDay.slice(8)} ${MA[+rDay.slice(5,7)-1]} ${rhm}`):"";
  const t0=new Date(D.saff.since).getTime(), now=Date.now(), mid=Date.UTC(...new Date(now+3*36e5).toISOString().slice(0,10).split("-").map((x,i)=>i===1?x-1:+x))-3*36e5,
    start=Math.min(mid,t0-6*36e5), W=1000, X=t=>(t-start)/(now-start)*W, step=Math.max(18e5,(t0-start)/(innerWidth<760?24:40));
  let pth="M0 14";for(let t=start+step/2;t<t0-step/4;t+=step){const x=X(t);pth+=` L${(x-6).toFixed(1)} 14 L${(x-3).toFixed(1)} 11 L${x.toFixed(1)} 18 L${(x+3).toFixed(1)} 3 L${(x+6).toFixed(1)} 21 L${(x+9).toFixed(1)} 14`;}
  const xs=X(t0).toFixed(1), hasW=!!(w&&Object.keys(w).length);
  const el=document.createElement(hasW?"button":"div");el.id="saffdown";if(hasW){el.type="button";el.title="Open the table from Sofascore · افتح الترتيب من Sofascore";}
  el.setAttribute("aria-label",tR?`New SAFF site since ${rE}; its results have not caught up yet · موقع الاتحاد بحلة جديدة من ${rA}، ونتائجه لسا متأخرة`:`SAFF site down since ${whenE} (${dur[0]}) · موقع الاتحاد متوقف منذ ${whenA} (${dur[1]})`);
  el.innerHTML=`<style>
   #saffdown{all:unset;box-sizing:border-box;${hasW?"cursor:pointer;":""}display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;flex:1 1 420px;min-width:0;font-family:var(--din,system-ui);color:#e9eef2}
   #saffdown:focus-visible{outline:2px solid #f0b43c;outline-offset:3px;border-radius:4px}
   #saffdown .sd-lb{font-size:10.5px;letter-spacing:.14em;color:rgba(233,238,242,.6);white-space:nowrap;line-height:1.25}#saffdown .sd-lb span{display:block;letter-spacing:0;font:600 11px var(--ar,system-ui)}
   #saffdown svg{display:block;width:100%;height:26px;overflow:visible}
   #saffdown .sd-tr{position:relative;display:block;min-width:0}
   #saffdown .sd-dot{position:absolute;top:50%;left:100%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ffcf73;box-shadow:0 0 8px 2px rgba(240,180,60,.5);opacity:0}
   #saffdown.sw svg{animation:sdsweep 4.2s cubic-bezier(.3,0,.7,1) both}
   #saffdown.sw .sd-dot{animation:sdpen 4.2s cubic-bezier(.3,0,.7,1) both}
   @keyframes sdsweep{from{clip-path:inset(-4px 100% -4px 0)}to{clip-path:inset(-4px 0 -4px 0)}}
   @keyframes sdpen{0%{left:0;opacity:1}92%{opacity:1}100%{left:100%;opacity:0}}
   @media (prefers-reduced-motion:reduce){#saffdown.sw svg,#saffdown.sw .sd-dot{animation:none}}
   #saffdown .sd-ok{fill:none;stroke:#5fd39a;stroke-width:1.4;opacity:.75}
   #saffdown .sd-end{white-space:nowrap;text-align:end;line-height:1.25}#saffdown .sd-end b{color:#f0b43c;font-size:12.5px;font-weight:700}#saffdown .sd-end small{display:block;font:600 11px var(--ar,system-ui);color:rgba(233,238,242,.75)}
   #saffdown .sd-end b.sd-new{color:#9cc6ef}
   #saffdown .sd-end i{font-style:normal;color:rgba(233,238,242,.6);font-size:11px;margin-inline-start:6px}
   #sdstrip{background:#121a22;border-bottom:1px solid #263340}#sdstrip>div{max-width:1460px;margin:0 auto;padding:7px 24px;display:flex}
   @media(max-width:760px){#saffdown{grid-template-columns:minmax(0,1fr);gap:2px}#saffdown .sd-lb{display:none}#saffdown .sd-end{text-align:start}#saffdown .sd-end{white-space:normal}#saffdown .sd-end b,#saffdown .sd-end small{display:block}#saffdown svg{height:22px}#saffdown .sd-end i{display:none}#sdstrip>div{padding:7px 14px}}
   #sdmodal{position:fixed;inset:0;z-index:1000;background:rgba(10,16,22,.72);display:flex;justify-content:center;align-items:flex-start;overflow-y:auto;padding:4vh 12px}
   #sdmodal .sd-card{width:100%;max-width:800px;background:#18222c;color:#e9eef2;border-radius:16px;padding:14px 16px 12px;box-shadow:0 20px 60px rgba(0,0,0,.5);border-top:3px solid #f0b43c}
   #sdmodal .sd-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
   #sdmodal .sd-head b{font-size:14px;color:#f0b43c}#sdmodal .sd-head .ar{color:#e9eef2;font-weight:600;margin-inline-start:8px}
   #sdmodal .sd-close{border:1px solid rgba(233,238,242,.3);background:none;color:#e9eef2;width:30px;height:30px;border-radius:50%;cursor:pointer;flex:none}
   #sdmodal .sd-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}#sdmodal .sd-tabs button{border:1px solid rgba(233,238,242,.3);background:none;color:#e9eef2;border-radius:999px;padding:6px 14px;font:inherit;font-size:12.5px;cursor:pointer}#sdmodal .sd-tabs button.on{background:#f0b43c;border-color:#f0b43c;color:#1b1406;font-weight:700}#sdmodal .sd-tabs .ar{margin-inline-start:4px}
   #sdmodal iframe{display:block;width:100%;border:0;margin:10px auto 6px;border-radius:12px;background:#fff}
   #sdmodal .sd-key{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:rgba(233,238,242,.85);margin-top:10px}#sdmodal .sd-key b{color:#f0b43c;margin-inline-end:3px}
   #sdmodal .sd-cr{font-size:11.5px;color:rgba(233,238,242,.7)}#sdmodal .sd-cr a{color:#f0b43c}
   </style>
   <span class="sd-lb">SAFF SITE<span>موقع الاتحاد</span></span>
   <span class="sd-tr"><svg viewBox="0 -2 ${W} 30" preserveAspectRatio="none" aria-hidden="true"><path class="sd-ok" vector-effect="non-scaling-stroke" d="${pth} L${xs} 14"/>
    ${tR?`<line vector-effect="non-scaling-stroke" x1="${xs}" y1="14" x2="${X(tR).toFixed(1)}" y2="14" stroke="#f0b43c" stroke-width="1.6"/>
    <line vector-effect="non-scaling-stroke" x1="${X(tR).toFixed(1)}" y1="14" x2="${W}" y2="14" stroke="#7fb2e5" stroke-width="1.8" stroke-dasharray="5 4"/>
    <line vector-effect="non-scaling-stroke" x1="${X(tR).toFixed(1)}" y1="2" x2="${X(tR).toFixed(1)}" y2="26" stroke="#7fb2e5"/>`
    :`<line vector-effect="non-scaling-stroke" x1="${xs}" y1="14" x2="${W}" y2="14" stroke="#f0b43c" stroke-width="1.6"/>`}
    <line vector-effect="non-scaling-stroke" x1="${xs}" y1="2" x2="${xs}" y2="26" stroke="#f0b43c" stroke-dasharray="2 3"/></svg><i class="sd-dot"></i></span>
   <span class="sd-end">${tR?`<b class="sd-new">New SAFF site since ${rE} · results not caught up</b>${prov?`<i>${prov} provisional</i>`:""}<small>موقع الاتحاد بحلة جديدة من ${rA} · نتائجه لسا متأخرة`:`<b>Down since ${whenE} · ${dur[0]}</b>${prov?`<i>${prov} provisional</i>`:""}<small>متوقف منذ ${whenA} · ${dur[1]}`}${prov?` · ${prov===1?"نتيجة مؤقتة":prov===2?"نتيجتان مؤقتتان":prov+" نتائج مؤقتة"}`:""}</small></span>`;
  /* the line runs once, when the page opens, then stays still */
  if(!window.__sdSwept){window.__sdSwept=1;el.classList.add("sw");}
  const ob=hasW?el:null;
  if(ob)ob.onclick=()=>{
    const md=document.createElement("div");md.id="sdmodal";md.setAttribute("role","dialog");md.setAttribute("aria-label","Live table · الترتيب المباشر");
    const TAB={standings:["Table","الترتيب","Standings"],fixtures:["Matches","المباريات","Fixtures"],cup:["King's Cup","كأس الملك","Cup tree"],asia:["Asia","آسيا","Fixtures"]};
    const ks=Object.keys(w).filter(k=>TAB[k]);
    const KEY=`<div class="sd-key" dir="rtl">${[["P","لعب"],["W","فوز"],["D","تعادل"],["L","خسارة"],["DIFF","فارق الأهداف"],["Goals","له : عليه"],["Last 5","آخر 5 مباريات"],["PTS","النقاط"],["ASR","متوسط تقييم Sofascore"]].map(([e,a])=>`<span><b dir="ltr">${e}</b> ${a}</span>`).join("")}</div>`;
    const pane=k=>`${k==="standings"?KEY:""}<iframe src="${w[k].src}" title="${TAB[k][2]} · ${TAB[k][1]}" scrolling="no" loading="lazy" style="height:${w[k].h}px;max-width:${w[k].w}px"></iframe><div class="sd-cr">${w[k].kind||TAB[k][2]} provided by <a target="_blank" rel="noopener" href="https://sofascore.com/">Sofascore</a> · ${TAB[k][1]} من Sofascore، بالإنجليزي فقط عندهم</div>`;
    md.innerHTML=`<div class="sd-card"><div class="sd-head"><b>From Sofascore <span class="ar">من Sofascore</span></b><button class="sd-close" aria-label="Close · إغلاق">✕</button></div>
      ${ks.length>1?`<div class="sd-tabs" role="tablist">${ks.map((k,i)=>`<button role="tab" data-k="${k}" class="${i?"":"on"}">${TAB[k][0]} <span class="ar">${TAB[k][1]}</span></button>`).join("")}</div>`:""}
      <div class="sd-pane">${pane(ks[0])}</div></div>`;
    md.querySelectorAll(".sd-tabs button").forEach(b=>b.onclick=()=>{md.querySelectorAll(".sd-tabs button").forEach(x=>x.classList.toggle("on",x===b));md.querySelector(".sd-pane").innerHTML=pane(b.dataset.k);});
    const close=()=>{md.remove();document.documentElement.style.overflow="";removeEventListener("keydown",esc);};
    const esc=e=>{if(e.key==="Escape")close();};
    md.onclick=e=>{if(e.target===md)close();};md.querySelector(".sd-close").onclick=close;addEventListener("keydown",esc);
    document.documentElement.style.overflow="hidden";document.body.appendChild(md);md.querySelector(".sd-close").focus();};
  const ck=document.querySelector(".tmeta #checked");
  if(ck){ck.style.display="none";ck.after(el);}
  else{const st=document.createElement("div");st.id="sdstrip";const inr=document.createElement("div");inr.appendChild(el);st.appendChild(inr);
    const hd=document.querySelector("header.top")||document.getElementById("hd");if(hd)hd.after(st);else document.body.prepend(st);}
}
addEventListener("load",()=>{setTimeout(notice,300);setTimeout(notice,2500);
  /* redraw each minute so the flat line and the time keep growing */
  setInterval(()=>{const e=document.getElementById("saffdown");if(!e||document.getElementById("sdmodal")||document.activeElement===e)return;
    const ck=document.querySelector(".tmeta #checked"),st=document.getElementById("sdstrip");(st||e).remove();notice();},60000);});
})();
/* label for a provisional result, for tooltips: "" when the result is SAFF's own */
window.PROV=m=>m.provisional==="wikipedia"?["Provisional · from Wikipedia until SAFF confirms","مؤقتة · من ويكيبيديا إلى أن يؤكدها الاتحاد"]:m.manualScore?["Provisional · entered by hand until SAFF confirms","مؤقتة · أُدخلت يدويًا إلى أن يؤكدها الاتحاد"]:null;
