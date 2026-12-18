import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Response from "effect/http/HttpServerResponse";
import { PrintEdition } from "./print.ts";

const plainText = HttpRouter.add(
  "GET",
  "/latest.txt",
  Effect.gen(function* () {
    const edition = yield* Convex.run(PrintEdition, {});
    if (!edition) return Response.text("No edition yet.\n", { status: 404 });
    return Response.text(edition.text, { headers: { etag: '"' + edition.etag + '"' } });
  }),
);

export const http = Convex.http(plainText, { main: import.meta.url });
