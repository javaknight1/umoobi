# Umoobi

A US marketplace where independent filmmakers rent and sell their films.

## Run Umoobi on your computer

### First time only

1. Install [Node.js](https://nodejs.org) (the LTS version).
2. Install [Docker Desktop](https://www.docker.com/products/docker-desktop) and open it.
3. [Download Umoobi](https://github.com/javaknight1/umoobi/archive/refs/heads/main.zip) and unzip it.

### Every time

1. Open Docker Desktop and wait until it says it's running.
2. Open a terminal in the unzipped `umoobi-main` folder:
   - **Mac:** right-click the folder → **Services** → **New Terminal at Folder**
   - **Windows:** open the folder, right-click an empty spot → **Open in Terminal**
3. Type this and press Enter:

   ```
   npm run local
   ```

4. When it says **Umoobi is running**, open <http://localhost:3100>.

The first run can take 10 minutes or more. To stop, press **Ctrl+C**.

Everything is sample data: payments are fake, and emails show up in the terminal instead of being sent.

### Sign in

1. Go to <http://localhost:3100/sign-in> and enter one of these:

   | Email | Who they are |
   | --- | --- |
   | `maya@umoobi.test` | Filmmaker |
   | `jordan@umoobi.test` | Viewer |
   | `leilani@umoobi.test` | Actor |
   | `staff@umoobi.test` | Umoobi staff (also asks for a 2FA app) |

2. Open the pretend inbox at <http://127.0.0.1:55424> in the same browser and click the link in the email.

### If something goes wrong

Follow the steps shown in the terminal. If it shows one of these instead:

| Message | Fix |
| --- | --- |
| `command not found: npm` or `npm is not recognized` | Install [Node.js](https://nodejs.org), then open a new terminal. |
| `Missing script` or `Could not read package.json` | The terminal is in the wrong folder. Repeat step 2. |
| `running scripts is disabled` (Windows) | Type `npm.cmd run local` instead. |

## For developers

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server with full logs (run `pnpm install`, `pnpm supabase start` and `pnpm env:local` first) |
| `pnpm worker` | Background jobs (`npm run local` includes this) |
| `pnpm test` / `pnpm test:db` / `pnpm e2e` | Unit / database / end-to-end tests |
| `pnpm type-check` / `pnpm lint` | TypeScript and ESLint |
| `pnpm supabase db reset` | Reset the local database to sample data |
| `pnpm db:types` | Regenerate database types |

Every setting is in [.env.example](.env.example), deployment is in [docs/DEPLOY.md](docs/DEPLOY.md), and progress
is in [TODO.md](TODO.md). Specs are in Notion (Apps / All Apps / Umoobi). Without vendor keys, the app uses fake
payments, video, scans and email (D49).
