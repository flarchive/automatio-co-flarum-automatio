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
