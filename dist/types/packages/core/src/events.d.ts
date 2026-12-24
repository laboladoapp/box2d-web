import type { WorldImpl } from "./world.js";
import type * as L1 from "../../../gen/l1.js";
import type { ContinuumSoftBodyCutResult, ContinuumSoftBodyImpl } from "./softbody.js";
export declare class EventsImpl implements L1.WorldEvents {
    private readonly world;
    private listeners;
    private activeCount;
    private mask;
    constructor(world: WorldImpl);
    hasListeners(): boolean;
    listenerMask(): number;
    on(type: "contactBegin", cb: (a: L1.Collider, b: L1.Collider, m: L1.ContactData) => void): () => void;
    on(type: "contactEnd", cb: (a: L1.Collider, b: L1.Collider) => void): () => void;
    on(type: "contactHit", cb: (a: L1.Collider, b: L1.Collider, p: L1.Vec2, n: L1.Vec2, s: number) => void): () => void;
    on(type: "sensorBegin" | "sensorEnd", cb: (a: L1.Collider, b: L1.Collider) => void): () => void;
    on(type: "jointBreak", cb: (j: L1.Joint, f: number, t: number) => void): () => void;
    on(type: "bodyMove", cb: (body: L1.Body, transform: L1.Transform, fellAsleep: boolean) => void): () => void;
    on(type: "softBodyTear", cb: (parent: ContinuumSoftBodyImpl, result: ContinuumSoftBodyCutResult) => void): () => void;
    dispatch(bytes: Uint8Array): void;
    _emitSoftBodyTear(parent: ContinuumSoftBodyImpl, result: ContinuumSoftBodyCutResult): void;
}
