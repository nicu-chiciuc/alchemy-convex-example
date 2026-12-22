import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { counter } from "../counter.ts";
import { History } from "../history/History.ts";
import { SaveDone } from "../history/save.ts";
import { Todos } from "./table.ts";

export class ClearDone extends Convex.Mutation<ClearDone>()("todos:clearDone", {
  internal: true,
}) {}

export const ClearDoneLive = Layer.succeed(
  ClearDone,
  Effect.fn(function* () {
    const done = yield* Todos.query((q) => q.withIndex("by_done", (i) => i.eq("done", true)))
      .collect;
    if (done.length === 0) return;

    // Both components take part in this mutation's transaction.
    for (const todo of done) {
      yield* History.run(SaveDone, { text: todo.text });
      yield* Todos.delete(todo._id);
    }
    const ctx = yield* Convex.MutationCtx;
    yield* Effect.promise(() => counter.add(ctx, "done", done.length));
  }),
);
