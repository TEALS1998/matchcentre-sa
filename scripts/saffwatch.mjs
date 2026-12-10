// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Watches saff.com.sa itself. Every run it takes a fingerprint of the pages the board reads
// (home page, the two league pages, robots.txt, sitemap.xml): where they redirect, their status,
// title, how much text they hold, which links and scripts they carry. When the fingerprint changes
// it looks for where the content went (new links, new domains, sitemap entries, addresses inside
// the site's scripts) and sends one alert to the admin channel with what changed.
// State: .state/saff-watch.json (last fingerprint) and .state/saff-history.json (last 60 changes).
// Env: NTFY=0 sends nothing; DRY=1 prints instead of sending.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const STATE = path.join(ROOT, ".state");
const PREFIX = process.env.NTFY_PREFIX || "matchcentre-sa";
const SEND = process.env.NTFY !== "0", DRY = !!process.env.DRY;
const UA = "Mozilla/5.0 (First Division League match centre site watch)";
const BASE = "https://www.saff.com.sa/";
const PAGES = [["home", BASE], ["en", BASE + "en/"], ["fdl", BASE + "championship.php?id=416"], ["spl", BASE + "championship.php?id=415"],
  ["robots", BASE + "robots.txt"], ["sitemap", BASE + "sitemap.xml"]];
const KEY = /championship|competition|league|standing|fixture|match|result|table|club|team|season|دوري|مباريات|بطولة|نادي/i;
const SOCIAL = /w3\.org|schema\.org|googleapis|gstatic|google|facebook|twitter|x\.com|instagram|youtube|tiktok|snapchat|linkedin|whatsapp|apple\.com|cloudflare|jsdelivr|unpkg/;
const log = (...a) => console.log("[saffwatch]", ...a);
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };

async function grab(url) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "ar,en;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(/\.m?js(\?|$)/.test(url) ? 60000 : 20000) });
    const t = r.headers.get("content-type") || "", body = (/text|xml|json|javascript|ecmascript/.test(t) || /\.m?js(\?|$)/.test(url)) ? (await r.text()).slice(0, 8e6) : "";
    return { status: r.status, url: r.url, type: (r.headers.get("content-type") || "").split(";")[0], body };
  } catch (e) { return { status: 0, url, type: "", body: "", err: e.name === "TimeoutError" ? "timeout" : e.message }; }
}

function shape(p) {
  const b = p.body, abs = (h) => { try { return new URL(h, p.url).href.replace(/#.*$/, ""); } catch { return null; } };
  const links = [...new Set([...b.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1])).filter(Boolean))];
  const scripts = [...new Set([...b.matchAll(/<script[^>]+src\s*=\s*["']([^"']+)["']/gi)].map((m) => abs(m[1])).filter(Boolean))];
  const text = b.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const refresh = b.match(/http-equiv\s*=\s*["']refresh["'][^>]*url=([^"'>]+)/i)?.[1] || null;
  const title = (b.match(/<title[^>]*>([^<]*)/i)?.[1] || "").trim();
  const tables = (b.match(/<tr[\s>]/gi) || []).length;
  return { status: p.status, err: p.err || null, url: p.url, type: p.type, title, refresh, text: text.length, tables,
    links: links.map((l) => l.replace(/^https?:\/\/(www\.)?saff\.com\.sa/, "")).sort(), scripts: scripts.sort(), raw: b };
}

// a fingerprint that ignores small text changes (news, dates) and follows structure
const fp = (s) => crypto.createHash("sha1").update(JSON.stringify(Object.fromEntries(Object.entries(s).map(([k, v]) =>
  [k, [v.status, v.url, v.title, v.refresh, Math.round(v.text / 2000), v.tables > 0, v.links.filter((l) => KEY.test(l)).length, v.scripts]])))).digest("hex").slice(0, 16);

