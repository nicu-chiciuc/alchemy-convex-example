import * as Convex from "@alchemy.run/convex/Server";
import type { ComponentApi } from "@convex-dev/sharded-counter/_generated/component.js";

export const Counter = Convex.Component<ComponentApi>("counter", {
  main: import.meta.url,
  from: "@convex-dev/sharded-counter/convex.config",
});
