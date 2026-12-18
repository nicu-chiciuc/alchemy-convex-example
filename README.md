# Minute Press

[Open Minute Press](https://minute-press.pfp.workers.dev/) · [View deployment runs](https://github.com/nicu-chiciuc/alchemy-convex-example/actions/workflows/alchemy.yml)

A tiny community newspaper built with Convex, Effect and Alchemy. [Write a headline](https://minute-press.pfp.workers.dev/), real or imagined, and click **Add headline**. Everyone can see it in **Coming up**. At the start of the next minute the queue becomes the front page, even if you’re the only contributor.

Keep the page open to watch your headline go live. Expand an earlier edition to read it again. All submissions are public, so leave out personal information.

## The stack

Start with [alchemy.run.ts](./alchemy.run.ts). The stack creates a project and a deployment on Convex Cloud. A Cloudflare Worker serves the page, built with Effect UI, and Convex runs the backend.

```ts
const site = yield* Cloudflare.Website.EffectUI("Website", {
  rootDir: "web",
  env: {
    VITE_CONVEX_URL: deployment.url,
    VITE_CONVEX_SITE_URL: deployment.siteUrl,
  },
});

yield* Convex.Functions("Press", {
  deployment,
  schema: [Headlines],
  functions,
  components: [Archive, Counter],
  crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
  http,
});
```

This example uses [Alchemy PR #4244](https://github.com/alchemy-run/alchemy/pull/4244), pinned to `6556af7`. Alchemy reads the TypeScript exports in `src/`, generates the Convex entry points in memory and pushes the bundle directly. There is no `convex/` directory, code generation step or Convex CLI invocation.

[`functions`](./src/functions.ts) is the entire deployed function set. The sample creates its own project so it won't replace an existing app's functions.

## Follow one headline

1. [The browser page](./web/Press.ts) is an [Effect UI](https://ui.effect.website) component. A Subscription follows the live front page, and a Command submits a headline. [main.ts](./web/main.ts) connects them to Convex through the Convex browser client, and `Convex.api` types the calls from the same `functions` list, with no generated code.
2. [The submit mutation](./src/submit.ts) saves the headline and increments a counter from [@convex-dev/sharded-counter](https://www.npmjs.com/package/@convex-dev/sharded-counter). Each edition has room for 20 headlines.
3. At the start of each minute, the internal [publish mutation](./src/publish.ts) saves the queue in the [archive component](./src/archive/archive.ts) and clears it in one transaction. An empty minute leaves the last edition intact.
4. The [live query](./src/read.ts) updates everyone’s front page and shows the previous four editions. The optional [plain text edition](./src/http.ts) at `/latest.txt` uses a [Node.js action](./src/print.node.ts) to format the text and compute its SHA-256 ETag.

## One file per function

Each function has a file of its own: the class declares its path, arguments and result, and `Convex.serve` pairs the class with its Effect implementation. In the stack, `Publish` names the function the cron should call, and lowercase `publish` is the served function.

The Node.js action is the exception. Its declaration is in [print.ts](./src/print.ts) and its handler in [print.node.ts](./src/print.node.ts), because the HTTP route calls the action from Convex's default runtime, which can't load Node.js code.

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
