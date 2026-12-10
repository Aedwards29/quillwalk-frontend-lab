/**
 * Generates source art and video with fal (https://fal.ai) for the asset pipeline. Developer-only:
 * it runs on this machine, is never imported by `src/`, and never ships in the site. Owner approval
 * for fal as a paid service: 2026-12-10, see docs/decisions/0003-fal-asset-generation.md.
 *
 * Usage:
 *   npm run fal -- --prompt "an Edwardian reading lamp on plain grey" [--name lamp]
 *                   [--endpoint fal-ai/flux/dev] [--input '{"image_size":"square_hd"}']
 *                   [--file <input-field>=<local path> ...] [--yes]
 *
 * --file uploads a local file (a painting to animate, a still to edit) to fal's storage and puts
 * its URL in that input field. Repeat it for several fields, and give the same file twice for a
 * first and last frame. Field names come from the model's own schema:
 * https://fal.ai/models/<endpoint-id>/llms.txt
 *
 * Example, a looping clip from one painting (Veo 3.1 Lite: $0.05/s at 1080p without sound, about
 * $0.40 for 8 s; generate_audio defaults to true and costs more, so turn it off for silent loops):
 *   npm run fal -- --endpoint fal-ai/veo3.1/lite/first-last-frame-to-video --name fire-loop
 *     --prompt "the fire flickers gently, nothing else moves"
 *     --input '{"duration":"8s","resolution":"1080p","generate_audio":false}'
 *     --file first_frame_url=public/art/room/fire.webp --file last_frame_url=public/art/room/fire.webp
 * Frames may be at most 8 MB. fal doesn't say whether Veo takes WebP: if a job fails on format,
 * export a PNG first.
 *
 * Without --yes it only prints the request (a dry run), uploads nothing and costs nothing. With
 * --yes it uploads any --file inputs, submits one billable job to fal's queue, records the request
 * id in fal-jobs/history.json before waiting, then downloads every output file (images, video) to
 * fal-jobs/<timestamp>_<name>/ (not committed). Copy finished art into public/ with the usual
 * post-processing script and add its row to ASSET_PROVENANCE.md.
 *
 * To fetch a job whose wait failed, without paying again: --resume <request id> --endpoint <id>.
 *
 * FAL_KEY is read from .env.local (git-ignored). Never put it in a VITE_ variable or in src/.
 */
import { fal } from '@fal-ai/client';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, openAsBlob } from 'node:fs';
import { parseArgs } from 'node:util';
import path from 'node:path';

const { values } = parseArgs({
  options: {
    prompt: { type: 'string' },
    name: { type: 'string', default: 'asset' },
    endpoint: { type: 'string', default: 'fal-ai/flux/dev' },
    input: { type: 'string', default: '{}' },
    file: { type: 'string', multiple: true, default: [] },
    resume: { type: 'string' },
    yes: { type: 'boolean', default: false },
  },
});

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};
const EXT = Object.fromEntries(Object.entries(MIME).map(([e, m]) => [m, e]));
EXT['image/jpeg'] = '.jpg';

const input = JSON.parse(values.input);
if (values.prompt) input.prompt = values.prompt;
const files = values.file.map((spec) => {
  const eq = spec.indexOf('=');
  if (eq < 1) throw new Error(`--file must be <input-field>=<path>, got "${spec}"`);
  const field = spec.slice(0, eq);
  const filePath = spec.slice(eq + 1);
  if (!existsSync(filePath)) throw new Error(`No such file: ${filePath}`);
  const type = MIME[path.extname(filePath).toLowerCase()];
  if (!type) throw new Error(`Unknown file type for ${filePath}`);
  return { field, filePath, type };
});
const slug = values.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'asset';

if (!values.resume && !values.yes) {
  console.log(`Dry run. Would submit to ${values.endpoint}:`);
  console.log(JSON.stringify({ ...input, ...Object.fromEntries(files.map((f) => [f.field, `<upload ${f.filePath}>`])) }, null, 2));
  console.log('This is billable. Add --yes to submit.');
  process.exit(0);
}
if (!values.resume && !input.prompt && files.length === 0) {
  console.error('Nothing to send: give --prompt, --input or --file. See the top of scripts/fal-generate.mjs.');
  process.exit(1);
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

let job;
if (values.resume) {
  job = (await readHistory()).jobs.find((j) => j.request_id === values.resume)
    ?? { folder: `resumed_${values.resume}`, endpoint: values.endpoint, request_id: values.resume };
  console.log(`Resuming request ${job.request_id} on ${job.endpoint}.`);
} else {
  // Upload each distinct local file once (a first and last frame can share one upload).
  const uploaded = new Map();
  for (const f of files) {
    if (!uploaded.has(f.filePath)) {
      uploaded.set(f.filePath, await fal.storage.upload(await openAsBlob(f.filePath, { type: f.type })));
      console.log(`Uploaded ${f.filePath}`);
    }
    input[f.field] = uploaded.get(f.filePath);
  }
  const createdAt = new Date().toISOString();
  const folder = `${createdAt.replace(/[-:]/g, '').replace('T', '_').slice(0, 15)}_${slug}`;
  const { request_id: requestId } = await fal.queue.submit(values.endpoint, { input });
  job = {
    folder, endpoint: values.endpoint, input, request_id: requestId, created_at: createdAt, status: 'submitted',
    local_files: Object.fromEntries(files.map((f) => [f.field, f.filePath])),
  };
  await saveJob(job);
  console.log(`Submitted ${values.endpoint}, request ${requestId}. Waiting...`);
}

// The job is already billed once submitted: if waiting fails, use --resume, never resubmit.
await fal.queue.subscribeToStatus(job.endpoint, { requestId: job.request_id, logs: false });
const { data } = await fal.queue.result(job.endpoint, { requestId: job.request_id });

// Every output file in the result, wherever the model puts it (images[], video, audio, ...).
const media = [];
const collect = (value) => {
  if (Array.isArray(value)) value.forEach(collect);
  else if (value && typeof value === 'object') {
    if (typeof value.url === 'string' && value.url.startsWith('https:')) media.push(value);
    else Object.values(value).forEach(collect);
  }
};
collect(data);

const outDir = path.join(jobsDir, job.folder);
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'result.json'), JSON.stringify(data, null, 2) + '\n');
const saved = [];
for (const [i, item] of media.entries()) {
  const url = new URL(item.url);
  const ext = EXT[item.content_type] ?? (path.extname(url.pathname) || '.bin');
  const file = path.join(outDir, `${slug}-${i + 1}${ext}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download of output ${i + 1} failed: HTTP ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  saved.push(file);
}
await saveJob({ ...job, status: 'completed', seed: data.seed, files: saved, completed_at: new Date().toISOString() });
console.log(`Done. ${saved.length} file(s) in ${outDir}`);
