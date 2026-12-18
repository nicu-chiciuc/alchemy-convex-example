import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Convex from "@alchemy.run/convex";
import { withRunRecord } from "@samebase/alchemy-kit/run-record";
import * as Alchemy from "alchemy";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Cron from "effect/Cron";
import * as Effect from "effect/Effect";
import { Archive } from "./src/archive/archive.ts";
import { Counter } from "./src/counter.ts";
import { Headlines } from "./src/headlines.ts";
import { http } from "./src/http.ts";
import { printEdition } from "./src/print.node.ts";
import { Publish, publish } from "./src/publish.ts";
import { read } from "./src/read.ts";
import { submit } from "./src/submit.ts";

// Local demos keep their own state and never touch the shared deployment.
const repository = process.env.GITHUB_REPOSITORY;

export default Alchemy.Stack(
  repository ?? "MinutePress",
  {
    providers: Convex.providers(),
    state: repository
      ? withRunRecord(Cloudflare.state({ workerName: "alchemy-convex-example-state" }))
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

    yield* Convex.Functions("Press", {
      deployment,
      schema: [Headlines],
      functions: [submit, read, publish, printEdition],
      components: [Archive, Counter],
      crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
      http,
    });

    return { url: deployment.url, siteUrl: deployment.siteUrl };
  }),
);
