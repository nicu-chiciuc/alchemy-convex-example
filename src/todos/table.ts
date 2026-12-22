import * as Convex from "@alchemy.run/convex";
import * as Schema from "effect/Schema";

export const maxTodos = 20;

// One line of up to 100 characters.
export const TodoText = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isPattern(/^[^\p{Cc}]{1,100}$/u),
);

export const Todos = Convex.Table(
  "todos",
  Schema.Struct({ text: TodoText, done: Schema.Boolean }),
  (table) => table.index("by_done", ["done"]),
);
