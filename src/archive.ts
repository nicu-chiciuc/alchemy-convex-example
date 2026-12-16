import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Edition } from "./api.ts";

const Editions = Convex.Table("editions", Edition);

export class Save extends Convex.Mutation<Save>()("editions:save", {
  args: Edition,
}) {}

export class Recent extends Convex.Query<Recent>()("editions:recent", {
  args: Schema.Struct({}),
  returns: Schema.Array(Edition),
}) {}

const here = { main: import.meta.url };

export const save = Convex.serve(
  Save,
  Layer.succeed(Save, (edition) => Effect.asVoid(Editions.insert(edition))),
  here,
);

export const recent = Convex.serve(
  Recent,
  Layer.succeed(
    Recent,
    Effect.fn(function* () {
      const rows = yield* Editions.query((q) => q.order("desc")).take(5);
      return rows.map(({ publishedAt, headlines }) => ({ publishedAt, headlines }));
    }),
  ),
  here,
);

export const Archive = Convex.Component("archive", {
  schema: [Editions],
  functions: [save, recent],
});
