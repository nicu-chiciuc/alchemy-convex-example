import { createHash } from "node:crypto";
import * as Convex from "@alchemy.run/convex/Server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { PrintEdition } from "./print.ts";
import { Read } from "./read.ts";

export const printEdition = Convex.serve(
  PrintEdition,
  Layer.succeed(
    PrintEdition,
    Effect.fn(function* () {
      const { latest } = yield* Convex.run(Read, {});
      if (!latest) return null;

      const date = new Date(latest.publishedAt).toISOString();
      const text = ["Minute Press", date, "", ...latest.headlines, ""].join("\n");
      const etag = createHash("sha256").update(text).digest("hex");
      return { text, etag };
    }),
  ),
  { main: import.meta.url, runtime: "node" },
);
