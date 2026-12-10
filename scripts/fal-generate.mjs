/**
 * Generates source art with fal (https://fal.ai) for the asset pipeline. Developer-only: it runs
 * on this machine, is never imported by `src/`, and never ships in the site. Owner approval for fal
 * as a paid service: 2026-12-10, see docs/decisions/0003-fal-asset-generation.md.
 *
 * Usage:
 *   npm run fal -- --prompt "an Edwardian reading lamp on plain grey" [--name lamp]
 *                   [--endpoint fal-ai/flux/dev] [--input '{"image_size":"square_hd"}'] [--yes]
 *
 * Without --yes it only prints the request (a dry run). With --yes it submits one billable job to
 * fal's queue, records the request id in fal-jobs/history.json before waiting, then downloads the
 * outputs to fal-jobs/<timestamp>_<name>/ (not committed). Copy finished art into public/ with the
 * usual post-processing script and add its row to ASSET_PROVENANCE.md.
 *
 * FAL_KEY is read from .env.local (git-ignored). Never put it in a VITE_ variable or in src/.
 */
import { fal } from '@fal-ai/client';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import path from 'node:path';

const { values } = parseArgs({
  options: {
    prompt: { type: 'string' },
    name: { type: 'string', default: 'asset' },
    endpoint: { type: 'string', default: 'fal-ai/flux/dev' },
    input: { type: 'string', default: '{}' },
    yes: { type: 'boolean', default: false },
  },
});

if (!values.prompt) {
  console.error('Missing --prompt. See the usage at the top of scripts/fal-generate.mjs.');
  process.exit(1);
}
const input = { ...JSON.parse(values.input), prompt: values.prompt };
const slug = values.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'asset';

if (!values.yes) {
  console.log(`Dry run. Would submit to ${values.endpoint}:`);
  console.log(JSON.stringify(input, null, 2));
  console.log('This is billable. Add --yes to submit.');
  process.exit(0);
}
if (!process.env.FAL_KEY) {
  console.error('FAL_KEY is not set. Put it in .env.local (see .env.example).');
  process.exit(1);
}
fal.config({ credentials: process.env.FAL_KEY });

const jobsDir = 'fal-jobs';
const historyFile = path.join(jobsDir, 'history.json');
await mkdir(jobsDir, { recursive: true });
const readHistory = async () => {
  try { return JSON.parse(await readFile(historyFile, 'utf8')); } catch { return { version: 1, jobs: [] }; }
};
const saveJob = async (job) => {
  const history = await readHistory();
  const i = history.jobs.findIndex((j) => j.request_id === job.request_id);
  if (i >= 0) history.jobs[i] = job; else history.jobs.push(job);
  await writeFile(historyFile, JSON.stringify(history, null, 2) + '\n');
};

const createdAt = new Date().toISOString();
const folder = `${createdAt.replace(/[-:]/g, '').replace('T', '_').slice(0, 15)}_${slug}`;
const { request_id: requestId } = await fal.queue.submit(values.endpoint, { input });
const job = { folder, endpoint: values.endpoint, input, request_id: requestId, created_at: createdAt, status: 'submitted' };
await saveJob(job);
console.log(`Submitted ${values.endpoint}, request ${requestId}. Waiting...`);

// The job is already billed once submitted: if waiting fails, fetch it later by request id,
// never resubmit.
await fal.queue.subscribeToStatus(values.endpoint, { requestId, logs: false });
const { data } = await fal.queue.result(values.endpoint, { requestId });

const outDir = path.join(jobsDir, folder);
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'result.json'), JSON.stringify(data, null, 2) + '\n');
const files = [];
for (const [i, image] of (data.images ?? []).entries()) {
  const url = new URL(image.url);
  if (url.protocol !== 'https:') throw new Error(`Refusing non-https output URL for image ${i}`);
  const ext = (image.content_type ?? 'image/jpeg').split('/')[1].replace('jpeg', 'jpg');
  const file = path.join(outDir, `${slug}-${i + 1}.${ext}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download of image ${i} failed: HTTP ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  files.push(file);
}
await saveJob({ ...job, status: 'completed', seed: data.seed, files, completed_at: new Date().toISOString() });
console.log(`Done. ${files.length} file(s) in ${outDir}`);
