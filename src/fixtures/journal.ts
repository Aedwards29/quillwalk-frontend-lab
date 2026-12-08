/**
 * Sample journal entries shown until real playthroughs and achievements are recorded by the
 * backend. Clearly marked as examples in the journal. Mock data only.
 */
export interface PastPlaythrough { workId: string; title: string; as: string; ending: string; finished: string }
export interface Milestone { title: string; detail: string; when: string; workTitle: string }

export const SAMPLE_PLAYTHROUGHS: PastPlaythrough[] = [
  { workId: 'treasure-island', title: 'Treasure Island', as: 'Mara Quill, ship’s cook', ending: 'The map stayed buried', finished: 'Example' },
  { workId: 'sherlock', title: 'The Adventures of Sherlock Holmes', as: 'Inspector Hale', ending: 'The red-headed league unmasked', finished: 'Example' },
];

export const SAMPLE_MILESTONES: Milestone[] = [
  { title: 'First steps into a world', detail: 'Began your first living novel.', when: 'Example', workTitle: 'Dracula' },
  { title: 'Kept your word', detail: 'Returned the stolen letter instead of reading it.', when: 'Example', workTitle: 'Pride and Prejudice' },
  { title: 'Weathered the storm', detail: 'Brought the Hispaniola through the gale with no one lost.', when: 'Example', workTitle: 'Treasure Island' },
];
