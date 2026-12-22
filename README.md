# Minute Press

[Open Minute Press](https://minute-press.pfp.workers.dev/) · [View deployment runs](https://github.com/nicu-chiciuc/alchemy-convex-example/actions/workflows/alchemy.yml)

A tiny community newspaper built with Convex, Effect and Alchemy. [Write a headline](https://minute-press.pfp.workers.dev/), real or imagined, and click **Add headline**. Everyone can see it in **Coming up**. At the start of the next minute the queue becomes the front page, even if you’re the only contributor.

Keep the page open to watch your headline go live. Expand an earlier edition to read it again. All submissions are public, so leave out personal information.

## Start with one function

Open [the submit mutation](./src/submit.ts). The class describes the call. The Layer below it implements the call.

```ts
export class Submit extends Convex.Mutation<Submit>()("press:submit", {
  args: Headline,
  returns: Schema.Boolean,
}) {}
```

The [page](./web/main.ts) calls `client.mutation(api.press.submit, { headline })`. The name `press:submit` gives the client `api.press.submit`. The result tells the page whether the headline fit in the next edition.

Follow `Submit` and `SubmitLive` into [the backend](./src/Backend.ts). `Press` lists the operations the app offers. `Press.make` connects them to their implementations. Compare that file with [the archive](./src/archive/archive.ts) to see the same pattern in a component.

## The stack

The [Alchemy stack](./alchemy.run.ts) creates a project and a deployment on Convex Cloud. A Cloudflare Worker serves the page, built with Effect UI, and Convex runs the backend.

```ts
const backend = yield* Press.deploy({ deployment });

const site = yield* Cloudflare.Website.EffectUI("Website", {
  rootDir: "web",
  env: {
    VITE_CONVEX_URL: backend.url,
    VITE_CONVEX_SITE_URL: deployment.siteUrl,
  },
});
```

This example uses preview packages from [Alchemy PR #4616](https://github.com/alchemy-run/alchemy/pull/4616). The lockfile pins the builds, including the Convex provider at `620e50d`. Alchemy reads the TypeScript exports, generates the Convex entry points and pushes the bundle directly. You can type-check the app before the first deploy.

The stack imports the default export of [the backend module](./src/Backend.ts) as `PressLive` and supplies it with `Effect.provide(PressLive)`. The sample creates its own project so it won't replace another app's functions.

## Where the implementations go

The named export `Press` declares the app. Each push replaces the deployed functions, so list all of them here. The page imports the type of `Press` to check its calls.

```ts
export const Press = Convex.Server("Press", {
  functions: [Submit, Read, Publish, PrintEdition],
  schema: [Headlines],
  components: [Archive, Counter],
  crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
  http: [Latest],
});
```

The local archive follows the same pattern. Its declaration lists the two operations the app can call. Each operation has a Layer that supplies its implementation.

```ts
export const Archive = Convex.Component("archive", {
  schema: [Editions],
  functions: [Save, Recent],
});

export default Archive.make({ main: import.meta.url }, Layer.mergeAll(SaveLive, RecentLive));
```

Press imports that default export as `ArchiveLive` and includes it alongside its own handlers.

```ts
export default Press.make(
  { main: import.meta.url },
  Layer.mergeAll(SubmitLive, ReadLive, PublishLive, PrintEditionLive, LatestLive, ArchiveLive),
);
```

Both declarations have the same `make` method. The first argument tells Alchemy which module to bundle. The second supplies the implementations. TypeScript checks that every declared function, HTTP action and local component is covered. The counter package ships its own implementation.

`Archive.make` gives Press a Layer containing the archive’s module URL and its handler Layer. Loading Press leaves the archive handlers unbuilt. When Convex calls an archive function, it loads the archive module directly and builds its handlers there.

With a single handler, pass its Layer directly as the second argument. A tables-only server can pass `Layer.empty`.

## Follow an HTTP request

In [http/latest.ts](./src/http/latest.ts), `Latest` describes `GET /latest.txt` and its two possible text responses. The Layer below it, `LatestLive`, implements the action. The backend lists `http: [Latest]` and merges `LatestLive` with the other handlers.

The handler calls [PrintEdition](./src/print.ts), an internal Node.js action. It returns the latest edition with an ETag, or a 404 if the archive is empty. The browser can request the text over HTTP without calling the internal action directly.

Convex registers `GET /latest.txt` directly. An unknown path returns 404 before the handler runs.

## When to call `mount`

Minute Press has one archive. Listing `Archive` in `components` installs it under its default name, `"archive"`. A paper with two separate editions could install the same component twice.

```ts
const Morning = Archive.mount({ name: "morning" });
const Evening = Archive.mount({ name: "evening" });

const components = [Morning, Evening, Counter] as const;
```

Pass this list as the `components` property of `Press`. The parent picks which archive to call. For example, `yield* Morning.run(Recent)` reads only the morning editions. Press still includes `ArchiveLive` once in `Layer.mergeAll`. Both archives run the same code and Convex keeps their tables separate.

The name identifies the stored data. Keep `"archive"` to keep reading the existing editions. A new name starts a separate archive. For a component with HTTP routes or environment variables, the parent can also set `httpPrefix` and `env` on each mount.

## Follow one headline

1. [The browser page](./web/Press.ts) is an [Effect UI](https://ui.effect.website) component. A Subscription follows the live front page, and a Command submits a headline. [main.ts](./web/main.ts) connects them to Convex through the Convex browser client, and `Convex.api` types the calls from the type of the backend, with no generated code.
2. [The submit mutation](./src/submit.ts) saves the headline and increments a counter from [@convex-dev/sharded-counter](https://www.npmjs.com/package/@convex-dev/sharded-counter). Each edition has room for 20 headlines.
3. At the start of each minute, the internal [publish mutation](./src/publish.ts) saves the queue in the [archive component](./src/archive/archive.ts) and clears it in one transaction. An empty minute leaves the last edition intact.
4. The [live query](./src/read.ts) updates everyone’s front page and shows the previous four editions. The optional [plain text edition](./src/http/latest.ts) at `/latest.txt` uses a [Node.js action](./src/print.live.ts) to format the text and compute its SHA-256 ETag.

## One file per function

Each query, mutation and HTTP action keeps its declaration and implementation together, in a file named after it. HTTP actions are in [src/http](./src/http).

The Node.js action is the exception. Its declaration is in [print.ts](./src/print.ts), which other functions import. Its Layer is in [print.live.ts](./src/print.live.ts) and says `runtime: "node"`. Alchemy leaves that file out of the bundle for Convex's default runtime, which can't load Node.js code. `main: import.meta.url` tells it which file to leave out.

## GitHub Actions

[The workflow](./.github/workflows/alchemy.yml) uses [Alchemy's GitHub Action](https://github.com/alchemy-run/alchemy/blob/main/action.yml). A push to `main` deploys the stage `prod`. Each pull request from this repository gets its own stage, with a preview project and a Worker, and closing the pull request removes them. Forks receive no credentials.

GitHub runs keep Alchemy state in a dedicated Cloudflare Worker named `alchemy-convex-example-state`. The workflow uses repository secrets `CONVEX_ACCESS_TOKEN` and `CLOUDFLARE_API_TOKEN`, plus the repository variable `CLOUDFLARE_ACCOUNT_ID`.

To set up Actions in a fork, choose your own Worker name in [alchemy.run.ts](./alchemy.run.ts). With the Cloudflare variables set in your shell, bootstrap that store once before the first workflow run. Use the same name in both places.

```sh
pnpm exec alchemy state bootstrap --backend cloudflare --name your-worker-name
```

## Try it in your own Convex project

Use Node.js 24 or newer, pnpm 11 and a Convex team with preview deployments. Set `CONVEX_ACCESS_TOKEN` in your shell to a team access token from the Convex dashboard, or use an Alchemy profile with Convex credentials.

> This demo has no user authentication. Anyone with the deployment URL can submit headlines. Use a test team and destroy the project when you're done.

```sh
git clone https://github.com/nicu-chiciuc/alchemy-convex-example.git
cd alchemy-convex-example
pnpm install --frozen-lockfile
pnpm typecheck
pnpm run deploy
```

Open the stack’s `url` in a browser. Open it in a second tab to see submissions arrive live. The deploy also needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for the Worker, or an Alchemy profile with Cloudflare credentials.

Run `pnpm run deploy` again without changing anything. The plan should report no changes.

## Clean up

The commands above use the separate `demo` stage. They leave the GitHub deployment alone. Keep the local `.alchemy/` directory until you finish. It holds the stack state. The following command deletes the sample project, including its editions, stops the recurring job and removes the Worker.

```sh
pnpm run destroy
```
