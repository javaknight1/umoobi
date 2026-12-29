// `npm run local`: sets up and runs Umoobi on this computer, for people who aren't developers.
// Uses only Node built-ins because it runs before dependencies are installed.
// Plain-English messages go to the terminal; all raw output goes to logs/local.log.
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import net from "node:net";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { supabaseBin, writeEnvLocal } from "./env-local.mjs";

const PORT = 3100;
const SITE = `http://localhost:${PORT}`;
const INBOX = "http://127.0.0.1:55424";
const LOG = "logs/local.log";
const windows = process.platform === "win32";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
mkdirSync("logs", { recursive: true });
const log = createWriteStream(LOG);
log.on("error", () => {}); // a late write while shutting down

const color = (code) => (text) => (process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = color(1), red = color(31), green = color(32), yellow = color(33);

// --- Problems and how to fix them ------------------------------------------------

/** A problem with a plain-English cause and the steps that fix it. */
class Problem extends Error {
  constructor(what, steps) {
    super(what);
    this.steps = steps;
  }
}

const RERUN = "Run this again: npm run local";
const SEND_LOG = `Still stuck? Send the file ${LOG} to the Umoobi team.`;

const dockerProblem = (installed) =>
  installed
    ? new Problem("Docker Desktop isn't running.", ["Open Docker Desktop.", "Wait until it says it's running.", RERUN])
    : new Problem("Docker Desktop isn't installed, or hasn't been opened yet.", [
        "Install it from https://www.docker.com/products/docker-desktop",
        "Open Docker Desktop and wait until it says it's running.",
        "Close this window, open a new one in the umoobi folder.",
        RERUN,
      ]);

/** Turns a failed command's output into a Problem; `what` is used when nothing specific matches. */
function explain(output, what, steps) {
  const known = [
    [/no space left|ENOSPC/i, "Your computer is out of disk space.", ["Free up at least 10 GB.", "Restart Docker Desktop.", RERUN]],
    [/port is already allocated|ports are not available|address already in use/i, "Another program is using a connection Umoobi's database needs.",
      ["Restart your computer.", "Open Docker Desktop and wait until it says it's running.", RERUN]],
    [/cannot connect to the docker daemon|docker daemon running/i, "Docker Desktop stopped running.", ["Open Docker Desktop.", "Wait until it says it's running.", RERUN]],
    [/EACCES|EPERM|permission denied/i, "Umoobi isn't allowed to change files in its own folder.",
      ["Move the umoobi folder to your Documents folder.", "Open a new terminal window in that folder.", RERUN]],
    [/ENOTFOUND|ECONNREFUSED|EAI_AGAIN|ETIMEDOUT|ECONNRESET|no such host|i\/o timeout|TLS handshake|network is unreachable|failed to pull|fetch failed/i,
      "A download failed.", ["Check your internet connection. If you use a VPN, turn it off.", RERUN]],
  ].find(([pattern]) => pattern.test(output));
  return known ? new Problem(known[1], known[2]) : new Problem(what, steps);
}

function showProblem(err) {
  const problem = err instanceof Problem ? err : new Problem("Something unexpected went wrong.", ["Restart Docker Desktop.", RERUN]);
  log.write(`\n${err.stack}\n`);
  console.error(`\n${red(`✖ ${problem.message}`)}\n\n  ${bold("How to fix it:")}`);
  problem.steps.forEach((step, i) => console.error(`  ${i + 1}. ${step}`));
  console.error(`\n  ${SEND_LOG}\n`);
}

// --- Running commands -------------------------------------------------------------

const children = new Set();
function start(command, args, options = {}) {
  log.write(`\n$ ${command} ${args.join(" ")}\n`);
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], ...options });
  children.add(child);
  child.on("close", () => children.delete(child));
  return child;
}

