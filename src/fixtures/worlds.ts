import { msg, translate } from '../i18n';
/**
 * Mock world material for the book introduction pages. All text is original prototype copy.
 * Options here are presentation only; the real narrative engine will define what it accepts.
 */
export interface Option { id: string; label: string; detail: string }
export interface WorldIntro {
  epigraph: string;
  intro: string[];
  backgrounds: Option[];
  locations: Option[];
  relationships: Option[];
  prologue: string[];
}

const RELATIONSHIPS: Option[] = [
  { id: 'stranger', label: msg('A stranger'), detail: msg('New to these events. Nobody knows your name yet.') },
  { id: 'acquaintance', label: msg('An acquaintance'), detail: msg('You know some of the famous figures, but only a little.') },
  { id: 'insider', label: msg('Close to the story'), detail: msg('Bound to the main characters by family, work or friendship.') },
];

export const WORLDS: Record<string, WorldIntro> = {
  dracula: {
    epigraph: msg('Some journeys begin with a letter, and end somewhere no map admits.'),
    intro: [
      msg('It is the last years of the nineteenth century. Trains thread across Europe, telegrams outrun rumour, and science is sure it has chased the old shadows from the world.'),
      msg('Yet in the Carpathian mountains a count prepares to move to England, and in London, Whitby and Exeter, ordinary lives are about to bend around him.'),
      msg('You may follow the famous road east, or never leave London at all. The world remembers its story; yours has not been written.'),
    ],
    backgrounds: [
      { id: 'physician', label: msg('Physician'), detail: msg('Trained at Edinburgh, newly practising in London. Curious, careful, overworked.') },
      { id: 'clerk', label: msg('Solicitor’s clerk'), detail: msg('You copy deeds and carry letters, and notice who signs what.') },
      { id: 'journalist', label: msg('Journalist'), detail: msg('A pen for the Pall Mall Gazette, always one rumour from a story.') },
      { id: 'traveller', label: msg('Traveller'), detail: msg('You have crossed half of Europe and trust your instincts more than maps.') },
    ],
    locations: [
      { id: 'london', label: msg('London'), detail: msg('Fog, gaslight and a city of five million strangers.') },
      { id: 'whitby', label: msg('Whitby'), detail: msg('A Yorkshire harbour town of abbey ruins and sea-fret.') },
      { id: 'transylvania', label: msg('Transylvania'), detail: msg('Mountain roads, wolves and a castle at the pass.') },
    ],
    relationships: RELATIONSHIPS,
    prologue: [
      msg('The letter arrives on a Tuesday, which is the first wrong thing about it, because nothing of consequence has ever arrived on a Tuesday.'),
      msg('The paper is heavy and faintly cold, as if it had travelled a long way through winter. The hand is old-fashioned, every letter leaning forward as though in a hurry to be read.'),
      msg('You turn it over twice before you open it. Somewhere outside, a dog begins to howl and, just as suddenly, stops.'),
    ],
  },
};

