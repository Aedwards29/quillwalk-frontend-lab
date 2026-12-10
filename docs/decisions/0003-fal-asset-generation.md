# 0003: fal for developer-only asset generation

Date: 2026-12-10. Status: accepted.

## Context
Source art has come from Meshy jobs run by hand, with the raw outputs in `meshy-jobs/`. The owner asked for the project to be set up with fal's API as well, and approved it in chat on 2026-12-10 ("you can allow it for quillwalk-frontend-lab"). CLAUDE.md rules out real AI providers in the app and needs owner approval for new paid services.

## Decision
- fal is used only by `scripts/fal-generate.mjs`, run on a developer's machine with `npm run fal`. It is never imported by `src/`, and the site never calls fal.
- The official client, `@fal-ai/client`, is a dev dependency only.
- `FAL_KEY` lives in `.env.local`, which git ignores. It never gets a `VITE_` prefix, so Vite never exposes it to the bundle. The key is named "quillwalk-frontend-lab (agent)" at https://fal.ai/dashboard/keys, where it can be revoked.
- The default model is `fal-ai/flux/dev` (text-to-image, $0.025 per megapixel at the time of writing). `--endpoint` and `--input` take any other fal model and its own parameters.
- The script dry-runs unless given `--yes`. Submitted jobs go through fal's queue. The request id is written to `fal-jobs/history.json` before the script waits, so a failed wait is never resubmitted (a second submit is a second billed job).
- `--file <field>=<path>` uploads a local painting to fal's storage for models that take frames or images (for example `fal-ai/veo3.1/lite/first-last-frame-to-video`, with the same painting as first and last frame for a loop). Every output file in the result is downloaded, so video works as well as stills. `--resume <request id>` fetches a job whose wait failed without paying again. Uploads happen only with `--yes`.
- Outputs land in `fal-jobs/` (not committed). Art that ships is copied into `public/` by a post-processing script and gets a row in `ASSET_PROVENANCE.md`, as with Meshy.

## Consequences
- The site stays mock-only, with no new runtime dependency and no change to the bundle.
- Generations cost money, so each one is run only when the owner asks for it.
- If the site later needs live generation, that is a new decision: it would need a backend route, since the key cannot go to the browser.
