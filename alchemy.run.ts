import * as Convex from "@alchemy.run/convex";
import * as Alchemy from "alchemy";
import * as RemovalPolicy from "alchemy/RemovalPolicy";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import { Archive } from "./src/archive.ts";
import { http } from "./src/http.ts";
import { Counter, Headlines, Publish, publish, read, submit } from "./src/press.ts";
import { printEdition } from "./src/print.ts";

export default Alchemy.Stack(
  "MinutePress",
  { providers: Convex.providers(), state: Alchemy.localState() },
  Effect.gen(function* () {
    const project = yield* Convex.Project("Project").pipe(RemovalPolicy.destroy());
    const deployment = yield* Convex.Deployment("Deployment", { project, type: "preview" });

    yield* Convex.Functions("Press", {
      deployment,
      schema: [Headlines],
      functions: [submit, read, publish, printEdition],
      components: [Archive, Counter],
      crons: [Convex.cronJob("Publish an edition", Duration.minutes(1), Publish)],
      http,
    });

    return { url: deployment.url, siteUrl: deployment.siteUrl };
  }),
);
