export interface QueryStatsWasmModule {
    HEAPU8: Uint8Array;
    _malloc(size: number): number;
    _free(ptr: number): void;
    _cb2v2_l2_query_stats(world: number, reset: number, output: number): number;
    _cb2v2_l2_query_circle_cast_closest(world: number, x: number, y: number, dx: number, dy: number, filterKind: number, output: number): number;
    _cb2v2_l2_query_overlap_aabb_count(world: number, x: number, y: number, lx: number, ly: number, ux: number, uy: number, filterKind: number, output: number): number;
}
export interface TreeVisitStats {
    nodeVisits: number;
    leafVisits: number;
}
export interface WorldQueryVisitStats {
    ray: TreeVisitStats;
    cast: TreeVisitStats;
    overlap: TreeVisitStats;
}
export interface QueryStatsWorld {
    native: number;
}
export interface QueryStatsApi {
    readQueryVisitStats(world: QueryStatsWorld, reset?: boolean): WorldQueryVisitStats;
    castCircleClosest(world: QueryStatsWorld, origin: {
        x: number;
        y: number;
    }, translation: {
        x: number;
        y: number;
    }, categoryOneOnly?: boolean): {
        hit: boolean;
        nodeVisits: number;
        leafVisits: number;
    };
    overlapAabbCount(world: QueryStatsWorld, origin: {
        x: number;
        y: number;
    }, box: {
        lower: {
            x: number;
            y: number;
        };
        upper: {
            x: number;
            y: number;
        };
    }, categoryOneOnly?: boolean): {
        count: number;
        nodeVisits: number;
        leafVisits: number;
    };
}
export declare function createQueryStatsApi(module: QueryStatsWasmModule): QueryStatsApi;
