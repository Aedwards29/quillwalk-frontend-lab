import { msg } from '../i18n';
/**
 * Sample journal entries shown until real playthroughs and achievements are recorded by the
 * backend. Clearly marked as examples in the journal. Mock data only.
 */
export interface PastPlaythrough { workId: string; title: string; as: string; ending: string; finished: string }
export interface Milestone { title: string; detail: string; when: string; workTitle: string }

export const SAMPLE_PLAYTHROUGHS: PastPlaythrough[] = [
  { workId: 'treasure-island', title: msg('Treasure Island'), as: msg('Mara Quill, ship’s cook'), ending: msg('The map stayed buried'), finished: msg('Example') },
  { workId: 'sherlock', title: msg('The Adventures of Sherlock Holmes'), as: msg('Inspector Hale'), ending: msg('The red-headed league unmasked'), finished: msg('Example') },
];

export const SAMPLE_MILESTONES: Milestone[] = [
  { title: msg('First steps into a world'), detail: msg('Began your first living novel.'), when: msg('Example'), workTitle: msg('Dracula') },
  { title: msg('Kept your word'), detail: msg('Returned the stolen letter instead of reading it.'), when: msg('Example'), workTitle: msg('Pride and Prejudice') },
  { title: msg('Weathered the storm'), detail: msg('Brought the Hispaniola through the gale with no one lost.'), when: msg('Example'), workTitle: msg('Treasure Island') },
];
