import * as Convex from "@alchemy.run/convex/Server";
import * as Layer from "effect/Layer";
import { Editions } from "./editions.ts";
import { Recent, RecentLive } from "./recent.ts";
import { Save, SaveLive } from "./save.ts";

// A local component: the editions table and its two functions, apart from the app's data.
export const Archive = Convex.Component("archive", {
  schema: [Editions],
  functions: [Save, Recent],
});

export const ArchiveLive = Archive.make().pipe(
  Layer.provide([SaveLive, RecentLive]),
  Archive.register,
);
