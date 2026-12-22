import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

export const Done = Convex.Table("done", Schema.Struct({ text: Schema.String }));
