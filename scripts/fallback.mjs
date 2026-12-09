// Backup source for results while SAFF's website cannot be read: the league season page on English Wikipedia.
// Wikipedia text is under CC BY-SA 4.0; results taken from it are shown as provisional, with Wikipedia named as the source,
// and are replaced by SAFF's own figures as soon as SAFF can be read again.
const log = (...a) => console.log("[fallback]", ...a);
const UA = "MatchCentreSA/1.0 (https://teals1998.github.io/matchcentre-sa/; backup results while saff.com.sa is down)";

/* "2026/27" + league -> "2026–27 Saudi Pro League" */
export const wikiTitle = (season, league) => {
  const [a, b] = String(season).split(/[\/–-]/);
  return `${a}–${(b || String(+a + 1)).slice(-2)} ${league === "spl" ? "Saudi Pro League" : "Saudi First Division League"}`;
};

/* split a template's body at top-level pipes, ignoring pipes inside [[links]] and {{templates}} */
function params(body) {
  const out = {}; let depth = 0, cur = "";
  const push = () => { const i = cur.indexOf("="); if (i > 0) out[cur.slice(0, i).trim()] = cur.slice(i + 1).trim(); cur = ""; };
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "[[" || two === "{{") { depth++; cur += two; i++; continue; }
    if (two === "]]" || two === "}}") { depth--; cur += two; i++; continue; }
    if (body[i] === "|" && depth === 0) { push(); continue; }
    cur += body[i];
  }
  push();
  return out;
}
/* the {{#invoke:sports results ...}} block, braces balanced */
function resultsBlock(wt) {
  const i = wt.search(/\{\{\s*#invoke:\s*sports results/i);
  if (i < 0) return null;
  let depth = 0;
  for (let j = i; j < wt.length - 1; j++) {
    if (wt.startsWith("{{", j)) { depth++; j++; } else if (wt.startsWith("}}", j)) { depth--; j++; if (!depth) return wt.slice(wt.indexOf("|", i) + 1, j - 1); }
  }
  return null;
}
const enKey = (s) => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/\(.*?\)/g, "").toLowerCase()
  .replace(/\b(fc|sc|club|saudi|football)\b/g, "").replace(/[^a-z]/g, "").replace(/^al/, "");
/* spellings that differ between Wikipedia and this board */
const ALIAS = { oruba: "orobah", urubah: "orobah", tai: "taee", taai: "taee", saqr: "saqer", bukayriyah: "bukiryah", bukairiyah: "bukiryah", bukiriyah: "bukiryah", jandel: "jandal" };

/* parse the results matrix: [{ home, away, score }] with this board's Arabic team names */
export function parseResults(wt, D, teamsInLeague) {
  const block = resultsBlock(wt);
  if (!block) return { results: [], unmatched: ["no results matrix"] };
  const p = params(block.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, ""));
  const byKey = new Map(teamsInLeague.map((t) => { const k = enKey(D.teams[t]); return [ALIAS[k] || k, t]; }));
  const code = {}, unmatched = [];
  for (const [k, v] of Object.entries(p)) {
    const m = k.match(/^name_(\w+)$/); if (!m) continue;
    const link = v.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
    const cands = link ? [link[2], link[1]] : [v];
    let t = null;
    for (const c of cands) { const e = enKey(c); if (byKey.has(ALIAS[e] || e)) { t = byKey.get(ALIAS[e] || e); break; } }
    if (t) code[m[1]] = t; else unmatched.push(v);
  }
  const results = [];
  for (const [k, v] of Object.entries(p)) {
    const m = k.match(/^match_(\w+?)_(\w+)$/); if (!m || !code[m[1]] || !code[m[2]]) continue;
    const s = v.replace(/\[\[[^\]|]*\|/g, "").replace(/[\[\]{}]/g, " ").match(/(\d+)\s*[–—-]\s*(\d+)/);
    if (s) results.push({ home: code[m[1]], away: code[m[2]], score: [+s[1], +s[2]] });
  }
  return { results, unmatched };
}

export async function fetchWiki(title) {
  const u = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json&formatversion=2&redirects=1`;
  const r = await fetch(u, { headers: { "user-agent": UA } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json();
  if (j.error) throw new Error(j.error.info || j.error.code);
  return j.parse.wikitext;
}

/* fill finished league matches that still have no result; rebuild the table from the results as a provisional table */
export async function wikiFallback(S, D, league, changes, riyadhToday) {
  const title = wikiTitle(D.current, league);
  let wt;
  try { wt = await fetchWiki(title); } catch (e) { log("Wikipedia not readable:", title, e.message); return 0; }
  const teams = S.table.rows.map((r) => r[0]);
  const { results, unmatched } = parseResults(wt, D, teams);
  if (unmatched.length) log("Wikipedia team names not matched:", unmatched.join(", "));
  const today = riyadhToday();
  let n = 0; const added = [];
  for (const r of results) {
    const x = S.matches.find((m) => m.comp === "league" && m.home === r.home && m.away === r.away);
    if (!x || x.status === "played" || x.date >= today) continue; // only matches from earlier days that SAFF could not give us
    x.status = "played"; x.score = r.score; x.provisional = "wikipedia";
    changes.push(`result ${x.home} ${r.score.join("-")} ${x.away} (Wikipedia, provisional)`); n++; added.push(r);
  }
  if (n) { S.table.rows = addToTable(S.table.rows, added); S.table.provisional = "wikipedia"; S.table.asOfRound = Math.max(...S.table.rows.map((r) => r[3])); }
  log(`Wikipedia (${title}): ${results.length} results read, ${n} new`);
  return n;
}

/* add new results to SAFF's last table (keeps any deductions SAFF applied), then re-rank by points, goal difference, goals scored */
export function addToTable(rows, added) {
  const T = Object.fromEntries(rows.map((r) => [r[0], r.slice()]));
  for (const { home, away, score: [h, a] } of added) {
    const H = T[home], A = T[away]; if (!H || !A) continue;
    H[3]++; A[3]++; H[7] += h; H[8] += a; A[7] += a; A[8] += h;
    if (h > a) { H[4]++; A[6]++; H[2] += 3; } else if (h < a) { A[4]++; H[6]++; A[2] += 3; } else { H[5]++; A[5]++; H[2]++; A[2]++; }
  }
  const out = Object.values(T).sort((x, y) => y[2] - x[2] || (y[7] - y[8]) - (x[7] - x[8]) || y[7] - x[7] || x[1] - y[1]);
  out.forEach((r, i) => (r[1] = i + 1));
  return out;
}
