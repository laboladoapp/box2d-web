export interface WorldProfile {
  step: number; pairs: number; collide: number; solve: number; solverSetup: number;
  constraints: number; prepareConstraints: number; integrateVelocities: number;
  warmStart: number; solveImpulses: number; integratePositions: number;
  relaxImpulses: number; restitution: number; storeImpulses: number;
  splitIslands: number; transforms: number; sensorHits: number; jointEvents: number;
  hitEvents: number; refit: number; bullets: number; sleepIslands: number; sensors: number;
}

export interface WorldCounters {
  byteCount: bigint; bodyCount: number; shapeCount: number; contactCount: number;
  jointCount: number; islandCount: number; stackUsed: number; staticTreeHeight: number;
  treeHeight: number; taskCount: number; colorCounts: number[];
  awakeContactCount: number; recycledContactCount: number;
}

export interface SnapshotColumns {
  count: number;
  handles: Uint32Array;
  x: Float32Array;
  y: Float32Array;
  angle: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  av: Float32Array;
  awake: Uint8Array;
  rc: Float32Array;
  rs: Float32Array;
}

export interface SoftbodyMeshBatch {
  vertexCount: number;
  positions: Float32Array;
  velocities: Float32Array;
}

export interface SoftbodyMetrics {
  vertexCount: number;
  triangleCount: number;
  boundaryEdgeCount: number;
  simdBackendId: number;
  restArea: number;
  currentArea: number;
  minDetF: number;
  totalEnergy: number;
  momentumX: number;
  momentumY: number;
  awake: boolean;
}

export interface SoftbodyTriangleEnergyBatch {
  triangleCount: number;
  energyDensity: Float32Array;
  plasticStrain: Float32Array;
}

export interface SoftbodyCutBatch {
  createdSplits: number;
  childHandles: Uint32Array;
  migratedPinHandles: Uint32Array;
  migratedPinOwners: Uint32Array;
  detachedPinHandles: Uint32Array;
  vertexMapBodies?: Uint32Array;
  vertexMapIndices?: Uint32Array;
  triangleMapBodies?: Uint32Array;
  triangleMapIndices?: Uint32Array;
}

export interface SoftbodyWeldBatch {
  weldedVertices: number;
  weldedEdges: number;
  migratedPinHandles: Uint32Array;
  vertexMap: Int32Array;
  triangleMap: Int32Array;
}

export interface SoftbodyHitEventBatch {
  softBodyHandle: Uint32Array;
  otherKind: number;
  otherHandle: Uint32Array;
  pointX: number;
  pointY: number;
  normalX: number;
  normalY: number;
  approachSpeed: number;
  impulse: number;
  triangleIndex: number;
  w0: number;
  w1: number;
  w2: number;
}

export interface SoftbodyTearEventBatch extends SoftbodyCutBatch {
  parentHandle: Uint32Array;
}

export interface SoftbodyQueryHitBatch {
  softBodyHandle: Uint32Array;
  pointX: number;
  pointY: number;
  normalX: number;
  normalY: number;
  fraction: number;
  triangleIndex: number;
  w0: number;
  w1: number;
  w2: number;
}

export interface SoftbodyPinTelemetryBatch {
  pinHandle: Uint32Array;
  forceX: number;
  forceY: number;
  forceMag: number;
  stretch: number;
  anchorX: number;
  anchorY: number;
  targetX: number;
  targetY: number;
}

export interface SoftbodyPinBreakEventBatch {
  pinHandle: Uint32Array;
  softBodyHandle: Uint32Array;
  forceX: number;
  forceY: number;
  forceMag: number;
  stretch: number;
  reason: number;
}

export interface SoftbodyAdhesionBondsBatch {
  count: number;
  /**
   * Packed Float32Array `[ax, ay, bx, by, ratio, ...]` with length `count * 5`.
   * On WASM, this view aliases a backend-owned scratch buffer and is valid only until the next
   * `softbodyAdhesionBondsView()` call on the same backend or WASM heap growth; copy via `.slice()` to retain.
   */
  bonds: Float32Array;
  snapCount: number;
  snapImpulse: number;
}

/**
 * Per-particle fluid surface rendering attributes produced by Flux2D (aligned 1:1 with `ParticleRenderBatch.positions`).
 */
export interface ParticleSurfaceBatch {
  /** Number of active particles `N` in this system. */
  count: number;
  /**
   * Packed 3-float tuples `[cosTheta, sinTheta, stretchRatio]` per particle (`length = count * 3`).
   *
   * **Important**: These 3 floats are `(majorAxisX, majorAxisY, aspectRatio)` — **NOT** a symmetric 2x2 matrix `(xx, xy, yy)`:
   * - `anisotropy[3 * i + 0] = cosTheta` and `anisotropy[3 * i + 1] = sinTheta`: unit major-axis direction vector `(cosθ, sinθ)` (`cos²θ + sin²θ = 1`).
   * - `anisotropy[3 * i + 2] = stretchRatio`: major-to-minor elongation ratio `>= 1.0`:
   *   - Fluid surface / neighborhood PCA (`>= 3` neighbors): clamped to `[1.0, 3.0]`.
   *   - Fast isolated spray droplets: velocity-aligned, clamped to `[1.0, 2.8]`.
   *   - Slow isolated particles, `WALL` / `POWDER` particles, or JS fallback: `[1.0, 0.0, 1.0]` (`θ = 0°`, isotropic `ratio = 1.0`).
   */
  anisotropy: Float32Array;
  /**
   * Per-particle scalar foam / whitecap intensity (`length = count`), clamped to `[0.0, 1.0]`.
   * Generated at high-shear / cresting regions and decays exponentially (`exp(-1.85 * dt)`).
   */
  foam: Float32Array;
}

