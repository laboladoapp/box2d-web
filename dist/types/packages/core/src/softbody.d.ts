import { SOFTBODY_FEATURE, SOFTBODY_HANDLE_TYPE, SOFTBODY_OPCODE } from "../../../gen/softbody_wire.js";
import type { L1Handle } from "../../../gen/l1-wire.js";
import type * as L1 from "../../../gen/l1.js";
import type { SoftbodyAdhesionBondsBatch, SoftbodyCutBatch, SoftbodyMeshBatch, SoftbodyMetrics, SoftbodyTriangleEnergyBatch } from "./backend-contract.js";
import type { BodyImpl } from "./body.js";
import { BaseObject } from "./cache.js";
import type { Vec2 } from "./particle.js";
import type { WorldImpl } from "./world.js";
export declare const CONTINUUM_MAX_MATERIALS = 16;
export declare const CONTINUUM_MAX_ACT_CHANNELS = 32;
export declare const CONTINUUM_NO_CHANNEL = 255;
export interface ContinuumMaterialDef {
    youngsModulus?: number;
    poissonRatio?: number;
    yieldStrain?: number;
    creepRate?: number;
    recoveryRate?: number;
    maxPlasticStrain?: number;
    tearStretchThreshold?: number;
    /** Optional boundary contact friction override (>= 0). When omitted, triangles inherit the owning softbody friction. */
    friction?: number;
    /** Optional boundary adhesion strength override in [0, 1e7]. When omitted, triangles inherit the owning softbody adhesionStrength; set 0 for a non-sticky crust on a sticky body. */
    adhesionStrength?: number;
}
export interface ContinuumRegionRestScaleDef {
    restMin: Vec2;
    restMax: Vec2;
    axis: Vec2;
    scaleAlong?: number;
    scaleAcross?: number;
    rate?: number;
}
export interface ContinuumRegionMaterialDef {
    restMin: Vec2;
    restMax: Vec2;
    materialId: number;
}
export interface ContinuumRegionFiberDef {
    restMin: Vec2;
    restMax: Vec2;
    direction: Vec2;
    stiffness: number;
    maxContraction?: number;
    motorChannel?: number;
    passiveTensionOnly?: boolean;
}
export interface ContinuumChannelCpgDef {
    frequencyHz: number;
    phaseRad?: number;
    amplitude?: number;
    bias?: number;
    minOutput?: number;
    maxOutput?: number;
    enabled?: boolean;
}
export interface ContinuumSoftBodyDef {
    vertices: readonly Vec2[] | Float32Array;
    triangles: readonly (readonly [number, number, number])[] | Uint32Array;
    youngsModulus?: number;
    poissonRatio?: number;
    mu?: number;
    lambda?: number;
    /** Recommended >= 25 for 2D continuum stability under heavy rigid coupling, or ~0.5..2.0 for 1x MKS fluid buoyancy. */
    density?: number;
    rayleighDamping?: number;
    velocityDamping?: number;
    pressureStiffness?: number;
    restAreaScale?: number;
    friction?: number;
    /** Macroscopic rigid-softbody contact restitution in [0, 1] (default 0); combined with rigid collider restitution via max(collider.restitution, softBody.restitution). */
    restitution?: number;
    proxySpacing?: number;
    positionOffset?: Vec2;
    initialVelocity?: Vec2;
    initialAngle?: number;
    substeps?: number;
    solverIterations?: number;
    filter?: L1.FilterInput;
    category?: bigint | number;
    mask?: bigint | number;
    group?: number;
    categoryBits?: bigint | number;
    maskBits?: bigint | number;
    groupIndex?: number;
    tearStretchThreshold?: number;
    tearConsecutiveSteps?: number;
    adhesionStrength?: number;
    adhesionMaxLength?: number;
    defaultMaterialId?: number;
    initialPositions?: readonly Vec2[] | Float32Array;
    initialVelocities?: readonly Vec2[] | Float32Array;
    triangleMaterials?: Uint8Array | readonly number[];
    hitEvents?: boolean;
    hitEventThreshold?: number;
    userData?: unknown;
}
export interface ContinuumSoftBodyPinDef {
    triangleIndex: number;
    barycentric?: readonly [number, number, number];
    target?: Vec2;
    compliance?: number;
    enabled?: boolean;
    rigidBody?: BodyImpl;
    localAnchor?: Vec2;
    collideConnected?: boolean;
    enableRotation?: boolean;
    angularCompliance?: number;
    referenceAngle?: number;
    breakForce?: number;
    maxStretch?: number;
    userData?: unknown;
}
export interface ContinuumSoftBodyPinTelemetry {
    pin: ContinuumSoftBodyPinImpl;
    force: Vec2;
    forceMagnitude: number;
    stretch: number;
    anchor: Vec2;
    target: Vec2;
}
export interface ContinuumSoftBodyPinBreakEvent {
    pin: ContinuumSoftBodyPinImpl;
    softBody: ContinuumSoftBodyImpl;
    force: Vec2;
    forceMagnitude: number;
    stretch: number;
    reason: "force" | "stretch" | "both";
}
export interface ContinuumSoftBodySplitElementMapping {
    body: ContinuumSoftBodyImpl;
    index: number;
}
export interface ContinuumSoftBodyCutResult {
    createdSplits: number;
    childBodies: ContinuumSoftBodyImpl[];
    migratedPins: ContinuumSoftBodyPinImpl[];
    detachedPins: ContinuumSoftBodyPinImpl[];
    vertexMap: (ContinuumSoftBodySplitElementMapping | null)[];
    triangleMap: (ContinuumSoftBodySplitElementMapping | null)[];
}
export interface ContinuumSoftBodyWeldResult {
    weldedVertices: number;
    weldedEdges: number;
    migratedPins: ContinuumSoftBodyPinImpl[];
    vertexMap: Int32Array;
    triangleMap: Int32Array;
}
export interface ContinuumSoftBodyHitEvent {
    point: Vec2;
    normal: Vec2;
    approachSpeed: number;
    impulse: number;
    triangleIndex: number;
    barycentric: [number, number, number];
}
export interface ContinuumSoftBodyWorld extends L1.World {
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
}
export declare function encodeContinuumCreatePayload(def: ContinuumSoftBodyDef): {
    payload: Uint8Array;
    vertexCount: number;
    triangleCount: number;
};
export declare function encodeContinuumCreateRecord(handle: L1Handle, def: ContinuumSoftBodyDef): {
    bytes: Uint8Array;
    vertexCount: number;
    triangleCount: number;
};
export declare function encodeContinuumMaterialDefRecord(handle: L1Handle, materialId: number, def: ContinuumMaterialDef): Uint8Array;
export declare function encodeContinuumChannelActivationRecord(handle: L1Handle, channel: number, activation: number, maxSlewRate?: number): Uint8Array;
export declare function encodeContinuumChannelCpgRecord(handle: L1Handle, channel: number, def: ContinuumChannelCpgDef): Uint8Array;
export interface SoftBodyRayHit {
    softBody: ContinuumSoftBodyImpl;
    point: Vec2;
    normal: Vec2;
    fraction: number;
    triangleIndex: number;
    barycentric: [number, number, number];
}
export interface SoftBodyPointHit {
    softBody: ContinuumSoftBodyImpl;
    point: Vec2;
    triangleIndex: number;
    barycentric: [number, number, number];
}
export declare class ContinuumSoftBodyImpl extends BaseObject {
    readonly userData: unknown;
    private readonly handleArr;
    private readonly pins;
    private pendingCreate;
    private _pendingTopologyChange;
    private _pendingRegionMatCount;
    private _pendingMatOps;
    private _initialVertexCount;
    private _initialTriangleCount;
    private _defaultMaterialId;
    private _initialMaterials;
    private _restitution;
    private _friction;
    private _pressureStiffness;
    private _adhesionStrength;
    private _adhesionMaxLength;
    constructor(world: WorldImpl, handle: L1Handle, vertexCount: number, triangleCount: number, userData?: unknown, restitution?: number, friction?: number, pressureStiffness?: number, adhesionStrength?: number, adhesionMaxLength?: number, defaultMaterialId?: number, initialMaterials?: Uint8Array | null);
    get initialVertexCount(): number;
    get initialTriangleCount(): number;
    get restitution(): number;
    get friction(): number;
    get pressureStiffness(): number;
    get adhesionStrength(): number;
    get adhesionMaxLength(): number;
    setRestitution(restitution: number): void;
    setFriction(friction: number): void;
    setPressureStiffness(pressureStiffness: number): void;
    createPin(def: ContinuumSoftBodyPinDef): ContinuumSoftBodyPinImpl;
    setAdhesion(strength: number, maxLength?: number): void;
    setAdhesionStrength(strength: number): void;
    pinTelemetry(): ContinuumSoftBodyPinTelemetry[];
    /**
     * Zero-copy view of active adhesion bonds attached to this softbody (`[ax, ay, bx, by, stretchRatio]`).
     * On WASM, `bonds` aliases a single backend-owned scratch buffer and is valid only until the next
     * `adhesionBondsView()` call on the same backend or WASM heap growth; call `bonds.slice()` to retain it.
     */
    adhesionBondsView(): SoftbodyAdhesionBondsBatch;
    addExcludedRigidBody(body: BodyImpl): void;
    removeExcludedRigidBody(body: BodyImpl): void;
    setNoCollide(other: ContinuumSoftBodyImpl, noCollide?: boolean): void;
    wake(): void;
    applyAnchorImpulse(triangleIndex: number, barycentric: readonly [number, number, number], impulse: Vec2): void;
    setVertexInvMass(vertexIndex: number, invMass: number): void;
    setMaterial(materialId: number): void;
    /**
     * Reset plastic deformation either immediately (`rateHz` omitted or `0`, setting `Fp = I` right away)
     * or smoothly at exponential decay rate `rateHz` (`1/s` in `[0.1, 1000]`, time constant `1 / rateHz`),
     * suppressing transient elastic snap-back re-yielding until vertices settle.
     */
    resetPlasticity(rateHz?: number): void;
    setRegionFibers(def: ContinuumRegionFiberDef): void;
    setRegionRestScale(def: ContinuumRegionRestScaleDef): void;
    setRegionMaterial(def: ContinuumRegionMaterialDef): void;
    setTriangleMaterials(materialIds: Uint8Array | readonly number[]): void;
    setTriangleMaterials(triangleIndices: Uint32Array | readonly number[], materialIds: Uint8Array | readonly number[] | number): void;
    setHitEvents(enabled: boolean, threshold?: number): void;
    triangleMaterials(): Uint8Array;
    weld(other: ContinuumSoftBodyImpl, options?: {
        maxDistance?: number;
    }): ContinuumSoftBodyWeldResult;
    _applyCutBatch(batch: SoftbodyCutBatch): ContinuumSoftBodyCutResult;
    cutSegment(a: Vec2, b: Vec2): ContinuumSoftBodyCutResult;
    /** Zero-copy WASM view per ContinuumSoftBody instance; valid until the next meshView() call on THIS softbody, body/world destruction, or WASM heap growth. */
    meshView(): SoftbodyMeshBatch;
    meshSnapshot(): SoftbodyMeshBatch;
    triangles(): Uint32Array;
    metrics(): SoftbodyMetrics;
    triangleEnergy(): SoftbodyTriangleEnergyBatch;
    _commandsCommitted(): void;
    _getPin(pinKey: string): ContinuumSoftBodyPinImpl | undefined;
    _forgetPin(pin: ContinuumSoftBodyPinImpl): void;
    _restorePin(pin: ContinuumSoftBodyPinImpl): void;
    destroy(): void;
    rayCast(origin: Vec2, translation: Vec2): SoftBodyRayHit | null;
    testPoint(point: Vec2): SoftBodyPointHit | null;
    invalidate(): void;
}
export declare class ContinuumSoftBodyPinImpl extends BaseObject {
    readonly userData: unknown;
    private _softBody;
    private _breakForce;
    private _maxStretch;
    constructor(world: WorldImpl, handle: L1Handle, softBody: ContinuumSoftBodyImpl, userData?: unknown, breakForce?: number, maxStretch?: number);
    get softBody(): ContinuumSoftBodyImpl;
    get breakForce(): number;
    set breakForce(v: number);
    get maxStretch(): number;
    set maxStretch(v: number);
    _setSoftBody(softBody: ContinuumSoftBodyImpl): void;
    setTarget(target: Vec2, enabled?: boolean): void;
    setLimits(breakForce: number, maxStretch: number): void;
    telemetry(): ContinuumSoftBodyPinTelemetry | null;
    destroy(): void;
    invalidate(): void;
}
export { SOFTBODY_FEATURE, SOFTBODY_HANDLE_TYPE, SOFTBODY_OPCODE };
