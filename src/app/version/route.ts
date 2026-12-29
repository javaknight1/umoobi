import pkg from "../../../package.json";

/**
 * Which release is live: package.json version + the commit it was built from (GIT_SHA build arg).
 * The deploy workflow's smoke test checks it. Outside the proxy and open in every launch stage.
 */
export function GET() {
  return Response.json({ version: pkg.version, git_sha: process.env.GIT_SHA ?? "dev" });
}
