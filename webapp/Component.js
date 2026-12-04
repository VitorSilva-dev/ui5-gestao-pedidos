sap.ui.define(
  ["sap/ui/core/UIComponent", "sap/ui/model/json/JSONModel", "sap/ui/Device", "sap/base/i18n/Localization"],
  (UIComponent, JSONModel, Device, Localization) => {
    "use strict";

    return UIComponent.extend("vitorsantos.pedidos.Component", {
      metadata: {
        manifest: "json",
        interfaces: ["sap.ui.core.IAsyncContentCreation"],
      },

      init() {
        UIComponent.prototype.init.apply(this, arguments);

        // Textos: i18n.properties (inglês, padrão) e i18n_pt.properties (português).
        // O UI5 escolhe pelo idioma do navegador ou por ?sap-ui-language=pt|en.
        // Título da aba e idioma da página acompanham essa escolha.
        const bundle = this.getModel("i18n").getResourceBundle();
        document.title = `${bundle.getText("appTitle")} · SAP UI5`;
        document.documentElement.lang = Localization.getLanguageTag().language === "pt" ? "pt-BR" : "en";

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
