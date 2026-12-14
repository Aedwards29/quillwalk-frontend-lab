/**
 * Mock Chapter One script. Original prototype text. A tiny branching structure (four beats) that
 * stands in for the real narrative engine so the reader, choices, streaming and resume can be built.
 */
import type { Choice } from '../adapters/contracts';

export interface BeatContext { name: string; background: string; place: string; title: string; tone: 'dramatic' | 'casual' }
export interface Beat { paragraphs(c: BeatContext, chosen?: string): string[]; choices: Choice[] }

const echo = (chosen?: string) => (chosen ? [`You decide: ${chosen.replace(/\.$/, '')}.`] : []);

export const CHAPTER_ONE: Beat[] = [
  {
    paragraphs: (c) => [
      `${c.place}. The evening has the particular hush of a place waiting for news. ${c.name}, ${c.background.toLowerCase()} by trade, has been here long enough to notice when something changes.`,
      c.tone === 'dramatic'
        ? 'And something has changed. A letter lies on the table where no letter was a moment ago, sealed in dark wax and addressed in a hand that slopes like rain on glass.'
        : 'Then you spot it: a letter on the table that definitely wasn’t there a minute ago. Dark wax seal. Very neat, very old-fashioned handwriting.',
      'Your name is on it. Beneath your name, in smaller letters, are the words: before the clock strikes.',
    ],
    choices: [
      { id: 'open', text: 'Break the seal and read the letter at once.', tone: 'bold' },
      { id: 'ask', text: 'Ask the room who left it.', tone: 'careful' },
      { id: 'pocket', text: 'Slip it into your coat and leave quietly.', tone: 'wary' },
    ],
  },
  {
    paragraphs: (c, chosen) => {
      const lower = (chosen ?? '').toLowerCase();
      const reaction = lower.includes('break') || lower.includes('seal') || lower.includes('read')
        ? 'The dark wax parts cleanly beneath your thumb. Inside, the paper smells faintly of cedar smoke and rain, the ink still sharp as fresh-cut slate.'
        : lower.includes('pocket') || lower.includes('coat') || lower.includes('leave')
          ? 'You slip the sealed envelope into your coat and step out beneath the gaslight. Only around the corner, where the lane falls quiet, do you break the wax.'
          : lower.includes('ask') || lower.includes('room')
            ? 'Nobody admits to anything, which is its own kind of answer. A clerk by the door looks too hard at his ledger; an old woman by the fire smiles as if she has been expecting you.'
            : 'The room barely stirs, yet you feel the weight of quiet attention from the hearth as you turn the dark-sealed letter over in your hands.';
      return [
        ...echo(chosen),
        reaction,
        `The letter is short. It asks ${c.name} to come to a house you have walked past a hundred times and never once seen lit.`,
        'Outside, the weather is turning. Somewhere a clock clears its throat.',
      ];
    },
    choices: [
      { id: 'house', text: 'Go to the house tonight.', tone: 'bold' },
      { id: 'woman', text: 'Speak to the old woman by the fire first.', tone: 'curious' },
      { id: 'wait', text: 'Wait until morning and watch the house from a distance.', tone: 'careful' },
    ],
  },
  {
    paragraphs: (c, chosen) => [
      ...echo(chosen),
      'The house is lit after all, in one high window only. The door opens before you knock.',
      `Inside, the hall smells of candle smoke and old paper. On a side table lies a book bound like the one in your own nook, its title not yet written. Someone has been expecting a ${c.background.toLowerCase()}.`,
    ],
    choices: [
      { id: 'book', text: 'Open the untitled book.', tone: 'bold' },
      { id: 'call', text: 'Call out to whoever opened the door.', tone: 'careful' },
      { id: 'upstairs', text: 'Climb towards the lit window.', tone: 'curious' },
    ],
  },
  {
    paragraphs: (c, chosen) => [
      ...echo(chosen),
      `Whatever waits in ${c.title} has noticed you now. The pages ahead are blank, and they are yours.`,
      'Here ends the first chapter of this prototype. In the full Quillwalk, the story would keep unfolding from every choice you make.',
    ],
    choices: [],
  },
];
