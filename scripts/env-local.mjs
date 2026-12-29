// Writes .env.local from the running local Supabase stack. Keeps any other values already set.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const supabaseBin = `node_modules/supabase/bin/supabase${process.platform === "win32" ? ".exe" : ""}`;

export function writeEnvLocal() {
  const { stdout } = spawnSync(supabaseBin, ["status", "-o", "env"], { encoding: "utf8" });
  const status = Object.fromEntries([...(stdout ?? "").matchAll(/^([A-Z_]+)="?(.*?)"?\r?$/gm)].map((m) => [m[1], m[2]]));
  if (!status.API_URL || !status.ANON_KEY || !status.SERVICE_ROLE_KEY) {
    throw new Error("Supabase isn't running. Start it with: pnpm supabase start");
  }

  if (!existsSync(".env.local")) copyFileSync(".env.example", ".env.local");
  let env = readFileSync(".env.local", "utf8");
  const set = (key, value) => {
    const line = new RegExp(`^${key}=.*$`, "m");
    env = line.test(env) ? env.replace(line, () => `${key}=${value}`) : `${env.replace(/\n?$/, "\n")}${key}=${value}\n`;
  };
  set("NEXT_PUBLIC_SUPABASE_URL", status.API_URL);
  set("NEXT_PUBLIC_SUPABASE_ANON_KEY", status.ANON_KEY);
  set("SUPABASE_SERVICE_ROLE_KEY", status.SERVICE_ROLE_KEY);
  if (!/^CRON_SECRET=./m.test(env)) set("CRON_SECRET", randomBytes(24).toString("hex"));
  writeFileSync(".env.local", env);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    writeEnvLocal();
    console.log("Wrote .env.local");
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
