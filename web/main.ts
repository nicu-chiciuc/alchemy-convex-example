import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { BrowserHost } from "effect/ui/html";
import { App } from "./App.ts";
import { BackendLive } from "./backend.ts";

const root = document.getElementById("app");
if (root === null) throw new Error("index.html has no #app");

BrowserHost.mount(App, {}, root).pipe(Layer.provide(BackendLive), Layer.launch, Effect.runFork);
