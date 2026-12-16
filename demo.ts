import { ConvexClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { Read, Submit } from "./src/api.ts";

const [, , url, siteUrl] = process.argv;
if (!url || !siteUrl) throw new Error("Usage: pnpm demo <url> <siteUrl>");

const submit = makeFunctionReference<"mutation", typeof Submit.args.Encoded, null>(Submit.path);
const read = makeFunctionReference<"query", typeof Read.args.Encoded, typeof Read.returns.Encoded>(
  Read.path,
);
const headline = "Local clock makes headlines at " + new Date().toISOString();
const client = new ConvexClient(url);

try {
  await client.mutation(submit, { headline });
  console.log("Submitted:", headline);
  console.log("Waiting for the next edition…");

  const published = Promise.withResolvers<void>();
  const stop = client.onUpdate(
    read,
    {},
    ({ submitted, latest }) => {
      if (latest?.headlines.includes(headline)) {
        console.log("Total submissions:", submitted);
        published.resolve();
      }
    },
    published.reject,
  );
  const timer = setTimeout(
    () => published.reject(new Error("No matching edition after 90s")),
    90_000,
  );
  try {
    await published.promise;
  } finally {
    stop();
    clearTimeout(timer);
  }

  const response = await fetch(new URL("/latest.txt", siteUrl));
  if (!response.ok) throw new Error("Edition request failed with HTTP " + response.status);
  const text = await response.text();
  if (!text.includes(headline)) throw new Error("Latest edition is missing our headline");
  console.log("\n" + text);
} finally {
  await client.close();
}
