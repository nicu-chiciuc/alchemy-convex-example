import * as Convex from "@alchemy.run/convex";
import * as Cron from "effect/Cron";
import * as Layer from "effect/Layer";
import ArchiveLive, { Archive } from "./archive/archive.ts";
import { Counter } from "./counter.ts";
import { Headlines } from "./headlines.ts";
import { PressHttp, PressHttpLive } from "./http.ts";
import { PrintEdition } from "./print.ts";
import { PrintEditionLive } from "./print.node.ts";
import { Publish, PublishLive } from "./publish.ts";
import { Read, ReadLive } from "./read.ts";
import { Submit, SubmitLive } from "./submit.ts";

// A push replaces the deployed functions. List every declaration to keep.
export const Press = Convex.Server("Press", {
  functions: [Submit, Read, Publish, PrintEdition],
  schema: [Headlines],
  components: [Archive, Counter],
  crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
  http: PressHttp,
});

export default Press.make(
  { main: import.meta.url },
  Layer.mergeAll(SubmitLive, ReadLive, PublishLive, PrintEditionLive, PressHttpLive, ArchiveLive),
);
