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
