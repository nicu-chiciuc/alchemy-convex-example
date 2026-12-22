import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { counter } from "../counter.ts";
import { History } from "../history/History.ts";
import { RecentDone } from "../history/recent.ts";

export class ListHistory extends Convex.Query<ListHistory>()("todos:history", {
  returns: Schema.Struct({ total: Schema.Number, recent: Schema.Array(Schema.String) }),
}) {}

export const ListHistoryLive = Layer.succeed(
  ListHistory,
  Effect.fn(function* () {
    const ctx = yield* Convex.QueryCtx;
    return {
      total: yield* Effect.promise(() => counter.count(ctx, "done")),
      recent: yield* History.run(RecentDone),
    };
  }),
);