async function look(now) {
  // where did things go? collect new hosts and addresses from links, sitemap and the site's own scripts
  const found = { hosts: new Set(), paths: new Set(), api: new Set(), scripts: 0 };
  for (const v of Object.values(now)) for (const l of v.links) {
    if (/^https?:/.test(l)) { try { const h = new URL(l).host; if (h !== "www.saff.com.sa" && !SOCIAL.test(h)) found.hosts.add(h); } catch {} }
    else if (KEY.test(l)) found.paths.add(l);
  }
  const sm = now.sitemap?.raw || "";
  for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/gi)) if (KEY.test(m[1])) found.paths.add(m[1].replace(/^https?:\/\/(www\.)?saff\.com\.sa/, ""));
  for (const m of (now.robots?.raw || "").matchAll(/sitemap:\s*(\S+)/gi)) found.paths.add("sitemap " + m[1]);
  const js = [...new Set(Object.values(now).flatMap((v) => v.scripts))].filter((u) => !SOCIAL.test(new URL(u).host)).slice(0, 6);
  for (let i = 0; i < js.length && i < 10; i++) { const u = js[i];
    const r = await grab(u);
    for (const m of r.body.matchAll(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`)<>]*/gi)) { try { const x = new URL(m[0]); if (!SOCIAL.test(x.host)) found.hosts.add(x.host); if (/api|graphql|v\d\//i.test(x.pathname)) found.api.add(x.host + x.pathname.slice(0, 60)); } catch {} }
    for (const m of r.body.matchAll(/["'`](\/(?:api|v\d|graphql)[a-z0-9/_-]{2,60})["'`]/gi)) found.api.add(m[1]);
    for (const m of r.body.matchAll(/(?:baseURL|baseUrl|apiUrl|API_URL|endpoint)["']?\s*[:=]\s*["'`]([^"'`]{4,120})["'`]/g)) found.api.add("base " + m[1]);
    // strings in the bundle that look like data addresses (paths, .php pages, query strings)
    for (const m of r.body.matchAll(/["'`]((?:https?:\/\/[^"'`\s]{3,120})|(?:\/?[A-Za-z0-9_.-]+\/[A-Za-z0-9_./?=&{}$-]{2,100})|(?:[A-Za-z0-9_-]+\.php[^"'`\s]{0,60}))["'`]/g))
      if (/php|api|json|champ|compet|league|stand|match|fixture|club|team|season|result|news/i.test(m[1]) && !/\.(css|svg|png|jpe?g|webp|woff2?)$/i.test(m[1])) found.paths.add(m[1]);
    log("script", u, "status", r.status, r.err || "", "type", r.type, "size", r.body.length, "fetch", (r.body.match(/fetch\(/g) || []).length, "axios", /axios/.test(r.body));
    // a bundle that loads other chunks: follow up to 4 of them
    if (found.scripts < 10) for (const m of [...r.body.matchAll(/["'`]((?:\.?\/)?(?:assets|static|_next|js)\/[A-Za-z0-9._/-]+\.js)["'`]/g)].slice(0, 4)) { const c = new URL(m[1], u).href; if (!js.includes(c)) { js.push(c); found.scripts++; } }
  }
  return { hosts: [...found.hosts].slice(0, 12), paths: [...found.paths].slice(0, 40), api: [...found.api].slice(0, 20), scripts: js };
}

async function send(title, message) {
  if (!SEND) return;
  if (DRY) { log("ALERT", title, "|", message); return; }
  try {
    const r = await fetch("https://ntfy.sh/", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ topic: `${PREFIX}-admin`, title, message, click: BASE, tags: ["mag"], priority: 4 }) });
    if (!r.ok) log("alert refused", r.status);
  } catch (e) { log("alert failed", e.message); }
}

async function main() {
  fs.mkdirSync(STATE, { recursive: true });
  const now = {};
  for (const [k, u] of PAGES) now[k] = shape(await grab(u));
  const f = fp(now), prev = readJSON(path.join(STATE, "saff-watch.json"), null);
  const brief = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, { status: v.status, err: v.err, url: v.url, title: v.title, refresh: v.refresh, text: v.text, tables: v.tables, keyLinks: v.links.filter((l) => KEY.test(l)).length, scripts: v.scripts.length, scriptUrls: v.scripts.slice(0, 6) }]));
  log("fingerprint", f, prev ? (prev.fp === f ? "(same)" : `(was ${prev.fp})`) : "(first run)");
  for (const [k, v] of Object.entries(brief)) log(k, v.status, v.err || "", "text", v.text, "rows", v.tables, "links", v.keyLinks, "scripts", v.scripts, v.url !== PAGES.find((p) => p[0] === k)[1] ? "→ " + v.url : "");

  const found = await look(now), was = prev?.pages || {};
  // the same change on several pages is told once, with the pages named
  const ch = new Map(), add = (k, t) => ch.set(t, [...(ch.get(t) || []), k]);
  for (const [k, v] of Object.entries(brief)) {
    const o = was[k]; if (!o) continue;
    if (o.status !== v.status) add(k, `status ${o.status} → ${v.status}${v.err ? " (" + v.err + ")" : ""}`);
    if (o.url !== v.url) add(k, `now goes to ${v.url}`);
    if (o.title !== v.title) add(k, `title "${o.title}" → "${v.title}"`);
    if (!!o.tables !== !!v.tables) add(k, v.tables ? "tables are back" : "tables gone");
    if (Math.abs(o.text - v.text) > 2000) add(k, `text ${o.text} → ${v.text} characters`);
    if (o.keyLinks !== v.keyLinks) add(k, `league/club links ${o.keyLinks} → ${v.keyLinks}`);
    if (o.scripts !== v.scripts) add(k, `scripts ${o.scripts} → ${v.scripts}`);
    if (v.refresh && v.refresh !== o.refresh) add(k, `forwards to ${v.refresh}`);
  }
  const back = brief.fdl.tables > 0 && brief.spl.tables > 0;
  const lines = [];
  if (found.hosts.length) lines.push("Hosts: " + found.hosts.join(", "));
  if (found.api.length) lines.push("Addresses in scripts: " + found.api.join(", "));
  if (found.paths.length) lines.push("League links: " + found.paths.slice(0, 8).join(", "));
  for (const [t, ks] of ch) lines.push(`${ks.join("/")}: ${t}`);
  log("found", JSON.stringify(found));
  if (prev && prev.fp === f) return;
  const entry = { at: new Date().toISOString(), fp: f, back, changes: lines, found };
  const hist = readJSON(path.join(STATE, "saff-history.json"), []); hist.unshift(entry);
  fs.writeFileSync(path.join(STATE, "saff-history.json"), JSON.stringify(hist.slice(0, 60), null, 1) + "\n");
  fs.writeFileSync(path.join(STATE, "saff-watch.json"), JSON.stringify({ fp: f, at: entry.at, pages: brief }, null, 1) + "\n");
  if (!prev) { log("first fingerprint stored"); return; }
  log("changed:", lines.join(" | ") || "structure only");
  await send(back ? "موقع الاتحاد تغيّر · الجداول رجعت" : "موقع الاتحاد تغيّر",
    (back ? "صفحات الدوري فيها جداول من جديد، والتحديث بيقرأها لحاله.\n" : "في تغيير على موقع الاتحاد. التفاصيل:\n") +
    (lines.slice(0, 10).join("\n") || "تغيّر في شكل الصفحات") + "\n— SAFF site changed; details above.");
}

