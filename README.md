# Minute Press

[Read the latest edition](https://hardy-cormorant-436.convex.site/) · [View deployment runs](https://github.com/nicu-chiciuc/alchemy-convex-example/actions/workflows/alchemy.yml)

A tiny newspaper built with Convex, Effect and Alchemy. Submit a headline from your terminal. Once a minute a scheduled mutation publishes the next edition, and a live query tells your terminal when to fetch it.

```text
Minute Press
2026-12-16T18:50:04.559Z

Local clock makes headlines at 2026-12-16T18:49:05.374Z
```

## The whole backend in one list

Start with [alchemy.run.ts](./alchemy.run.ts). The stack creates a project and a deployment on Convex Cloud, then declares the backend.

```ts
yield* Convex.Functions("Press", {
  deployment,
  schema: [Headlines],
  functions: [submit, read, publish, printEdition],
  components: [Archive, Counter],
  crons: [Convex.cronJob("Publish an edition", Duration.minutes(1), Publish)],
  http,
});
```

This example uses [Alchemy PR #4244](https://github.com/alchemy-run/alchemy/pull/4244), pinned to `b7311a9`. Alchemy reads the TypeScript exports in `src/`, generates the Convex entry points in memory and pushes the bundle directly. There is no `convex/` directory, code generation step or Convex CLI invocation.

The list defines the entire deployed function set. The sample creates its own project so it won't replace an existing app's functions.

## Follow one headline

1. [The client](./demo.ts) submits a headline using the path and types from the [shared declarations](./src/api.ts). It subscribes to `press:read` for updates.
2. [The submit mutation](./src/press.ts) saves the headline and increments a counter from [@convex-dev/sharded-counter](https://www.npmjs.com/package/@convex-dev/sharded-counter). The count includes submissions still in the queue.
3. Once a minute, Convex runs the internal [publish mutation](./src/press.ts). It takes the oldest 20 submissions, saves an edition in the [local archive component](./src/archive.ts) and removes those submissions in one transaction. An empty queue leaves the last edition intact.
4. Open the [front page](./src/http.ts) at `/` to read the latest edition as HTML. The terminal client subscribes to the same query and requests `/latest.txt`, which runs a [Node.js action](./src/print.ts) to format it and compute a SHA-256 ETag. Until the first edition is published, the route returns HTTP 404.

In the stack, `Publish` names the function the cron should call. Lowercase `publish` pairs that declaration with its Effect implementation through `Convex.serve`. The same pattern applies to the other functions.

## GitHub Actions

[The workflow](./.github/workflows/alchemy.yml) calls [Samebase's shared deploy workflow](https://github.com/samebase/samebase/blob/4fc418a21e2a8e40be8ca47b6ca69eb1a7308466/.github/workflows/alchemy-deploy.yml). A push to `main` updates the persistent production deployment. Pull requests from this repository get their own preview projects. Closing one removes its preview project. Forks receive no credentials.

GitHub runs store Alchemy state and run records in a dedicated Cloudflare Worker named `alchemy-convex-example-state`. The app itself runs on Convex. The workflow uses repository secrets `CONVEX_ACCESS_TOKEN` and `CLOUDFLARE_API_TOKEN`, plus the repository variable `CLOUDFLARE_ACCOUNT_ID`.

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

Pass the stack's two outputs to the demo in order, replacing these example URLs with your own.

```sh
pnpm demo https://example.convex.cloud https://example.convex.site
```

The demo waits up to 90 seconds for its headline. Run it in two terminals before the next tick to see both headlines in the same edition. Open the site URL directly in your browser to read the front page.

Run `pnpm run deploy` again without changing anything. The plan should report no changes.

## Clean up

The commands above use the separate `demo` stage. They leave the GitHub deployment alone. Keep the local `.alchemy/` directory until you finish. It holds the stack state. The following command deletes the sample project, including its editions, and stops the recurring job.

```sh
pnpm run destroy
```
