import type { WorldImpl } from "./world.js";
import type { L1Handle } from "../../../gen/l1-wire.js";
import type * as L1 from "../../../gen/l1.js";
import { type BodyState, type Encoder, type EncoderPayload, BaseObject } from "./cache.js";
import { ColliderImpl } from "./collider.js";
export interface CocosBodySyncHook {
    _markPoseDirty(): void;
    _syncRelease(alpha: number, owner: unknown, ppm: number): void;
}
export declare class BodyImpl extends BaseObject implements L1.Body {
    private s;
    private _colliders;
    _colliderList(): readonly ColliderImpl[];
    private localCenterX;
    private localCenterY;
    _massDirty: boolean;
    _movedStep: number;
    _cocosSync?: CocosBodySyncHook;
    previousTransform: L1.Transform;
    constructor(w: WorldImpl, h: L1Handle, d: L1.BodyDef);
    private static _finiteF32;
    private _computeWorldCenter;
    private _applyCenterShiftVelocity;
    get _rawPos(): L1.Vec2;
    get _rawAngle(): number;
    get type(): L1.BodyType;
    _captureMassState(): {
        mass: number;
        inertia: number;
        lcx: number;
        lcy: number;
        vx: L1.Vec2;
        dirty: boolean;
    };
    _restoreMassState(snap: {
        mass: number;
        inertia: number;
        lcx: number;
        lcy: number;
        vx: L1.Vec2;
        dirty: boolean;
    }): void;
    set type(v: L1.BodyType);
    get position(): L1.Vec2;
    get angle(): number;
    get rotation(): {
        c: number;
        s: number;
    };
    get transform(): {
        p: L1.Vec2;
        q: number;
    };
    setTransform(p: L1.Vec2, a: number): void;
    moveTo(t: L1.Transform, dt: number): void;
    get linearVelocity(): L1.Vec2;
    set linearVelocity(v: L1.Vec2);
    get angularVelocity(): number;
    set angularVelocity(v: number);
    num<F extends Encoder>(name: keyof BodyState, encoder: F, args: EncoderPayload<F>, value: unknown): void;
    cmd<F extends Encoder>(encoder: F, args?: EncoderPayload<F>, undo?: () => void): void;
    get linearDamping(): number;
    set linearDamping(v: number);
    get angularDamping(): number;
    set angularDamping(v: number);
    get gravityScale(): number;
    set gravityScale(v: number);
    get awake(): boolean;
    set awake(v: boolean);
    get sleepEnabled(): boolean;
    set sleepEnabled(v: boolean);
    get sleepThreshold(): number;
    set sleepThreshold(v: number);
    get enabled(): boolean;
    set enabled(v: boolean);
    get motionLocks(): {
        x: boolean;
        y: boolean;
        rotation: boolean;
    };
    set motionLocks(v: {
        x: boolean;
        y: boolean;
        rotation: boolean;
    });
    get bullet(): boolean;
    set bullet(v: boolean);
    get mass(): number;
    updateMassSnapshot(mass: number, inertia: number, lcx?: number, lcy?: number): void;
    get inertia(): number;
    get worldCenter(): L1.Vec2;
    get localCenter(): L1.Vec2;
    getMassData(): L1.MassData;
    resetMassData(): void;
    _recomputeMass(): void;
    setMassData(data: {
        mass: number;
        center: L1.Vec2;
        rotationalInertia: number;
    }): void;
    applyForce(f: L1.Vec2, p?: L1.Vec2, wake?: boolean): void;
    applyTorque(t: number, wake?: boolean): void;
    applyLinearImpulse(i: L1.Vec2, p?: L1.Vec2, wake?: boolean): void;
    applyAngularImpulse(i: number, wake?: boolean): void;
    localPoint(p: L1.Vec2): {
        x: number;
        y: number;
    };
    worldPoint(p: L1.Vec2): {
        x: number;
        y: number;
    };
    localVector(v: L1.Vec2): {
        x: number;
        y: number;
    };
    worldVector(v: L1.Vec2): {
        x: number;
        y: number;
    };
    addCollider(d: L1.ColliderDef): ColliderImpl;
    addPolygonColliders(points: readonly L1.Vec2[], def?: L1.PolygonColliderDef): ColliderImpl[];
    _removeCollider(c: ColliderImpl): number;
    _restoreCollider(c: ColliderImpl, idx: number): void;
    get colliders(): ColliderImpl[];
    contacts(options?: L1.ContactsOptions): L1.ContactData[];
    isTouching(other?: L1.Body | L1.Collider, options?: L1.ContactsOptions): boolean;
    destroy(): void;
    invalidate(): void;
    get name(): string;
    set name(v: string);
    get userData(): unknown;
    set userData(v: unknown);
    _syncPreviousToCurrent(): void;
    _applySnapshot(x: number, y: number, angle: number, vx: number, vy: number, av: number, awake: boolean, rc: number, rs: number): void;
    updateFromSnapshot(t: L1.Transform, v: L1.Vec2, av: number, awake: boolean, rotation?: {
        c: number;
        s: number;
    }): void;
    interpolatedTransform(alpha: number): L1.Transform;
}
