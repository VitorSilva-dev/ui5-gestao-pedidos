sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
  "use strict";

  return Controller.extend("vitorsantos.pedidos.controller.App", {
    onInit() {
      this.getOwnerComponent().getRouter().attachRouteMatched(this._onRouteMatched, this);
    },

    _onRouteMatched(event) {
      const appView = this.getOwnerComponent().getModel("appView");
      if (event.getParameter("name") === "list") {
        appView.setProperty("/layout", "OneColumn");
        appView.setProperty("/fullScreen", false);
      } else if (!appView.getProperty("/fullScreen")) {
        appView.setProperty("/layout", "TwoColumnsMidExpanded");
      }
    },

    // Em telas pequenas o FCL mostra só uma coluna; mantém o modelo sincronizado
    onStateChanged(event) {
      if (event.getParameter("isNavigationArrow")) {
        this.getOwnerComponent().getModel("appView").setProperty("/layout", event.getParameter("layout"));
      }
    },
  });
});
