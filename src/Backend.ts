import * as Convex from "@alchemy.run/convex";
import * as Cron from "effect/Cron";
import * as Layer from "effect/Layer";
import { Counter } from "./counter.ts";
import HistoryLive, { History } from "./history/History.ts";
import { GetTodos, GetTodosLive } from "./http/getTodos.ts";
import { PostTodo, PostTodoLive } from "./http/postTodo.ts";
import { RenderTodosLive } from "./terminal/render.live.ts";
import { RenderTodos } from "./terminal/render.ts";
import { AddTodo, AddTodoLive } from "./todos/add.ts";
import { ClearDone, ClearDoneLive } from "./todos/clearDone.ts";
import { ListHistory, ListHistoryLive } from "./todos/history.ts";
import { ListTodos, ListTodosLive } from "./todos/list.ts";
import { Todos } from "./todos/table.ts";
import { ToggleTodo, ToggleTodoLive } from "./todos/toggle.ts";

export const Backend = Convex.Server("Backend", {
  schema: [Todos],
  functions: [ListTodos, AddTodo, ToggleTodo, ListHistory, ClearDone, RenderTodos],
  http: [GetTodos, PostTodo],
  crons: [Convex.cronJob("Clear done to-dos", Cron.parseUnsafe("* * * * *"), ClearDone)],
  components: [History, Counter],
});

export default Backend.make(
  { main: import.meta.url },
  Layer.mergeAll(
    ListTodosLive,
    AddTodoLive,
    ToggleTodoLive,
    ListHistoryLive,
    ClearDoneLive,
    RenderTodosLive,
    GetTodosLive,
    PostTodoLive,
    HistoryLive,
  ),
);
