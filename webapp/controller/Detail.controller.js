sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "../model/formatter"],
  (Controller, JSONModel, formatter) => {
    "use strict";

    return Controller.extend("vitorsantos.pedidos.controller.Detail", {
      formatter,

      onInit() {
        this.getView().setModel(new JSONModel({ total: "" }), "detailView");
        this.getOwnerComponent().getRouter().getRoute("detail").attachPatternMatched(this._onOrderMatched, this);
      },

      _onOrderMatched(event) {
        const orderId = Number(event.getParameter("arguments").orderId);
        this.getView().getModel("detailView").setProperty("/total", "");

        this.getView().bindElement({
          path: `/Orders(${orderId})`,
          parameters: { expand: "Customer,Employee,Shipper,Order_Details/Product" },
          events: {
            change: this._onBindingChange.bind(this),
            dataRequested: () => this.byId("objectPage").setBusy(true),
            dataReceived: () => this.byId("objectPage").setBusy(false),
          },
        });
      },

      _onBindingChange() {
        const binding = this.getView().getElementBinding();
        if (!binding.getBoundContext()) {
          // ID inexistente na URL → volta para a lista
          this.getOwnerComponent().getRouter().navTo("list", {}, true);
          return;
        }
      },

      // Soma dos itens (o serviço não expõe o total do pedido).
      // Calculado quando a tabela de itens termina de carregar, o que cobre
      // tanto pedidos já em cache quanto pedidos recém-criados.
      onItemsUpdated(event) {
        const items = event.getSource().getBinding("items").getContexts().map((ctx) => ctx.getObject());
        const total = items.reduce(
          (sum, it) => sum + Number(it.UnitPrice) * Number(it.Quantity) * (1 - Number(it.Discount || 0)),
          0
        );
        this.getView().getModel("detailView").setProperty("/total", formatter.amount(total));
      },

      onToggleFullScreen() {
        const appView = this.getOwnerComponent().getModel("appView");
        const full = !appView.getProperty("/fullScreen");
        appView.setProperty("/fullScreen", full);
        appView.setProperty("/layout", full ? "MidColumnFullScreen" : "TwoColumnsMidExpanded");
      },

      onClose() {
        this.getOwnerComponent().getRouter().navTo("list");
      },
    });
  }
);
