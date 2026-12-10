// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run look at the new saff.com.sa data service (public, read-only GETs): every week's matches of
// both leagues in one compact line each, to compare with the board's own data.
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { const r = await fetch(BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(30000) }); return r.json().catch(() => null); };
for (const id of [416, 415]) {
  const c = await get(`/championships/${id}`);
  const st = c?.data?.standings?.[0]?.rows || [];
  console.log(`\n##### ${id} default week ${c?.data?.week}; standings top: ` + st.slice(0, 4).map((r) => `${r.team_ar} P${r.played} ${r.points}`).join(" | "));
  const n = (c?.data?.weeks || []).length;
  for (let w = 1; w <= n; w++) {
    const m = await get(`/championships/${id}/matches?week=${w}&limit=50`);
    const recs = m?.data?.records || [];
    console.log(`W${w}: ` + recs.map((r) => `${r.played_at.slice(5, 16)} ${r.home.name_ar}${r.result ? " " + r.result.replace("*", "-") + " " : " v "}${r.away.name_ar}`).join(" ; "));
  }
}
