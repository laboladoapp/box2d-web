import type { L1Handle } from "../../../gen/l1-wire.js";
import type * as L1 from "../../../gen/l1.js";
import { BaseObject } from "./cache.js";
import { BodyImpl } from "./body.js";
export declare class ColliderImpl extends BaseObject implements L1.Collider {
    readonly body: BodyImpl;
    private s;
    constructor(body: BodyImpl, h: L1Handle, d: L1.ColliderDef);
    private set;
    get geometry(): L1.Geometry;
    get _geometry(): L1.Geometry;
    get _density(): number;
    get _isSensor(): boolean;
    setGeometry(g: L1.Geometry): void;
    get density(): number;
    set density(v: number);
    get friction(): number;
    set friction(v: number);
    get restitution(): number;
    set restitution(v: number);
    get rollingResistance(): number;
    set rollingResistance(v: number);
    get tangentSpeed(): number;
    set tangentSpeed(v: number);
    get filter(): L1.Filter;
    set filter(v: L1.FilterInput);
    get isSensor(): boolean;
    get sensorEvents(): boolean;
    set sensorEvents(v: boolean);
    get contactEvents(): boolean;
    set contactEvents(v: boolean);
    get hitEvents(): boolean;
    set hitEvents(v: boolean);
    get aabb(): {
        lower: {
            x: number;
            y: number;
        };
        upper: {
            x: number;
            y: number;
        };
    };
    sensorOverlaps(): ColliderImpl[];
    testPoint(p: L1.Vec2): boolean;
    getContactData(options?: L1.ContactsOptions): L1.ContactData[];
    updateBodyMass(): void;
    applyWind(wind: L1.Vec2, drag: number, lift: number, wake?: boolean): void;
    applyBuoyancy(water: Parameters<L1.Collider["applyBuoyancy"]>[0], wake?: boolean): void;
    invalidate(): void;
    destroy(): void;
    get userData(): unknown;
    set userData(v: unknown);
}
