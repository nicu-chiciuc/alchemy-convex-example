import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

export class PrintEdition extends Convex.Action<PrintEdition>()("print:edition", {
  internal: true,
  returns: Schema.NullOr(Schema.Struct({ text: Schema.String, etag: Schema.String })),
}) {}
