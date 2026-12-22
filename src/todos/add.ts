import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { maxTodos, Todos, TodoText } from "./table.ts";

export class ListFull extends Schema.TaggedError<ListFull>()("ListFull", {
  limit: Schema.Number,
}) {}

export class AddTodo extends Convex.Mutation<AddTodo>()("todos:add", {
  args: Schema.Struct({ text: TodoText }),
  returns: Todos.Id,
  error: ListFull,
}) {}

export const AddTodoLive = Layer.succeed(
  AddTodo,
  Effect.fn(function* ({ text }) {
    const todos = yield* Todos.query().take(maxTodos);
    if (todos.length === maxTodos) return yield* new ListFull({ limit: maxTodos });
    return yield* Todos.insert({ text, done: false });
  }),
);
