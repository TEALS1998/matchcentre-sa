// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run dry check (reads only): (1) the Roshn scores that differ between the board and SAFF's new service,
// against Wikipedia; (2) where SAFF's new service keeps the disciplinary committee's decisions.
const BASE = "https://saff.com.sa/api/v1";
const get = async (p) => { try { const r = await fetch(p.startsWith("http") ? p : BASE + p, { headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(60000) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; } catch (e) { return { s: 0, t: e.message, j: null }; } };
process.env.LEAGUE = "spl";
const L = await import("./league.mjs");
const W = await import("./fallback.mjs");
const { D } = L.loadData();
const S = D.seasons[D.current], teamOf = L.teamMatcher(D);
const api = await L.readService(D, teamOf);
const wt = await W.fetchWiki(W.wikiTitle(D.current, "spl"));
const wiki = W.parseResults(wt, D, Object.keys(D.clubs)).results;
console.log(`\n##### SCORES: wiki ${wiki.length} results, service ${api?.fixtures.length}`);
let agreeBoard = 0, agreeSaff = 0, neither = 0, noWiki = 0;
for (const f of api?.fixtures || []) {
  if (!f.score) continue;
  const x = S.matches.find((m) => m.home === f.home && m.away === f.away && (m.comp || "league") === "league" && m.status === "played");
  if (!x || x.score.join("-") === f.score.join("-")) continue;
  const w = wiki.find((r) => r.home === f.home && r.away === f.away);
  const tag = !w ? "NO WIKI" : w.score.join("-") === x.score.join("-") ? "WIKI = BOARD" : w.score.join("-") === f.score.join("-") ? "WIKI = SAFF" : "WIKI DIFFERENT";
  if (!w) noWiki++; else if (tag === "WIKI = BOARD") agreeBoard++; else if (tag === "WIKI = SAFF") agreeSaff++; else neither++;
  console.log(`${tag}: ${x.id} R${x.round} ${x.date} ${f.home} v ${f.away} · board ${x.score.join("-")} · SAFF ${f.score.join("-")} · wiki ${w ? w.score.join("-") : "-"}`);
}
console.log(`SUMMARY wiki=board ${agreeBoard} · wiki=SAFF ${agreeSaff} · neither ${neither} · no wiki ${noWiki}`);
// also: board vs wiki for every played league match (catch anything else)
let other = 0;
for (const w of wiki) { const x = S.matches.find((m) => m.home === w.home && m.away === w.away && (m.comp || "league") === "league"); if (x && x.status === "played" && x.score.join("-") !== w.score.join("-")) { const f = api?.fixtures.find((g) => g.home === w.home && g.away === w.away); if (!f || !f.score || f.score.join("-") === x.score.join("-")) { other++; console.log(`BOARD≠WIKI only: ${x.id} ${w.home} v ${w.away} board ${x.score.join("-")} wiki ${w.score.join("-")} SAFF ${f?.score?.join("-") || "-"}`); } } }
console.log("other board/wiki differences:", other);

console.log("\n##### DISCIPLINE");
for (const p of ["/committees", "/committees/champions", "/cms/committee-documents/kinds", "/cms/committee-documents?page=1&limit=20", "/files/types", "/files?page=1&limit=20"]) {
  const r = await get(p);
  console.log(`\n=== ${p} → ${r.s} ${r.t.length} chars`);
  console.log(r.t.slice(0, 1500));
}
const c = await get("/committees");
const list = c.j?.data?.records || c.j?.data || [];
for (const x of (Array.isArray(list) ? list : []).filter((x) => /انضباط|الأخلاق|discipl/i.test(JSON.stringify(x))).slice(0, 3)) {
  const id = x.id ?? x.uuid ?? x.source_id ?? x.slug;
  for (const p of [`/committees/${id}`, `/committees/${id}/documents?page=1&limit=20`, `/committees/${id}/pages`]) {
    const r = await get(p);
    console.log(`\n=== ${p} → ${r.s} ${r.t.length} chars`);
    console.log(r.t.slice(0, 2500));
  }
}
