# Convex to-do app with Alchemy

[Open the app](https://convex-todo.pfp.workers.dev/) · [Deployment runs](https://github.com/nicu-chiciuc/alchemy-convex-example/actions/workflows/alchemy.yml)

A to-do list that uses each part of Convex once. The backend is written with Effect, and Alchemy deploys it. There is no `convex/` folder and no generated code.

The list is public and shared by everyone who opens the page, so leave out personal information.

## Read this first

A function has two parts. The class declares it, and the Layer implements it. This is all of [todos/list.ts](./src/todos/list.ts) after the imports:

```ts
export class ListTodos extends Convex.Query<ListTodos>()("todos:list", {
  returns: Schema.Array(Todos.Document),
}) {}

export const ListTodosLive = Layer.succeed(ListTodos, () => Todos.query().take(maxTodos));
```

The name `todos:list` gives the browser `api.todos.list`. By convention here, it also gives the file its path, `src/todos/list.ts`.

The other functions have the same two parts. Where to find each feature:

| To see | Open |
| --- | --- |
| A table with an index | [todos/table.ts](./src/todos/table.ts) |
| A live query | [todos/list.ts](./src/todos/list.ts) |
| A mutation with arguments and a typed error | [todos/add.ts](./src/todos/add.ts) |
| A scheduled mutation that calls two components in one transaction | [todos/clearDone.ts](./src/todos/clearDone.ts) |
| A component of our own | [history/History.ts](./src/history/History.ts) |
| A component from npm, called with Convex's `ctx` | [counter.ts](./src/counter.ts) and [todos/history.ts](./src/todos/history.ts) |
| An HTTP route | [http/csv.ts](./src/http/csv.ts) |
| A Node.js action | [csv/create.ts](./src/csv/create.ts) and [csv/create.live.ts](./src/csv/create.live.ts) |
| Typed calls from the browser | [web/backend.ts](./web/backend.ts) |

## Put the app together

[Backend.ts](./src/Backend.ts) lists what the app has. A push replaces the deployed functions, so list every function you want to keep.

```ts
export const Backend = Convex.Server("Backend", {
  schema: [Todos],
  functions: [ListTodos, AddTodo, ToggleTodo, ListHistory, ClearDone, CreateCsv],
  http: [GetCsv],
  crons: [Convex.cronJob("Clear done to-dos", Cron.parseUnsafe("* * * * *"), ClearDone)],
  components: [History, Counter],
});
```

Below it, `Backend.make` takes the Layers. If one is missing, the file doesn't type-check. A component of your own is declared and made the same way.

## Deploy it

[alchemy.run.ts](./alchemy.run.ts) creates a Convex project and a deployment, pushes the backend and serves the page from a Cloudflare Worker. The Convex part is three lines:

```ts
const project = yield* Convex.Project("Project");
const deployment = yield* Convex.Deployment("Deployment", { project, type: "preview" });
const backend = yield* Backend.deploy({ deployment });
```

## The download link

The page's Download link opens the HTTP route `/todos.csv`. The route runs an action that writes the list as CSV with `csv-stringify`, an npm package that needs Node.js.

The Layer says where the action runs, and its declaration and callers don't change:

```ts
export const CreateCsvLive = Layer.succeed(CreateCsv, {
  main: import.meta.url,
  runtime: "node",
```

A Node.js Layer needs a file of its own, because Alchemy leaves that file out of the bundle for the default runtime. Functions with the same prefix share a runtime, so the action is `csv:create` and not `todos:csv`.

## Try it in your own Convex project

You need Node.js 24 or newer, pnpm 11, and a Convex team with preview deployments. Set `CONVEX_ACCESS_TOKEN` to a team access token from the Convex dashboard. The page also needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. An Alchemy profile with both credentials works too.

```sh
git clone https://github.com/nicu-chiciuc/alchemy-convex-example.git
cd alchemy-convex-example
pnpm install --frozen-lockfile
pnpm run deploy
```

Anyone with the URL can change the list. When you're done, delete the project and the Worker:

```sh
pnpm run destroy
```

This example uses preview packages from [Alchemy PR #4616](https://github.com/alchemy-run/alchemy/pull/4616), pinned in the lockfile. The Convex provider is at `620e50d`.

## GitHub Actions

[The workflow](./.github/workflows/alchemy.yml) uses [Alchemy's GitHub Action](https://github.com/alchemy-run/alchemy/blob/main/action.yml). A push to `main` deploys the stage `prod`. A pull request from this repository gets its own Convex project and Worker, and closing it removes them. Forks receive no credentials.

The workflow needs the secrets `CONVEX_ACCESS_TOKEN` and `CLOUDFLARE_API_TOKEN`, and the variable `CLOUDFLARE_ACCOUNT_ID`. Alchemy keeps its state in a Cloudflare Worker. For a fork, choose your own Worker name in [alchemy.run.ts](./alchemy.run.ts) and create it once before the first run:

```sh
pnpm exec alchemy state bootstrap --backend cloudflare --name your-worker-name
```
