import { TIMELESS_NOOK } from '../../features/sanctuary/rooms';
import type { ThemePack } from '../types';

export const TIMELESS_NOOK_PACK: ThemePack = {
  id: 'timeless-nook',
  name: 'The Timeless Reading Nook',
  genres: ['classics', 'gothic', 'fantasy', 'mystery'],
  room: TIMELESS_NOOK,
  frames: {
    bookshelf: 'bookcase', desk: 'desk', mantel: 'mantel', window: 'window',
    gramophone: 'gramophone', journal: 'journal', settings: 'plain',
  },
  assets: { plates: { shell: '/art/room/shell.webp', front: '/art/room/front.webp', ladder: '/art/room/ladder.webp' } },
  styles: () => import('./frames.css'),
};
