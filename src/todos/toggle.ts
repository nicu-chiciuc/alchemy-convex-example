import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { Todos } from "./table.ts";

export class ToggleTodo extends Convex.Mutation<ToggleTodo>()("todos:toggle", {
  args: Schema.Struct({ id: Todos.Id }),
}) {}

export const ToggleTodoLive = Layer.succeed(
  ToggleTodo,
  Effect.fn(function* ({ id }) {
    const todo = yield* Todos.get(id);
    // The scheduled job may have cleared it a moment ago.
    if (Option.isNone(todo)) return;
    yield* Todos.patch(id, { done: !todo.value.done });
  }),
);
