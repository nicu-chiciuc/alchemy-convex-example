import * as Convex from "@alchemy.run/convex";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Layer from "effect/Layer";
import { CreateCsv } from "../csv/create.ts";

export class GetCsv extends Convex.HttpAction<GetCsv>()({
  method: "GET",
  // Not `/todos.csv`: Convex Cloud caches paths that end in `.csv`, so the list would be old.
  path: "/todos",
  success: CreateCsv.returns.pipe(HttpApiSchema.asText({ contentType: "text/csv; charset=utf-8" })),
}) {}

export const GetCsvLive = Layer.succeed(GetCsv, () => Convex.run(CreateCsv));
