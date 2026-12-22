import * as Convex from "@alchemy.run/convex";
import { ShardedCounter } from "@convex-dev/sharded-counter";
import type { ComponentApi } from "@convex-dev/sharded-counter/_generated/component.js";

// A component from npm.
export const Counter = Convex.Component<ComponentApi>("counter", {
  main: import.meta.url,
  from: "@convex-dev/sharded-counter/convex.config",
});

// The package's own client. Its methods take Convex's `ctx`.
export const counter = new ShardedCounter(Counter.api);
