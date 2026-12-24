import type * as L1 from "../../../gen/l1.js";
import type { WorldImpl } from "./world.js";
export declare class ContactImpl implements L1.Contact {
    readonly world: WorldImpl;
    readonly id: Uint32Array;
    constructor(world: WorldImpl, id: Uint32Array);
    isValid(): boolean;
    getData(): L1.ContactData;
}
