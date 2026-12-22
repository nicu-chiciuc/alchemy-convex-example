import { Id } from "@alchemy.run/convex/Value";
import { ConvexError } from "convex/values";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { Command, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { BackendClient, type BackendError } from "./backend.ts";

const Todo = Schema.Struct({ _id: Id("todos"), text: Schema.String, done: Schema.Boolean });
const History = Schema.Struct({ total: Schema.Number, recent: Schema.Array(Schema.String) });

const Message = UiSchema.TaggedEnum({
  GotTodos: { todos: Schema.Array(Todo) },
  GotHistory: { history: History },
  Typed: { text: Schema.String },
  Submitted: {},
  Added: {},
  Toggled: { id: Todo.fields._id },
  Saved: {},
  Failed: { notice: Schema.String },
});

const notice = ({ cause }: BackendError) =>
  // `ListFull`, the error that `todos:add` declares.
  cause instanceof ConvexError && cause.data._tag === "ListFull"
    ? `The list is full at ${cause.data.limit}. Check something off first.`
    : "That didn't work. Try again.";

class Add extends Command.Service<Add>()("Add", {
  args: { text: Schema.String },
  success: Message,
}) {
  static readonly layer = this.toLayer(
    Effect.map(
      BackendClient,
      (backend) =>
        ({ text }) =>
          Effect.match(backend.add(text), {
            onSuccess: () => Message.Added(),
            onFailure: (error) => Message.Failed({ notice: notice(error) }),
          }),
    ),
  );
}

class Toggle extends Command.Service<Toggle>()("Toggle", {
  args: { id: Todo.fields._id },
  success: Message,
}) {
  static readonly layer = this.toLayer(
    Effect.map(
      BackendClient,
      (backend) =>
        ({ id }) =>
          Effect.match(backend.toggle(id), {
            onSuccess: () => Message.Saved(),
            onFailure: (error) => Message.Failed({ notice: notice(error) }),
          }),
    ),
  );
}

export const commands = Layer.mergeAll(Add.layer, Toggle.layer);

export const App = Html.component({
  name: "App",
  model: Schema.Struct({
    todos: Schema.Array(Todo),
    history: History,
    draft: Schema.String,
    adding: Schema.Boolean,
    notice: Schema.String,
  }),
  message: Message,
}).make({
  init: () => ({
    todos: [],
    history: { total: 0, recent: [] },
    draft: "",
    adding: false,
    notice: "",
  }),
  update: {
    GotTodos: ($, { todos }) => $.evolve({ todos }),
    GotHistory: ($, { history }) => $.evolve({ history }),
    Typed: ($, { text }) => $.evolve({ draft: text, notice: "" }),
    Submitted: ($) => {
      const text = $.model.draft.trim();
      if (text === "" || $.model.adding) return $.model;
      return $.set({ ...$.model, adding: true }).run(Add.make({ text }));
    },
    Added: ($) => $.evolve({ draft: "", adding: false }),
    Toggled: ($, { id }) => $.set({ ...$.model, notice: "" }).run(Toggle.make({ id })),
    Saved: ($) => $.model,
    Failed: ($, { notice }) => $.evolve({ adding: false, notice }),
  },
  subscriptions: () => [
    Subscription.make(
      "todos",
      Stream.unwrap(Effect.map(BackendClient, (backend) => backend.todos)).pipe(
        Stream.map((todos) => Message.GotTodos({ todos })),
        Stream.catch((error) => Stream.make(Message.Failed({ notice: notice(error) }))),
      ),
    ),
    Subscription.make(
      "history",
      Stream.unwrap(Effect.map(BackendClient, (backend) => backend.history)).pipe(
        Stream.map((history) => Message.GotHistory({ history })),
        Stream.catch((error) => Stream.make(Message.Failed({ notice: notice(error) }))),
      ),
    ),
  ],
  view: (h, { todos, history, draft, notice }) =>
    h.main.children(
      h.form.on("submit", Message.Submitted()).children(
        h.input
          .attr("aria-label", "New to-do")
          .attr("placeholder", "Buy milk")
          .attr("maxlength", "100")
          .attr("autocomplete", "off")
          .value(draft)
          .on("input", ({ value }) => Message.Typed({ text: value })),
        h.button("Add"),
      ),
      h.p.class("notice").attr("role", "status").children(notice),
      h.ul.children(
        ...todos.map((todo) =>
          h.li.key(todo._id).children(
            h.label.children(
              h.input
                .attr("type", "checkbox")
                .prop("checked", todo.done)
                .on("change", Message.Toggled({ id: todo._id })),
              h.span(todo.text),
            ),
          ),
        ),
      ),
      history.total > 0 &&
        h.section.children(
          h.h2(`${history.total} done`),
          h.ul.children(...history.recent.map((text) => h.li(text))),
        ),
    ),
});
