import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Done } from "./table.ts";

export class RecentDone extends Convex.Query<RecentDone>()("history:recent", {
  returns: Schema.Array(Schema.String),
}) {}

export const RecentDoneLive = Layer.succeed(
  RecentDone,
  Effect.fn(function* () {
    const rows = yield* Done.query((q) => q.order("desc")).take(5);
    return rows.map((row) => row.text);
  }),
);
