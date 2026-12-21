import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import * as Response from "effect/http/HttpServerResponse";
import * as Schema from "effect/Schema";
import { PrintEdition } from "./print.ts";

class Latest extends HttpApiEndpoint.get("latest", "/latest.txt", {
  success: Schema.String.pipe(HttpApiSchema.asText()),
  error: Schema.String.pipe(HttpApiSchema.asText(), HttpApiSchema.status(404)),
}) {}

class Editions extends HttpApiGroup.make("editions").add(Latest) {}
export class PressHttp extends HttpApi.make("Press").add(Editions) {}

export const PressHttpLive = HttpApiBuilder.group(PressHttp, "editions", (handlers) =>
  handlers.handle("latest", () =>
    Effect.gen(function* () {
      const edition = yield* Convex.run(PrintEdition, {}).pipe(Effect.orDie);
      if (!edition) return yield* Effect.fail("No edition yet.\n");
      return Response.text(edition.text, { headers: { etag: '"' + edition.etag + '"' } });
    }),
  ),
);
