import type * as L1 from "../../../gen/l1.js";
export interface ShapeMass {
    mass: number;
    center: {
        x: number;
        y: number;
    };
    /** Rotational inertia about `center`. */
    inertia: number;
}
/** Counter-clockwise convex hull, dropping collinear points. */
export declare function convexHull(points: readonly L1.Vec2[]): L1.Vec2[];
/** `vertices` must be convex and counter-clockwise. Matches Box2D b2ComputePolygonMass (sqrt2 = 1.412). */
export declare function polygonMass(vertices: readonly L1.Vec2[], density: number, radius?: number): ShapeMass;
export declare function circleMass(center: L1.Vec2, radius: number, density: number): ShapeMass;
export declare function capsuleMass(p1: L1.Vec2, p2: L1.Vec2, radius: number, density: number): ShapeMass;
export declare function geometryMass(g: L1.Geometry, density: number): ShapeMass;
export declare function combineMass(parts: readonly ShapeMass[]): ShapeMass;
