// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run look at the new saff.com.sa data service (public, read-only GETs): the shape of the league
// record, its standings and its matches, so the updater can be moved onto it.
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { const r = await fetch(BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(30000) }); return { status: r.status, j: await r.json().catch(() => null) }; };
const shape = (o, d = 0) => o === null ? "null" : Array.isArray(o) ? `[${o.length}× ${o.length ? shape(o[0], d + 1) : ""}]` : typeof o === "object" ? (d > 2 ? "{…}" : "{" + Object.entries(o).map(([k, v]) => k + ":" + shape(v, d + 1)).join(", ") + "}") : typeof o;
for (const id of [416, 415]) {
  const c = await get(`/championships/${id}`);
  console.log(`\n##### championship ${id} → ${c.status}`);
  console.log("SHAPE", shape(c.j?.data));
  const d = c.j?.data || {};
  for (const k of Object.keys(d)) if (!["record", "seasons"].includes(k)) console.log("KEY", k, JSON.stringify(d[k]).slice(0, 2500));
  for (const q of ["?page=1&limit=100", "?page=2&limit=100", "?limit=500", "?status=upcoming&limit=5", "?week=15&limit=50"]) {
    const m = await get(`/championships/${id}/matches${q}`);
    const recs = m.j?.data?.records || [];
    const meta = Object.fromEntries(Object.entries(m.j?.data || {}).filter(([k]) => k !== "records"));
    console.log(`\nMATCHES ${id}${q} → ${m.status} n=${recs.length} meta=${JSON.stringify(meta)}`);
    if (q === "?page=1&limit=100") {
      console.log("REC SHAPE", shape(recs[0]));
      const keys = new Set(); recs.forEach((r) => Object.keys(r).forEach((k) => keys.add(k))); console.log("ALL KEYS", [...keys].join(","));
      const weeks = {}; recs.forEach((r) => { weeks[r.week] = (weeks[r.week] || 0) + 1; }); console.log("WEEKS", JSON.stringify(weeks));
      console.log("RESULT SAMPLES", JSON.stringify([...new Set(recs.map((r) => r.result))].slice(0, 15)));
      console.log("LABEL SAMPLES", JSON.stringify([...new Set(recs.map((r) => r.result_label))].slice(0, 15)), JSON.stringify([...new Set(recs.map((r) => r.penalty_label))]));
      const odd = recs.filter((r) => r.result === null && Date.parse(r.played_at) < Date.now()); console.log("PAST WITHOUT RESULT", odd.length, JSON.stringify(odd.slice(0, 3).map((r) => [r.played_at, r.week, r.home?.name_ar, r.away?.name_ar])));
    }
  }
}
const cal = await get("/calendar?date=2026-12-11");
console.log("\n##### calendar 2026-12-11", cal.status, shape(cal.j?.data));
console.log(JSON.stringify(cal.j?.data?.groups?.map((g) => [g.championship?.source_id, g.championship?.name_ar, g.matches?.length])));
