import type { WorldImpl } from "./world.js";
import type * as L1 from "../../../gen/l1.js";
export declare class RulesImpl implements L1.Rules {
    private readonly world;
    constructor(world: WorldImpl);
    oneWayPlatform(c: L1.Collider, u: L1.Vec2): void;
    disablePair(a: L1.Collider, b: L1.Collider): void;
    frictionMix(m: "geometric" | "min" | "max" | "mul" | "avg" | {
        constant: number;
    }): void;
    restitutionMix(m: "max" | "min" | "mul" | "avg" | {
        constant: number;
    }): void;
    clear(c?: L1.Collider): void;
}
