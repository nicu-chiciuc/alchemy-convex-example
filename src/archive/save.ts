import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Edition } from "../edition.ts";
import { Editions } from "./editions.ts";

export class Save extends Convex.Mutation<Save>()("editions:save", {
  args: Edition,
}) {}

export const save = Convex.serve(
  Save,
  Layer.succeed(Save, (edition) => Effect.asVoid(Editions.insert(edition))),
  { main: import.meta.url },
);
