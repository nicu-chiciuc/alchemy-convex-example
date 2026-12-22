import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

// The handler is in print.node.ts, which only Convex's Node.js runtime loads.
export class PrintEdition extends Convex.Action<PrintEdition>()("print:edition", {
  internal: true,
  runtime: "node",
  returns: Schema.NullOr(Schema.Struct({ text: Schema.String, etag: Schema.String })),
}) {}
