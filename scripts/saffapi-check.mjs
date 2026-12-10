// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run look at the new saff.com.sa data service (public, read-only GETs) for the "live-" championships
// that the new site's pages use (live-361 Roshn, live-362 First Division).
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { try { const r = await fetch(BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(30000) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; } catch (e) { return { s: 0, t: e.message }; } };
const shape = (o, d = 0) => o === null ? "null" : Array.isArray(o) ? `[${o.length}× ${o.length ? shape(o[0], d + 1) : ""}]` : typeof o === "object" ? (d > 3 ? "{…}" : "{" + Object.entries(o).map(([k, v]) => k + ":" + shape(v, d + 1)).join(", ") + "}") : typeof o;
for (const id of ["live-362", "live-361"]) {
  const c = await get(`/championships/${id}`);
  console.log(`\n##### ${id} → ${c.s}`); console.log("SHAPE", shape(c.j?.data)); if (!c.j) console.log(c.t.slice(0, 400));
  const d = c.j?.data || {};
  const st = d.standings?.[0]?.rows || []; console.log("STANDINGS", st.map((r) => `${r.rank}.${r.team_ar} P${r.played} W${r.won} D${r.drawn} L${r.lost} ${r.goals_for}:${r.goals_against} ${r.points}`).join(" | "));
  console.log("WEEK", d.week, "WEEKS", (d.weeks || []).length, JSON.stringify((d.weeks || [])[0] || null));
  for (const k of Object.keys(d)) if (!["record", "seasons", "weeks", "standings", "matches"].includes(k)) console.log("KEY", k, JSON.stringify(d[k]).slice(0, 600));
  console.log("RECORD", JSON.stringify(d.record).slice(0, 600));
  console.log("MATCH0", JSON.stringify((d.matches || [])[0] || null).slice(0, 1200));
  for (const w of [13, 14, 15]) {
    const m = await get(`/championships/${id}/matches?week=${w}&limit=50`);
    const recs = m.j?.data?.records || [];
    console.log(`W${w} → ${m.s}: ` + recs.map((r) => `${(r.played_at || r.date || "").slice(5, 16)} ${r.home?.name_ar}${r.result ? " " + String(r.result).replace("*", "-") + " " : " v "}${r.away?.name_ar}${r.status ? " [" + r.status + "]" : ""}`).join(" ; ") + (recs.length ? "" : " " + m.t.slice(0, 200)));
  }
}
