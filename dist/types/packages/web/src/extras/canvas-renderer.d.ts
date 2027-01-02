import type * as L1 from "../../../../gen/l1.js";
import type { BodyImpl } from "../../../core/src/body.js";
import type { ContinuumSoftBodyImpl } from "../../../core/src/softbody.js";
import type { WorldImpl } from "../../../core/src/world.js";
import type { PointerDragController, ScreenToWorldMapper } from "./pointer-drag.js";
export interface BodySprite {
    /** Any CanvasImageSource (HTMLImageElement, HTMLCanvasElement, ImageBitmap, OffscreenCanvas). */
    image: CanvasImageSource;
    /** Sprite width in world meters. */
    width: number;
    /** Sprite height in world meters. */
    height: number;
    /** Local offset from the body origin in meters. Defaults to `{ x: 0, y: 0 }`. */
    offset?: L1.Vec2;
    /** Local rotation offset in radians. Defaults to 0. */
    angleOffset?: number;
    /** Opacity in [0, 1]. Defaults to 1. */
    alpha?: number;
}
export interface SoftBodyStyle {
    fillStyle?: string;
    strokeStyle?: string;
    lineWidth?: number;
    wireframe?: boolean;
}
export interface CanvasRendererOptions {
    /** Initial camera center in world meters. Defaults to `{ x: 0, y: 0 }`. */
    center?: L1.Vec2;
    /** Initial zoom in CSS pixels per meter. Defaults to 40. */
    pixelsPerMeter?: number;
    /** Background CSS color, or `null` to leave canvas transparent. Defaults to `'#0f172a'`. */
    background?: string | null;
    /** Draw a metric background grid. Defaults to true. */
    showGrid?: boolean;
    /** Metric grid spacing in meters. Defaults to 1. */
    gridStep?: number;
    /** Grid line color. Defaults to `'rgba(148, 163, 184, 0.12)'`. */
    gridColor?: string;
    /** Origin axis line color. Defaults to `'rgba(148, 163, 184, 0.28)'`. */
    axisColor?: string;
    /** Draw Box2D shapes via `world.debugDraw`. Defaults to true. */
    showShapes?: boolean;
    /** Draw Box2D joints. Defaults to true. */
    showJoints?: boolean;
    /** Draw shape AABBs. Defaults to false. */
    showAabbs?: boolean;
    /** Draw contact points. Defaults to false. */
    showContacts?: boolean;
    /** Draw contact normals. Defaults to false. */
    showContactNormals?: boolean;
    /** Draw body mass centers. Defaults to false. */
    showMass?: boolean;
    /** Draw wireframe outlines only (skip shape fills). Defaults to false. */
    wireframes?: boolean;
    /** Fill alpha for Box2D solid shapes in [0, 1]. Defaults to 0.35. */
    fillAlpha?: number;
    /** Stroke line width in CSS pixels. Defaults to 1.5. */
    lineWidth?: number;
    /** Draw Flux2D particle systems automatically. Defaults to true. */
    showParticles?: boolean;
    /** Draw Continuum2D soft bodies automatically. Defaults to true. */
    showSoftBodies?: boolean;
    /** Default style for Continuum2D soft bodies. */
    softBodyStyle?: SoftBodyStyle;
    /** Optional PointerDragController whose active spring tether will be rendered. */
    pointerDrag?: PointerDragController | null;
    /** Tether stroke color for active PointerDrag. Defaults to `'#38bdf8'`. */
    dragTetherColor?: string;
    /** Match canvas backing store resolution to `devicePixelRatio`. Defaults to true. */
    useDevicePixelRatio?: boolean;
    /** Optional custom draw hook invoked after physics rendering (in canvas CSS pixel coordinates). */
    onAfterDraw?: (ctx: CanvasRenderingContext2D, renderer: CanvasRenderer) => void;
}
export declare class CanvasRenderer implements ScreenToWorldMapper {
    readonly canvas: HTMLCanvasElement;
    readonly ctx: CanvasRenderingContext2D;
    readonly world: WorldImpl;
    center: L1.Vec2;
    pixelsPerMeter: number;
    background: string | null;
    showGrid: boolean;
    gridStep: number;
    gridColor: string;
    axisColor: string;
    showShapes: boolean;
    showJoints: boolean;
    showAabbs: boolean;
    showContacts: boolean;
    showContactNormals: boolean;
    showMass: boolean;
    wireframes: boolean;
    fillAlpha: number;
    lineWidth: number;
    showParticles: boolean;
    showSoftBodies: boolean;
    softBodyStyle: Required<SoftBodyStyle>;
    pointerDrag: PointerDragController | null;
    dragTetherColor: string;
    useDevicePixelRatio: boolean;
    onAfterDraw?: (ctx: CanvasRenderingContext2D, renderer: CanvasRenderer) => void;
    private readonly sprites;
    private readonly softBodyStyles;
    private readonly decoder;
    private cssWidth;
    private cssHeight;
    private dpr;
    private rafId;
    constructor(canvas: HTMLCanvasElement, world: WorldImpl, options?: CanvasRendererOptions);
    /** Logical canvas width in CSS pixels. */
    get width(): number;
    /** Logical canvas height in CSS pixels. */
    get height(): number;
    /** Explicitly resize the canvas in CSS pixels (and scale backing store by DPR if enabled). */
    resize(width: number, height: number): void;
    /** Synchronize canvas dimensions with its CSS layout box (or explicit width/height attributes). */
    syncSize(): void;
    /** Convert world coordinates (meters, Y-up) to canvas CSS pixels (Y-down). */
    worldToScreen(p: L1.Vec2): L1.Vec2;
    /** Convert canvas CSS pixel coordinates (Y-down) to world meters (Y-up). */
    screenToWorld(sx: number, sy: number): L1.Vec2;
    /** Frame a world-space bounding box inside the viewport with optional padding in CSS pixels. */
    fitBounds(min: L1.Vec2, max: L1.Vec2, paddingPx?: number): void;
    /** Attach or remove a sprite image rendered at `body`'s transform. */
    setBodySprite(body: BodyImpl, sprite: BodySprite | null): void;
    /** Override fill/stroke styling for a specific Continuum2D soft body. */
    setSoftBodyStyle(softBody: ContinuumSoftBodyImpl, style: SoftBodyStyle | null): void;
    /** Render one complete frame of the world onto the canvas. */
    render(): void;
    /** Optional convenience loop that calls `onStep?.(dt)` and `this.render()` via `requestAnimationFrame`. */
    start(onStep?: (dtSeconds: number) => void): void;
    /** Stop the convenience RAF loop if running. */
    stop(): void;
    destroy(): void;
    private sx;
    private sy;
    private drawGrid;
    private drawDebugWorld;
    private drawSprites;
    private drawSoftBodies;
    private drawParticles;
    private drawPointerTether;
}
/** Factory shorthand for `new CanvasRenderer(canvas, world, options)`. */
export declare function createCanvasRenderer(canvas: HTMLCanvasElement, world: WorldImpl, options?: CanvasRendererOptions): CanvasRenderer;
