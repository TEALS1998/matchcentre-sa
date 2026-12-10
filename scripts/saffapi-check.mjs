// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run look at the new saff.com.sa data service (public, read-only GETs): the competitions behind the
// site's "live-" pages (live-361 Roshn, live-362 First Division).
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { try { const r = await fetch(BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(30000) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; } catch (e) { return { s: 0, t: e.message, j: null }; } };
const shape = (o, d = 0) => o === null || o === undefined ? String(o) : Array.isArray(o) ? `[${o.length}× ${o.length ? shape(o[0], d + 1) : ""}]` : typeof o === "object" ? (d > 3 ? "{…}" : "{" + Object.entries(o).map(([k, v]) => k + ":" + shape(v, d + 1)).join(", ") + "}") : typeof o;
for (const id of [362, 361]) {
  for (const p of [`/competitions/${id}`, `/competitions/${id}/matches`, `/competitions/${id}/matches?type=all`, `/competitions/${id}/matches?type=previous&limit=50`, `/competitions/${id}/matches?type=upcoming&limit=20`]) {
    const r = await get(p);
    console.log(`\n##### ${p} → ${r.s} ${r.t.length} chars`);
    console.log("SHAPE", shape(r.j?.data).slice(0, 1500));
    if (!r.j || r.s !== 200) { console.log(r.t.slice(0, 300)); continue; }
    const d = r.j.data || {};
    const st = (d.standings?.[0]?.rows || d.standings || []);
    if (Array.isArray(st) && st.length) console.log("STANDINGS", JSON.stringify(st[0]).slice(0, 500), "\n ", st.slice(0, 18).map((x) => `${x.rank ?? x.position}.${x.team_ar ?? x.team?.name_ar ?? x.name_ar} P${x.played} ${x.points}`).join(" | "));
    const list = d.records || d.matches || d.previous || d.upcoming || [];
    const arrs = Object.entries(d).filter(([k, v]) => Array.isArray(v)).map(([k, v]) => `${k}:${v.length}`);
    console.log("ARRAYS", arrs.join(" "));
    for (const [k, v] of Object.entries(d)) if (Array.isArray(v) && v.length && k !== "standings") console.log("FIRST", k, JSON.stringify(v[0]).slice(0, 900));
  }
}
