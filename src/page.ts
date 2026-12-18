import { editionSize } from "./edition.ts";
import { Read } from "./read.ts";
import { Submit } from "./submit.ts";

// Serve the page directly from Convex. Only the public deployment URL and
// declaration paths go into the script. Headlines arrive via the live query.
export const frontPage = () => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Minute Press</title>
  <style>
    :root { --ink: #151b31; --blue: #273fc2; --rule: #bcc2d0; --paper: #fafaf6; --accent: #efff92 }
    * { box-sizing: border-box }
    body { max-width: 850px; margin: 5vh auto; padding: 0 22px; color: var(--ink); background: var(--paper); font: 17px/1.5 Arial, sans-serif }
    h1, h2, p, ol { margin: 0 }
    header, footer, .row, form { display: flex; align-items: center; justify-content: space-between; gap: 12px }
    header { border-bottom: 5px double; padding-bottom: 14px }
    h1 { display: flex; align-items: center; font: bold clamp(2rem, 8vw, 4.7rem)/1 Georgia, serif; letter-spacing: -.065em }
    svg { width: .82em; margin-right: .15em; color: var(--blue) }
    a { color: inherit; text-underline-offset: 4px }
    header a, footer, .label, time, summary { font: 14px/1.5 ui-monospace, monospace }
    .label { font-weight: bold; text-transform: uppercase; letter-spacing: .08em }
    .desk { margin: 24px 0 34px; padding: clamp(16px, 4vw, 30px); background: var(--blue); color: white }
    label { font-weight: bold; font-size: 1.3rem }
    .desk p { margin-top: 8px }
    #timer { color: var(--accent); font: bold 1.25rem monospace }
    form { margin-top: 18px; gap: 8px }
    input, button { font: inherit; border: 0; padding: 14px; color: var(--ink); border-radius: 3px }
    input { flex: 1; min-width: 0; width: 100% }
    button { background: var(--accent); font-weight: bold; cursor: pointer }
    button:disabled { opacity: .65; cursor: default }
    :focus-visible { outline: 3px solid currentColor; outline-offset: 3px }
    form :focus-visible { outline-color: white }
    #notice { font-size: .95rem; color: var(--accent) }
    .queue { border-top: 1px solid #ffffff66; padding-top: 14px; margin-top: 20px }
    ol { padding-left: 1.5em }
    li { overflow-wrap: anywhere; margin-top: 8px }
    #stories { list-style: none; padding: 0; margin: 20px 0 32px }
    #stories li { font: bold clamp(1.65rem, 5vw, 2.8rem)/1.12 Georgia, serif; letter-spacing: -.035em; text-wrap: balance }
    #stories li + li, details { border-top: 1px solid var(--rule); margin-top: 16px; padding-top: 16px }
    summary { cursor: pointer; color: var(--blue) }
    footer { border-top: 2px solid; margin: 32px 0; padding-top: 12px }
    @media (max-width: 570px) {
      body { padding: 0 14px; margin-top: 24px }
      form { flex-direction: column; align-items: stretch }
      .row { flex-wrap: wrap; gap: 4px }
      header a, time, .label, footer { font-size: 12px }
    }
  </style>
</head>
<body>
  <header>
    <h1>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="currentColor"/>
        <circle cx="32" cy="32" r="24" fill="none" stroke="white" stroke-width="4" stroke-dasharray="2 10.566"/>
        <path d="M32 14V32L45 39" stroke="white" stroke-width="5" fill="none"/>
        <circle cx="32" cy="32" r="4" fill="var(--accent)"/>
      </svg>
      Minute Press
    </h1>
    <a href="https://github.com/nicu-chiciuc/alchemy-convex-example">Source ↗</a>
  </header>
  <main>
    <section class="desk">
      <div class="row">
        <label for="headline">Write a headline</label>
        <span>Next edition in <span id="timer">–:––</span></span>
      </div>
      <p>Share one line of news, real or imagined. Every minute, everyone’s headlines go on the front page. All submissions are public.</p>
      <form>
        <input id="headline" required maxlength="120" placeholder="Local cat elected mayor in landslide" autocomplete="off">
        <button disabled>Add headline →</button>
      </form>
      <p id="notice" role="status">Connecting to the press…</p>
      <div class="queue">
        <div class="label">Coming up <span id="count"></span></div>
        <ol id="pending"></ol>
        <p id="empty" hidden>Be the first to write for the next edition.</p>
      </div>
    </section>
    <section>
      <div class="row">
        <h2 class="label">Latest edition</h2>
        <time id="date"></time>
      </div>
      <ol id="stories"></ol>
    </section>
    <section id="past" hidden>
      <h2 class="label">Previous editions</h2>
      <div id="archive"></div>
    </section>
  </main>
  <footer><span id="total"></span><a id="plain" href="/latest.txt" hidden>Plain text ↗</a></footer>
  <script src="https://cdn.jsdelivr.net/npm/convex@1.51.2/dist/browser.bundle.js"
    integrity="sha384-SMNmBJ3rxcYTRAYX7+wbpf/0iL2nPzgoE1yFnnNQINwr2hYVYYGGKFY3Kd9oknN/" crossorigin="anonymous"></script>
  <script type="module">
    const $ = (selector) => document.querySelector(selector);
    const input = $("#headline");
    const button = $("button");
    const notice = $("#notice");
    const date = (ms) => new Date(ms).toLocaleString(undefined, {dateStyle: "medium", timeStyle: "short"});
    function element(tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      return el;
    }
    function tick() {
      const seconds = 60 - Math.floor(Date.now() / 1000) % 60;
      $("#timer").textContent = seconds === 60 ? "1:00" : "0:" + String(seconds).padStart(2, "0");
    }
    tick();
    setInterval(tick, 1000);

    if (!window.convex) {
      notice.textContent = "Couldn’t load the press. Please reload the page.";
      throw new Error("Convex client unavailable");
    }
    const client = new convex.ConvexClient(${JSON.stringify(process.env.CONVEX_CLOUD_URL)});
    let full = false;
    let sending = false;
    let mine = "";
    let printedAt;
    client.onUpdate("${Read.path}", {}, ({ pending, latest, previous, submitted }) => {
      full = pending.length >= ${editionSize};
      button.disabled = full || sending;
      button.textContent = full ? "Edition full" : "Add headline →";
      $("#count").textContent = pending.length + " / ${editionSize}";
      $("#pending").replaceChildren(...pending.map(line => element("li", line)));
      $("#empty").hidden = pending.length > 0;
      $("#total").textContent = submitted + (submitted === 1 ? " submission" : " submissions");
      if (printedAt === (latest?.publishedAt ?? 0)) return;
      printedAt = latest?.publishedAt ?? 0;
      $("#date").textContent = latest ? date(printedAt) : "";
      $("#stories").replaceChildren(...(latest?.headlines ?? ["Waiting for the first headline."]).map(line => element("li", line)));
      $("#plain").hidden = !latest;
      $("#past").hidden = !previous.length;
      $("#archive").replaceChildren(...previous.map(edition => {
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

    $("form").onsubmit = async (event) => {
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
        const accepted = await client.mutation("${Submit.path}", { headline });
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
  </script>
</body>
</html>`;
