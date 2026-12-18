import * as Convex from "@alchemy.run/convex/Server";
import * as Schema from "effect/Schema";

// The handler is in print.node.ts. The HTTP route runs in Convex's default runtime and
// calls this action, so it must not import the handler's Node.js code.
export class PrintEdition extends Convex.Action<PrintEdition>()("print:edition", {
  internal: true,
  args: Schema.Struct({}),
  returns: Schema.NullOr(Schema.Struct({ text: Schema.String, etag: Schema.String })),
}) {}
