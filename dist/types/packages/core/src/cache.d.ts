import type * as L1 from "../../../gen/l1.js";
import { L1CommandBuffer, type L1Handle, type L1Geometry } from "../../../gen/l1-wire.js";
import type { WorldImpl } from "./world.js";
import type { BodyImpl } from "./body.js";
export declare const WORLD = 0, BODY = 1, COLLIDER = 2, JOINT = 3;
export declare const merge: (items: Uint8Array[]) => Uint8Array;
export declare const copy: <T extends {
    x: number;
    y: number;
}>(v: T) => T;
export declare const rot: (a0: number) => {
    c: number;
    s: number;
};
export declare const rotAngle: (value: L1.Rot) => number;
export declare const toL1Geometry: (g: L1.Geometry) => L1Geometry;
export declare const handleFrom: (a: Uint32Array) => L1Handle;
export declare const worldHandle: (world: number) => L1Handle;
export declare const bodyType: (t: L1.BodyType | undefined) => number;
export declare const jointType: Record<L1.JointDef["type"], number>;
export interface BodyState {
    type: L1.BodyType;
    p: L1.Vec2;
    angle: number;
    rotation: {
        c: number;
        s: number;
    };
    vx: L1.Vec2;
    av: number;
    linearDamping: number;
    angularDamping: number;
    gravityScale: number;
    awake: boolean;
    sleepEnabled: boolean;
    sleepThreshold: number;
    enabled: boolean;
    motionLocks: {
        x: boolean;
        y: boolean;
        rotation: boolean;
    };
    bullet: boolean;
    name: string;
    userData: unknown;
    mass: number;
    inertia: number;
    worldCenter: L1.Vec2;
}
export interface ColliderState {
    geometry: L1.Geometry;
    density: number;
    friction: number;
    restitution: number;
    rollingResistance: number;
    tangentSpeed: number;
    filter: L1.Filter;
    sensor: boolean;
    sensorEvents: boolean;
    contactEvents: boolean;
    hitEvents: boolean;
    userData: unknown;
}
export interface JointState {
    kind: L1.JointDef["type"];
    a: BodyImpl;
    b: BodyImpl;
    anchorA: L1.Vec2;
    anchorB: L1.Vec2;
    collide: boolean;
    breakForce: number;
    breakTorque: number;
    limitEnabled: boolean;
    limit: [number, number];
    motorEnabled: boolean;
    motorSpeed: number;
    maxMotorTorque: number;
    maxMotorForce: number;
    springEnabled: boolean;
    springHertz: number;
    springDamping: number;
    springTarget: number;
    angle: number;
    translation: number;
    speed: number;
    length: number;
    currentLength: number;
    force: L1.Vec2;
    torque: number;
    linearHertz: number;
    angularHertz: number;
    linearOffset: L1.Vec2;
    angularOffset: number;
    maxSpringForce: number;
    maxSpringTorque: number;
    motorTorque: number;
    motorForce: number;
}
export declare const key: (h: L1Handle) => string;
export declare abstract class BaseObject {
    readonly world: WorldImpl;
    readonly handle: L1Handle;
    protected _alive: boolean;
    _committed: boolean;
    /** Set once native removed the object on its own (joint break): a batch rollback must not revive it. */
    _nativeGone: boolean;
    get alive(): boolean;
    set alive(v: boolean);
    _isAliveRaw(): boolean;
    _isCommitted(): boolean;
    constructor(world: WorldImpl, handle: L1Handle);
    protected check(): void;
    invalidate(): void;
}
export type Encoder = (...args: any[]) => void;
export type EncoderPayload<F extends Encoder> = Parameters<F> extends [L1CommandBuffer, L1Handle, infer A] ? A : never;
export declare function encodeInto<F extends Encoder>(buf: L1CommandBuffer, encoder: F, handle: L1Handle, args?: EncoderPayload<F>): void;
export declare function encodeCommand<F extends Encoder>(encoder: F, handle: L1Handle, args?: EncoderPayload<F>): Uint8Array;
export declare class UndoLog {
    private actions;
    push(action: () => void): void;
    clear(): void;
    rollback(): void;
}
export declare function normalizeFilter(input: L1.FilterInput | undefined, defaults?: L1.Filter, strictObjectKeys?: boolean): L1.Filter;
export declare let qfHasCat: boolean;
export declare let qfCat: bigint;
export declare let qfHasMask: boolean;
export declare let qfMask: bigint;
export declare function readQueryFilter(input: L1.QueryFilter | undefined): boolean;
