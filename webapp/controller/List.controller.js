sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/core/Theming",
    "sap/m/MessageBox",
    "../model/formatter",
    "../model/search",
    "../localService/mockserver",
  ],
  (Controller, JSONModel, Filter, Theming, MessageBox, formatter, search, mockserver) => {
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
        clearTimeout(this._typingTimer);
        this._query = (event.getParameter("query") || "").trim();
        this._applyFilters();
      },

      // Filtra enquanto a pessoa digita, com uma pequena espera para não filtrar a cada tecla
      onLiveSearch(event) {
        const query = (event.getParameter("newValue") || "").trim();
        clearTimeout(this._typingTimer);
        this._typingTimer = setTimeout(() => {
          this._query = query;
          this._applyFilters();
        }, 200);
      },

      // Valores pesquisáveis de um pedido: número, cliente (código, nome, contato) e entrega
      _searchableValues(order) {
        const ref = order.Customer?.__ref;
        const customer = ref ? this.getView().getModel().getProperty(`/${ref}`) : null;
        return [
          order.OrderID,
          order.CustomerID,
          customer?.CompanyName,
          customer?.ContactName,
          order.ShipName,
          order.ShipCity,
          order.ShipCountry,
        ];
      },

      onStatusChange(event) {
        this._status = event.getParameter("item").getKey();
        this._applyFilters();
      },

      _applyFilters() {
        const filters = [];

        if (this._query) {
          // path "" entrega o pedido inteiro para a função de teste (operationMode "Client")
          const matches = search.matcher(this._query);
          filters.push(new Filter({ path: "", test: (order) => matches(this._searchableValues(order)) }));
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
