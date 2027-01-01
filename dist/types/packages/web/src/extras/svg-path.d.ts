import type * as L1 from "../../../../gen/l1.js";
import type { BodyImpl } from "../../../core/src/body.js";
import type { ColliderImpl } from "../../../core/src/collider.js";
export interface SvgPathOptions {
    /** Target spacing in SVG units when subdividing curves and arcs. Defaults to 8. */
    sampleLength?: number;
    /** Minimum segments per cubic/quadratic curve or arc. Defaults to 4. */
    minCurveSegments?: number;
    /** Maximum segments per cubic/quadratic curve or arc. Defaults to 64. */
    maxCurveSegments?: number;
    /** Scale factor from SVG units to world meters (e.g. 0.01 = 100 px per meter). Defaults to 1. */
    scale?: number;
    /** Flip Y axis so SVG Y-down maps to Box2D Y-up. Defaults to true. */
    flipY?: boolean;
    /** Shift vertices so their bounding-box center sits at (0, 0). Defaults to true. */
    center?: boolean;
    /** Merge consecutive points closer than this distance (in world units). Defaults to 1e-4. */
    weldEpsilon?: number;
}
export interface AddSvgPathColliderOptions extends SvgPathOptions, L1.PolygonColliderDef {
}
/**
 * Parses an SVG `<path d="...">` string into one or more polygon vertex contours.
 * Supports M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, A/a, and Z/z.
 */
export declare function svgPathToContours(pathData: string, options?: SvgPathOptions): L1.Vec2[][];
/**
 * Parses an SVG `<path d="...">` string into a single polygon vertex list (the first contour).
 * For multi-contour paths, use `svgPathToContours`.
 */
export declare function svgPathToVertices(pathData: string, options?: SvgPathOptions): L1.Vec2[];
/**
 * Parses an SVG `<path d="...">` string (including concave shapes and multiple contours)
 * and decomposes each contour into convex polygon colliders attached to `body`.
 */
export declare function addSvgPathColliders(body: BodyImpl, pathData: string, options?: AddSvgPathColliderOptions): ColliderImpl[];
