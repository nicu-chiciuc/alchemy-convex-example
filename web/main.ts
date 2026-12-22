import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { BrowserHost } from "effect/ui/html";
import { App, commands } from "./App.ts";
import { BackendClient } from "./backend.ts";

const root = document.getElementById("app");
if (root === null) throw new Error("index.html has no #app");

BrowserHost.mount(App, {}, root).pipe(
  Layer.provide(commands),
  Layer.provide(BackendClient.layer),
  Layer.launch,
  Effect.runFork,
);
