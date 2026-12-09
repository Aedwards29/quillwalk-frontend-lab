import type { ThemePack } from './types';
import { TIMELESS_NOOK_PACK } from './timeless-nook';

export const THEMES: Record<string, ThemePack> = { [TIMELESS_NOOK_PACK.id]: TIMELESS_NOOK_PACK };
export const DEFAULT_THEME = TIMELESS_NOOK_PACK;
export type { ThemePack, FrameKind } from './types';
