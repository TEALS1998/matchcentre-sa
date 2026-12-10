// First Division League Match Centre · Author and rights holder: Tareem Alsaggaf · © 2026
// مركز مباريات دوري الأولى · المؤلفة وصاحبة الحقوق: تريم إياد السقاف · © 2026
//
// One-off check of the new saff.com.sa data service: does it answer the public without logging in,
// and what do the league addresses return? Read-only GET requests, no password, no token.
const BASE = "https://saff.com.sa/api/v1";
const PATHS = ["/landing/launch-status", "/competitions/seasons", "/competitions?page=1&limit=100", "/championships/416", "/championships/415",
  "/championships/416/matches?page=1&limit=20", "/championships/415/matches?page=1&limit=20", "/championships/archive?page=1&limit=20", "/calendar"];
for (const p of PATHS) {
  try {
    const r = await fetch(BASE + p, { headers: { "accept": "application/json", "user-agent": "Mozilla/5.0 (First Division League match centre check)" }, signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    console.log(`\n=== ${p} → ${r.status} ${r.headers.get("content-type")} ${t.length} chars`);
    console.log(t.slice(0, 1500));
  } catch (e) { console.log(`\n=== ${p} → failed: ${e.message}`); }
}
