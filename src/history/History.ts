import * as Convex from "@alchemy.run/convex";
import * as Layer from "effect/Layer";
import { RecentDone, RecentDoneLive } from "./recent.ts";
import { SaveDone, SaveDoneLive } from "./save.ts";
import { Done } from "./table.ts";

// A component of our own. Its table is separate from the app's tables.
export const History = Convex.Component("history", {
  schema: [Done],
  functions: [SaveDone, RecentDone],
});

export default History.make({ main: import.meta.url }, Layer.mergeAll(SaveDoneLive, RecentDoneLive));
