import * as Convex from "@alchemy.run/convex";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { maxTodos, Todos } from "./table.ts";

export class ListTodos extends Convex.Query<ListTodos>()("todos:list", {
  returns: Schema.Array(Todos.Document),
}) {}

export const ListTodosLive = Layer.succeed(ListTodos, () => Todos.query().take(maxTodos));
