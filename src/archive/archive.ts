import * as Convex from "@alchemy.run/convex/Server";
import { Editions } from "./editions.ts";
import { recent } from "./recent.ts";
import { save } from "./save.ts";

// A local component: the editions table and its two functions, apart from the app's data.
export const Archive = Convex.Component("archive", {
  schema: [Editions],
  functions: [save, recent],
});
