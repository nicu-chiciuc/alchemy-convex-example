import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Counter } from "./counter.ts";
import { editionSize } from "./edition.ts";
import { Headline, Headlines } from "./headlines.ts";

export class Submit extends Convex.Mutation<Submit>()("press:submit", {
  args: Headline,
  returns: Schema.Boolean,
}) {}

export const submit = Convex.serve(
  Submit,
  { main: import.meta.url },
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
);
