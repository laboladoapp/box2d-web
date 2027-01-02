import type * as L1 from "../../../gen/l1.js";
import { L1CommandBuffer } from "../../../gen/l1-wire.js";
import type { L1Handle } from "../../../gen/l1-wire.js";
import { type Encoder, type EncoderPayload, BaseObject } from "./cache.js";
import type { Backend, SoftbodyAdhesionBondsBatch } from "./backend.js";
import { BodyImpl } from "./body.js";
import { ColliderImpl } from "./collider.js";
import { JointImpl, GearJointImpl, PulleyJointImpl } from "./joint.js";
import { EventsImpl } from "./events.js";
import { RulesImpl } from "./rules.js";
import { QueryImpl } from "./query.js";
import type { WorldL2 } from "./l2/world.js";
import { ParticleSystemImpl, type ParticleSystemDef, type ParticleWorld } from "./particle.js";
import { ContinuumSoftBodyImpl, type ContinuumChannelCpgDef, type ContinuumMaterialDef, type ContinuumSoftBodyDef, type ContinuumSoftBodyPinTelemetry, type ContinuumSoftBodyWorld } from "./softbody.js";
export declare class WorldImpl implements L1.World, WorldL2, ParticleWorld, ContinuumSoftBodyWorld {
    readonly backend: Backend;
    readonly native: number;
    readonly handle: L1Handle;
    readonly bodies: Map<string, BodyImpl>;
    readonly colliders: Map<string, ColliderImpl>;
    readonly joints: Map<string, JointImpl | GearJointImpl | PulleyJointImpl>;
    readonly particleSystems: Map<string, ParticleSystemImpl>;
    readonly continuumSoftBodies: Map<string, ContinuumSoftBodyImpl>;
    private bodiesBySlot;
    private collidersBySlot;
    private graveyard;
    private jointsBySlot;
    private softBodiesBySlot;
    _movedPrev: BodyImpl[];
    _movedCurr: BodyImpl[];
    _stepSeq: number;
    private readonly massDirtyBodies;
    private hasBreakableJoints;
    private jointSnapshotDirty;
    private seed;
    commands: L1CommandBuffer;
    pendingCommands: L1CommandBuffer;
    private flushBuf;
    private undo;
    private flushUndo;
    private created;
    private flushCreated;
    private dispatching;
    private stepping;
    private hasPreSolveError;
    private preSolveError;
    private _preSolveUserCb?;
    private _pendingPreSolveClear;
    private readonly _postSolveSeen;
    private readonly _postSolveQueue;
    private dead;
    private _events;
    readonly rules: RulesImpl;
    readonly query: QueryImpl;
    private _gravity;
    private _sleep;
    private _continuous;
    private _contact;
    private _joint;
    private _restitutionThreshold;
    private _hitEventThreshold;
    private _maxLinearSpeed;
    private _contactRecycleDistance;
    private _preSolveInstalled;
    private _recycleBeforePreSolve;
    private _restitutionIterations;
    private _restitutionPropagation;
    constructor(backend: Backend, def?: L1.WorldDef);
    private check;
    private pushWorld;
    get contactRecycleDistance(): number;
    set contactRecycleDistance(value: number);
    get restitutionIterations(): number;
    set restitutionIterations(value: number);
    get restitutionPropagation(): boolean;
    set restitutionPropagation(value: boolean);
    get events(): EventsImpl;
    on: EventsImpl["on"];
    get awakeBodyCount(): number;
    get gravity(): L1.Vec2;
    set gravity(v: L1.Vec2);
    get sleepEnabled(): boolean;
    set sleepEnabled(v: boolean);
    get continuousEnabled(): boolean;
    set continuousEnabled(v: boolean);
    get contactTuning(): L1.WorldDef["contactTuning"];
    set contactTuning(v: L1.WorldDef["contactTuning"]);
    get jointTuning(): L1.WorldDef["jointTuning"];
    set jointTuning(v: L1.WorldDef["jointTuning"]);
    get restitutionThreshold(): number;
    set restitutionThreshold(v: number);
    get hitEventThreshold(): number;
    set hitEventThreshold(v: number);
    get maxLinearSpeed(): number;
    set maxLinearSpeed(v: number);
    createBody(def: L1.BodyDef): BodyImpl;
    createParticleSystem(def?: ParticleSystemDef): ParticleSystemImpl;
    hasContinuumSoftBodySupport(): boolean;
    createContinuumSoftBody(def: ContinuumSoftBodyDef): ContinuumSoftBodyImpl;
    setContinuumMaterialDef(materialId: number, def: ContinuumMaterialDef): void;
    setContinuumChannelActivation(channel: number, activation: number, maxSlewRate?: number): void;
    setContinuumChannelCpg(channel: number, def: ContinuumChannelCpgDef): void;
    pinTelemetry(): ContinuumSoftBodyPinTelemetry[];
    /**
     * Zero-copy view of active persistent soft-soft & soft-rigid adhesion bonds (`[ax, ay, bx, by, stretchRatio]`).
     * On WASM, `bonds` aliases a single backend-owned scratch buffer and is valid only until the next
     * `adhesionBondsView()` call on the same backend or WASM heap growth; call `bonds.slice()` to retain it.
     */
    adhesionBondsView(): SoftbodyAdhesionBondsBatch;
    createPulleyJoint(def: Omit<L1.PulleyJointDef, 'type'> & {
        type?: 'pulley';
    }): PulleyJointImpl;
    createRopeJoint(def: L1.RopeJointDef): JointImpl;
    onPreSolve(callback?: (contact: L1.PreSolveContact) => void): void;
    createJoint(def: L1.GearJointDef): GearJointImpl;
    createJoint(def: L1.PulleyJointDef): PulleyJointImpl;
    createJoint(def: L1.RopeJointDef & {
        type: 'rope';
    }): JointImpl;
    createJoint(def: L1.JointDef): JointImpl;
    createJoint(def: L1.JointDef | L1.GearJointDef | L1.PulleyJointDef | (L1.RopeJointDef & {
        type: 'rope';
    })): JointImpl | GearJointImpl | PulleyJointImpl;
    explode(def: {
        position: L1.Vec2;
        radius: number;
        falloff: number;
        impulsePerLength: number;
        mask?: bigint;
    }): void;
    debugDraw(flags?: {
        shapes?: boolean;
        joints?: boolean;
        aabbs?: boolean;
        contacts?: boolean;
        contactNormals?: boolean;
        mass?: boolean;
        islands?: boolean;
    }): {
        values: Float32Array;
        strings: Uint8Array;
    };
    getProfile(): import("./backend-contract.js").WorldProfile;
    getCounters(): import("./backend-contract.js").WorldCounters;
    _ensureJointSnapshot(): void;
    private _drainPendingCommands;
    step(dt: number, subSteps: number): void;
    flush(): void;
    destroy(): void;
    _reserve(type: number): L1Handle;
    _push(bytes: Uint8Array, undo?: () => void, created?: BaseObject): void;
    _pushCmd<F extends Encoder>(encoder: F, handle: L1Handle, args?: EncoderPayload<F>, undo?: () => void, created?: BaseObject): void;
    _recordUndo(action: () => void): void;
    _assert(): void;
    _getMaxLinearSpeed(): number;
    _isStepping(): boolean;
    _isFlushDeferred(): boolean;
    _hasPendingCommands(): boolean;
    _bury(o: BaseObject): void;
    /**
     * Forgets destroyed bodies, colliders and joints. Only safe with nothing queued: until a destroy has been
     * accepted by native, a rejected batch revives the object and expects to find it here.
     */
    private prune;
    _registerCollider(c: ColliderImpl): void;
    _unregisterColliderSlot(c: ColliderImpl): void;
    _unregisterCollider(c: ColliderImpl): void;
    _registerSoftBody(sb: ContinuumSoftBodyImpl): void;
    _unregisterSoftBodySlot(sb: ContinuumSoftBodyImpl): void;
    _softBodyBySlot(slot: number, gen: number, world: number): ContinuumSoftBodyImpl | undefined;
    _markBodyMassDirty(b: BodyImpl): void;
    _clearBodyMassDirty(b: BodyImpl): void;
    private _clearAllMassDirty;
    _markBreakableJoint(): void;
    _bodyBySlot(slot: number, gen: number, world: number): BodyImpl | undefined;
    _colliderAtSlot(slot: number): ColliderImpl | undefined;
    _colliderBySlot(slot: number, gen: number, world: number): ColliderImpl | undefined;
    _jointBySlot(slot: number, gen: number, world: number): JointImpl | GearJointImpl | PulleyJointImpl | undefined;
    _hasBreakableJoints(): boolean;
    /** Invalidates joints native already removed and drops queued commands aimed at them, which it would reject. */
    _retireBrokenJoints(handles: readonly L1Handle[]): void;
}
export declare const createWorld: (backend: Backend, def?: L1.WorldDef) => WorldImpl & ParticleWorld & ContinuumSoftBodyWorld;
