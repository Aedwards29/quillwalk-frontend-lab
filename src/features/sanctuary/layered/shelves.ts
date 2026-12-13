/**
 * Book runs on the left bookcase, in pixels of the 1672 × 941 master (the photoreal master shares
 * the framing). Each run is a shelf stretch the painting fills with books; in the layered room the
 * painted books there are darkened out of the plate and real 3D books stand in their place.
 * Replace with the slots of the generated empty-room plate when it arrives.
 */
export type Run = readonly [x0: number, y0: number, x1: number, y1: number];
export const BOOK_RUNS: readonly Run[] = [
  [230, 2, 262, 62], [230, 96, 290, 150], [352, 96, 384, 150], [396, 104, 470, 160],
  [0, 108, 56, 204], [95, 140, 148, 204], [230, 192, 262, 264], [292, 200, 323, 264],
  [0, 255, 112, 344], [158, 262, 209, 344], [396, 268, 465, 356], [230, 285, 280, 364],
  [303, 288, 322, 364], [396, 382, 450, 444], [230, 385, 265, 460], [0, 378, 88, 470],
  [160, 385, 209, 470], [396, 456, 450, 506], [230, 485, 322, 572], [165, 505, 209, 590],
  [0, 505, 88, 606],
];
