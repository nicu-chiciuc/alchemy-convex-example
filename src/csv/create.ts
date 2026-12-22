import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

export class CreateCsv extends Convex.Action<CreateCsv>()("csv:create", {
  internal: true,
  returns: Schema.String,
}) {}