/** Runs a command to completion. `logStdout: false` keeps its keys out of the log people send us. */
function run(command, args, { logStdout = true, ...options } = {}) {
  return new Promise((resolve) => {
    const child = start(command, args, options);
    let output = "";
    const collect = (logIt) => (chunk) => {
      output += chunk;
      if (logIt) log.write(chunk);
    };
    child.stdout.on("data", collect(logStdout));
    child.stderr.on("data", collect(true));
    child.on("error", (err) => resolve({ ok: false, missing: err.code === "ENOENT", output: output + err.message }));
    child.on("close", (code) => resolve({ ok: code === 0, output }));
  });
}

/** Shows "label… 12s" while `work` runs, then a tick. */
async function step(label, work) {
  const tty = process.stdout.isTTY;
  const began = Date.now();
  const draw = () => process.stdout.write(`\r\x1b[K  … ${label} ${Math.round((Date.now() - began) / 1000)}s`);
  const timer = tty ? setInterval(draw, 1000) : undefined;
  if (tty) draw();
  else console.log(`  … ${label}`);
  let done = false;
  try {
    const result = await work();
    done = true;
    return result;
  } finally {
    clearInterval(timer);
    if (!stopping) process.stdout.write(`${tty ? "\r\x1b[K" : ""}  ${done ? green("✔") : red("✖")} ${label}\n`);
  }
}

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  console.log(`\n\n  Umoobi has stopped. To start it again: ${bold("npm run local")}\n`);
  for (const child of children) child.kill();
  setTimeout(() => process.exit(0), 1000);
}
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, stop);

// --- Steps --------------------------------------------------------------------------

function checkNode() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (major < 22 || (major === 22 && minor < 12)) {
    throw new Problem(`Your version of Node.js (${process.versions.node}) is too old.`, [
      "Install the LTS version from https://nodejs.org",
      "Close this window, open a new one in the umoobi folder.",
      RERUN,
    ]);
  }
}

const portInUse = () =>
  new Promise((resolve) => {
    const socket = net.connect({ host: "localhost", port: PORT });
    socket.on("connect", () => { socket.destroy(); resolve(true); });
    socket.on("error", () => resolve(false));
  });

/** True when Umoobi is already running here; throws when something else has its port. */
async function alreadyRunning() {
  if (!(await portInUse())) return false;
  const page = await fetch(SITE, { signal: AbortSignal.timeout(20_000) }).then((r) => r.text()).catch(() => "");
  if (page.includes("Umoobi")) return true;
  throw new Problem(`Another program is already using ${SITE}.`, [
    "Close any other terminal windows that are running an app.",
    "If that doesn't help, restart your computer.",
    RERUN,
  ]);
}

async function checkDocker() {
  const result = await run("docker", ["info"], { logStdout: false, timeout: 30_000 });
  if (!result.ok) throw dockerProblem(!result.missing);
}

async function install() {
  // CI=true stops pnpm from asking questions nobody can see.
  const result = await run("npx", ["--yes", "pnpm@10.31.0", "install", "--frozen-lockfile"], { shell: windows, env: { ...process.env, CI: "true", npm_config_loglevel: "error" } });
  if (!result.ok) {
    throw explain(result.output, "Umoobi's files couldn't be installed.", ["Delete the node_modules folder inside the umoobi folder.", RERUN]);
  }
}

async function startDatabase() {
  const skip = "studio,edge-runtime,logflare,vector,supavisor,imgproxy";
  const started = await run(supabaseBin, ["start", "-x", skip], { logStdout: false });
  if (!started.ok) throw explain(started.output, "Umoobi's database couldn't start.", ["Quit Docker Desktop and open it again.", RERUN]);
  // `supabase start` skips new migrations when the database already exists.
  const migrated = await run(supabaseBin, ["migration", "up", "--local"]);
  if (!migrated.ok) {
    throw explain(migrated.output, "Umoobi's database couldn't be updated.", [
      "Run this to reset it. It erases anything you added to your local copy: npx supabase db reset",
      RERUN,
    ]);
  }
  writeEnvLocal();
}

