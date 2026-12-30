app.initializers.add("automatio-automatio", function () {
  "use strict";
  function text(name) {
    return app.translator.trans("automatio-automatio.admin." + name);
  }
  app.registry
    .for("automatio-automatio")
    .registerSetting({ setting: "automatio.key", type: "password", label: text("key"), help: text("key_help"), autocomplete: "new-password" })
    .registerPermission({ icon: "fas fa-search", label: text("permission"), permission: "automatio.research" }, "reply");
});

module.exports = {};
