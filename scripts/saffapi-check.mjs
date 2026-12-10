// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run dry check of the updater's new SAFF service reader: reads, compares with the board, writes nothing.
import vm from "node:vm";
import fs from "node:fs";
const lg = process.env.LEAGUE || "fdl";
const L = await import("./league.mjs");
const { D } = L.loadData();
const S = D.seasons[D.current], teamOf = L.teamMatcher(D);
const api = await L.readService(D, teamOf);
if (!api) { console.log(lg, "service not read"); process.exit(0); }
console.log(`\n##### ${lg}: ${api.rows.length} rows, ${api.fixtures.length} matches, ${api.played} played`);
const tb = (r) => r.map((x) => `${x[1]}.${x[0]} P${x[3]} ${x[2]}`).join(" | ");
console.log("SERVICE TABLE", tb(api.rows)); console.log("BOARD TABLE  ", tb(S.table.rows));
let same = 0, newScore = 0, diffScore = 0, moved = 0, missing = 0;
for (const f of api.fixtures) {
  const x = S.matches.find((m) => m.home === f.home && m.away === f.away && (m.comp || "league") === "league");
  if (!x) { missing++; console.log("NOT ON BOARD", f.date, f.home, "v", f.away); continue; }
  if (f.score && x.status === "played" && x.score.join("-") !== f.score.join("-")) { diffScore++; console.log("SCORE DIFFERS", f.home, f.score.join("-"), f.away, "board", x.score.join("-")); }
  else if (f.score && x.status !== "played") { newScore++; console.log("NEW RESULT", f.date, f.home, f.score.join("-"), f.away); }
  else if (!f.score && (f.date !== x.date || (f.time && f.time !== x.time))) { moved++; console.log("DATE/TIME DIFFERS", f.home, "v", f.away, "service", f.date, f.time, "board", x.date, x.time, x.status); }
  else same++;
}
console.log(`SUMMARY same ${same} · new results ${newScore} · score differs ${diffScore} · date/time differs ${moved} · not on board ${missing}`);
