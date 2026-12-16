import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { Edition } from "./api.ts";

const Editions = Convex.Table("editions", Edition);

export class Save extends Convex.Mutation<Save>()("editions:save", {
  args: Edition,
}) {}

export class Latest extends Convex.Query<Latest>()("editions:latest", {
  args: Schema.Struct({}),
  returns: Schema.NullOr(Edition),
}) {}

const here = { main: import.meta.url };

export const save = Convex.serve(
  Save,
  Layer.succeed(Save, (edition) => Effect.asVoid(Editions.insert(edition))),
  here,
);

export const latest = Convex.serve(
  Latest,
  Layer.succeed(
    Latest,
    Effect.fn(function* () {
      const row = yield* Editions.query((q) => q.order("desc")).first;
      if (Option.isNone(row)) return null;
      const { publishedAt, headlines } = row.value;
      return { publishedAt, headlines };
    }),
  ),
  here,
);

export const Archive = Convex.Component("archive", {
  schema: [Editions],
  functions: [save, latest],
});
