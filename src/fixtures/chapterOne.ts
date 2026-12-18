/**
 * Mock Chapter One script. Original prototype text. A tiny branching structure (four beats) that
 * stands in for the real narrative engine so the reader, choices, streaming and resume can be built.
 */
import type { Choice } from '../adapters/contracts';
import { msg, translate as tr, useLanguage } from '../i18n';

const low = (s: string) => s.toLocaleLowerCase(useLanguage.getState().locale);

export interface BeatContext { name: string; background: string; place: string; title: string; tone: 'dramatic' | 'casual' }
export interface Beat { paragraphs(c: BeatContext, chosen?: string): string[]; choices: Choice[] }

/** The reader's decision, echoed at the top of the next passage. `You decide:` is a marker the reader view strips, never shown. */
export const DECISION_MARKER = 'You decide: ';
const echo = (chosen?: string) => (chosen ? [`${DECISION_MARKER}${chosen.replace(/[.。۔]$/, '')}`] : []);

export const CHAPTER_ONE: Beat[] = [
  {
    paragraphs: (c) => [
      tr('{place}. The evening has the particular hush of a place waiting for news. {name}, {background} by trade, has been here long enough to notice when something changes.', { place: c.place, name: c.name, background: low(c.background) }),
      c.tone === 'dramatic'
        ? tr('And something has changed. A letter lies on the table where no letter was a moment ago, sealed in dark wax and addressed in a hand that slopes like rain on glass.')
        : tr('Then you spot it: a letter on the table that definitely wasn’t there a minute ago. Dark wax seal. Very neat, very old-fashioned handwriting.'),
      tr('Your name is on it. Beneath your name, in smaller letters, are the words: before the clock strikes.'),
    ],
    choices: [
      { id: 'open', text: msg('Break the seal and read the letter at once.'), tone: 'bold' },
      { id: 'ask', text: msg('Ask the room who left it.'), tone: 'careful' },
      { id: 'pocket', text: msg('Slip it into your coat and leave quietly.'), tone: 'wary' },
    ],
  },
  {
    paragraphs: (c, chosen) => [
      ...echo(chosen),
      tr('Nobody admits to anything, which is its own kind of answer. A clerk by the door looks too hard at his ledger; an old woman by the fire smiles as if she has been expecting you.'),
      tr('The letter, when you finally read it, is short. It asks {name} to come to a house you have walked past a hundred times and never once seen lit.', { name: c.name }),
      tr('Outside, the weather is turning. Somewhere a clock clears its throat.'),
    ],
    choices: [
      { id: 'house', text: msg('Go to the house tonight.'), tone: 'bold' },
      { id: 'woman', text: msg('Speak to the old woman by the fire first.'), tone: 'curious' },
      { id: 'wait', text: msg('Wait until morning and watch the house from a distance.'), tone: 'careful' },
    ],
  },
  {
    paragraphs: (c, chosen) => [
      ...echo(chosen),
      tr('The house is lit after all, in one high window only. The door opens before you knock.'),
      tr('Inside, the hall smells of candle smoke and old paper. On a side table lies a book bound like the one in your own nook, its title not yet written. Someone has been expecting a {background}.', { background: low(c.background) }),
    ],
    choices: [
      { id: 'book', text: msg('Open the untitled book.'), tone: 'bold' },
      { id: 'call', text: msg('Call out to whoever opened the door.'), tone: 'careful' },
      { id: 'upstairs', text: msg('Climb towards the lit window.'), tone: 'curious' },
    ],
  },
  {
    paragraphs: (c, chosen) => [
      ...echo(chosen),
      tr('Whatever waits in {title} has noticed you now. The pages ahead are blank, and they are yours.', { title: c.title }),
      tr('Here ends the first chapter of this prototype. In the full Quillwalk, the story would keep unfolding from every choice you make.'),
    ],
    choices: [],
  },
];
