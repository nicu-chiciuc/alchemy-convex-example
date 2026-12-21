import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Response from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { PrintEdition } from "./print.ts";

export class Latest extends Convex.HttpAction<Latest>()({
  method: "GET",
  path: "/latest.txt",
  success: Schema.String.pipe(HttpApiSchema.asText()),
  error: Schema.String.pipe(HttpApiSchema.asText(), HttpApiSchema.status(404)),
}) {}

export const LatestLive = Layer.succeed(
  Latest,
  Effect.fn(function* () {
    const edition = yield* Convex.run(PrintEdition, {}).pipe(Effect.orDie);
    if (!edition) return yield* Effect.fail("No edition yet.\n");
    return Response.text(edition.text, { headers: { etag: '"' + edition.etag + '"' } });
  }),
);
