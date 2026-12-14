import type { GenreId, WorkSummary } from '../adapters/contracts';
import { WORKS } from './catalogue';

export type SpineStyle = 'bands' | 'gilded' | 'inlay' | 'classic' | 'botanical' | 'celestial';

export interface StoreEdition extends WorkSummary {
  /** Numbered series label (e.g. "No. 01" or "Orig. 01"). */
  editionNo: string;
  /** Collector binding subtitle. */
  binding: string;
  /** Full-bleed painterly cover artwork path (no text baked into art). */
  coverArt: string;
  /** Rich spine accent colour for inlaid title label. */
  spineLabelBg: string;
  /** Visual bookbinding ornament style for 3D & Otium recessed shelves. */
  spineStyle: SpineStyle;
  /** Price in GBP (0 = complimentary public-domain classic). */
  priceGbp: number;
  /** True for the 5 starter editions already resting on a new reader's shelf. */
  starterOwned?: boolean;
  /** True for Quillwalk Originals sold exclusively in the Bookshop Store. */
  isOriginal?: boolean;
  /** Featured badge text (e.g. "Bestseller", "New Release", "Staff Pick"). */
  badge?: string;
  /** Approximate interactive chapter length. */
  chapters: number;
  /** Approximate reading time label. */
  readTime: string;
  /** Short atmospheric quote from Chapter One shown in the Store preview modal. */
  excerpt: string;
  /** Subtle thickness factor for realistic varied spines on the 3D & Otium shelves. */
  thickness: number;
  /** Subtle height factor for organic shelf silhouette. */
  heightFactor: number;
}

const ORIG_RIGHTS = 'Original prototype edition authored exclusively for Quillwalk Frontend Lab (demo store; no real payment).';

const CLASSIC_ENRICHMENT: Record<
  string,
  Pick<StoreEdition, 'editionNo' | 'binding' | 'coverArt' | 'spineLabelBg' | 'spineStyle' | 'priceGbp' | 'starterOwned' | 'badge' | 'chapters' | 'readTime' | 'excerpt' | 'thickness' | 'heightFactor'>
> = {
  dracula: {
    editionNo: 'No. 01',
    binding: 'Oxblood Buckram · Gilt Edges',
    coverArt: '/art/variations/portals/castle.webp',
    spineLabelBg: '#1A0B0F',
    spineStyle: 'bands',
    priceGbp: 0,
    starterOwned: true,
    badge: 'Starter Classic',
    chapters: 12,
    readTime: '3h 40m',
    excerpt: '“The letter arrives on a Tuesday—heavy, faintly cold, and sealed in dark wax bearing a crest no London herald recognises.”',
    thickness: 1.15,
    heightFactor: 1.04,
  },
  'time-machine': {
    editionNo: 'No. 03',
    binding: 'Prussian Linen · Brass Foil',
    coverArt: '/art/variations/portals/galaxy.webp',
    spineLabelBg: '#102033',
    spineStyle: 'celestial',
    priceGbp: 0,
    starterOwned: true,
    badge: 'Starter Classic',
    chapters: 9,
    readTime: '2h 15m',
    excerpt: '“The quartz rods on the table are still warm, humming a pitch just below hearing as Richmond fades into twilight.”',
    thickness: 0.92,
    heightFactor: 0.96,
  },
  wonderland: {
    editionNo: 'No. 04',
    binding: 'Forest Velvet · Gold Filigree',
    coverArt: '/art/variations/portals/library.webp',
    spineLabelBg: '#1D2F26',
    spineStyle: 'gilded',
    priceGbp: 0,
    starterOwned: true,
    badge: 'Starter Classic',
    chapters: 10,
    readTime: '2h 30m',
    excerpt: '“A golden key rests upon a three-legged glass table, and every door along the hall remembers a different afternoon.”',
    thickness: 1.0,
    heightFactor: 1.0,
  },
  sherlock: {
    editionNo: 'No. 06',
    binding: 'Plum Calfskin · Raised Hubs',
    coverArt: '/art/variations/diorama-window.webp',
    spineLabelBg: '#27172E',
    spineStyle: 'inlay',
    priceGbp: 0,
    starterOwned: true,
    badge: 'Starter Classic',
    chapters: 12,
    readTime: '3h 20m',
    excerpt: '“Yellow Baker Street fog presses against the panes as a hurried knock echoes up the stair—and Mrs Hudson brings a single calling card.”',
    thickness: 1.12,
    heightFactor: 1.02,
  },
  'treasure-island': {
    editionNo: 'No. 08',
    binding: 'Russet Sailcloth · Compass Stamp',
    coverArt: '/art/variations/portals/sea.webp',
    spineLabelBg: '#3D2212',
    spineStyle: 'classic',
    priceGbp: 0,
    starterOwned: true,
    badge: 'Starter Classic',
    chapters: 11,
    readTime: '3h 05m',
    excerpt: '“Salt clings to the oilskin packet beneath the brass lock—a latitude marked in red ink and three crosses in the hills.”',
    thickness: 1.06,
    heightFactor: 0.98,
  },
  frankenstein: {
    editionNo: 'No. 02',
    binding: 'Burgundy Cloth · Silver Tooling',
    coverArt: '/art/window/snowpeak-night.webp',
    spineLabelBg: '#2A1015',
    spineStyle: 'bands',
    priceGbp: 3.99,
    badge: 'Collector Classic',
    chapters: 11,
    readTime: '3h 10m',
    excerpt: '“Rain drums against the Ingolstadt skylight; on the oak workbench, a copper coil begins to glow pale violet.”',
    thickness: 1.08,
    heightFactor: 1.03,
  },
  oz: {
    editionNo: 'No. 05',
    binding: 'Emerald Silk · Gilt Spine',
    coverArt: '/art/variations/portals/garden.webp',
    spineLabelBg: '#123322',
    spineStyle: 'botanical',
    priceGbp: 3.99,
    badge: 'Collector Classic',
    chapters: 10,
    readTime: '2h 40m',
    excerpt: '“Where the cyclone sets the porch down, wild poppies gleam beside a road of sunlit yellow brick winding into emerald mist.”',
    thickness: 0.96,
    heightFactor: 0.97,
  },
  'pride-prejudice': {
    editionNo: 'No. 07',
    binding: 'Rose Damask · Ivory Label',
    coverArt: '/art/window/countryside-sunset.webp',
    spineLabelBg: '#5B1F30',
    spineStyle: 'botanical',
    priceGbp: 3.99,
    badge: 'Collector Classic',
    chapters: 14,
    readTime: '4h 10m',
    excerpt: '“Candlelight spills across the Meryton assembly rooms as word spreads that Netherfield Park is let at last.”',
    thickness: 1.18,
    heightFactor: 1.05,
  },
};

