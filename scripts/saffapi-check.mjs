// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// Hand-run dry check: run the discipline reader against SAFF's new service in a copy, print what it would save.
import fs from "node:fs";
import { execSync } from "node:child_process";
for (const lg of ["fdl", "spl"]) {
  const f = lg === "spl" ? "site/discipline-data-spl.js" : "site/discipline-data.js";
  const before = fs.readFileSync(f, "utf8");
  console.log(`\n##### ${lg}`);
  console.log(execSync(`node scripts/discipline.mjs`, { env: { ...process.env, LEAGUE: lg }, encoding: "utf8" }));
  const w = {}; new Function("window", fs.readFileSync(f, "utf8"))(w);
  const D = w.DISCIPLINE; console.log("source", D.source, "decisions", D.decisions.length);
  for (const d of D.decisions.slice(0, 12)) console.log(`${d.no} ${d.date} ${d.kind || ""} ${d.club} · ${d.person} · ban ${d.ban} fine ${d.fine} · ${d.match.home} v ${d.match.away} ${d.match.date} · ${(d.reason || "").slice(0, 70)}`);
  fs.writeFileSync(f, before);
}
