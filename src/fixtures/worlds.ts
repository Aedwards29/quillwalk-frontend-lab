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
  { id: 'stranger', label: 'A stranger', detail: 'New to these events. Nobody knows your name yet.' },
  { id: 'acquaintance', label: 'An acquaintance', detail: 'You know some of the famous figures, but only a little.' },
  { id: 'insider', label: 'Close to the story', detail: 'Bound to the main characters by family, work or friendship.' },
];

export const WORLDS: Record<string, WorldIntro> = {
  dracula: {
    epigraph: 'Some journeys begin with a letter, and end somewhere no map admits.',
    intro: [
      'It is the last years of the nineteenth century. Trains thread across Europe, telegrams outrun rumour, and science is sure it has chased the old shadows from the world.',
      'Yet in the Carpathian mountains a count prepares to move to England, and in London, Whitby and Exeter, ordinary lives are about to bend around him.',
      'You may follow the famous road east, or never leave London at all. The world remembers its story; yours has not been written.',
    ],
    backgrounds: [
      { id: 'physician', label: 'Physician', detail: 'Trained at Edinburgh, newly practising in London. Curious, careful, overworked.' },
      { id: 'clerk', label: 'Solicitor’s clerk', detail: 'You copy deeds and carry letters, and notice who signs what.' },
      { id: 'journalist', label: 'Journalist', detail: 'A pen for the Pall Mall Gazette, always one rumour from a story.' },
      { id: 'traveller', label: 'Traveller', detail: 'You have crossed half of Europe and trust your instincts more than maps.' },
    ],
    locations: [
      { id: 'london', label: 'London', detail: 'Fog, gaslight and a city of five million strangers.' },
      { id: 'whitby', label: 'Whitby', detail: 'A Yorkshire harbour town of abbey ruins and sea-fret.' },
      { id: 'transylvania', label: 'Transylvania', detail: 'Mountain roads, wolves and a castle at the pass.' },
    ],
    relationships: RELATIONSHIPS,
    prologue: [
      'The letter arrives on a Tuesday, which is the first wrong thing about it, because nothing of consequence has ever arrived on a Tuesday.',
      'The paper is heavy and faintly cold, as if it had travelled a long way through winter. The hand is old-fashioned, every letter leaning forward as though in a hurry to be read.',
      'You turn it over twice before you open it. Somewhere outside, a dog begins to howl and, just as suddenly, stops.',
    ],
  },
};

