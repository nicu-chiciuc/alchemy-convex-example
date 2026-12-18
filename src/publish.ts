import * as Convex from "@alchemy.run/convex/Server";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Archive } from "./archive/archive.ts";
import { Save } from "./archive/save.ts";
import { editionSize } from "./edition.ts";
import { Headlines } from "./headlines.ts";

export class Publish extends Convex.Mutation<Publish>()("press:publish", {
  internal: true,
  args: Schema.Struct({}),
}) {}

export const publish = Convex.serve(
  Publish,
  { main: import.meta.url },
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
);
