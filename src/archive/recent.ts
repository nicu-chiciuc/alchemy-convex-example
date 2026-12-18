import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Edition } from "../edition.ts";
import { Editions } from "./editions.ts";

export class Recent extends Convex.Query<Recent>()("editions:recent", {
  args: Schema.Struct({}),
  returns: Schema.Array(Edition),
}) {}

export const recent = Convex.serve(
  Recent,
  Layer.succeed(
    Recent,
    Effect.fn(function* () {
      const rows = yield* Editions.query((q) => q.order("desc")).take(5);
      return rows.map(({ publishedAt, headlines }) => ({ publishedAt, headlines }));
    }),
  ),
  { main: import.meta.url },
);
