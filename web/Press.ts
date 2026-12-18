import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Command, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Edition = Schema.Struct({
  publishedAt: Schema.Number,
  headlines: Schema.Array(Schema.String),
});

/** What `press:read` returns, as Convex sends it. */
const Front = Schema.Struct({
  capacity: Schema.Number,
  submitted: Schema.Number,
  pending: Schema.Array(Schema.String),
  latest: Schema.NullOr(Edition),
  previous: Schema.Array(Edition),
});
type Front = typeof Front.Type;

export class PressError extends Data.TaggedError("PressError")<{ readonly cause: unknown }> {}

/** The backend, as the page sees it: the live front page and the submit mutation. */
export class PressClient extends Context.Service<
  PressClient,
  {
    readonly front: Stream.Stream<Front, PressError>;
    readonly submit: (headline: string) => Effect.Effect<boolean, PressError>;
    /** The plain text edition, served by the deployment's HTTP route. */
    readonly plainText: string;
  }
>()("minute-press/PressClient") {}

const Message = UiSchema.TaggedEnum({
  Ticked: { now: Schema.Number },
  ReceivedFront: { front: Front },
  FailedRead: {},
  ChangedDraft: { value: Schema.String },
  SubmittedHeadline: {},
  Queued: { headline: Schema.String },
  RefusedFull: {},
  FailedSubmit: {},
});

const Model = Schema.Struct({
  now: Schema.Number,
  front: Schema.NullOr(Front),
  readFailed: Schema.Boolean,
  draft: Schema.String,
  sending: Schema.Boolean,
  /** The reader's last headline, until it appears in an edition. */
  mine: Schema.String,
  notice: Schema.String,
});

class SubmitHeadline extends Command.Service<SubmitHeadline>()("minute-press/SubmitHeadline", {
  args: { headline: Schema.String },
  success: Message,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const press = yield* PressClient;
      return ({ headline }) =>
        press.submit(headline).pipe(
          Effect.match({
            onSuccess: (accepted) => (accepted ? Message.Queued({ headline }) : Message.RefusedFull()),
            onFailure: () => Message.FailedSubmit(),
          }),
        );
    }),
  );
}

export const SubmitHeadlineLive = SubmitHeadline.layer;

const date = (ms: number) =>
  new Date(ms).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const countdown = (now: number) => {
  const seconds = 60 - (Math.floor(now / 1000) % 60);
  return seconds === 60 ? "1:00" : "0:" + String(seconds).padStart(2, "0");
};

export const Press = Html.component({
  name: "Press",
  props: Schema.Struct({ plainText: Schema.String }),
  model: Model,
  message: Message,
}).make({
  init: () => ({
    now: 0,
    front: null,
    readFailed: false,
    draft: "",
    sending: false,
    mine: "",
    notice: "Connecting to the press…",
  }),
  update: {
    Ticked: ($, { now }) => $.evolve({ now }),
    ReceivedFront: ($, { front }) => {
      const published = $.model.mine !== "" && front.latest?.headlines.includes($.model.mine);
      return $.evolve({
        front,
        mine: published ? "" : $.model.mine,
        notice: published
          ? "Your headline is in the latest edition!"
          : $.model.front === null
            ? ""
            : $.model.notice,
      });
    },
    FailedRead: ($) =>
      $.evolve({ readFailed: true, notice: "Couldn’t read the press. Please reload the page." }),
    ChangedDraft: ($, { value }) => $.evolve({ draft: value }),
    SubmittedHeadline: ($) => {
      const headline = $.model.draft.trim();
      if (headline === "") return $.evolve({ notice: "Write a headline first." });
      return $.set({ ...$.model, sending: true, notice: "Sending…" }).run(
        SubmitHeadline.make({ headline }),
      );
    },
    Queued: ($, { headline }) =>
      $.evolve({
        sending: false,
        draft: "",
        mine: headline,
        notice: "Queued for the next edition.",
      }),
    RefusedFull: ($) =>
      $.evolve({ sending: false, notice: "This edition is full. Try again next minute." }),
    FailedSubmit: ($) =>
      $.evolve({ sending: false, notice: "Couldn’t submit your headline. Please try again." }),
  },
  subscriptions: () => [
    Subscription.make(
      "clock",
      Stream.tick("1 second").pipe(
        Stream.mapEffect(() => Clock.currentTimeMillis),
        Stream.map((now) => Message.Ticked({ now })),
      ),
    ),
    Subscription.make(
      "front",
      Stream.unwrap(
        Effect.gen(function* () {
          return (yield* PressClient).front;
        }),
      ).pipe(
        Stream.map((front) => Message.ReceivedFront({ front })),
        Stream.catchCause(() => Stream.make(Message.FailedRead())),
      ),
    ),
  ],
  view: (h, model) => {
    const front = model.front;
    const full = front !== null && front.pending.length >= front.capacity;
    const latest = front?.latest ?? null;
    const previous = front?.previous ?? [];
    return h.div.children(
      h.main.children(
        h.section.class("desk").children(
          h.div.class("row").children(
            h.label.attr("for", "headline").children("Write a headline"),
            h.span.children(
              "Next edition in ",
              h.span.class("timer").children(model.now === 0 ? "–:––" : countdown(model.now)),
            ),
          ),
          h.p(
            "Share one line of news, real or imagined. Every minute, everyone’s headlines go on the front page. All submissions are public.",
          ),
          h.form.on("submit", Message.SubmittedHeadline()).children(
            h.input
              .attr("id", "headline")
              .attr("maxlength", "120")
              .attr("placeholder", "Local cat elected mayor in landslide")
              .attr("autocomplete", "off")
              .prop("required", true)
              .prop("readOnly", model.sending)
              .value(model.draft)
              .on("input", ({ value }) => Message.ChangedDraft({ value })),
            h.button
              .prop("disabled", front === null || model.readFailed || full || model.sending)
              .children(full ? "Edition full" : "Add headline →"),
          ),
          h.p.class("notice").attr("role", "status").children(model.notice),
          h.div.class("queue").children(
            h.div
              .class("label")
              .children(
                "Coming up ",
                front === null ? "" : `${front.pending.length} / ${front.capacity}`,
              ),
            h.ol.children(...(front?.pending ?? []).map((line) => h.li(line))),
            front !== null &&
              front.pending.length === 0 &&
              h.p("Be the first to write for the next edition."),
          ),
        ),
        h.section.children(
          h.div.class("row").children(
            h.h2.class("label").children("Latest edition"),
            h.time.children(latest === null ? "" : date(latest.publishedAt)),
          ),
          h.ol
            .class("stories")
            .children(
              ...(latest?.headlines ?? ["Waiting for the first headline."]).map((line) =>
                h.li(line),
              ),
            ),
        ),
        previous.length > 0 &&
          h.section.children(
            h.h2.class("label").children("Previous editions"),
            h.div.children(
              ...previous.map((edition) =>
                h.details
                  .key(String(edition.publishedAt))
                  .children(
                    h.summary(date(edition.publishedAt)),
                    h.ol.children(...edition.headlines.map((line) => h.li(line))),
                  ),
              ),
            ),
          ),
      ),
      h.footer.children(
        h.span(
          front === null
            ? ""
            : front.submitted + (front.submitted === 1 ? " submission" : " submissions"),
        ),
        latest !== null && h.a.attr("href", h.props.plainText).children("Plain text ↗"),
      ),
    );
  },
});
