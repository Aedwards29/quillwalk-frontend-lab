import type { Genre, WorkSummary } from '../adapters/contracts';
import { msg } from '../i18n';

/** Mock catalogue. Blurbs are original text written for this prototype. */
export const GENRES: Genre[] = [
  { id: 'gothic', label: msg('Gothic & Horror'), blurb: msg('Candlelit dread, old houses and older secrets.') },
  { id: 'science-fiction', label: msg('Science Fiction'), blurb: msg('Machines, futures and the edges of the possible.') },
  { id: 'fantasy', label: msg('Fantasy'), blurb: msg('Lands that bend the rules of the waking world.') },
  { id: 'mystery', label: msg('Mystery'), blurb: msg('Fog, footprints and a question that will not rest.') },
  { id: 'romance', label: msg('Romance'), blurb: msg('Manners, misjudgements and matters of the heart.') },
  { id: 'adventure', label: msg('Adventure'), blurb: msg('Maps, ships and a horizon worth chasing.') },
];

const PD_NOTE = 'Original text believed public domain in the UK, EU and US; verify the specific edition before using full text.';

export const WORKS: WorkSummary[] = [
  { id: 'dracula', title: msg('Dracula'), author: msg('Bram Stoker'), year: 1897, genre: 'gothic',
    blurb: msg('From a solicitor\'s journey into the Carpathians to the fog of London, a darkness travels west.'),
    cover: { cloth: '#1c1418', foil: '#b9b9c4', ink: '#e8e2d6', pattern: 'arches' }, rightsNote: PD_NOTE },
  { id: 'frankenstein', title: msg('Frankenstein'), author: msg('Mary Shelley'), year: 1818, genre: 'gothic',
    blurb: msg('A young scientist reaches past the limits of life, and must live with what answers.'),
    cover: { cloth: '#3a1f24', foil: '#c7b07a', ink: '#efe4cf', pattern: 'arches' }, rightsNote: PD_NOTE },
  { id: 'time-machine', title: msg('The Time Machine'), author: msg('H. G. Wells'), year: 1895, genre: 'science-fiction',
    blurb: msg('A Victorian inventor travels to the far future and finds humanity divided.'),
    cover: { cloth: '#26323a', foil: '#a9b6bd', ink: '#e6eaec', pattern: 'geometric' }, rightsNote: PD_NOTE },
  { id: 'wonderland', title: msg('Alice\'s Adventures in Wonderland'), author: msg('Lewis Carroll'), year: 1865, genre: 'fantasy',
    blurb: msg('A rabbit hole, a bottle marked DRINK ME, and a world that refuses to make sense.'),
    cover: { cloth: '#2f3f5c', foil: '#d4a84b', ink: '#f4e8d0', pattern: 'knotwork' },
    rightsNote: PD_NOTE + ' Use only original illustrations, never later illustrated editions.' },
  { id: 'oz', title: msg('The Wonderful Wizard of Oz'), author: msg('L. Frank Baum'), year: 1900, genre: 'fantasy',
    blurb: msg('A cyclone, a yellow brick road and companions in search of what they already have.'),
    cover: { cloth: '#2d5a27', foil: '#d4a84b', ink: '#f4e8d0', pattern: 'knotwork' }, rightsNote: PD_NOTE },
  { id: 'sherlock', title: msg('The Adventures of Sherlock Holmes'), author: msg('Arthur Conan Doyle'), year: 1892, genre: 'mystery',
    blurb: msg('Twelve cases from Baker Street, where the smallest detail is never small.'),
    cover: { cloth: '#243a2e', foil: '#b8954f', ink: '#ece2cc', pattern: 'stamp' }, rightsNote: PD_NOTE },
  { id: 'pride-prejudice', title: msg('Pride and Prejudice'), author: msg('Jane Austen'), year: 1813, genre: 'romance',
    blurb: msg('Five sisters, one fortune hunted by many, and a first impression that proves stubborn.'),
    cover: { cloth: '#efe6d6', foil: '#b76e79', ink: '#3b2a2e', pattern: 'floral' }, rightsNote: PD_NOTE },
  { id: 'treasure-island', title: msg('Treasure Island'), author: msg('Robert Louis Stevenson'), year: 1883, genre: 'adventure',
    blurb: msg('An inn boy, a sea chest and a map that sets a ship of uncertain loyalties sailing.'),
    cover: { cloth: '#6b4a2b', foil: '#d9b25a', ink: '#f2e6cd', pattern: 'cartouche' }, rightsNote: PD_NOTE },
];
