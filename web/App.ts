import { Id } from "@alchemy.run/convex/Value";
import * as Schema from "effect/Schema";
import { AsyncResult } from "effect/reactivity";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { AddTodo, History, Todos, ToggleTodo } from "./backend.ts";

const Message = UiSchema.TaggedEnum({
  Typed: { text: Schema.String },
  Submitted: {},
  Added: {},
  Toggled: { id: Id("todos") },
  Saved: {},
  Failed: { notice: Schema.String },
});

const failed = Message.Failed({ notice: "That didn't work. Try again." });

export const App = Html.component({
  name: "App",
  model: Schema.Struct({ draft: Schema.String, notice: Schema.String }),
  message: Message,
  queries: {
    todos: { query: Todos, args: () => ({}) },
    history: { query: History, args: () => ({}) },
  },
}).make({
  init: () => ({ draft: "", notice: "" }),
  update: {
    Typed: ($, { text }) => $.evolve({ draft: text, notice: "" }),
    Submitted: ($) => {
      const text = $.model.draft.trim();
      if (text === "") return $.model;
      return $.run(
        AddTodo.make({ text }).pipe(
          Command.match({
            onSuccess: () => Message.Added(),
            onFailure: (error) =>
              error._tag === "ListFull"
                ? Message.Failed({
                    notice: `The list is full at ${error.limit}. Check something off first.`,
                  })
                : failed,
          }),
        ),
      );
    },
    Added: ($) => $.evolve({ draft: "" }),
    Toggled: ($, { id }) =>
      $.set({ ...$.model, notice: "" }).run(
        ToggleTodo.make({ id }).pipe(
          Command.match({ onSuccess: () => Message.Saved(), onFailure: () => failed }),
        ),
      ),
    Saved: ($) => $.model,
    Failed: ($, { notice }) => $.evolve({ notice }),
  },
  view: (h, { draft, notice }) =>
    h.main.children(
      h.form.on("submit", Message.Submitted()).children(
        h.input
          .attr("aria-label", "New to-do")
          .attr("placeholder", "Buy milk")
          .attr("maxlength", "100")
          .attr("autocomplete", "off")
          .value(draft)
          .on("input", ({ value }) => Message.Typed({ text: value })),
        h.button.prop("disabled", h.isRunning(AddTodo)).children("Add"),
      ),
      h.p
        .class("notice")
        .attr("role", "status")
        .children(notice),
      AsyncResult.match(h.queries.todos, {
        onInitial: () => false,
        onFailure: () => h.p("That didn't work. Try again."),
        onSuccess: ({ value: todos }) =>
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
      }),
      AsyncResult.isSuccess(h.queries.history) &&
        h.queries.history.value.total > 0 &&
        h.section.children(
          h.h2(`${h.queries.history.value.total} done`),
          h.ul.children(...h.queries.history.value.recent.map((text) => h.li(text))),
        ),
    ),
});
