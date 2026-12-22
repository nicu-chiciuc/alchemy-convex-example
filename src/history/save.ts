import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Done } from "./table.ts";

export class SaveDone extends Convex.Mutation<SaveDone>()("history:save", {
  args: Schema.Struct({ text: Schema.String }),
}) {}

export const SaveDoneLive = Layer.succeed(SaveDone, ({ text }) =>
  Effect.asVoid(Done.insert({ text })),
);
