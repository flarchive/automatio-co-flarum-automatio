/* Made by tools/build.sh. The first part is resources/desk.js of https://github.com/automatio-co/automatio-php */
/*
 * The browser half of the Automatio research panel. It draws a form into every element with
 * data-automatio-desk and talks only to the address in data-url, never to Automatio itself.
 *
 *   data-url      where to post
 *   data-fields   JSON object with fields sent on every call, for example the CSRF token
 *   data-headers  JSON object with headers sent on every call
 *   data-json     "1" sends the fields as JSON and not as a form
 *   data-draft    "1" shows "Save as draft"
 *   data-insert   "1" shows "Insert", which sends the event automatio:insert with { html, markdown, title }
 *   data-labels   JSON object that replaces the texts below
 *
 * A function in the element's property automatioHeaders gives headers that change, for example a
 * token that is renewed while the page is open.
 */
(function () {
  "use strict";

  var TEXTS = {
    research: "Research a question",
    draft: "Write a draft",
    check: "Check a text",
    read: "Read a page",
    researchHint: "What do you want to know? Name everything the agent needs, it does not see your site.",
    draftHint: "What should the article be about, and for whom?",
    checkHint: "Paste the text whose statements should be checked.",
    readHint: "https://example.com/page",
    start: "Start",
    working: "The agent is working. This can take a few minutes. You can leave this page and come back.",
    starting: "Starting",
    reading: "Reading the page",
    lost: "The connection was lost. The task keeps running.",
    again: "Try again",
    copy: "Copy",
    copied: "Copied",
    save: "Save as draft",
    saving: "Saving",
    open: "Open the draft",
    insert: "Insert",
    fresh: "New question",
    credits: "credits spent",
    note: "An AI wrote this. Check the sources before you publish it."
  };
  var KINDS = ["research", "draft", "check", "read"];

  function make(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function json(text) {
    try {
      return JSON.parse(text || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function intent() {
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  function start(root) {
    if (root.automatioDesk) return;
    root.automatioDesk = true;
    var texts = Object.assign({}, TEXTS, json(root.getAttribute("data-labels")));
    var fields = json(root.getAttribute("data-fields"));
    var headers = json(root.getAttribute("data-headers"));
    var url = root.getAttribute("data-url");
    var memory = "automatio-desk:" + url;
    var kind = "research";
    var timer = null;
    var job = null;

    root.classList.add("automatio-desk");
    var tabs = make("div", "automatio-desk__kinds");
    tabs.setAttribute("role", "group");
    var buttons = {};
    KINDS.forEach(function (name) {
      var tab = make("button", "automatio-desk__kind", texts[name]);
      tab.type = "button";
      tab.addEventListener("click", function () {
        choose(name);
        box.focus();
      });
      buttons[name] = tab;
      tabs.appendChild(tab);
    });
    var box = make("textarea", "automatio-desk__text");
    box.rows = 4;
    box.maxLength = 12000;
    var go = make("button", "automatio-desk__button automatio-desk__button--main", texts.start);
    go.type = "button";
    var state = make("p", "automatio-desk__state");
    state.setAttribute("role", "status");
    var answer = make("div", "automatio-desk__answer");
    var actions = make("div", "automatio-desk__actions");
    [tabs, box, go, state, answer, actions].forEach(function (node) {
      root.appendChild(node);
    });

    function choose(name) {
      kind = name;
      KINDS.forEach(function (other) {
        buttons[other].setAttribute("aria-pressed", String(other === name));
      });
      box.placeholder = texts[name + "Hint"];
      box.setAttribute("aria-label", texts[name + "Hint"]);
      box.rows = name === "read" ? 1 : 4;
    }

    function say(text, isError) {
      state.textContent = text || "";
      state.classList.toggle("automatio-desk__state--error", Boolean(isError));
    }

    function busy(on) {
      root.classList.toggle("automatio-desk--busy", on);
      go.disabled = on;
      box.disabled = on;
      KINDS.forEach(function (name) {
        buttons[name].disabled = on;
      });
    }

    function remember(value) {
      try {
        if (value) window.sessionStorage.setItem(memory, JSON.stringify(value));
        else window.sessionStorage.removeItem(memory);
      } catch (e) {
        /* Private windows may refuse storage. The panel works without it. */
      }
    }

    function post(data) {
      var asJson = root.getAttribute("data-json") === "1";
      var all = Object.assign({}, fields, data);
      var fresh = typeof root.automatioHeaders === "function" ? root.automatioHeaders() : {};
      var type = asJson ? { "Content-Type": "application/json" } : {};
      return window
        .fetch(url, {
          method: "POST",
          credentials: "same-origin",
          headers: Object.assign({ Accept: "application/json", "X-Requested-With": "XMLHttpRequest" }, type, headers, fresh),
          body: asJson ? JSON.stringify(all) : new URLSearchParams(all)
        })
        .then(function (response) {
          return response.text().then(function (text) {
            var found = null;
            try {
              found = JSON.parse(text);
            } catch (e) {
              /* Not JSON: a login page or an error page. */
            }
            if (!found || typeof found.ok !== "boolean") {
              return { ok: false, again: response.status >= 500, message: "The site did not answer as expected (code " + response.status + "). Reload the page and try again." };
            }
            return found;
          });
        });
    }

    function action(label, run, main) {
      var button = make("button", "automatio-desk__button" + (main ? " automatio-desk__button--main" : ""), label);
      button.type = "button";
      button.addEventListener("click", function () {
        run(button);
      });
      actions.appendChild(button);
      return button;
    }

    function clear() {
      window.clearTimeout(timer);
      answer.textContent = "";
      actions.textContent = "";
      say("");
    }

    function failed(message, retry) {
      busy(false);
      actions.textContent = "";
      say(message, true);
      if (retry) action(texts.again, retry, true);
    }

    function show(result) {
      busy(false);
      remember(null);
      var spent = result.credits ? Math.ceil(result.credits) + " " + texts.credits : "";
      say(result.message || spent, Boolean(result.message));
      if (!result.html) return;
      if (kind === "read" && result.title) answer.appendChild(make("h2", "", result.title));
      var text = make("div", "automatio-desk__body");
      text.innerHTML = result.html; // Escaped on the server by Automatio\Markdown.
      answer.appendChild(text);
      if (kind !== "read") answer.appendChild(make("p", "automatio-desk__note", texts.note));
      if (kind !== "read" && root.getAttribute("data-draft") === "1") action(texts.save, save, true);
      if (root.getAttribute("data-insert") === "1") {
        action(texts.insert, function () {
          root.dispatchEvent(new CustomEvent("automatio:insert", { bubbles: true, detail: { html: result.html, markdown: result.markdown, title: result.title || "" } }));
        }, true);
      }
      action(texts.copy, function (button) {
        window.navigator.clipboard.writeText(result.markdown || "").then(function () {
          button.textContent = texts.copied;
        });
      });
      action(texts.fresh, function () {
        clear();
        box.value = "";
        box.focus();
      });
    }

    function save(button) {
      button.disabled = true;
      button.textContent = texts.saving;
      post({ "do": "draft", ref: job.ref }).then(
        function (result) {
          if (!result.ok) {
            button.disabled = false;
            button.textContent = texts.save;
            say(result.message, true);
            return;
          }
          say(result.message);
          if (!result.url) {
            button.remove();
            return;
          }
          var link = make("a", "automatio-desk__button automatio-desk__button--main", texts.open);
          link.href = result.url;
          button.replaceWith(link);
        },
        function () {
          button.disabled = false;
          button.textContent = texts.save;
          say(texts.lost, true);
        }
      );
    }

    function look() {
      var seconds = (Date.now() - job.since) / 1000;
      var failures = 0;
      function plan() {
        timer = window.setTimeout(ask, seconds > 120 ? 8000 : 4000);
      }
      function ask() {
        seconds = (Date.now() - job.since) / 1000;
        post({ "do": "look", ref: job.ref }).then(
          function (result) {
            if (result.ok && result.status === "running") {
              failures = 0;
              return plan();
            }
            if (result.ok) return show(result);
            if (result.again && ++failures < 5) return plan();
            if (!result.again) remember(null);
            failed(result.message, result.again ? resume : null);
          },
          function () {
            if (++failures < 5) return plan();
            failed(texts.lost, resume);
          }
        );
      }
      ask();
    }

    function resume() {
      actions.textContent = "";
      busy(true);
      say(texts.working);
      look();
    }

    function send(request) {
      clear();
      busy(true);
      say(kind === "read" ? texts.reading : texts.starting);
      post(request).then(
        function (result) {
          // The same intent again: Automatio answers with the same task and never starts a second one.
          if (!result.ok) return failed(result.message, result.again ? function () { send(request); } : null);
          if (kind === "read") return show(result);
          job = { ref: result.ref, kind: kind, text: request.text, since: Date.now() };
          remember(job);
          resume();
        },
        function () {
          failed(texts.lost, function () { send(request); });
        }
      );
    }

    go.addEventListener("click", function () {
      var text = box.value.trim();
      if (!text) return box.focus();
      send(kind === "read" ? { "do": "read", text: text } : { "do": "ask", kind: kind, text: text, intent: intent() });
    });

    choose(kind);
    var last = null;
    try {
      last = json(window.sessionStorage.getItem(memory));
    } catch (e) {
      /* No storage. */
    }
    if (last && last.ref) {
      job = last;
      choose(KINDS.indexOf(last.kind) < 0 ? "research" : last.kind);
      box.value = last.text || "";
      resume();
    }
  }

  function all() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-automatio-desk]"), start);
  }

  window.AutomatioDesk = { start: start, all: all };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", all);
  else all();
})();
/* A button in the composer opens the research panel; "Insert" puts the answer into the post. */
app.initializers.add("automatio-automatio", function () {
  "use strict";

  function core(name) {
    var found = flarum.reg.get("core", name);
    return found && found.__esModule && found.default ? found.default : found;
  }

  var extend = flarum.reg.get("core", "common/extend").extend;
  var Modal = core("common/components/Modal");
  var Tooltip = core("common/components/Tooltip");
  var Icon = core("common/components/Icon");

  function text(name) {
    return app.translator.trans("automatio-automatio.forum." + name);
  }

  class ResearchModal extends Modal {
    className() {
      return "Modal--large AutomatioModal";
    }

    title() {
      return text("title");
    }

    content() {
      return m("div", { className: "Modal-body" }, [
        m("p", { className: "helpText" }, text("intro")),
        // The panel draws itself, so Mithril leaves this node alone after it was made.
        m("div", { onbeforeupdate: function () { return false; }, oncreate: this.startPanel.bind(this) }),
      ]);
    }

    startPanel(vnode) {
      var modal = this;
      var panel = vnode.dom;
      panel.setAttribute("data-url", app.forum.attribute("apiUrl") + "/automatio/desk");
      panel.setAttribute("data-json", "1");
      panel.setAttribute("data-insert", "1");
      panel.automatioHeaders = function () {
        return { "X-CSRF-Token": app.session.csrfToken };
      };
      panel.addEventListener("automatio:insert", function (event) {
        modal.attrs.insert(event.detail.markdown);
        modal.hide();
      });
      window.AutomatioDesk.start(panel);
    }
  }

  extend(core("common/components/TextEditor").prototype, "toolbarItems", function (items) {
    if (!app.forum.attribute("canResearchWithAutomatio") || !this.attrs.composer) return;
    var composer = this.attrs.composer;
    items.add(
      "automatio",
      m(Tooltip, { text: text("button") },
        m("button", {
          type: "button",
          className: "Button Button--icon Button--link AutomatioButton",
          "aria-label": text("button"),
          onclick: function () {
            app.modal.show(ResearchModal, {
              insert: function (markdown) {
                composer.editor.insertAtCursor(markdown, false);
              },
            });
          },
        }, m(Icon, { name: "fas fa-search" }))
      ),
      -5
    );
  });
});

module.exports = {};