/** Starts the site and resolves once the home page loads. */
async function startSite() {
  const site = start(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(PORT)]);
  let output = "";
  let ready = false;
  let exited = false;
  site.on("error", () => { exited = true; });
  site.on("close", () => {
    exited = true;
    if (!ready || stopping) return;
    showProblem(new Problem("Umoobi stopped unexpectedly.", [RERUN]));
    for (const child of children) child.kill();
    process.exitCode = 1;
    log.end(() => process.exit());
  });
  for (const stream of [site.stdout, site.stderr]) {
    createInterface({ input: stream }).on("line", (line) => {
      log.write(`${line}\n`);
      if (ready) reportLine(line);
      else output += `${line}\n`;
    });
  }

  const deadline = Date.now() + 180_000;
  while (!exited && Date.now() < deadline) {
    const status = await fetch(SITE, { signal: AbortSignal.timeout(90_000) }).then((r) => r.status).catch(() => 0);
    if (status && status < 500) {
      ready = true;
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (stopping) return new Promise(() => {});
  throw explain(output, "The site couldn't start.", ["Delete the .next folder inside the umoobi folder, if there is one.", RERUN]);
}

/** Once running, shows only what matters: emails the app sends and pages that break. */
const reported = new Set();
let emailLinesLeft = 0;
function reportLine(line) {
  const email = line.match(/\[email\] to=(\S+) subject="(.*)"/);
  if (email) {
    console.log(`\n  Email to ${email[1]}: ${email[2]}`);
    emailLinesLeft = 40;
    return;
  }
  if (emailLinesLeft-- > 0) {
    if (/^\s*(GET|POST|PUT|PATCH|DELETE) \//.test(line)) emailLinesLeft = 0;
    for (const url of line.match(/https?:\/\/\S+/g) ?? []) console.log(`    ${url}`);
  }
  if (!/⨯|ECONNREFUSED/.test(line) || /ECONNRESET|aborted/i.test(line)) return;
  const lostDatabase = /ECONNREFUSED|fetch failed/.test(line);
  const key = lostDatabase ? "database" : line;
  if (reported.has(key)) return;
  reported.add(key);
  if (lostDatabase) {
    console.log(`\n${red("✖ Umoobi can't reach its database.")}\n  Press Ctrl+C, check Docker Desktop is open, then run: npm run local`);
  } else {
    console.log(`\n${yellow("! A page had an error:")} ${line.replace(/.*⨯\s*/, "").slice(0, 200)}\n  Refresh the page. ${SEND_LOG}`);
  }
}

/** Runs background work (email, film checks), which Vercel Cron does in production. */
function startWorker() {
  const worker = start(process.execPath, ["scripts/worker.mjs"]);
  worker.stdout.on("data", (chunk) => log.write(chunk));
  worker.stderr.on("data", (chunk) => log.write(chunk));
}

function showReady(headline) {
  console.log(`
${green(bold(`✔ ${headline}`))}

  Open this in your browser:   ${bold(SITE)}

  To sign in:
    1. Go to ${SITE}/sign-in and enter maya@umoobi.test (filmmaker) or jordan@umoobi.test (viewer)
    2. In the same browser, open ${INBOX} and click the link in the email
`);
}

// --- Main -----------------------------------------------------------------------------

try {
  console.log(bold("\nStarting Umoobi. The first time can take 10 minutes or more."));
  checkNode();
  if (await alreadyRunning()) {
    showReady("Umoobi is already running.");
    process.exit(0);
  }
  console.log();
  await step("Checking Docker", checkDocker);
  await step("Installing Umoobi's files", install);
  await step("Starting the database", startDatabase);
  await step("Starting the site", startSite);
  startWorker();
  showReady("Umoobi is running.");
  console.log(`  Keep this window open. To stop Umoobi, press ${bold("Ctrl+C")}.\n`);
} catch (err) {
  if (!stopping) {
    showProblem(err);
    for (const child of children) child.kill();
    log.end(() => process.exit(1));
  }
}
