import type { L1Handle } from "../../../gen/l1-wire.js";
import type * as L1 from "../../../gen/l1.js";
export interface Vec2 {
    x: number;
    y: number;
}
import { BaseObject } from "./cache.js";
import type { WorldImpl } from "./world.js";
export type ParticleColor = readonly [number, number, number, number];
export type ParticleShape = {
    kind: "circle";
    center?: Vec2;
    radius: number;
} | {
    kind: "capsule";
    p1: Vec2;
    p2: Vec2;
    radius: number;
} | {
    kind: "polygon";
    points: readonly Vec2[];
} | {
    kind: "positions";
    points: readonly Vec2[];
};
export interface ParticleSystemDef {
    userData?: unknown;
    strictContactCheck?: boolean;
    paused?: boolean;
    destroyByAge?: boolean;
    filter?: L1.FilterInput;
    category?: bigint | number;
    mask?: bigint | number;
    group?: number;
    categoryBits?: bigint | number;
    maskBits?: bigint | number;
    groupIndex?: number;
    density?: number;
    gravityScale?: number;
    radius?: number;
    maxCount?: number;
    pressureStrength?: number;
    dampingStrength?: number;
    elasticStrength?: number;
    springStrength?: number;
    viscousStrength?: number;
    surfaceTensionPressureStrength?: number;
    surfaceTensionNormalStrength?: number;
    repulsiveStrength?: number;
    powderStrength?: number;
    /** Mohr-Coulomb internal angle of friction for powder grains in radians [0, pi/2). Overrides powderStrength when set. */
    frictionAngle?: number;
    /** Independent capillary/clay cohesion strength >= 0 for powder grains (default: 0 for dry free-flowing sand). */
    cohesion?: number;
    ejectionStrength?: number;
    staticPressureStrength?: number;
    staticPressureRelaxation?: number;
    staticPressureIterations?: number;
    colorMixingStrength?: number;
    lifetimeGranularity?: number;
    rotatingBoundaryCCD?: boolean;
}
export interface ParticleDef {
    flags?: number;
    position: Vec2;
    velocity?: Vec2;
    color?: ParticleColor;
    lifetime?: number;
    group?: ParticleGroupImpl;
    userData?: unknown;
}
export interface ParticleGroupDef {
    shape?: ParticleShape;
    particleFlags?: number;
    groupFlags?: number;
    position?: Vec2;
    angle?: number;
    linearVelocity?: Vec2;
    angularVelocity?: number;
    color?: ParticleColor;
    strength?: number;
    stride?: number;
    lifetime?: number;
    userData?: unknown;
}
export interface ParticleSnapshot {
    particle: ParticleImpl;
    group: ParticleGroupImpl | undefined;
    position: Vec2;
    velocity: Vec2;
    lifetime: number;
    flags: number;
    color: ParticleColor;
}
export declare const PARTICLE_MAX_PHASES = 16;
export declare const PARTICLE_MAX_EFFECTORS = 16;
export declare const PARTICLE_MAX_SENSORS = 16;
export declare const PARTICLE_EFFECTOR_KIND: {
    readonly radial: 0;
    readonly vortex: 1;
    readonly jet: 2;
    readonly drag: 3;
    readonly drain: 4;
};
export type ParticleEffectorKind = keyof typeof PARTICLE_EFFECTOR_KIND | number;
export interface ParticlePhaseDef {
    densityRatio?: number;
    viscosity?: number;
    surfaceTension?: number;
    gravityScale?: number;
    baseColor?: ParticleColor;
    /** Per-phase Mohr-Coulomb internal friction angle in radians [0, pi/2), or -1 to inherit system default. */
    frictionAngle?: number;
    /** Per-phase granular cohesion >= 0, or -1 to inherit system default. */
    cohesion?: number;
}
export interface ParticleGranularParams {
    frictionAngle?: number;
    cohesion?: number;
    phaseId?: number;
}
export declare function validateParticleFrictionAngle(rad: number, label?: string): number;
export declare function validateParticleCohesion(v: number, label?: string): number;
export interface ParticleEffectorDef {
    kind: ParticleEffectorKind;
    position: Vec2;
    direction?: Vec2;
    radius: number;
    strength: number;
    radialPull?: number;
    phaseMask?: number;
    enabled?: boolean;
}
export interface ParticleSensorDef {
    p1: Vec2;
    p2: Vec2;
    halfWidth?: number;
    phaseMask?: number;
    enabled?: boolean;
}
export interface ParticleRayHit {
    particle: ParticleImpl;
    point: Vec2;
    normal: Vec2;
    fraction: number;
}
export interface ParticleWorld extends L1.World {
    createParticleSystem(def?: ParticleSystemDef): ParticleSystemImpl;
}
/**
 * Particle system wrapper backed by Flux2D.
 *
 * Note: The internal `particles` map is populated lazily only after calling `snapshot()`
 * or `queryRegion()`. For rendering, prefer `renderBuffers()` / `surfaceBuffers()` / `buffers()`,
 * which return live typed-array data from frame 1 without allocating per-particle JS wrappers.
 */
