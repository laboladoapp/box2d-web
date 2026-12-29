import type * as L1 from "../../../../gen/l1.js";
import type { BodyImpl } from "../../../core/src/body.js";
import type { ContinuumSoftBodyImpl } from "../../../core/src/softbody.js";
import type { WorldImpl } from "../../../core/src/world.js";
export interface ScreenToWorldMapper {
    screenToWorld(sx: number, sy: number): L1.Vec2;
    /** Optional camera hooks for empty-space panning and wheel zoom. */
    center?: L1.Vec2;
    pixelsPerMeter?: number;
}
export interface PointerDragState {
    readonly active: boolean;
    readonly kind: "none" | "body" | "softbody" | "fluid" | "pan";
    readonly pointerWorld: L1.Vec2 | null;
    readonly anchorWorld: L1.Vec2 | null;
    readonly body: BodyImpl | null;
    readonly softBody: ContinuumSoftBodyImpl | null;
}
export interface PointerDragOptions {
    /** Allow grabbing dynamic rigid bodies via a spring motor joint. Defaults to true. */
    dragBodies?: boolean;
    /** Allow grabbing Continuum2D soft bodies via a pin constraint. Defaults to true. */
    dragSoftBodies?: boolean;
    /** Allow stirring Flux2D particle systems when dragging empty space. Defaults to true. */
    stirParticles?: boolean;
    /** Pan the camera when dragging empty space (requires mapper with mutable `center` & `pixelsPerMeter`). Defaults to false. */
    panOnEmpty?: boolean;
    /** Zoom the camera on mouse wheel (requires mapper with mutable `center` & `pixelsPerMeter`). Defaults to false. */
    zoomOnWheel?: boolean;
    /** Min pixelsPerMeter when zooming. Defaults to 4. */
    minPixelsPerMeter?: number;
    /** Max pixelsPerMeter when zooming. Defaults to 400. */
    maxPixelsPerMeter?: number;
    /** World-space pick radius in meters for rigid-body picking. Defaults to 0.12. */
    pickRadius?: number;
    /** Spring frequency (Hz) for rigid-body dragging. Defaults to 5. */
    hertz?: number;
    /** Spring damping ratio for rigid-body dragging. Defaults to 0.7. */
    dampingRatio?: number;
    /** Maximum spring force multiplier relative to body mass (`max(minMaxForce, mass * forceMultiplier)`). Defaults to 1000. */
    forceMultiplier?: number;
    /** Floor for max spring force in Newtons. Defaults to 200. */
    minMaxForce?: number;
    /** Compliance for soft-body pin dragging. Defaults to 0.002. */
    softBodyCompliance?: number;
    /** Effector slot index [0..7] used when stirring Flux2D particle systems. Defaults to 7. */
    stirEffectorSlot?: number;
    /** Radius (in meters) of the fluid stir brush. Defaults to 0.8. */
    stirRadius?: number;
    /** Strength multiplier for fluid stirring. Defaults to 25. */
    stirStrength?: number;
    /** Optional collision filter for body/softbody picking. */
    filter?: L1.QueryFilter;
    /** Set `element.style.touchAction = 'none'` automatically. Defaults to true. */
    preventTouchScroll?: boolean;
    /** Optional lifecycle callbacks. */
    onGrab?: (state: PointerDragState) => void;
    onMove?: (state: PointerDragState) => void;
    onRelease?: (prev: PointerDragState) => void;
}
export interface PointerDragController {
    readonly state: PointerDragState;
    /** Programmatically begin a drag at a world coordinate (useful for custom input or tests). */
    pointerDownWorld(worldPt: L1.Vec2): boolean;
    /** Programmatically update an active drag to a new world coordinate. */
    pointerMoveWorld(worldPt: L1.Vec2): void;
    /** Programmatically end the active drag. */
    pointerUp(): void;
    /** Detach DOM listeners and clean up any active joints, pins, or anchor body. */
    destroy(): void;
}
/**
 * Matter.js `MouseConstraint`-style pointer interaction for Box2D v3.2 + Continuum2D + Flux2D.
 * - Rigid bodies: creates a spring `motor` joint attached to an internal static anchor body.
 * - Soft bodies: creates a Continuum2D `pin` constraint at the exact picked triangle.
 * - Fluids: drives a directional Flux2D `push` effector along pointer motion.
 */
export declare function createPointerDrag(element: HTMLElement | null, world: WorldImpl, mapper: ScreenToWorldMapper | ((sx: number, sy: number) => L1.Vec2), options?: PointerDragOptions): PointerDragController;
