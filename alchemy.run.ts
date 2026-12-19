import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Convex from "@alchemy.run/convex";
import * as Alchemy from "alchemy";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import PressLive, { Press } from "./src/Backend.ts";

// Local demos keep their own state and never touch the shared deployment.
const repository = process.env.GITHUB_REPOSITORY;

export default Alchemy.Stack(
  repository ?? "MinutePress",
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
      ...(production
        ? { type: "prod", reference: "prod/minute-press", isDefault: true }
        : { type: "preview" }),
    });

    // `backend.url` is set by the push, so the page is built only after it.
    const backend = yield* Press.deploy({ deployment });

    const site = yield* Cloudflare.Website.EffectUI("Website", {
      // Production answers at minute-press.<subdomain>.workers.dev. Other stages get generated names.
      ...(production ? { name: "minute-press" } : {}),
      rootDir: "web",
      env: {
        VITE_CONVEX_URL: backend.url,
        VITE_CONVEX_SITE_URL: deployment.siteUrl,
      },
    });

    return { url: site.url, convexUrl: backend.url };
  }).pipe(Effect.provide(PressLive)),
);
