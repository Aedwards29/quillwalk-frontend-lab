import type { Adapters } from './contracts';
import { createMockAdapters } from './mock';

/**
 * Adapter selection. Only 'mock' exists. Connecting to the real Quillwalk backend
 * requires separate owner approval (Milestone 6) and must never happen silently.
 */
const mode = import.meta.env.VITE_ADAPTERS ?? 'mock';
if (mode !== 'mock') {
  throw new Error(`Unsupported adapter mode "${mode}". Only mock adapters are approved.`);
}

export const adapters: Adapters = createMockAdapters();
