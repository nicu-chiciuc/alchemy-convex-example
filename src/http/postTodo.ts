import * as Convex from "@alchemy.run/convex";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Layer from "effect/Layer";
import { AddTodo, ListFull } from "../todos/add.ts";

export class PostTodo extends Convex.HttpAction<PostTodo>()({
  method: "POST",
  path: "/todos",
  payload: AddTodo.args,
  success: AddTodo.returns,
  error: ListFull.pipe(HttpApiSchema.status(409)),
}) {}

export const PostTodoLive = Layer.succeed(PostTodo, ({ payload }) => Convex.run(AddTodo, payload));