const GENRE_DEFAULTS: Record<string, Omit<WorldIntro, 'relationships'>> = {
  gothic: {
    epigraph: msg('Every house remembers what its owners would rather forget.'),
    intro: [msg('The age of reason has lit its lamps, but the corners of the world are still dark.'), msg('Here the original tale unfolds around you. Whether you walk beside it or away from it is yours to decide.')],
    backgrounds: [
      { id: 'scholar', label: msg('Scholar'), detail: msg('You trust books, until the books begin to disagree.') },
      { id: 'servant', label: msg('Household servant'), detail: msg('You see everything, and are rarely seen.') },
      { id: 'traveller', label: msg('Traveller'), detail: msg('Passing through, or so you believe.') },
    ],
    locations: [{ id: 'city', label: msg('The city'), detail: msg('Crowded streets and sharp-eyed neighbours.') }, { id: 'estate', label: msg('A remote estate'), detail: msg('Long corridors and longer silences.') }],
    prologue: [msg('The candle gutters, steadies and gutters again, as though something nearby has drawn a breath.')],
  },
  'science-fiction': {
    epigraph: msg('The future arrives unevenly, and rarely where expected.'),
    intro: [msg('A machine, a theory and a question that should not have an answer yet.'), msg('The original story is one path through this world. There are others.')],
    backgrounds: [
      { id: 'engineer', label: msg('Engineer'), detail: msg('You believe anything can be built if you are patient.') },
      { id: 'reporter', label: msg('Reporter'), detail: msg('You know the public wants wonders and fears them in equal measure.') },
      { id: 'sceptic', label: msg('Sceptic'), detail: msg('You came to disprove it.') },
    ],
    locations: [{ id: 'study', label: msg('A Richmond study'), detail: msg('Brass, glass and lamplight.') }, { id: 'future', label: msg('A far future'), detail: msg('A world that has forgotten its own name.') }],
    prologue: [msg('The instrument on the table is still warm, and its quartz rods are humming a note just below hearing.')],
  },
  fantasy: {
    epigraph: msg('Some doors are only small from one side.'),
    intro: [msg('Nothing here quite obeys the rules of the waking world, and nobody seems surprised.'), msg('You may follow the familiar path, or wander off it.')],
    backgrounds: [
      { id: 'wanderer', label: msg('Wanderer'), detail: msg('Curious, unafraid and easily distracted.') },
      { id: 'apprentice', label: msg('Apprentice'), detail: msg('You know a little magic and a lot of rules.') },
      { id: 'local', label: msg('Local'), detail: msg('You were born here and think it perfectly ordinary.') },
    ],
    locations: [{ id: 'edge', label: msg('At the edge of the land'), detail: msg('Where the road first turns strange.') }, { id: 'heart', label: msg('In its heart'), detail: msg('Among its strangest citizens.') }],
    prologue: [msg('The road behind you has quietly folded itself away, the way a letter is folded when it has said enough.')],
  },
  mystery: {
    epigraph: msg('Every room tells the truth to someone who listens.'),
    intro: [msg('Fog sits on the river and somewhere a clock is wrong by four minutes, which matters more than anyone suspects.'), msg('The famous cases happen around you. You may solve your own.')],
    backgrounds: [
      { id: 'constable', label: msg('Constable'), detail: msg('Boots on the street and a notebook in your pocket.') },
      { id: 'client', label: msg('Client'), detail: msg('Something has happened to you, and nobody believes it.') },
      { id: 'chemist', label: msg('Chemist'), detail: msg('You know what a stain is made of at a glance.') },
    ],
    locations: [{ id: 'baker-street', label: msg('Near Baker Street'), detail: msg('Hansom cabs and callers at odd hours.') }, { id: 'country', label: msg('A country house'), detail: msg('Guests, grudges and a locked study.') }],
    prologue: [msg('The note under the door is unsigned, and the ink is not quite dry.')],
  },
  romance: {
    epigraph: msg('A first impression is a story we tell before we know the ending.'),
    intro: [msg('Assemblies, letters and long walks through the parish: a small world where everything is noticed.'), msg('The famous courtship proceeds. Yours may not resemble it at all.')],
    backgrounds: [
      { id: 'neighbour', label: msg('New neighbour'), detail: msg('Recently arrived, much discussed.') },
      { id: 'cousin', label: msg('Distant cousin'), detail: msg('Related to everyone, intimate with no one.') },
      { id: 'officer', label: msg('Officer'), detail: msg('Stationed nearby, with time on your hands.') },
    ],
    locations: [{ id: 'village', label: msg('The village'), detail: msg('Gossip travels faster than the post.') }, { id: 'town', label: msg('Town for the season'), detail: msg('Balls, calls and careful conversations.') }],
    prologue: [msg('The invitation is for Thursday, and by Wednesday evening half the county has an opinion about it.')],
  },
  adventure: {
    epigraph: msg('A map is only a promise that someone was here before you.'),
    intro: [msg('Salt wind, creaking timbers and the rumour of a fortune buried far from home.'), msg('The famous voyage sets sail. You may be aboard, or chart your own course.')],
    backgrounds: [
      { id: 'sailor', label: msg('Sailor'), detail: msg('You can read weather better than people.') },
      { id: 'innkeeper', label: msg('Innkeeper’s child'), detail: msg('You have heard every sea story twice.') },
      { id: 'surgeon', label: msg('Ship’s surgeon'), detail: msg('Steady hands, and a strong stomach.') },
    ],
    locations: [{ id: 'port', label: msg('A coastal inn'), detail: msg('Strangers, storms and sea chests.') }, { id: 'at-sea', label: msg('At sea'), detail: msg('Weeks from any shore.') }],
    prologue: [msg('The stranger at the corner table has not touched his drink, and has not taken his eyes off the door.')],
  },
};

const localOption = (o: Option): Option => ({ ...o, label: translate(o.label), detail: translate(o.detail) });

/** The world's introduction in the reader's current language. Ids stay the same in every language. */
export function worldFor(workId: string, genre: string): WorldIntro {
  const w = WORLDS[workId] ?? { ...(GENRE_DEFAULTS[genre] ?? GENRE_DEFAULTS.gothic!), relationships: RELATIONSHIPS };
  return {
    epigraph: translate(w.epigraph),
    intro: w.intro.map((p) => translate(p)),
    backgrounds: w.backgrounds.map(localOption),
    locations: w.locations.map(localOption),
    relationships: w.relationships.map(localOption),
    prologue: w.prologue.map((p) => translate(p)),
  };
}
