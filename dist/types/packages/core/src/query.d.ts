import type { WorldImpl } from "./world.js";
import type * as L1 from "../../../gen/l1.js";
import { ColliderImpl } from "./collider.js";
export declare class QueryImpl implements L1.Query {
    private readonly world;
    private readonly qBuf;
    private readonly fast;
    private readonly fastDv;
    private readonly v38;
    private readonly v54;
    private readonly v59;
    private cachedBuf;
    private cachedView;
    constructor(world: WorldImpl);
    private run;
    private exec;
    private putFilter;
    private put2VecFilter;
    private viewOf;
    private decodeHits;
    private decodeColliders;
    rayCastClosest(o: L1.Vec2, t: L1.Vec2, f?: L1.QueryFilter): L1.RayHit | null;
    rayCastAll(o: L1.Vec2, t: L1.Vec2, f?: L1.QueryFilter, max?: number): L1.RayHit[];
    overlapAABB(l: L1.Vec2, u: L1.Vec2, f?: L1.QueryFilter): ColliderImpl[];
    overlapShape(g: L1.Geometry, xf: L1.Transform, f?: L1.QueryFilter): ColliderImpl[];
    shapeCast(g: L1.Geometry, xf: L1.Transform, t: L1.Vec2, f?: L1.QueryFilter): L1.RayHit[];
    pointQuery(p: L1.Vec2, f?: L1.QueryFilter): ColliderImpl[];
}
