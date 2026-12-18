import { api as apiOf } from "@alchemy.run/convex/Api";
import { ConvexClient } from "convex/browser";
import type { functions } from "../src/functions.ts";

const api = apiOf<typeof functions>();
const client = new ConvexClient(import.meta.env.VITE_CONVEX_URL);

/** The element of index.html at `selector`, of the class it has there. */
function find<T extends Element>(selector: string, type: { new (): T; prototype: T }): T {
  const found = document.querySelector(selector);
  if (!(found instanceof type)) throw new Error(`index.html has no ${type.name} at ${selector}`);
  return found;
}

const form = find("form", HTMLFormElement);
const input = find("#headline", HTMLInputElement);
const button = find("button", HTMLButtonElement);
const notice = find("#notice", HTMLElement);
const timer = find("#timer", HTMLElement);
const count = find("#count", HTMLElement);
const pendingList = find("#pending", HTMLElement);
const empty = find("#empty", HTMLElement);
const total = find("#total", HTMLElement);
const dateline = find("#date", HTMLElement);
const stories = find("#stories", HTMLElement);
const past = find("#past", HTMLElement);
const archive = find("#archive", HTMLElement);
const plain = find("#plain", HTMLAnchorElement);
plain.href = new URL("/latest.txt", import.meta.env.VITE_CONVEX_SITE_URL).href;

const date = (ms: number) => new Date(ms).toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"});
function element(tag: string, text: string) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function tick() {
  const seconds = 60 - Math.floor(Date.now() / 1000) % 60;
  timer.textContent = seconds === 60 ? "1:00" : "0:" + String(seconds).padStart(2, "0");
}
tick();
setInterval(tick, 1000);

let full = false;
let sending = false;
let mine = "";
let printedAt: number | undefined;
client.onUpdate(api.press.read, {}, ({ capacity, pending, latest, previous, submitted }) => {
  full = pending.length >= capacity;
  button.disabled = full || sending;
  button.textContent = full ? "Edition full" : "Add headline →";
  count.textContent = pending.length + " / " + capacity;
  pendingList.replaceChildren(...pending.map(line => element("li", line)));
  empty.hidden = pending.length > 0;
  total.textContent = submitted + (submitted === 1 ? " submission" : " submissions");
  if (printedAt === (latest?.publishedAt ?? 0)) return;
  printedAt = latest?.publishedAt ?? 0;
  dateline.textContent = latest ? date(latest.publishedAt) : "";
  stories.replaceChildren(...(latest?.headlines ?? ["Waiting for the first headline."]).map(line => element("li", line)));
  plain.hidden = !latest;
  past.hidden = !previous.length;
  archive.replaceChildren(...previous.map(edition => {
    const details = document.createElement("details");
    const list = document.createElement("ol");
    list.append(...edition.headlines.map(line => element("li", line)));
    details.append(element("summary", date(edition.publishedAt)), list);
    return details;
  }));
  if (mine && latest?.headlines.includes(mine)) {
    notice.textContent = "Your headline is in the latest edition!";
    mine = "";
  } else {
    notice.textContent = "";
  }
}, () => {
  button.disabled = true;
  notice.textContent = "Couldn’t read the press. Please reload the page.";
});

form.onsubmit = async (event) => {
  event.preventDefault();
  const headline = input.value.trim();
  if (button.disabled) return;
  if (!headline) {
    notice.textContent = "Write a headline first.";
    input.focus();
    return;
  }
  sending = button.disabled = input.readOnly = true;
  notice.textContent = "Sending…";
  try {
    const accepted = await client.mutation(api.press.submit, { headline });
    if (accepted) {
      mine = headline;
      input.value = "";
      notice.textContent = "Queued for the next edition.";
    } else {
      notice.textContent = "This edition is full. Try again next minute.";
    }
  } catch {
    notice.textContent = "Couldn’t submit your headline. Please try again.";
  } finally {
    sending = input.readOnly = false;
    button.disabled = full;
  }
};
