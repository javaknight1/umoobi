# Deploying Umoobi

Working domain: **https://umoobi.sharkfins.xyz** (D65) until the final name is chosen (D12).

## Where it runs

**Alpha (now):** frodo, the home Pi 5, for the founders and a few first users. Not production: when we move from
alpha to beta, everything moves to the cloud (see "Moving to the cloud"). Everything is in Docker, so nothing here is
tied to frodo.

| Piece | Alpha on frodo | Public URL |
|---|---|---|
| App + cron | `deploy/compose.yml` (project `umoobi`), 127.0.0.1:3100 | https://umoobi.sharkfins.xyz |
| Supabase (Postgres, Auth, REST, Storage) | `deploy/supabase/compose.yml` (project `umoobi-supabase`), 127.0.0.1:54321 | https://umoobi-api.sharkfins.xyz |
| Data | `/srv/umoobi` — a 20 GB ext4 volume (`/var/lib/umoobi.img`, loop-mounted from fstab) | — |
| Backups | nightly 10:30 UTC to `/mnt/media/backups/umoobi`, 14 days kept | — |

Both URLs go through frodo's Cloudflare Tunnel (`immich-tunnel`). That tunnel is **managed in the Cloudflare
dashboard** (Zero Trust → Networks → Tunnels → immich-tunnel → Public hostnames); the local
`/etc/cloudflared/config.yml` ingress is ignored. Video uses the dev provider (Mux's demo stream) and the AI scan uses
the dev scanner (everything clean): `ALLOW_DEV_PROVIDERS=true` is set for the alpha only. Payments use Stripe test mode.

Storage sizing: posters ≤ 5 MB, subtitles ≤ 2 MB, no video stored (Mux holds video), so the alpha needs well under
1 GB of files plus a few hundred MB of database. 20 GB leaves lots of room. Storing video ourselves would change that.

## How it ships

Pushing a `vX.Y.Z` tag runs `.github/workflows/deploy.yml`. It always builds the image and publishes the GitHub Release; the deploy step runs only when repo variable `DEPLOY_ENABLED=true`.
How to cut a release, versions and rollback: `RELEASING.md`.
1. **build**: `Dockerfile` (Next.js standalone) for linux/amd64 + linux/arm64 → `ghcr.io/javaknight1/umoobi` tagged
   `vX.Y.Z`, `<env>-<sha7>` and `<env>`. `NEXT_PUBLIC_*` are baked in at build time, so each environment has its own image.
2. **deploy** (SSH to `DEPLOY_HOST`, over Tailscale for frodo):
   - Supabase stack (when `SELF_HOSTED_SUPABASE=true`): copy `deploy/supabase/`, write its `.env`, `compose up --wait`.
   - Migrations: `supabase db push`, through an SSH tunnel to the host's Postgres (127.0.0.1:5432), or straight to
     `SUPABASE_DB_URL` when Supabase is in the cloud.
   - App: write `compose.yml` + `.env`, `docker compose pull && up -d --wait`, smoke test (`/version` must serve the commit).
   Two containers from the app image: `app` and `cron` (`scripts/cron.mjs`, replaces Vercel Cron; `vercel.json` is unused).
3. **release**: GitHub Release notes from the commit subjects (`scripts/gh-release.sh`).

**Portability**: the workflow names no host. Everything host-specific lives in the GitHub Environment `alpha`
(name set by repo variable `DEPLOY_ENVIRONMENT`, default `alpha`). Another Docker host: change `DEPLOY_HOST`,
`DEPLOY_USER`, the SSH key and known_hosts; drop the Tailscale secrets if the host is public. A container platform
(Fly, Cloud Run, Render…): keep `build`, replace the app part of `deploy` with the platform's deploy action.

| GitHub Environment `alpha` | kind | value |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | variable | `https://umoobi.sharkfins.xyz` |
| `NEXT_PUBLIC_SUPABASE_URL` | variable | `https://umoobi-api.sharkfins.xyz` (also Supabase's public URL) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | variable | `ANON_KEY` from the Supabase env note (public by design) |
| `NEXT_PUBLIC_LAUNCH_STAGE` | variable | `beta` for the alpha (invite-only filmmakers, D69) |
| `DEPLOY_HOST`, `DEPLOY_USER` | variable | `frodo.tail54babc.ts.net`, `rob` |
| `DEPLOY_PATH`, `DEPLOY_PORT` | variable | optional; default `~/umoobi`, `3100` |
| `SELF_HOSTED_SUPABASE` | variable | `true` on frodo |
| `UMOOBI_DATA_DIR`, `BACKUP_DIR` | variable | `/srv/umoobi`, `/mnt/media/backups/umoobi` |
| `APP_ENV_FILE` | secret | the app's runtime `.env` (`.env.example` minus `NEXT_PUBLIC_*`; `SUPABASE_SERVICE_ROLE_KEY` = the note's `SERVICE_ROLE_KEY`; `ALLOW_DEV_PROVIDERS=true`) |
| `SUPABASE_ENV_FILE` | secret | output of `deploy/supabase/gen-secrets.sh` + `SMTP_PASS` (Resend API key) + `SMTP_ADMIN_EMAIL` |
| `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` | secret | deploy key (public half in frodo's `~/.ssh/authorized_keys`) and `ssh-keyscan` of the host |
| `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET` | secret | Tailscale OAuth client (tag `tag:ci`) so the runner can reach frodo |
| `SUPABASE_DB_URL` | secret | only once Supabase is in the cloud |

Both env files live in Bitwarden as secure notes (`Umoobi alpha app env`, `Umoobi alpha Supabase env`, Dev & Cloud)
and go to GitHub with e.g. `bwx get notes "Umoobi alpha app env" | gh secret set APP_ENV_FILE --env alpha`.

## One-time setup

1. **frodo** (done 2026-12-28): 20 GB volume at `/srv/umoobi`, backup folder, DNS CNAMEs for both hostnames.
   Still to do: add the deploy key to `~/.ssh/authorized_keys`, and add both public hostnames to the tunnel in the
   Cloudflare dashboard (`umoobi` → `http://localhost:3100`, `umoobi-api` → `http://localhost:54321`).
2. **Secrets**: generate the Supabase note with `sh deploy/supabase/gen-secrets.sh` piped into Bitwarden, then the app note.
3. **Tailscale**: OAuth client with the `tag:ci` tag, and an ACL that lets `tag:ci` reach frodo on port 22.
4. **GitHub**: create the `alpha` Environment with the values above, then set repo variable `DEPLOY_ENABLED=true`.
5. **Email**: verify the sending domain in Resend (auth emails go through Resend SMTP); set `EMAIL_FROM`.

Seeing the data: there's no Studio. Use `ssh -L 5432:127.0.0.1:5432 frodo` and any Postgres client
(user `postgres`, password from the Supabase note).

## Moving to the cloud (alpha → beta)

1. Create the Supabase project (Pro: both free slots are in use) and push the schema: `supabase link`, `supabase db push`.
   Auth settings: site URL, redirect `<site>/auth/callback`, custom SMTP = Resend, TOTP MFA on.
2. Copy the data: with an SSH tunnel to frodo's Postgres,
   `supabase db dump --db-url <frodo> --data-only -f data.sql` (add `--schema auth,storage,public`), then load it
   with `psql <cloud db url> -f data.sql`. Users and password hashes come across; the cloud project has its own JWT
   secret, so everyone signs in once more.
3. Copy files: `rclone sync` from frodo's Storage S3 endpoint (`https://umoobi-api.sharkfins.xyz/storage/v1/s3`,
   keys `S3_PROTOCOL_ACCESS_KEY_*`) to the cloud project's S3 endpoint, bucket by bucket (`posters`, `subtitles`).
4. In GitHub: `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` → cloud values, `SUPABASE_DB_URL` set,
   `SELF_HOSTED_SUPABASE=false`, `SUPABASE_SERVICE_ROLE_KEY` in `APP_ENV_FILE` → cloud value; redeploy.
5. Move the app off frodo the same way (another host or a platform), remove `ALLOW_DEV_PROVIDERS`, then stop the
   frodo stacks (`docker compose down` in `~/umoobi` and `~/umoobi/supabase`) and keep the last backup.

## Backups and restore

The `backup` container writes `db-<time>.dump` (pg_dump custom format) and `storage-<time>.tgz` nightly.
Restore onto a fresh stack: `pg_restore -h 127.0.0.1 -U supabase_admin -d postgres --clean --if-exists db-….dump`
and untar the storage archive into `/srv/umoobi/storage`.

## Launch stages

`NEXT_PUBLIC_LAUNCH_STAGE=waitlist` (D68) serves only the landing page, waitlist, confirmation email, Vimeo guide,
legal and copyright pages, sign-in and the staff waitlist view; every marketplace route redirects to `/`.
`beta` (D69): the full site, but only filmmakers invited from the staff waitlist view (/staff/waitlist,
"Invite to beta") can apply, matched by email. Switch to `full` after Gate 2. Production builds refuse the dev
providers unless `ALLOW_DEV_PROVIDERS=true`: fine on the alpha, never in the cloud production environment.

## After each deploy

- Check `/api/cron/worker` returns 401 without the secret (the pipeline's smoke test does).
- Update the blog (`src/pages/apps.astro`, `INFRA.md`) and run `/fleet-sync` when hosting or costs change.
