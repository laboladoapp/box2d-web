import type * as L1 from "../../../../gen/l1.js";
import type { BodyImpl } from "../../../core/src/body.js";
import type { JointImpl } from "../../../core/src/joint.js";
import type { WorldImpl } from "../../../core/src/world.js";
export type CompositeColliderOptions = Omit<L1.ColliderDef, "geometry">;
export interface WallsOptions {
    /** Wall thickness in meters. Defaults to 1. */
    thickness?: number;
    /** Omit the top ceiling wall when true. Defaults to false. */
    openTop?: boolean;
    /** Extra collider material/filter options applied to each wall. */
    collider?: CompositeColliderOptions;
}
export interface WallsResult {
    floor: BodyImpl;
    left: BodyImpl;
    right: BodyImpl;
    ceiling: BodyImpl | null;
    bodies: BodyImpl[];
}
export interface StackOptions {
    /** World position of the bottom-left item center. Defaults to { x: 0, y: 0 }. */
    position?: L1.Vec2;
    /** Number of columns. */
    columns: number;
    /** Number of rows. */
    rows: number;
    /** Horizontal center-to-center spacing (or auto from item width + columnGap). */
    columnGap?: number;
    /** Vertical center-to-center spacing (or auto from item height + rowGap). */
    rowGap?: number;
    /** Default box width when `createBody` is omitted. Defaults to 0.8. */
    itemWidth?: number;
    /** Default box height when `createBody` is omitted. Defaults to 0.8. */
    itemHeight?: number;
    /** Shape kind when `createBody` is omitted. Defaults to 'box'. */
    shape?: "box" | "circle";
    /** Collider options when `createBody` is omitted. */
    collider?: CompositeColliderOptions;
    /** Custom factory per grid cell `(col, row, position) => BodyImpl`. */
    createBody?: (col: number, row: number, position: L1.Vec2) => BodyImpl;
}
export interface PyramidOptions {
    /** World position of the bottom row center. Defaults to { x: 0, y: 0 }. */
    position?: L1.Vec2;
    /** Number of rows (bottom row has `rows` items, top row has 1). */
    rows: number;
    /** Width of each block in meters. Defaults to 0.8. */
    itemWidth?: number;
    /** Height of each block in meters. Defaults to 0.8. */
    itemHeight?: number;
    /** Horizontal gap between blocks in the same row. Defaults to 0.05. */
    gap?: number;
    /** Vertical gap between rows. Defaults to 0. */
    rowGap?: number;
    /** Collider options applied to each block. */
    collider?: CompositeColliderOptions;
}
export interface ChainOptions {
    /** Anchor position of the first link. */
    start: L1.Vec2;
    /** Number of links in the chain. */
    count: number;
    /** Length of each link in meters. Defaults to 0.8. */
    linkLength?: number;
    /** Thickness of each link in meters. Defaults to 0.2. */
    linkThickness?: number;
    /** Direction vector along which links are initially laid out. Defaults to { x: 1, y: 0 }. */
    direction?: L1.Vec2;
    /** Pin the start endpoint to a static anchor body. Defaults to true. */
    pinStart?: boolean;
    /** Pin the end endpoint to a static anchor body. Defaults to false. */
    pinEnd?: boolean;
    /** Allow neighboring links to collide. Defaults to false. */
    collideConnected?: boolean;
    /** Collider options applied to each link. */
    collider?: CompositeColliderOptions;
}
export interface ChainResult {
    bodies: BodyImpl[];
    joints: JointImpl[];
    anchors: BodyImpl[];
}
export interface BridgeOptions {
    /** Left endpoint of the bridge in world meters. */
    start: L1.Vec2;
    /** Right endpoint of the bridge in world meters. */
    end: L1.Vec2;
    /** Number of planks. Defaults to 10. */
    segments?: number;
    /** Plank thickness in meters. Defaults to 0.25. */
    plankHeight?: number;
    /** Overlap between adjacent planks for joint pins. Defaults to 0.05. */
    overlap?: number;
    /** Collider options applied to each plank. */
    collider?: CompositeColliderOptions;
}
export interface CarOptions {
    /** Initial world position of the chassis center. Defaults to { x: 0, y: 2 }. */
    position?: L1.Vec2;
    /** Chassis width in meters. Defaults to 3.0. */
    chassisWidth?: number;
    /** Chassis height in meters. Defaults to 0.7. */
    chassisHeight?: number;
    /** Wheel radius in meters. Defaults to 0.45. */
    wheelRadius?: number;
    /** Distance between left and right wheel centers. Defaults to 2.0. */
    wheelBase?: number;
    /** Vertical offset from chassis center to wheel axle (negative = below). Defaults to -0.45. */
    axleOffsetY?: number;
    /** Suspension spring frequency in Hz. Defaults to 5. */
    suspensionHertz?: number;
    /** Suspension damping ratio. Defaults to 0.7. */
    suspensionDampingRatio?: number;
    /** Suspension travel limit `[min, max]` in meters. Defaults to `[-0.25, 0.25]`. */
    suspensionLimit?: [number, number];
    /** Initial rear-wheel motor speed in rad/s (negative drives right in Box2D Y-up). Defaults to 0. */
    motorSpeed?: number;
    /** Max motor torque in N·m. Defaults to 20. */
    maxMotorTorque?: number;
    /** Chassis density. Defaults to 1. */
    chassisDensity?: number;
    /** Wheel density. Defaults to 1. */
    wheelDensity?: number;
    /** Wheel friction. Defaults to 0.9. */
    wheelFriction?: number;
}
export interface CarResult {
    chassis: BodyImpl;
    rearWheel: BodyImpl;
    frontWheel: BodyImpl;
    rearJoint: JointImpl;
    frontJoint: JointImpl;
    bodies: BodyImpl[];
    joints: JointImpl[];
}
export interface NewtonsCradleOptions {
    /** Top-left pivot position of the first pendulum. Defaults to { x: -2, y: 6 }. */
    position?: L1.Vec2;
    /** Number of balls. Defaults to 5. */
    count?: number;
    /** Radius of each ball in meters. Defaults to 0.4. */
    radius?: number;
    /** Pendulum rod length in meters. Defaults to 3.5. */
    length?: number;
    /** Restitution of balls. Defaults to 1.0. */
    restitution?: number;
    /** Density of balls. Defaults to 1.0. */
    density?: number;
}
export interface NewtonsCradleResult {
    anchor: BodyImpl;
    balls: BodyImpl[];
    joints: JointImpl[];
}
/** Creates a 3- or 4-wall static enclosure around `[minX, maxX] x [minY, maxY]`. */
export declare function createWalls(world: WorldImpl, bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}, options?: WallsOptions): WallsResult;
/** Creates a `columns x rows` grid of bodies. */
export declare function createStack(world: WorldImpl, options: StackOptions): BodyImpl[];
/** Creates a pyramid of stacked boxes (`rows` wide at the base, 1 at the top). */
export declare function createPyramid(world: WorldImpl, options: PyramidOptions): BodyImpl[];
/** Creates a chain of revolute-linked capsule/box bodies. */
export declare function createChain(world: WorldImpl, options: ChainOptions): ChainResult;
/** Creates a plank bridge anchored at both `start` and `end`. */
export declare function createBridge(world: WorldImpl, options: BridgeOptions): ChainResult;
/** Creates a 2-wheeled vehicle with spring suspension wheel joints and optional motor drive. */
export declare function createCar(world: WorldImpl, options?: CarOptions): CarResult;
/** Creates a Newton's Cradle of elastic pendulums suspended from a static bar. */
export declare function createNewtonsCradle(world: WorldImpl, options?: NewtonsCradleOptions): NewtonsCradleResult;
