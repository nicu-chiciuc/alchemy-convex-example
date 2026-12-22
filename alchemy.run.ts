import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Convex from "@alchemy.run/convex";
import * as Alchemy from "alchemy";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import BackendLive, { Backend } from "./src/Backend.ts";

// Local demos keep their own state and never touch the shared deployment.
const repository = process.env.GITHUB_REPOSITORY;

export default Alchemy.Stack(
  repository ?? "ConvexTodo",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), Convex.providers()),
    state: repository
      ? Cloudflare.state({ workerName: "alchemy-convex-example-state" })
      : Alchemy.localState(),
  },
  Effect.gen(function* () {
    const production = (yield* Alchemy.Stage) === "prod";
    const project = yield* Convex.Project("Project").pipe(
      production ? RemovalPolicy.protect() : RemovalPolicy.destroy(),
    );
    const deployment = yield* Convex.Deployment("Deployment", {
      project,
      type: production ? "prod" : "preview",
    });
    const backend = yield* Backend.deploy({ deployment });

    const site = yield* Cloudflare.Website.EffectUI("Website", {
      ...(production && { name: "convex-todo" }),
      rootDir: "web",
      env: {
        VITE_CONVEX_URL: backend.url,
        VITE_CONVEX_SITE_URL: deployment.siteUrl,
      },
    });

    return { url: site.url, httpUrl: deployment.siteUrl };
  }).pipe(Effect.provide(BackendLive)),
);
