import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Archive } from "./archive/archive.ts";
import { Recent } from "./archive/recent.ts";
import { Counter } from "./counter.ts";
import { Edition, editionSize } from "./edition.ts";
import { Headlines } from "./headlines.ts";

export class Read extends Convex.Query<Read>()("press:read", {
  args: Schema.Struct({}),
  returns: Schema.Struct({
    capacity: Schema.Number,
    submitted: Schema.Number,
    pending: Schema.Array(Schema.String),
    latest: Schema.NullOr(Edition),
    previous: Schema.Array(Edition),
  }),
}) {}

export const read = Convex.serve(
  Read,
  Layer.succeed(
    Read,
    Effect.fn(function* () {
      const waiting = yield* Headlines.query().take(editionSize);
      const [latest, ...previous] = yield* Archive.run(Recent, {});
      return {
        capacity: editionSize,
        submitted: yield* Convex.callQuery(Counter.api.public.count, { name: "submitted" }),
        pending: waiting.map((row) => row.headline),
        latest: latest ?? null,
        previous,
      };
    }),
  ),
  { main: import.meta.url },
);
