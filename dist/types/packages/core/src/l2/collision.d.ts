export interface CollisionWasmModule {
    HEAPU8: Uint8Array;
    _malloc(size: number): number;
    _free(ptr: number): void;
    _cb2v2_collision(input: number, size: number, output: number, capacity: number, required: number): number;
}
export interface Vec2 {
    x: number;
    y: number;
}
export interface Rot {
    c: number;
    s: number;
}
export interface Hull {
    points: Vec2[];
    count: number;
}
export interface Polygon {
    vertices: Vec2[];
    normals: Vec2[];
    centroid: Vec2;
    radius: number;
    count: number;
}
export interface Circle {
    center: Vec2;
    radius: number;
}
export interface Capsule {
    center1: Vec2;
    center2: Vec2;
    radius: number;
}
export interface Segment {
    point1: Vec2;
    point2: Vec2;
}
export interface Transform {
    position: Vec2;
    rotation: Rot;
}
export interface MassData {
    mass: number;
    center: Vec2;
    rotationalInertia: number;
}
export interface AABB {
    lowerBound: Vec2;
    upperBound: Vec2;
}
export interface RayCastInput {
    origin: Vec2;
    translation: Vec2;
    maxFraction: number;
}
export interface CastOutput {
    normal: Vec2;
    point: Vec2;
    fraction: number;
    iterations: number;
    hit: boolean;
}
export interface ShapeProxy {
    points: Vec2[];
    count: number;
    radius: number;
}
export interface ShapeCastInput {
    proxy: ShapeProxy;
    translation: Vec2;
    maxFraction: number;
    canEncroach: boolean;
}
export interface SimplexCache {
    count: number;
    indexA: number[];
    indexB: number[];
}
export interface DistanceOutput {
    pointA: Vec2;
    pointB: Vec2;
    normal: Vec2;
    distance: number;
    iterations: number;
    simplexCount: number;
    cache: SimplexCache;
}
export interface ShapeCastPairInput {
    proxyA: ShapeProxy;
    proxyB: ShapeProxy;
    transform: Transform;
    translationB: Vec2;
    maxFraction: number;
    canEncroach: boolean;
}
export interface Sweep {
    localCenter: Vec2;
    c1: Vec2;
    c2: Vec2;
    q1: Rot;
    q2: Rot;
}
export interface TOIOutput {
    state: number;
    point: Vec2;
    normal: Vec2;
    fraction: number;
}
export interface LocalManifoldPoint {
    point: Vec2;
    separation: number;
    id: number;
}
export interface LocalManifold {
    normal: Vec2;
    points: [LocalManifoldPoint, LocalManifoldPoint];
    pointCount: number;
    cache?: SimplexCache;
}
export interface ChainSegment {
    ghost1: Vec2;
    segment: Segment;
    ghost2: Vec2;
    chainId: number;
}
export interface ChainResult {
    status: number;
    chains: Vec2[][];
}
export interface SegmentDistanceResult {
    closest1: Vec2;
    closest2: Vec2;
    fraction1: number;
    fraction2: number;
    distanceSquared: number;
}
export interface TreeProxy {
    id: number;
    userData: bigint;
}
export interface TreeStats {
    nodeVisits: number;
    leafVisits: number;
    proxies: TreeProxy[];
}
export interface BoxCastInput {
    box: AABB;
    translation: Vec2;
    maxFraction: number;
}
export interface DynamicTreeApi {
    createDynamicTree(proxyCapacity: number): number;
    destroyDynamicTree(tree: number): void;
    createTreeProxy(tree: number, aabb: AABB, categoryBits: bigint, userData: bigint): number;
    destroyTreeProxy(tree: number, proxy: number): void;
    moveTreeProxy(tree: number, proxy: number, aabb: AABB): void;
    setTreeCategoryBits(tree: number, proxy: number, categoryBits: bigint): void;
    getTreeCategoryBits(tree: number, proxy: number): bigint;
    queryTree(tree: number, aabb: AABB, maskBits: bigint): TreeStats;
    queryTreeAll(tree: number, aabb: AABB): TreeStats;
    castTreeRay(tree: number, input: RayCastInput, maskBits: bigint): TreeStats;
    castTreeBox(tree: number, input: BoxCastInput, maskBits: bigint): TreeStats;
    getTreeHeight(tree: number): number;
    getTreeAreaRatio(tree: number): number;
    getTreeRootBounds(tree: number): AABB;
    getTreeProxyCount(tree: number): number;
    getTreeByteCount(tree: number): number;
    getTreeUserData(tree: number, proxy: number): bigint;
    getTreeAABB(tree: number, proxy: number): AABB;
    validateTree(tree: number): void;
}
export interface CollisionApi {
    computeHull(points: readonly Vec2[]): Hull;
    validateHull(hull: Hull): boolean;
    makePolygon(hull: Hull, radius: number): Polygon;
    makeOffsetPolygon(hull: Hull, position: Vec2, rotation: Rot): Polygon;
    makeOffsetRoundedPolygon(hull: Hull, radius: number, position: Vec2, rotation: Rot): Polygon;
    makeSquare(halfWidth: number): Polygon;
    makeBox(halfWidth: number, halfHeight: number): Polygon;
    makeRoundedBox(halfWidth: number, halfHeight: number, radius: number): Polygon;
    makeOffsetBox(halfWidth: number, halfHeight: number, center: Vec2, rotation: Rot): Polygon;
    makeOffsetRoundedBox(halfWidth: number, halfHeight: number, radius: number, center: Vec2, rotation: Rot): Polygon;
    computeCircleMass(shape: Circle, density: number): MassData;
    computeCapsuleMass(shape: Capsule, density: number): MassData;
    computePolygonMass(shape: Polygon, density: number): MassData;
    computeCircleAABB(shape: Circle, transform: Transform): AABB;
    computeCapsuleAABB(shape: Capsule, transform: Transform): AABB;
    computePolygonAABB(shape: Polygon, transform: Transform): AABB;
    computeSegmentAABB(shape: Segment, transform: Transform): AABB;
    pointInCircle(shape: Circle, point: Vec2): boolean;
    pointInCapsule(shape: Capsule, point: Vec2): boolean;
    pointInPolygon(shape: Polygon, point: Vec2): boolean;
    rayCastCircle(shape: Circle, input: RayCastInput): CastOutput;
    rayCastCapsule(shape: Capsule, input: RayCastInput): CastOutput;
    rayCastSegment(shape: Segment, input: RayCastInput, oneSided: boolean): CastOutput;
    rayCastPolygon(shape: Polygon, input: RayCastInput): CastOutput;
    shapeCastCircle(shape: Circle, input: ShapeCastInput): CastOutput;
    shapeCastCapsule(shape: Capsule, input: ShapeCastInput): CastOutput;
    shapeCastSegment(shape: Segment, input: ShapeCastInput): CastOutput;
    shapeCastPolygon(shape: Polygon, input: ShapeCastInput): CastOutput;
    transformPolygon(transform: Transform, polygon: Polygon): Polygon;
    isValidRay(input: RayCastInput): boolean;
    makeProxy(points: readonly Vec2[], radius: number): ShapeProxy;
    makeOffsetProxy(points: readonly Vec2[], radius: number, position: Vec2, rotation: Rot): ShapeProxy;
    segmentDistance(p1: Vec2, q1: Vec2, p2: Vec2, q2: Vec2): SegmentDistanceResult;
    shapeDistance(input: {
        proxyA: ShapeProxy;
        proxyB: ShapeProxy;
        transform: Transform;
        useRadii: boolean;
    }, cache?: SimplexCache): DistanceOutput;
    shapeCastPair(input: ShapeCastPairInput): CastOutput;
    getSweepTransform(sweep: Sweep, time: number): Transform;
    timeOfImpact(input: {
        proxyA: ShapeProxy;
        proxyB: ShapeProxy;
        sweepA: Sweep;
        sweepB: Sweep;
        maxFraction: number;
    }): TOIOutput;
    collideCircles(a: Circle, b: Circle, transform: Transform): LocalManifold;
    collideCapsuleAndCircle(a: Capsule, b: Circle, transform: Transform): LocalManifold;
    collideSegmentAndCircle(a: Segment, b: Circle, transform: Transform): LocalManifold;
    collidePolygonAndCircle(a: Polygon, b: Circle, transform: Transform): LocalManifold;
    collideCapsules(a: Capsule, b: Capsule, transform: Transform): LocalManifold;
    collideSegmentAndCapsule(a: Segment, b: Capsule, transform: Transform): LocalManifold;
    collidePolygonAndCapsule(a: Polygon, b: Capsule, transform: Transform): LocalManifold;
    collidePolygons(a: Polygon, b: Polygon, transform: Transform): LocalManifold;
    collideSegmentAndPolygon(a: Segment, b: Polygon, transform: Transform): LocalManifold;
    collideChainSegmentAndCircle(a: ChainSegment, b: Circle, transform: Transform): LocalManifold;
    collideChainSegmentAndCapsule(a: ChainSegment, b: Capsule, transform: Transform, cache?: SimplexCache): LocalManifold;
    collideChainSegmentAndPolygon(a: ChainSegment, b: Polygon, transform: Transform, cache?: SimplexCache): LocalManifold;
    computeChains(polygons: readonly Polygon[], weldTolerance: number): ChainResult;
}
export declare function createCollisionApi(module: CollisionWasmModule): CollisionApi;
export declare function createDynamicTreeApi(module: CollisionWasmModule): DynamicTreeApi;
