export interface AdvanceResult {
    /** Access steps. */
    steps: number;
    /** Access alpha. */
    alpha: number;
}
export declare class FixedStepScheduler {
    /** Access dt. */
    readonly dt: number;
    /** Access subSteps. */
    readonly subSteps: number;
    /** Access maxStepsPerFrame. */
    readonly maxStepsPerFrame: number;
    /** Access droppedSteps. */
    droppedSteps: number;
    private accumulator;
    /** Create an instance. */
    constructor(dt?: number, subSteps?: number, maxStepsPerFrame?: number);
    /** Access advance. `maxSteps` can only lower `maxStepsPerFrame` for this frame. */
    advance(frameSeconds: number, maxSteps?: number): AdvanceResult;
}