export declare class ParticleSystemImpl extends BaseObject {
    private readonly particles;
    private readonly groups;
    private readonly pendingParticleDestroy;
    private readonly pendingGroupDestroy;
    private _paused;
    private _maxCount;
    private _density;
    private _gravityScale;
    private _dampingStrength;
    private _staticPressureIterations;
    private _destroyByAge;
    private _frictionAngle;
    private _cohesion;
    private readonly _phaseGranular;
    readonly userData: unknown;
    private pendingCreate;
    private particlesDirty;
    private groupsDirty;
    private cachedBatch;
    constructor(world: WorldImpl, handle: L1Handle, def: ParticleSystemDef);
    private setLive;
    get paused(): boolean;
    set paused(v: boolean);
    get maxCount(): number;
    set maxCount(v: number);
    get density(): number;
    set density(v: number);
    get gravityScale(): number;
    set gravityScale(v: number);
    get dampingStrength(): number;
    set dampingStrength(v: number);
    /** @deprecated Unsupported in Flux2D 1.6.x (returns CB2V2_UNSUPPORTED in native/WASM). */
    get staticPressureIterations(): number;
    /** @deprecated Unsupported in Flux2D 1.6.x (returns CB2V2_UNSUPPORTED in native/WASM). */
    set staticPressureIterations(v: number);
    get destroyByAge(): boolean;
    set destroyByAge(v: boolean);
    get frictionAngle(): number;
    set frictionAngle(rad: number);
    get cohesion(): number;
    set cohesion(v: number);
    setGranularParams(params: ParticleGranularParams): void;
    createParticle(def: ParticleDef): ParticleImpl;
    createGroup(def: ParticleGroupDef): ParticleGroupImpl;
    private selected;
    destroyParticlesInShape(shape: ParticleShape, position?: Vec2, angle?: number): void;
    applyForce(force: Vec2): void;
    applyLinearImpulse(impulse: Vec2): void;
    setPhaseDef(phaseId: number, def: ParticlePhaseDef): void;
    setPhaseImmiscibility(phaseA: number, phaseB: number, repulsionStrength: number): void;
    setEffector(slot: number, def: ParticleEffectorDef): void;
    setSensor(slot: number, def: ParticleSensorDef): void;
    resetSensors(): void;
    /**
     * Configure how frequently Flux2D solves fluids relative to Box2D rigid substeps
     * for this world's coupled fluid solver.
     *
     * - `divider`: `0` or `1` solves fluid on every rigid substep; `2` solves every other substep, etc.
     * - `maxFluidSubsteps`: `0` leaves fluid solves uncapped per outer step; `> 0` caps solves per step.
     */
    setFluidSubstepPolicy(divider: number, maxFluidSubsteps?: number): void;
    readSensor(slot: number): import("./backend-contract.js").ParticleSensorReading;
    private readonly handleArr;
    /**
     * Zero-copy particle render buffers (`count`, `positions`, `colors`).
     * On WASM backends, the returned typed-array views borrow WASM linear memory and remain valid only
     * until the next backend call that may allocate or grow WASM memory (such as `surfaceBuffers()`,
     * another system's `renderBuffers()`, `world.step()`, or `world.flush()`).
     */
    renderBuffers(): import("./backend-contract.js").ParticleRenderBatch;
    /**
     * Zero-copy fluid surface rendering attributes (`count`, `anisotropy`, `foam`) aligned 1:1 with `renderBuffers()`.
     *
     * - `anisotropy` (`Float32Array`, `length = count * 3`): `[cosTheta, sinTheta, stretchRatio]` per particle
     *   (unit major-axis direction `(cosθ, sinθ)` and elongation ratio in `[1.0, 3.0]`; `[1, 0, 1]` when isotropic — **not** a 2x2 matrix).
     * - `foam` (`Float32Array`, `length = count`): scalar whitecap intensity in `[0.0, 1.0]`.
     *
     * On WASM backends, the returned views borrow WASM linear memory and remain valid only until the
     * next backend call that may grow WASM memory. Upload or consume `renderBuffers()` before calling `surfaceBuffers()`.
     */
    surfaceBuffers(): import("./backend-contract.js").ParticleSurfaceBatch;
    /** Read raw SoA particle snapshot without allocating per-particle JS wrapper objects. */
    buffers(): import("./backend-contract.js").ParticleSnapshotBatch;
    snapshot(): ParticleSnapshot[];
    queryRegion(bounds: {
        lower: Vec2;
        upper: Vec2;
    }): ParticleSnapshot[];
    rayCast(from: Vec2, to: Vec2): ParticleRayHit | undefined;
    private refresh;
    _ensureParticlesSynced(): void;
    _ensureGroupsSynced(): void;
    _refresh(): void;
    _commandsCommitted(): void;
    destroy(): void;
    invalidate(): void;
    _forgetParticle(p: ParticleImpl): void;
    _forgetGroup(g: ParticleGroupImpl): void;
    _restoreParticle(p: ParticleImpl): void;
    _restoreGroup(g: ParticleGroupImpl): void;
    _markParticleDestroy(p: ParticleImpl): void;
    _markGroupDestroy(g: ParticleGroupImpl): void;
    _undoParticleDestroy(p: ParticleImpl): void;
    _undoGroupDestroy(g: ParticleGroupImpl): void;
    private _restoreChild;
}
export declare class ParticleImpl extends BaseObject {
    readonly system: ParticleSystemImpl;
    private _position;
    private _flags;
    private _velocity;
    private _color;
    private _lifetime;
    private readonly queued;
    private pendingCreate;
    readonly userData: unknown;
    constructor(world: WorldImpl, handle: L1Handle, system: ParticleSystemImpl, userData: unknown, def?: ParticleDef, pendingCreate?: boolean);
    _update(position: Vec2, velocity: Vec2, lifetime: number, flags: number, color: ParticleColor): void;
    _commandsCommitted(): void;
    _isPendingCreate(): boolean;
    get alive(): boolean;
    set alive(v: boolean);
    get position(): Vec2;
    get flags(): number;
    set flags(v: number);
    get velocity(): Vec2;
    set velocity(v: Vec2);
    get color(): ParticleColor;
    set color(v: ParticleColor);
    get lifetime(): number;
    set lifetime(v: number);
    setPhase(phaseId: number): void;
    destroy(): void;
    invalidate(): void;
}
export declare class ParticleGroupImpl extends BaseObject {
    readonly system: ParticleSystemImpl;
    private _flags;
    private readonly queued;
    private pendingCreate;
    readonly userData: unknown;
    constructor(world: WorldImpl, handle: L1Handle, system: ParticleSystemImpl, userData: unknown, groupFlags?: number, pendingCreate?: boolean);
    get alive(): boolean;
    set alive(v: boolean);
    get flags(): number;
    set flags(v: number);
    _updateFlags(flags: number): void;
    _commandsCommitted(): void;
    _isPendingCreate(): boolean;
    applyForce(force: Vec2): void;
    applyLinearImpulse(impulse: Vec2): void;
    setPhase(phaseId: number, applyPhaseColor?: boolean): void;
    destroy(): void;
    invalidate(): void;
}
export type HydroStreamEmitterMode = "weir" | "nozzle";
export interface HydroStreamEmitterState {
    accumSec: number;
    row: number;
}
export interface HydroJetBallisticsInput {
    /** Gauge pressure in kPa (100 kPa = 1 bar). If > 0, exit speed is derived from pressure. */
    pressureKPa?: number;
    /** Desired horizontal landing distance R in meters (used when pressureKPa is omitted or <= 0). */
    targetRangeM?: number;
    /** Nozzle-to-target elevation drop (y_nozzle - y_target) in meters (default: 0). */
    elevationDropM?: number;
    /** Launch elevation angle from horizontal in radians (or derived from dirX/dirY if omitted). */
    pitchRad?: number;
    /** Flow direction vector (optional alternative to pitchRad). */
    dirX?: number;
    dirY?: number;
    /** Downward gravity magnitude in m/s^2 (default: 9.81). */
    gravityMS2?: number;
    /** Relative fluid density ratio (1.0 = water 1000 kg/m^3, default: 1.0). */
    densityRatio?: number;
    /** Nozzle velocity discharge coefficient Cv in (0.05, 1.0] (default: 0.96). */
    dischargeCoeff?: number;
}
export interface HydroJetBallisticsResult {
    exitSpeedMS: number;
    vxMS: number;
    vyMS: number;
    pressureKPa: number;
    hydraulicHeadM: number;
    predictedRangeM: number;
    apexHeightM: number;
    flightTimeSec: number;
}
/**
 * Solve hydraulic nozzle exit speed, gauge pressure (kPa), and ballistic landing range (m)
 * either from gauge pressure (`pressureKPa > 0`) or from desired target range (`targetRangeM > 0`).
 */
