import { api as apiOf } from "@alchemy.run/convex/Api";
import { ConvexClient } from "convex/browser";
import type { FunctionReference, FunctionReturnType } from "convex/server";
import type { GenericId } from "convex/values";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import type { Backend } from "../src/Backend.ts";

// The type of the backend is enough. No server code reaches the browser.
const api = apiOf<typeof Backend>();

export class BackendError extends Data.TaggedError("BackendError")<{ readonly cause: unknown }> {}

const make = Effect.gen(function* () {
  const client = yield* Effect.acquireRelease(
    Effect.sync(() => new ConvexClient(import.meta.env.VITE_CONVEX_URL)),
    (client) => Effect.promise(() => client.close()),
  );
  /** A live query: a new value each time the data changes. */
  const live = <Query extends FunctionReference<"query", "public", Record<string, never>>>(
    query: Query,
  ) =>
    Stream.callback<FunctionReturnType<Query>, BackendError>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() =>
          client.onUpdate(
            query,
            {},
            (value) => Queue.offerUnsafe(queue, value),
            (cause) => Queue.failCauseUnsafe(queue, Cause.fail(new BackendError({ cause }))),
          ),
        ),
        (unsubscribe) => Effect.sync(() => unsubscribe()),
      ),
    );
  const call = <A>(run: () => Promise<A>) =>
    Effect.tryPromise({ try: run, catch: (cause) => new BackendError({ cause }) });

  return {
    todos: live(api.todos.list),
    history: live(api.todos.history),
    add: (text: string) => call(() => client.mutation(api.todos.add, { text })),
    toggle: (id: GenericId<"todos">) => call(() => client.mutation(api.todos.toggle, { id })),
  };
});

export class BackendClient extends Context.Service<BackendClient>()("BackendClient", { make }) {
  static readonly layer = Layer.effect(this, this.make);
}
