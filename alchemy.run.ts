import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Convex from "@alchemy.run/convex";
import * as Alchemy from "alchemy";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Cron from "effect/Cron";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Archive } from "./src/archive/archive.ts";
import { Counter } from "./src/counter.ts";
import { functions } from "./src/functions.ts";
import { Headlines } from "./src/headlines.ts";
import { http } from "./src/http.ts";
import { Publish } from "./src/publish.ts";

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

    const site = yield* Cloudflare.Website.EffectUI("Website", {
      // Production answers at minute-press.<subdomain>.workers.dev. Other stages get generated names.
      ...(production ? { name: "minute-press" } : {}),
      rootDir: "web",
      env: {
        VITE_CONVEX_URL: deployment.url,
        VITE_CONVEX_SITE_URL: deployment.siteUrl,
      },
    });

    // One production deploy releases the old push record before the switch to Convex.Server.
    // The deployment keeps serving its code and archive throughout the transition.
    if (!(production && repository === "nicu-chiciuc/alchemy-convex-example")) {
      yield* Convex.Functions("Press", {
        deployment,
        schema: [Headlines],
        functions,
        components: [Archive, Counter],
        crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
        http,
      });
    }

    return { url: site.url, convexUrl: deployment.url };
  }),
);
