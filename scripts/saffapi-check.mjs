// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run dry check (reads only): where SAFF's new service keeps the disciplinary committee's decisions.
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { try { const r = await fetch(p.startsWith("http") ? p : BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(60000) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; } catch (e) { return { s: 0, t: e.message, j: null }; } };
const show = async (p, n = 1800) => { const r = await get(p); console.log(`\n=== ${p} → ${r.s} ${r.t.length} chars`); console.log(r.t.slice(0, n)); return r; };
const c = await get("/committees");
const recs = c.j?.data?.records || [];
console.log("COMMITTEES", recs.map((x) => `${x.source_id}:${x.name_ar}:${x.slug || ""}`).join(" | "));
console.log("KEYS", Object.keys(recs[0] || {}).join(","));
const disc = recs.filter((x) => /انضباط|الأخلاق/.test(x.name_ar));
for (const x of disc) {
  console.log("DISC RECORD", JSON.stringify(x).slice(0, 3000));
  for (const id of [x.source_id, x.slug].filter(Boolean)) for (const p of [`/committees/${id}`, `/committees/${id}/documents`, `/committees/${id}/documents?page=1&limit=20`, `/committees/${id}/pages`]) await show(p, 2500);
}
await show("/cms/news-categories", 3000);
await show("/cms/news?page=1&limit=10", 2500);
await show("/cms/news?search=" + encodeURIComponent("لجنة الانضباط") + "&page=1&limit=10", 2500);
