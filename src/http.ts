import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Response from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import { PrintEdition } from "./print.ts";
import { frontPage } from "./page.ts";

const home = HttpRouter.add(
  "GET",
  "/",
  Effect.sync(() => Response.html(frontPage())),
);

const plainText = HttpRouter.add(
  "GET",
  "/latest.txt",
  Effect.gen(function* () {
    const edition = yield* Convex.run(PrintEdition, {});
    if (!edition) return Response.text("No edition yet.\n", { status: 404 });
    return Response.text(edition.text, { headers: { etag: '"' + edition.etag + '"' } });
  }),
);

export const http = Convex.http(Layer.merge(home, plainText), { main: import.meta.url });
