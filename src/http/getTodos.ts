import * as Convex from "@alchemy.run/convex";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Layer from "effect/Layer";
import { RenderTodos } from "../terminal/render.ts";

export class GetTodos extends Convex.HttpAction<GetTodos>()({
  method: "GET",
  path: "/todos",
  success: RenderTodos.returns.pipe(HttpApiSchema.asText()),
}) {}

export const GetTodosLive = Layer.succeed(GetTodos, () => Convex.run(RenderTodos));
