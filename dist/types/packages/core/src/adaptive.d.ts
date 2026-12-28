/** What one rendered frame spent on physics. */
export interface FrameLoad {
    /** Time since the previous frame, in seconds. */
    frameSeconds: number;
    /** Fixed steps run in this frame. */
    steps: number;
    /** Time spent inside `world.step` in this frame, in milliseconds. */
    stepMs: number;
    /** Time spent on the steps including callbacks that run for each step, in milliseconds. */
    loopMs: number;
    /** RMS particle speed divided by the particle diameter, in 1/s. Called only when needed. */
    relativeFluidSpeed(): number;
}
/** What the current device can keep up with. */
export interface AdaptiveSettings {
    /** 1 solves the fluid on every rigid substep, 2 on every other one. */
    fluidSubstepDivider: 1 | 2;
    /** Upper bound of catch-up steps in one frame. */
    maxStepsPerFrame: number;
}
/**
 * Lowers fluid accuracy while the device cannot keep up and restores it when it can.
 * A frame that is on time never triggers a change, whatever the step costs.
 */
export declare class AdaptiveQuality {
    private readonly fullMaxSteps;
    private divider;
    private stepMs;
    private overload;
    private headroom;
    private calm;
    private sinceCalmCheck;
    private settling;
    private retryIn;
    private retryDelay;
    private dropping;
    private capped;
    private fits;
    private frameMs;
    private loopMs;
    private steps;
    constructor(fullMaxSteps?: number);
    /** Current settings. */
    get settings(): AdaptiveSettings;
    /** Record one frame. Returns true when `settings` changed. */
    update(load: FrameLoad): boolean;
    private updateCap;
    /**
     * Whether the game would reach full speed without the cap. A frame of T ms needs T / DT steps, so with c ms per step
     * and r ms for the rest of the frame it settles at T = r / (1 - c / DT).
     */
    private fullSpeedFits;
    private reduce;
    private restore;
}
