import * as THREE from 'three';
import { SHELF } from './layout';

/**
 * Where the shelf stands in the room: flush in the left wall's bookcase opening (the wall is X = -1; the
 * bookcase runs from z = -1.3 to -4.4 and from the cabinet top, y = -0.30, up to the crown). The illustration
 * is mapped onto that opening, a little wider than tall, so it keeps its own proportions to within a few percent.
 */
export const WALL = { x: -0.96, zc: -2.855, yc: 0.365, sx: 3.1 / (SHELF.w / 100), sy: 1.23 / (SHELF.h / 100) } as const;
/** A point on the illustration (its px) in the room. */
export const toWorld = (x: number, y: number) => new THREE.Vector3(WALL.x, WALL.yc + (SHELF.h / 2 - y) / 100 * WALL.sy, WALL.zc - (x - SHELF.w / 2) / 100 * WALL.sx);
/** Written each frame by the camera rig: the front-on view's vertical reach, for sizing a book held up to look at. */
export const shelfView = { stageTanH: 0.5, dist: 1.1 };