// The new SAFF site (launched 9 Dec 2026) serves its data from saff.com.sa/api/v1/competitions/<361|362>/matches
// (the older /championships addresses there stopped in early November). Each run compares the latest league round the board has
// results for with the same round in that service, and tells the admin channel once when it has caught up
// (that is when the updater can be moved onto it).
async function apiCatchUp() {
  const vm = await import("node:vm");
  const ours = (file) => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, "site", file), "utf8"), c);
    const S = c.window.LEAGUE_DATA.seasons[c.window.LEAGUE_DATA.current], L = S.matches.filter((m) => (m.comp || "league") === "league" && m.status === "played");
    const last = Math.max(...L.map((m) => +m.round)); return { last, n: L.filter((m) => +m.round === last).length }; };
  const f = path.join(STATE, "saff-api.json"), st = readJSON(f, {}); let changed = false;
  for (const [id, file, name] of [[362, "data.js", "دوري الأولى"], [361, "data-spl.js", "دوري روشن"]]) {
    try {
      const o = ours(file);
      const r = await fetch(`https://saff.com.sa/api/v1/competitions/${id}/matches?type=upcoming&limit=20`, { headers: { accept: "application/json", "user-agent": UA }, signal: AbortSignal.timeout(60000) });
      const recs = (await r.json())?.data?.previous || [], got = recs.filter((m) => m.result && m.round === o.last).length;
      const ok = got >= o.n && o.n > 0;
      log(`api ${id}: round ${o.last} has ${got} results there, ${o.n} here`, ok ? "(caught up)" : "(behind)");
      if (ok && !st[id]) { st[id] = new Date().toISOString(); changed = true;
        await send(`خدمة الاتحاد الجديدة لحقت · ${name}`, `صار فيها نتائج الجولة ${o.last} (${got} مباريات). نقدر ننقل التحديث عليها الحين.\n— The new SAFF data service now has round ${o.last} results for ${name}.`); }
      if (!ok && st[id]) { delete st[id]; changed = true; }
    } catch (e) { log(`api ${id} check failed:`, e.message); }
  }
  if (changed) fs.writeFileSync(f, JSON.stringify(st, null, 1) + "\n");
}

main().then(apiCatchUp).catch((e) => { log("failed:", e.message); process.exitCode = 0; });
