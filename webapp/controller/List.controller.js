sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Theming",
    "sap/m/MessageBox",
    "../model/formatter",
    "../localService/mockserver",
  ],
  (Controller, JSONModel, Filter, FilterOperator, Theming, MessageBox, formatter, mockserver) => {
    "use strict";

    return Controller.extend("vitorsantos.pedidos.controller.List", {
      formatter,

      onInit() {
        this._bundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
        this._query = "";
        this._status = "all";
        this.getView().setModel(new JSONModel({ title: this._bundle.getText("listTitleNoCount") }), "listView");
      },

      // ---------- Busca e filtros ----------
      onSearch(event) {
        this._query = (event.getParameter("query") || "").trim();
        this._applyFilters();
      },

      onStatusChange(event) {
        this._status = event.getParameter("item").getKey();
        this._applyFilters();
      },

      _applyFilters() {
        const filters = [];

        if (this._query) {
          const textFilters = [
            new Filter("ShipName", FilterOperator.Contains, this._query),
            new Filter("ShipCountry", FilterOperator.Contains, this._query),
          ];
          if (/^\d+$/.test(this._query)) {
            textFilters.push(new Filter("OrderID", FilterOperator.EQ, Number(this._query)));
          }
          filters.push(new Filter({ filters: textFilters, and: false }));
        }

        // operationMode "Client": filtros com função de teste rodam no navegador
        if (this._status !== "all") {
          const wantShipped = this._status === "shipped";
          filters.push(new Filter({ path: "ShippedDate", test: (date) => Boolean(date) === wantShipped }));
        }

        this.byId("ordersTable").getBinding("items").filter(filters, "Application");
      },

      onUpdateFinished(event) {
        const total = event.getParameter("total");
        const title = event.getSource().getBinding("items").isLengthFinal()
          ? this._bundle.getText("listTitle", [total])
          : this._bundle.getText("listTitleNoCount");
        this.getView().getModel("listView").setProperty("/title", title);
      },

      // ---------- Navegação ----------
      onOrderPress(event) {
        const orderId = event.getSource().getBindingContext().getProperty("OrderID");
        this.getOwnerComponent().getRouter().navTo("detail", { orderId });
      },

      onCreate() {
        this.getOwnerComponent().getRouter().navTo("create");
      },

      onResetData() {
        MessageBox.confirm(this._bundle.getText("resetConfirm"), {
          onClose: (action) => {
            if (action !== MessageBox.Action.OK) return;
            mockserver.clearSaved();
            window.location.hash = "";
            window.location.reload();
          },
        });
      },

      onToggleTheme() {
        const isDark = Theming.getTheme().endsWith("_dark");
        Theming.setTheme(isDark ? "sap_horizon" : "sap_horizon_dark");
      },
    });
  }
);
