// What an edition is, for the app and for its archive component.
import * as Schema from "effect/Schema";

export const editionSize = 20;

export const Edition = Schema.Struct({
  publishedAt: Schema.Number,
  headlines: Schema.Array(Schema.String),
});
