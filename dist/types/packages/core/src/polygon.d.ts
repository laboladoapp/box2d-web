import type * as L1 from "../../../gen/l1.js";
export interface PolygonDecomposeOptions {
    maxVertices?: number;
    weldEpsilon?: number;
    collinearEpsilon?: number;
}
/** Checks that a closed ring is simple (no self-intersections, hairpin folds, or multi-winding stars). */
export declare function isSimplePolygon(ring: readonly L1.Vec2[]): boolean;
/** Welds near-duplicate neighbors, normalizes winding to CCW, and iteratively strips single collinear vertices. */
export declare function cleanPolygonRing(points: readonly L1.Vec2[], weldEpsilon?: number, collinearEpsilon?: number): L1.Vec2[];
export declare function isConvexPolygon(ccwRing: readonly L1.Vec2[], eps?: number): boolean;
/** Balanced fan partition of a convex polygon into convex pieces of at most `maxVertices` (default 8). */
export declare function decomposeConvexPolygon(points: readonly L1.Vec2[], maxVertices?: number): L1.Vec2[][];
/** Decomposes any simple (convex or concave) polygon into convex polygons with `3..maxVertices` vertices (default 8). */
export declare function decomposePolygon(points: readonly L1.Vec2[], options?: PolygonDecomposeOptions): L1.Vec2[][];