export interface ParticleSensorReading {
  signedMassFlux: number;
  instantaneousFluxRate: number;
  signedCrossingCount: number;
  bandParticleCount: number;
  bandMass: number;
  meanSpeed: number;
  phaseCounts: Uint32Array;
}

export interface Backend {
  readonly crossings: number;
  resetCrossings(): void;
  featureMask(): number;
  createWorld(gx: number, gy: number, workerCount?: number): number;
  destroyWorld(world: number): void;
  reserve(world: number, type: number): Uint32Array;
  submit(world: number, stream: Uint8Array): number;
  submitDetailed(world: number, stream: Uint8Array): { status: number; failedIndex: number };
  step(world: number, dt: number, substeps: number): number;
  snapshot(world: number): { handles: Uint32Array; values: Float32Array; rotation: Float32Array; awake: Uint8Array };
  snapshotView?(world: number): { handles: Uint32Array; values: Float32Array; rotation: Float32Array; awake: Uint8Array };
  snapshotColumns?(world: number): SnapshotColumns;
  jointSnapshot(world: number): { handles: Uint32Array; types: Uint32Array; values: Float32Array };
  jointSnapshotView?(world: number): { handles: Uint32Array; types: Uint32Array; values: Float32Array };
  events(world: number): Uint8Array;
  eventsView?(world: number, mask?: number): Uint8Array;
  query(world: number, payload: Uint8Array): Uint8Array;
  queryView?(world: number, payload: Uint8Array): Uint8Array;
  debugDraw(world: number, flags: number, bounds?: Float32Array): { values: Float32Array; strings: Uint8Array };
  colliderContacts(world: number, collider: Uint32Array, includeDisabled?: boolean): Uint32Array;
  contactsDump?(world: number): ContactDump;
  setContactModify?(world: number, callback?: (io: Float32Array) => void): void;
  contactIsValid(id: Uint32Array): boolean;
  contactData(world: number, id: Uint32Array): { colliderA: Uint32Array; colliderB: Uint32Array; normal: Float32Array; pointCount: number; points: Float64Array; separations: Float32Array; impulses: Float32Array; tangentImpulses?: Float32Array; totalNormalImpulses?: Float32Array; normalVelocities?: Float32Array };
  getProfile(world: number): WorldProfile;
  getCounters(world: number): WorldCounters;
  particleSystemSnapshot(world: number, system: Uint32Array): ParticleSnapshotBatch;
  particleRenderView?(world: number, system: Uint32Array): ParticleRenderBatch;
  particleSurfaceView?(world: number, system: Uint32Array): ParticleSurfaceBatch;
  particleSensorRead?(world: number, system: Uint32Array, slot: number): ParticleSensorReading;
  particleQueryRegion(world: number, system: Uint32Array, bounds: Float32Array): ParticleSnapshotBatch;
  particleRayCast(world: number, system: Uint32Array, segment: Float32Array): ParticleRayHit | undefined;
  particleGroupSnapshot(world: number, system: Uint32Array): ParticleGroupSnapshotBatch;
  softbodyMeshSnapshot?(world: number, softbody: Uint32Array): SoftbodyMeshBatch;
  softbodyMeshView?(world: number, softbody: Uint32Array): SoftbodyMeshBatch;
  softbodyTriangles?(world: number, softbody: Uint32Array): Uint32Array;
  softbodyMetrics?(world: number, softbody: Uint32Array): SoftbodyMetrics;
  softbodyTriangleEnergy?(world: number, softbody: Uint32Array): SoftbodyTriangleEnergyBatch;
  softbodyCutSegment?(world: number, softbody: Uint32Array, ax: number, ay: number, bx: number, by: number, minPinCap?: number): SoftbodyCutBatch;
  softbodyTriangleMaterials?(world: number, softbody: Uint32Array): Uint8Array;
  softbodyWeld?(world: number, intoSoftbody: Uint32Array, fromSoftbody: Uint32Array, maxDistance: number, minPinCap?: number): SoftbodyWeldBatch;
  softbodyTearEvents?(world: number): SoftbodyTearEventBatch[];
  softbodyHitEvents?(world: number): SoftbodyHitEventBatch[];
  softbodyQuery?(
    world: number,
    queryKind: number,
    p0x: number,
    p0y: number,
    p1x: number,
    p1y: number,
    filterU32x4?: Uint32Array | null,
    targetSoftbody?: Uint32Array | null,
  ): SoftbodyQueryHitBatch[];
  softbodyPinTelemetry?(world: number, softbody?: Uint32Array | null): SoftbodyPinTelemetryBatch[];
  softbodyPinBreakEvents?(world: number): SoftbodyPinBreakEventBatch[];
  softbodyAdhesionBondsView?(world: number, softbody?: Uint32Array | null): SoftbodyAdhesionBondsBatch;
  releaseSlotBuffers?(world: number, type: number, slot: number): void;
}

export interface ParticleRenderBatch {
  count: number;
  positions: Float32Array;
  colors: Uint8Array;
}

export interface ParticleGroupSnapshotBatch { handles: Uint32Array; flags: Uint32Array }

export interface ParticleSnapshotBatch {
  handles: Uint32Array;
  groups: Uint32Array;
  values: Float32Array;
  flags: Uint32Array;
  colors: Uint8Array;
}

export interface ParticleRayHit {
  handle: Uint32Array;
  point: Float32Array;
  normal: Float32Array;
  fraction: number;
}

export interface ContactDump { count: number; data: Float32Array }
