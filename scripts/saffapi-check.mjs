// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run dry check: the cup and continental competitions in the new SAFF service (King's Cup 434,
// Super Cup 455, AFC Champions League Elite 410, AFC Champions League Two 442) against the board. Reads only.
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { try { const r = await fetch(BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(60000) }); return { s: r.status, j: await r.json().catch(() => null) }; } catch (e) { return { s: 0, e: e.message }; } };
const L = await import("./league.mjs");
const boards = {};
for (const [k, f] of [["fdl", "data.js"], ["spl", "data-spl.js"]]) { const { D } = L.loadData(new URL(`../site/${f}`, import.meta.url).pathname); boards[k] = { D, S: D.seasons[D.current], teamOf: L.teamMatcher(D) }; }
for (const id of [434, 455, 410, 442]) {
  const c = await get(`/championships/${id}`);
  const d = c.j?.data || {};
  console.log(`\n##### ${id} ${d.record?.name_ar || ""} → ${c.s} ${c.e || ""} week ${d.week} weeks ${(d.weeks || []).map((w) => w.id + ":" + w.name_ar + "(" + w.matches + ")").join(" ")}`);
  console.log("KEYS", Object.keys(d).join(","), "standings", (d.standings || []).length);
  const all = [];
  const weeks = (d.weeks || []).map((w) => w.id);
  for (const w of weeks.length ? weeks : [null]) {
    const m = await get(`/championships/${id}/matches?${w ? "week=" + w + "&" : ""}limit=100`);
    for (const r of m.j?.data?.records || []) all.push({ ...r, w });
  }
  if (!all.length) for (const r of d.matches || []) all.push(r);
  for (const r of all) {
    const line = `${String(r.played_at).slice(0, 16)} W${r.w ?? r.week} ${r.home?.name_ar} ${r.result ? r.result.replace("*", "-") : "v"} ${r.away?.name_ar}${r.penalty_label ? " (" + r.penalty_label + ")" : ""}`;
    let note = "";
    for (const [k, b] of Object.entries(boards)) {
      const h = b.teamOf(r.home?.name_ar), a = b.teamOf(r.away?.name_ar);
      if (!h && !a) continue;
      const x = b.S.matches.find((m) => m.comp !== "league" && ((m.home === h && m.away === a) || (m.home === a && m.away === h)) && Math.abs(Date.parse(m.date) - Date.parse(String(r.played_at).slice(0, 10))) < 40 * 864e5);
      note += ` [${k}: ${x ? `${x.comp} ${x.date} ${x.time || ""} ${x.status} ${x.score ? x.score.join("-") : ""}${x.pens ? " p" + x.pens : ""}` : "NOT ON BOARD"}]`;
    }
    console.log(line + note);
  }
}
