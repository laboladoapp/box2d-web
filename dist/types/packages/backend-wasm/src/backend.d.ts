import type { Backend as CoreBackend, ContactDump, ParticleRayHit, ParticleRenderBatch, ParticleSensorReading, ParticleSnapshotBatch, ParticleSurfaceBatch, SnapshotColumns, SoftbodyAdhesionBondsBatch, SoftbodyCutBatch, SoftbodyMeshBatch, SoftbodyMetrics, SoftbodyHitEventBatch, SoftbodyPinBreakEventBatch, SoftbodyPinTelemetryBatch, SoftbodyQueryHitBatch, SoftbodyTearEventBatch, SoftbodyTriangleEnergyBatch, SoftbodyWeldBatch, WorldCounters, WorldProfile } from '../../core/src/backend-contract.js';
export interface WasmModule {
    HEAPU8: Uint8Array;
    HEAPF32: Float32Array;
    HEAPF64: Float64Array;
    _malloc(size: number): number;
    _free(ptr: number): void;
    _cb2v2_world_create(gx: number, gy: number): number;
    _cb2v2_world_create_with_workers(gx: number, gy: number, workerCount: number): number;
    _cb2v2_world_destroy(world: number): void;
    _cb2v2_reserve(world: number, type: number, out: number): number;
    _cb2v2_submit(world: number, bytes: number, size: number, failed: number): number;
    _cb2v2_step(world: number, dt: number, substeps: number): number;
    _cb2v2_snapshot_get(world: number, out: number, capacity: number, required: number): number;
    _cb2v2_joint_snapshot_get(world: number, out: number, capacity: number, required: number): number;
    _cb2v2_events(world: number, out: number, capacity: number, required: number): number;
    _cb2v2_events_filtered?(world: number, mask: number, out: number, capacity: number, required: number): number;
    _cb2v2_query(world: number, payload: number, size: number, out: number, capacity: number, required: number): number;
    _cb2v2_debug_draw(world: number, flags: number, bounds: number, out: number, capacity: number, required: number, strings: number, stringsCapacity: number, stringsRequired: number): number;
    _cb2v2_collider_contacts(world: number, collider: number, out: number, capacity: number, required: number): number;
    _cb2v2_collider_contacts_all?(world: number, collider: number, includeDisabled: number, out: number, capacity: number, required: number): number;
    _cb2v2_contact_modify_set(world: number, fn: number, io: number): number;
    _cb2v2_contacts_dump(world: number, out: number, capacity: number, required: number): number;
    addFunction(fn: (world: number) => void, signature: string): number;
    removeFunction(ptr: number): void;
    wasmTable?: WebAssembly.Table;
    _cb2v2_contact_is_valid(contact: number, out: number): number;
    _cb2v2_contact_data_get(world: number, contact: number, colliderA: number, colliderB: number, points: number): number;
    _cb2v2_world_profile_get(world: number, out: number): number;
    _cb2v2_world_counters_get(world: number, out: number): number;
    _cb2v2_feature_mask(): number;
    _cb2v2_particle_system_snapshot(world: number, system: number, out: number, capacity: number, required: number): number;
    _cb2v2_particle_render_buffers?(world: number, system: number, xyOut: number, rgbaOut: number, capacity: number, required: number): number;
    _cb2v2_particle_surface_buffers?(world: number, system: number, anisoOut: number, foamOut: number, capacity: number, required: number): number;
    _cb2v2_particle_sensor_read?(world: number, system: number, slot: number, out: number): number;
    _cb2v2_particle_query_region(world: number, system: number, lx: number, ly: number, ux: number, uy: number, out: number, capacity: number, required: number): number;
    _cb2v2_particle_ray_cast(world: number, system: number, fx: number, fy: number, tx: number, ty: number, out: number, capacity: number, required: number): number;
    _cb2v2_particle_group_snapshot(world: number, system: number, out: number, capacity: number, required: number): number;
    _cb2v2_softbody_mesh_buffers?(world: number, softbody: number, xyOut: number, velOut: number, capacity: number, required: number): number;
    _cb2v2_softbody_triangles_get?(world: number, softbody: number, trianglesOut: number, capacity: number, required: number): number;
    _cb2v2_softbody_metrics_get?(world: number, softbody: number, out: number): number;
    _cb2v2_softbody_triangle_energy_get?(world: number, softbody: number, energyOut: number, plasticOut: number, capacity: number, required: number): number;
    _cb2v2_softbody_cut_segment?(world: number, softbody: number, ax: number, ay: number, bx: number, by: number, outChildren: number, maxChildren: number, outMigPins: number, outMigOwners: number, maxMigPins: number, outDetPins: number, maxDetPins: number, outResult: number): number;
    _cb2v2_softbody_triangle_materials_get?(world: number, softbody: number, materialsOut: number, capacity: number, required: number): number;
    _cb2v2_softbody_split_maps_get?(world: number, sourceKind: number, eventIndex: number, outVBody: number, outVIdx: number, maxV: number, outTBody: number, outTIdx: number, maxT: number): number;
    _cb2v2_softbody_weld?(world: number, intoSoftbody: number, fromSoftbody: number, maxDistance: number, outMigratedPins: number, maxMigratedPins: number, outVertexMap: number, maxVMap: number, outTriangleMap: number, maxTMap: number, outResult: number): number;
    _cb2v2_softbody_tear_events?(world: number, outEvents: number, capacity: number, required: number): number;
    _cb2v2_softbody_tear_pins_get?(world: number, eventIndex: number, outMigPins: number, outMigOwners: number, maxMigPins: number, outDetPins: number, maxDetPins: number): number;
    _cb2v2_softbody_hit_events?(world: number, outEvents: number, capacity: number, required: number): number;
    _cb2v2_softbody_query?(world: number, queryKind: number, p0x: number, p0y: number, p1x: number, p1y: number, filterPtr: number, targetPtr: number, outHits: number, capacity: number, required: number): number;
    _cb2v2_softbody_pin_telemetry_get?(world: number, softbodyPtr: number, outPins: number, capacity: number, required: number): number;
    _cb2v2_softbody_pin_break_events?(world: number, outEvents: number, capacity: number, required: number): number;
    _cb2v2_softbody_adhesion_bonds_get?(world: number, softbodyPtr: number, outBonds: number, capacity: number, required: number, snapCountPtr: number, snapImpulsePtr: number): number;
}
export interface Snapshot {
    handles: Uint32Array;
    values: Float32Array;
    rotation: Float32Array;
    awake: Uint8Array;
}
export interface SubmitResult {
    status: number;
    failedIndex: number;
}
export interface Backend extends CoreBackend {
}
export interface WasmBackend {
    featureMask(): number;
    createWorld(gx: number, gy: number, workerCount?: number): number;
    destroyWorld(world: number): void;
    reserve(world: number, type: number): Uint32Array;
    submit(world: number, stream: Uint8Array): number;
    step(world: number, dt: number, substeps: number): number;
    snapshot(world: number): Snapshot;
    snapshotView(world: number): Snapshot;
    snapshotColumns(world: number): SnapshotColumns;
    jointSnapshot(world: number): {
        handles: Uint32Array;
        types: Uint32Array;
        values: Float32Array;
    };
    jointSnapshotView(world: number): {
        handles: Uint32Array;
        types: Uint32Array;
        values: Float32Array;
    };
    events(world: number): Uint8Array;
    eventsView(world: number, mask?: number): Uint8Array;
    query(world: number, payload: Uint8Array): Uint8Array;
    queryView(world: number, payload: Uint8Array): Uint8Array;
    submitDetailed(world: number, stream: Uint8Array): SubmitResult;
    debugDraw(world: number, flags: number, bounds?: Float32Array): {
        values: Float32Array;
        strings: Uint8Array;
    };
    colliderContacts(world: number, collider: Uint32Array, includeDisabled?: boolean): Uint32Array;
    contactsDump(world: number): ContactDump;
    setContactModify(world: number, callback?: (io: Float32Array) => void): void;
    contactIsValid(id: Uint32Array): boolean;
    contactData(world: number, id: Uint32Array): {
        colliderA: Uint32Array;
        colliderB: Uint32Array;
        normal: Float32Array;
        pointCount: number;
        points: Float64Array;
        separations: Float32Array;
        impulses: Float32Array;
        tangentImpulses: Float32Array;
        totalNormalImpulses: Float32Array;
        normalVelocities: Float32Array;
    };
    getProfile(world: number): WorldProfile;
    getCounters(world: number): WorldCounters;
    particleSystemSnapshot(world: number, system: Uint32Array): ParticleSnapshotBatch;
    particleRenderView(world: number, system: Uint32Array): ParticleRenderBatch;
    particleSurfaceView(world: number, system: Uint32Array): ParticleSurfaceBatch;
    particleSensorRead(world: number, system: Uint32Array, slot: number): ParticleSensorReading;
    particleQueryRegion(world: number, system: Uint32Array, bounds: Float32Array): ParticleSnapshotBatch;
    particleRayCast(world: number, system: Uint32Array, segment: Float32Array): ParticleRayHit | undefined;
    particleGroupSnapshot(world: number, system: Uint32Array): {
        handles: Uint32Array;
        flags: Uint32Array;
    };
    softbodyMeshView(world: number, softbody: Uint32Array): SoftbodyMeshBatch;
    softbodyMeshSnapshot(world: number, softbody: Uint32Array): SoftbodyMeshBatch;
    softbodyTriangles(world: number, softbody: Uint32Array): Uint32Array;
    softbodyMetrics(world: number, softbody: Uint32Array): SoftbodyMetrics;
    softbodyTriangleEnergy(world: number, softbody: Uint32Array): SoftbodyTriangleEnergyBatch;
    softbodyCutSegment(world: number, softbody: Uint32Array, ax: number, ay: number, bx: number, by: number, minPinCap?: number): SoftbodyCutBatch;
    softbodyTriangleMaterials(world: number, softbody: Uint32Array): Uint8Array;
    softbodyWeld(world: number, intoSoftbody: Uint32Array, fromSoftbody: Uint32Array, maxDistance: number, minPinCap?: number): SoftbodyWeldBatch;
    softbodyTearEvents(world: number): SoftbodyTearEventBatch[];
    softbodyHitEvents(world: number): SoftbodyHitEventBatch[];
    softbodyQuery(world: number, queryKind: number, p0x: number, p0y: number, p1x: number, p1y: number, filterU32x4?: Uint32Array | null, targetSoftbody?: Uint32Array | null): SoftbodyQueryHitBatch[];
    softbodyPinTelemetry(world: number, softbody?: Uint32Array | null): SoftbodyPinTelemetryBatch[];
    softbodyPinBreakEvents(world: number): SoftbodyPinBreakEventBatch[];
    softbodyAdhesionBondsView(world: number, softbody?: Uint32Array | null): SoftbodyAdhesionBondsBatch;
    releaseSlotBuffers(world: number, type: number, slot: number): void;
}
export declare function createBackend(module: WasmModule): WasmBackend;
export declare function createCoreBackend(module: WasmModule): CoreBackend;
