# Releasing Umoobi

Same plan as our other apps (Roamflag, ServicePro). Commits pile up on `main` and CI runs on each push, but
**nothing deploys**. To ship, **bump the version and push a `v*` tag**: that builds the image, deploys it
(the alpha on frodo today, docs/DEPLOY.md) and publishes the GitHub Release.

```bash
scripts/bump-version.sh              # or --set 0.1.1 / --dry-run
git commit -am "release: v0.1.1" && git push origin main
git tag v0.1.1 && git push origin v0.1.1   # ⚠ this deploys
```

## What owns what

- **Version = `package.json` `"version"`.** The tag must match it, or the deploy stops before anything runs.
  Live version: `GET /version` → `{"version":"0.1.1","git_sha":"…"}`.
- **One commit, one image, three tags** in `ghcr.io/javaknight1/umoobi`: `v0.1.1`, `alpha-<sha7>` and `alpha`
  (always what's live). `v0.1.1` and `alpha-<sha7>` are the same image built from the same commit.
- **Changelog = GitHub Releases.** `scripts/gh-release.sh` builds the notes from commit subjects since the previous
  tag, minus `chore`/`docs`/`ci`/`build`/`test`/`style`/`release` commits. Good prefixed commit messages are the changelog.

## Guards (in .github/workflows/deploy.yml)

The tag must match `package.json`, the commit must be on `main`, and CI must have passed on that commit (the
workflow waits up to 30 minutes for it). Releases never run in parallel and are never cancelled midway.

## Versioning (SemVer, pre-1.0)

| Bump | For | Example |
|---|---|---|
| PATCH `0.1.x` | fixes only | `0.1.0 → 0.1.1` |
| MINOR `0.x.0` | new features (breaking OK pre-1.0) | `0.1.1 → 0.2.0` |
| MAJOR `1.0.0` | public launch, a deliberate call (`--set 1.0.0`) | — |

`scripts/bump-version.sh` picks the bump from Conventional-Commit subjects (`feat:` → minor, `fix:` → patch).

## Rollback

Actions → Deploy → Run workflow, `image_tag` = an earlier `v0.1.0` (or `alpha-<sha7>`). It redeploys that image
and moves `alpha` to it, with no build and no release notes. Migrations only go forward: a rollback runs the
current `main` migrations, so a release that changes the schema must stay compatible with the previous code.