const ORIGINALS: StoreEdition[] = [
  {
    id: 'clockmaker-of-prague',
    editionNo: 'Orig. 01',
    title: 'The Clockmaker of Prague',
    author: 'Clara Vance',
    year: 2026,
    genre: 'fantasy',
    blurb: 'In winter 1609, an apprentice horologist discovers the Orloj astronomical clock counts down to an hour that does not belong on any calendar.',
    cover: { cloth: '#15253E', foil: '#DFB459', ink: '#F4E8D0', pattern: 'geometric' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Midnight Cloth · Gold Foil Orloj',
    coverArt: '/art/variations/covers/clockmaker-prague.webp',
    spineLabelBg: '#0C1829',
    spineStyle: 'celestial',
    priceGbp: 7.99,
    isOriginal: true,
    badge: 'Flagship Release',
    chapters: 14,
    readTime: '4h 30m',
    excerpt: '“Every midnight the bronze apostles turn—except on the thirteenth chime, when a hidden brass door opens beneath the zodiac dial.”',
    thickness: 1.2,
    heightFactor: 1.07,
  },
  {
    id: 'saltmarsh-inheritance',
    editionNo: 'Orig. 02',
    title: 'The Saltmarsh Inheritance',
    author: 'Eleanor Ashworth',
    year: 2026,
    genre: 'gothic',
    blurb: 'Summoned to inventory a drowned Norfolk manor before the spring tide claims it, you uncover seven locked rooms and a portrait whose eyes shift with the moon.',
    cover: { cloth: '#25393D', foil: '#D7B26A', ink: '#EFE6D5', pattern: 'arches' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Slate Buckram · Antique Brass',
    coverArt: '/art/window/harbour-sunset.webp',
    spineLabelBg: '#162528',
    spineStyle: 'bands',
    priceGbp: 6.99,
    isOriginal: true,
    badge: 'Bestseller',
    chapters: 12,
    readTime: '3h 50m',
    excerpt: '“At low water the causeway gleams like wet pewter, and the candle in the east gable burns though the house has stood empty twelve winters.”',
    thickness: 1.1,
    heightFactor: 1.02,
  },
  {
    id: 'glass-conservatory',
    editionNo: 'Orig. 03',
    title: 'Letters from the Glass Conservatory',
    author: 'Julian Mercer',
    year: 2026,
    genre: 'romance',
    blurb: 'Two rival botanists correspond through pressed specimens hidden inside Kew’s winter palm house—until an uncatalogued orchid rewrites both their futures.',
    cover: { cloth: '#224433', foil: '#E2C07A', ink: '#F5EBD8', pattern: 'floral' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Botanical Linen · Cream Paper Label',
    coverArt: '/art/window/valley-afternoon.webp',
    spineLabelBg: '#152E22',
    spineStyle: 'botanical',
    priceGbp: 5.99,
    isOriginal: true,
    badge: 'Staff Pick',
    chapters: 10,
    readTime: '3h 00m',
    excerpt: '“Beneath the iron dome the air smells of cedar, rain, and crushed bergamot—and tucked inside the ledger is a note written in violet ink.”',
    thickness: 0.98,
    heightFactor: 0.99,
  },
  {
    id: 'vespera-lanterns',
    editionNo: 'Orig. 04',
    title: 'Vespera: City of Brass Lanterns',
    author: 'Soren Lindqvist',
    year: 2026,
    genre: 'fantasy',
    blurb: 'In a canal metropolis where memories are distilled into lantern oil, a night-ferryman offers you passage to the sunken district nobody admits exists.',
    cover: { cloth: '#6D331B', foil: '#F0C76B', ink: '#F7EBD5', pattern: 'knotwork' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Terracotta Silk · Gilded Bridges',
    coverArt: '/art/window/siege-night.webp',
    spineLabelBg: '#421C0D',
    spineStyle: 'gilded',
    priceGbp: 7.99,
    isOriginal: true,
    badge: 'New Release',
    chapters: 15,
    readTime: '4h 45m',
    excerpt: '“A thousand amber lanterns float upon the indigo canals, each one humming softly with the voice of whoever sold its light.”',
    thickness: 1.24,
    heightFactor: 1.06,
  },
  {
    id: 'cairngorm-express',
    editionNo: 'Orig. 05',
    title: 'Murder on the Cairngorm Express',
    author: 'Alistair Finch',
    year: 2026,
    genre: 'mystery',
    blurb: 'Snowed in atop a Highland stone viaduct, seven sleeping-car passengers hold seven alibis—and the dining car silver hides a cipher meant only for you.',
    cover: { cloth: '#4F1B26', foil: '#DEC07C', ink: '#F4E8D0', pattern: 'stamp' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Claret Half-Leather · Brass Rule',
    coverArt: '/art/window/snowpeak-afternoon.webp',
    spineLabelBg: '#2E0E15',
    spineStyle: 'inlay',
    priceGbp: 6.49,
    isOriginal: true,
    badge: 'Bestseller',
    chapters: 11,
    readTime: '3h 25m',
    excerpt: '“The steam whistle dies into white silence; outside Compartment Four, a single brass cufflink rests on the crimson runner.”',
    thickness: 1.04,
    heightFactor: 1.01,
  },
  {
    id: 'cartographers-ghost',
    editionNo: 'Orig. 06',
    title: 'The Cartographer’s Ghost',
    author: 'Naomi Sterling',
    year: 2026,
    genre: 'adventure',
    blurb: 'A brass astrolabe purchased at a Bristol dockside auction charts an uncharted archipelago that only appears in fog—and a rival schooner is already weighing anchor.',
    cover: { cloth: '#1B3A4B', foil: '#E2BA65', ink: '#F2E7D3', pattern: 'cartouche' },
    rightsNote: ORIG_RIGHTS,
    binding: 'Admiralty Navy · Gold Compass',
    coverArt: '/art/window/dragon-sunset.webp',
    spineLabelBg: '#0E2430',
    spineStyle: 'classic',
    priceGbp: 8.49,
    isOriginal: true,
    badge: 'Collector Edition',
    chapters: 13,
    readTime: '4h 15m',
    excerpt: '“Hold the vellum map over a candle flame and a second coastline emerges in copper ink—along with a warning in the margin.”',
    thickness: 1.14,
    heightFactor: 1.04,
  },
];

export const STORE_EDITIONS: StoreEdition[] = [
  ...WORKS.map((w) => {
    const meta = CLASSIC_ENRICHMENT[w.id]!;
    return { ...w, ...meta };
  }),
  ...ORIGINALS,
];

export const STARTER_OWNED_IDS: string[] = STORE_EDITIONS.filter((e) => e.starterOwned).map((e) => e.id);

export function getStoreEdition(id: string): StoreEdition | undefined {
  return STORE_EDITIONS.find((e) => e.id === id);
}

export function formatPrice(gbp: number): string {
  return gbp <= 0 ? 'Included' : `£${gbp.toFixed(2)}`;
}

export const STORE_FILTERS: { id: 'all' | 'originals' | 'classics' | GenreId; label: string }[] = [
  { id: 'all', label: 'All Editions' },
  { id: 'originals', label: 'Quillwalk Originals' },
  { id: 'classics', label: 'Living Classics' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'gothic', label: 'Gothic & Horror' },
  { id: 'mystery', label: 'Mystery' },
  { id: 'science-fiction', label: 'Science Fiction' },
  { id: 'romance', label: 'Romance' },
  { id: 'adventure', label: 'Adventure' },
];
