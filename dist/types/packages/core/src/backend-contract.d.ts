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
}

export interface SoftbodyTearEventBatch extends SoftbodyCutBatch {
  parentHandle: Uint32Array;
}

export interface ParticleSurfaceBatch {
  count: number;
  anisotropy: Float32Array;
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
  colliderContacts(world: number, collider: Uint32Array): Uint32Array;
  contactIsValid(id: Uint32Array): boolean;
  contactData(world: number, id: Uint32Array): { colliderA: Uint32Array; colliderB: Uint32Array; normal: Float32Array; pointCount: number; points: Float64Array; separations: Float32Array; impulses: Float32Array };
  getProfile(world: number): import("./l2/world.js").WorldProfile;
  getCounters(world: number): import("./l2/world.js").WorldCounters;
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
  softbodyCutSegment?(world: number, softbody: Uint32Array, ax: number, ay: number, bx: number, by: number): SoftbodyCutBatch;
  softbodyTearEvents?(world: number): SoftbodyTearEventBatch[];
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
