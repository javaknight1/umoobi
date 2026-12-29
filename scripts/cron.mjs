// Production cron runner (replaces Vercel Cron, vercel.json): runs in its own container from the app image.
// Calls /api/cron/worker every CRON_WORKER_INTERVAL_S seconds (default 60) and /api/cron/nightly once a day
// at CRON_NIGHTLY_UTC (default 09:15, as in vercel.json). Reads everything from the environment.
const base = process.env.CRON_TARGET_URL || "http://app:3100";
const secret = process.env.CRON_SECRET;
const intervalMs = Number(process.env.CRON_WORKER_INTERVAL_S || 60) * 1000;
const [nightlyH, nightlyM] = (process.env.CRON_NIGHTLY_UTC || "09:15").split(":").map(Number);

if (!secret) {
  console.error("cron: CRON_SECRET is not set");
  process.exit(1);
}

const headers = { authorization: `Bearer ${secret}` };

async function call(path) {
  try {
    const res = await fetch(`${base}${path}`, { headers, signal: AbortSignal.timeout(120_000) });
    const body = await res.text();
    if (!res.ok) console.error(new Date().toISOString(), path, res.status, body.slice(0, 200));
    else if (path !== "/api/cron/worker" || !body.includes('"ran":0')) console.log(new Date().toISOString(), path, body);
  } catch (e) {
    console.error(new Date().toISOString(), path, e.message);
  }
}

let worker = Promise.resolve();
setInterval(() => {
  // Never overlap runs: the worker drains for up to ~45 s.
  worker = worker.then(() => call("/api/cron/worker"));
}, intervalMs);

let lastNightly = "";
setInterval(() => {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  if (now.getUTCHours() === nightlyH && now.getUTCMinutes() === nightlyM && lastNightly !== day) {
    lastNightly = day;
    call("/api/cron/nightly");
  }
}, 20_000);

console.log(`cron: worker every ${intervalMs / 1000}s, nightly at ${process.env.CRON_NIGHTLY_UTC || "09:15"} UTC -> ${base}`);
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => process.exit(0));
