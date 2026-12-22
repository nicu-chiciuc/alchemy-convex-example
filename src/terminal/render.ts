import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

export class RenderTodos extends Convex.Action<RenderTodos>()("terminal:render", {
  internal: true,
  returns: Schema.String,
}) {}