const GENRE_DEFAULTS: Record<string, Omit<WorldIntro, 'relationships'>> = {
  gothic: {
    epigraph: 'Every house remembers what its owners would rather forget.',
    intro: ['The age of reason has lit its lamps, but the corners of the world are still dark.', 'Here the original tale unfolds around you. Whether you walk beside it or away from it is yours to decide.'],
    backgrounds: [
      { id: 'scholar', label: 'Scholar', detail: 'You trust books, until the books begin to disagree.' },
      { id: 'servant', label: 'Household servant', detail: 'You see everything, and are rarely seen.' },
      { id: 'traveller', label: 'Traveller', detail: 'Passing through, or so you believe.' },
    ],
    locations: [{ id: 'city', label: 'The city', detail: 'Crowded streets and sharp-eyed neighbours.' }, { id: 'estate', label: 'A remote estate', detail: 'Long corridors and longer silences.' }],
    prologue: ['The candle gutters, steadies and gutters again, as though something nearby has drawn a breath.'],
  },
  'science-fiction': {
    epigraph: 'The future arrives unevenly, and rarely where expected.',
    intro: ['A machine, a theory and a question that should not have an answer yet.', 'The original story is one path through this world. There are others.'],
    backgrounds: [
      { id: 'engineer', label: 'Engineer', detail: 'You believe anything can be built if you are patient.' },
      { id: 'reporter', label: 'Reporter', detail: 'You know the public wants wonders and fears them in equal measure.' },
      { id: 'sceptic', label: 'Sceptic', detail: 'You came to disprove it.' },
    ],
    locations: [{ id: 'study', label: 'A Richmond study', detail: 'Brass, glass and lamplight.' }, { id: 'future', label: 'A far future', detail: 'A world that has forgotten its own name.' }],
    prologue: ['The instrument on the table is still warm, and its quartz rods are humming a note just below hearing.'],
  },
  fantasy: {
    epigraph: 'Some doors are only small from one side.',
    intro: ['Nothing here quite obeys the rules of the waking world, and nobody seems surprised.', 'You may follow the familiar path, or wander off it.'],
    backgrounds: [
      { id: 'wanderer', label: 'Wanderer', detail: 'Curious, unafraid and easily distracted.' },
      { id: 'apprentice', label: 'Apprentice', detail: 'You know a little magic and a lot of rules.' },
      { id: 'local', label: 'Local', detail: 'You were born here and think it perfectly ordinary.' },
    ],
    locations: [{ id: 'edge', label: 'At the edge of the land', detail: 'Where the road first turns strange.' }, { id: 'heart', label: 'In its heart', detail: 'Among its strangest citizens.' }],
    prologue: ['The road behind you has quietly folded itself away, the way a letter is folded when it has said enough.'],
  },
  mystery: {
    epigraph: 'Every room tells the truth to someone who listens.',
    intro: ['Fog sits on the river and somewhere a clock is wrong by four minutes, which matters more than anyone suspects.', 'The famous cases happen around you. You may solve your own.'],
    backgrounds: [
      { id: 'constable', label: 'Constable', detail: 'Boots on the street and a notebook in your pocket.' },
      { id: 'client', label: 'Client', detail: 'Something has happened to you, and nobody believes it.' },
      { id: 'chemist', label: 'Chemist', detail: 'You know what a stain is made of at a glance.' },
    ],
    locations: [{ id: 'baker-street', label: 'Near Baker Street', detail: 'Hansom cabs and callers at odd hours.' }, { id: 'country', label: 'A country house', detail: 'Guests, grudges and a locked study.' }],
    prologue: ['The note under the door is unsigned, and the ink is not quite dry.'],
  },
  romance: {
    epigraph: 'A first impression is a story we tell before we know the ending.',
    intro: ['Assemblies, letters and long walks through the parish: a small world where everything is noticed.', 'The famous courtship proceeds. Yours may not resemble it at all.'],
    backgrounds: [
      { id: 'neighbour', label: 'New neighbour', detail: 'Recently arrived, much discussed.' },
      { id: 'cousin', label: 'Distant cousin', detail: 'Related to everyone, intimate with no one.' },
      { id: 'officer', label: 'Officer', detail: 'Stationed nearby, with time on your hands.' },
    ],
    locations: [{ id: 'village', label: 'The village', detail: 'Gossip travels faster than the post.' }, { id: 'town', label: 'Town for the season', detail: 'Balls, calls and careful conversations.' }],
    prologue: ['The invitation is for Thursday, and by Wednesday evening half the county has an opinion about it.'],
  },
  adventure: {
    epigraph: 'A map is only a promise that someone was here before you.',
    intro: ['Salt wind, creaking timbers and the rumour of a fortune buried far from home.', 'The famous voyage sets sail. You may be aboard, or chart your own course.'],
    backgrounds: [
      { id: 'sailor', label: 'Sailor', detail: 'You can read weather better than people.' },
      { id: 'innkeeper', label: 'Innkeeper’s child', detail: 'You have heard every sea story twice.' },
      { id: 'surgeon', label: 'Ship’s surgeon', detail: 'Steady hands, and a strong stomach.' },
    ],
    locations: [{ id: 'port', label: 'A coastal inn', detail: 'Strangers, storms and sea chests.' }, { id: 'at-sea', label: 'At sea', detail: 'Weeks from any shore.' }],
    prologue: ['The stranger at the corner table has not touched his drink, and has not taken his eyes off the door.'],
  },
};

export function worldFor(workId: string, genre: string): WorldIntro {
  return WORLDS[workId] ?? { ...(GENRE_DEFAULTS[genre] ?? GENRE_DEFAULTS.gothic!), relationships: RELATIONSHIPS };
}
