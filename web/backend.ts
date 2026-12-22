import { api as apiOf } from "@alchemy.run/convex/Api";
import * as ConvexUI from "@alchemy.run/convex/EffectUI";
import * as Layer from "effect/Layer";
import type { Backend } from "../src/Backend.ts";

// The type of the backend is enough. No server code reaches the browser.
const api = apiOf<typeof Backend>();

export class Todos extends ConvexUI.Query<Todos>()(api.todos.list) {}
export class History extends ConvexUI.Query<History>()(api.todos.history) {}
export class AddTodo extends ConvexUI.Mutation<AddTodo>()(api.todos.add) {}
export class ToggleTodo extends ConvexUI.Mutation<ToggleTodo>()(api.todos.toggle) {}

export const BackendLive = Layer.mergeAll(
  Todos.layer,
  History.layer,
  AddTodo.layer,
  ToggleTodo.layer,
).pipe(Layer.provide(ConvexUI.layer(import.meta.env.VITE_CONVEX_URL)));
