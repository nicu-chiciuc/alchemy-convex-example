import * as Convex from "@alchemy.run/convex/Server";
import type { ComponentApi } from "@convex-dev/sharded-counter/_generated/component.js";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { editionSize, Read, Submit } from "./api.ts";
import { Archive, Recent, Save } from "./archive.ts";

const here = { main: import.meta.url };
export const Headlines = Convex.Table("headlines", Submit.args);
export const Counter = Convex.Component<ComponentApi>("counter", {
  main: import.meta.url,
  from: "@convex-dev/sharded-counter/convex.config",
});

export class Publish extends Convex.Mutation<Publish>()("press:publish", {
  internal: true,
  args: Schema.Struct({}),
}) {}

export const submit = Convex.serve(
  Submit,
  Layer.succeed(
    Submit,
    Effect.fn(function* (entry) {
      // Only accept submissions that will fit in the next edition.
      const waiting = yield* Headlines.query().take(editionSize);
      if (waiting.length === editionSize) return false;
      yield* Headlines.insert(entry);
      yield* Convex.callMutation(Counter.api.public.add, { name: "submitted", count: 1 });
      return true;
    }),
  ),
  here,
);

export const read = Convex.serve(
  Read,
  Layer.succeed(
    Read,
    Effect.fn(function* () {
      const waiting = yield* Headlines.query().take(editionSize);
      const [latest, ...previous] = yield* Archive.run(Recent, {});
      return {
        submitted: yield* Convex.callQuery(Counter.api.public.count, { name: "submitted" }),
        pending: waiting.map((row) => row.headline),
        latest: latest ?? null,
        previous,
      };
    }),
  ),
  here,
);

export const publish = Convex.serve(
  Publish,
  Layer.succeed(
    Publish,
    Effect.fn(function* () {
      const batch = yield* Headlines.query().take(editionSize);
      if (batch.length === 0) return;

      // Saving the edition and removing its headlines commit together.
      yield* Archive.run(Save, {
        publishedAt: yield* Clock.currentTimeMillis,
        headlines: batch.map((row) => row.headline),
      });
      for (const row of batch) yield* Headlines.delete(row._id);
    }),
  ),
  here,
);
