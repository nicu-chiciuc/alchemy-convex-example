import * as Convex from "@alchemy.run/convex/Server";
import * as Schema from "effect/Schema";

export const Headline = Schema.Struct({
  headline: Schema.String.check(Schema.isTrimmed(), Schema.isPattern(/^[^\r\n]{1,120}$/)),
});

// The headlines that wait for the next edition.
export const Headlines = Convex.Table("headlines", Headline);
