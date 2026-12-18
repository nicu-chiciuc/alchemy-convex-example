# Minute Press

[Open Minute Press](https://hardy-cormorant-436.convex.site/) · [View deployment runs](https://github.com/nicu-chiciuc/alchemy-convex-example/actions/workflows/alchemy.yml)

A tiny community newspaper built with Convex, Effect and Alchemy. [Write a headline](https://hardy-cormorant-436.convex.site/), real or imagined, and click **Add headline**. Everyone can see it in **Coming up**. At the start of the next minute the queue becomes the front page, even if you’re the only contributor.

Keep the page open to watch your headline go live. Expand an earlier edition to read it again. All submissions are public, so leave out personal information.

## The whole backend in one list

Start with [alchemy.run.ts](./alchemy.run.ts). The stack creates a project and a deployment on Convex Cloud, then declares the backend.

```ts
yield* Convex.Functions("Press", {
  deployment,
  schema: [Headlines],
  functions: [submit, read, publish, printEdition],
  components: [Archive, Counter],
  crons: [Convex.cronJob("Publish an edition", Cron.parseUnsafe("* * * * *"), Publish)],
  http,
});
```

This example uses [Alchemy PR #4244](https://github.com/alchemy-run/alchemy/pull/4244), pinned to `b7311a9`. Alchemy reads the TypeScript exports in `src/`, generates the Convex entry points in memory and pushes the bundle directly. There is no `convex/` directory, code generation step or Convex CLI invocation.

The list defines the entire deployed function set. The sample creates its own project so it won't replace an existing app's functions.

## Follow one headline

1. [The browser page](./src/page.ts) uses the Convex browser client to submit a headline and subscribe to the live queue and editions. It takes the function paths from the declarations.
2. [The submit mutation](./src/submit.ts) saves the headline and increments a counter from [@convex-dev/sharded-counter](https://www.npmjs.com/package/@convex-dev/sharded-counter). Each edition has room for 20 headlines.
3. At the start of each minute, the internal [publish mutation](./src/publish.ts) saves the queue in the [archive component](./src/archive/archive.ts) and clears it in one transaction. An empty minute leaves the last edition intact.
4. The [live query](./src/read.ts) updates everyone’s front page and shows the previous four editions. The optional [plain text edition](./src/http.ts) at `/latest.txt` uses a [Node.js action](./src/print.node.ts) to format the text and compute its SHA-256 ETag.

## One file per function

Each function has a file of its own: the class declares its path, arguments and result, and `Convex.serve` pairs the class with its Effect implementation. In the stack, `Publish` names the function the cron should call, and lowercase `publish` is the served function.

The Node.js action is the exception. Its declaration is in [print.ts](./src/print.ts) and its handler in [print.node.ts](./src/print.node.ts), because the HTTP route calls the action from Convex's default runtime, which can't load Node.js code.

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

Open the stack’s `siteUrl` in a browser. Open it in a second tab to see submissions arrive live. The page loads the pinned Convex browser client from jsDelivr and checks its integrity. There is no separate frontend build.

Run `pnpm run deploy` again without changing anything. The plan should report no changes.

## Clean up

The commands above use the separate `demo` stage. They leave the GitHub deployment alone. Keep the local `.alchemy/` directory until you finish. It holds the stack state. The following command deletes the sample project, including its editions, and stops the recurring job.

```sh
pnpm run destroy
```
