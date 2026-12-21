import { api as apiOf } from "@alchemy.run/convex/Api";
import { ConvexClient } from "convex/browser";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import { BrowserHost } from "effect/ui/html";
import type { Press as Backend } from "../src/Backend.ts";
import { Press, PressClient, PressError, SubmitHeadlineLive } from "./Press.ts";

/** The typed `api` of the deployed functions, with no generated code. */
const api = apiOf<typeof Backend>();

const PressClientLive = Layer.effect(
  PressClient,
  Effect.acquireRelease(
    Effect.sync(() => new ConvexClient(import.meta.env.VITE_CONVEX_URL)),
    (client) => Effect.promise(() => client.close()),
  ).pipe(
    Effect.map((client) =>
      PressClient.of({
        // Convex's live query: a new front page each time the headlines change.
        front: Stream.callback((queue) =>
          Effect.acquireRelease(
            Effect.sync(() =>
              client.onUpdate(
                api.press.read,
                {},
                (front) => Queue.offerUnsafe(queue, front),
                (cause) => Queue.failCauseUnsafe(queue, Cause.fail(new PressError({ cause }))),
              ),
            ),
            (unsubscribe) => Effect.sync(() => unsubscribe()),
          ),
        ),
        submit: (headline) =>
          Effect.tryPromise({
            try: () => client.mutation(api.press.submit, { headline }),
            catch: (cause) => new PressError({ cause }),
          }),
        plainText: new URL("/latest.txt", import.meta.env.VITE_CONVEX_SITE_URL).href,
      }),
    ),
  ),
);

const root = document.getElementById("app");
if (root === null) throw new Error("index.html has no #app");

const Main = Layer.unwrap(
  Effect.gen(function* () {
    const press = yield* PressClient;
    return BrowserHost.mount(Press, { plainText: press.plainText }, root);
  }),
).pipe(Layer.provide(SubmitHeadlineLive), Layer.provideMerge(PressClientLive));

Layer.launch(Main).pipe(Effect.runFork);
