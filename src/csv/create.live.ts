import * as Convex from "@alchemy.run/convex";
import { stringify } from "csv-stringify/sync";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { ListTodos } from "../todos/list.ts";
import { CreateCsv } from "./create.ts";

// `csv-stringify` needs Convex's Node.js runtime.
export const CreateCsvLive = Layer.succeed(CreateCsv, {
  main: import.meta.url,
  runtime: "node",
  handler: Effect.fn(function* () {
    const todos = yield* Convex.run(ListTodos);
    const rows = todos.map(({ text, done }) => [text, done ? "yes" : "no"]);
    // Anyone can add a to-do, so a spreadsheet must not run one as a formula.
    return stringify([["To-do", "Done"], ...rows], { escape_formulas: true });
  }),
});