export declare function solveHydroJetBallistics(input: HydroJetBallisticsInput): HydroJetBallisticsResult;
export interface HydroStreamEmitterOptions {
    /** `"weir"` for open-channel waterfall/headrace lips; `"nozzle"` for pressurized hose/fountain jets. */
    mode?: "weir" | "nozzle";
    /** Emitter mouth origin in meters (SI). */
    x: number;
    y: number;
    /** Unit or non-zero flow tangent direction. */
    dirX: number;
    dirY: number;
    /** Particle radius in meters (SI). */
    radiusM: number;
    /** Initial exit speed in m/s (defaults: 2.45 for weir, 6.0 for nozzle; overridden by pressureKPa / targetRangeM). */
    speedMS?: number;
    /** Optional hydraulic gauge pressure in kPa (100 kPa = 1 bar) to drive exit speed physically. */
    pressureKPa?: number;
    /** Optional desired horizontal landing range in meters (when pressureKPa is omitted/<=0). */
    targetRangeM?: number;
    /** Optional nozzle-to-target elevation drop (y_nozzle - y_target) in meters (default: 0). */
    elevationDropM?: number;
    /** Optional downward gravity magnitude in m/s^2 for range/pressure solve (default: 9.81). */
    gravityMS2?: number;
    /** Optional relative fluid density ratio (1.0 = water, default: 1.0). */
    densityRatio?: number;
    /** Optional conical dispersion half-angle in radians [0, 0.75] for turbulent jet spread (default: 0). */
    spreadRad?: number;
    /** Number of parallel cross-stream lanes (default: 3). */
    lanes?: number;
    /** Lattice spacing ratio d / radiusM (defaults: 1.96 for weir, 1.60 for nozzle). */
    strideRatio?: number;
    /** Odd-row lateral stagger fraction of d (default: 0.46 for hex-staggered weir). */
    staggerRatio?: number;
    /** Particle flags bitmask (default: (1 << 7) | (1 << 5) = TENSILE | VISCOUS). */
    flags?: number;
    /** Optional safety cap on emitted rows per frame (default: 8). */
    maxRowsPerFrame?: number;
}
export declare function createHydroStreamEmitterState(): HydroStreamEmitterState;
/**
 * Stateful zero-overlap hex-staggered stream emitter for gravity weirs and pressurized nozzles.
 *
 * Consumer guidelines:
 * - For gravity-driven weirs/waterfalls, keep `strideRatio` in `1.92..2.04` and `repulsiveStrength <= 0`
 *   (`-0.04..0`) to prevent initial-step pressure back-spray.
 * - During synchronous pre-warming, pair every emitted row with `world.step(1 / 60, 4)` + `world.flush()`
 *   instead of calling `createParticle` repeatedly without advancing the solver.
 */
export declare function stepHydroStreamEmitter(dt: number, state: HydroStreamEmitterState, opts: HydroStreamEmitterOptions, spawn: (x: number, y: number, vx: number, vy: number, flags: number, lane: number, row: number) => void): number;
