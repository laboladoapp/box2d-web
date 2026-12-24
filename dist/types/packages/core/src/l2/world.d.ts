export interface WorldProfile {
    step: number;
    pairs: number;
    collide: number;
    solve: number;
    solverSetup: number;
    constraints: number;
    prepareConstraints: number;
    integrateVelocities: number;
    warmStart: number;
    solveImpulses: number;
    integratePositions: number;
    relaxImpulses: number;
    restitution: number;
    storeImpulses: number;
    splitIslands: number;
    transforms: number;
    sensorHits: number;
    jointEvents: number;
    hitEvents: number;
    refit: number;
    bullets: number;
    sleepIslands: number;
    sensors: number;
}
export interface WorldCounters {
    byteCount: bigint;
    bodyCount: number;
    shapeCount: number;
    contactCount: number;
    jointCount: number;
    islandCount: number;
    stackUsed: number;
    staticTreeHeight: number;
    treeHeight: number;
    taskCount: number;
    colorCounts: number[];
    awakeContactCount: number;
    recycledContactCount: number;
}
export interface WorldL2 {
    getProfile(): WorldProfile;
    getCounters(): WorldCounters;
}
