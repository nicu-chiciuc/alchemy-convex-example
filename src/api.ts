// The client and server share these declarations. Only the server imports the handlers.
import * as Convex from "@alchemy.run/convex/Server";
import * as Schema from "effect/Schema";

export const Edition = Schema.Struct({
  publishedAt: Schema.Number,
  headlines: Schema.Array(Schema.String),
});

export class Submit extends Convex.Mutation<Submit>()("press:submit", {
  args: Schema.Struct({
    headline: Schema.String.check(Schema.isTrimmed(), Schema.isPattern(/^[^\r\n]{1,120}$/)),
  }),
}) {}

export class Read extends Convex.Query<Read>()("press:read", {
  args: Schema.Struct({}),
  returns: Schema.Struct({ submitted: Schema.Number, latest: Schema.NullOr(Edition) }),
}) {}

export class PrintEdition extends Convex.Action<PrintEdition>()("print:edition", {
  internal: true,
  args: Schema.Struct({}),
  returns: Schema.NullOr(Schema.Struct({ text: Schema.String, etag: Schema.String })),
}) {}
