sap.ui.define(
  ["sap/ui/core/UIComponent", "sap/ui/model/json/JSONModel", "sap/ui/Device"],
  (UIComponent, JSONModel, Device) => {
    "use strict";

    return UIComponent.extend("vitorsantos.pedidos.Component", {
      metadata: {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"],
      },

      init() {
        UIComponent.prototype.init.apply(this, arguments);

        // Estado de UI compartilhado entre as views (layout do FlexibleColumnLayout)
        this.setModel(new JSONModel({ layout: "OneColumn", fullScreen: false }), "appView");

        const deviceModel = new JSONModel(Device);
        deviceModel.setDefaultBindingMode("OneWay");
        this.setModel(deviceModel, "device");

        this.getRouter().initialize();
      },
    });
  }
);
