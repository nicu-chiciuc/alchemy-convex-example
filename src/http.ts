import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Response from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import { PrintEdition, Read } from "./api.ts";

const escapeText = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const frontPage = HttpRouter.add(
  "GET",
  "/",
  Effect.gen(function* () {
    const { latest } = yield* Convex.run(Read, {});
    const date = latest ? new Date(latest.publishedAt).toUTCString() : "First edition pending";
    const stories = latest
      ? latest.headlines.map((headline) => `<h2>${escapeText(headline)}</h2>`).join("\n")
      : "<p>No headlines yet. The press checks for submissions every minute.</p>";

    return Response.html(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Minute Press</title>
  <style>
    body { max-width: 46rem; margin: 8vh auto; padding: 0 5%; background: #faf7ee; color: #211e19; font: 1.15rem Georgia, serif }
    h1 { margin: 0; text-align: center; font-size: clamp(2.6rem, 11vw, 6rem); letter-spacing: -.055em }
    header, footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .5rem; padding: .8rem 0; font: .8rem monospace }
    header { border-block: 1px solid; border-bottom: 4px double; margin-top: 1rem }
    h2 { font-size: clamp(1.5rem, 5vw, 2.75rem); line-height: 1.1; text-wrap: balance; overflow-wrap: anywhere }
    h2 + h2 { border-top: 1px solid #bfb9aa; padding-top: .8em }
    footer { border-top: 1px solid }
    a, strong { color: #9c321e }
  </style>
</head>
<body>
  <h1>Minute Press</h1>
  <header><strong>LATEST EDITION</strong> ${date}</header>
  <main>${stories}</main>
  <footer>
    <a href="https://github.com/nicu-chiciuc/alchemy-convex-example">View source</a>
    ${latest ? '<a href="/latest.txt">Plain text</a>' : ""}
  </footer>
</body>
</html>`);
  }),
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

export const http = Convex.http(Layer.merge(frontPage, plainText), { main: import.meta.url });
