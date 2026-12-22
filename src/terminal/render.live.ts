import { styleText } from "node:util";
import * as Convex from "@alchemy.run/convex";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { ListTodos } from "../todos/list.ts";
import { RenderTodos } from "./render.ts";

// `node:util` needs Convex's Node.js runtime.
export const RenderTodosLive = Layer.succeed(RenderTodos, {
  main: import.meta.url,
  runtime: "node",
  handler: Effect.fn(function* () {
    const todos = yield* Convex.run(ListTodos);
    if (todos.length === 0) return "Nothing to do.\n";
    const lines = todos.map(({ text, done }) =>
      done ? styleText("green", `[x] ${text}`, { validateStream: false }) : `[ ] ${text}`,
    );
    return [...lines, ""].join("\n");
  }),
});
