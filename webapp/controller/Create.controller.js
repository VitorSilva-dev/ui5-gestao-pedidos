sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "../model/formatter",
    "../model/orderValidator",
  ],
  (Controller, JSONModel, MessageToast, MessageBox, formatter, orderValidator) => {
    "use strict";

    const DAY = 24 * 60 * 60 * 1000;

    return Controller.extend("vitorsantos.pedidos.controller.Create", {
      formatter,

      onInit() {
        this._bundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
        this.getView().setModel(new JSONModel(), "newOrder");
        this.getOwnerComponent().getRouter().getRoute("create").attachPatternMatched(this._onCreateMatched, this);
      },

      _onCreateMatched() {
        // Mantém o rascunho se o usuário só alternou a tela cheia ou voltou à rota
        if (!this._dirty) this._resetForm();
      },

      _resetForm() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        this.getView().getModel("newOrder").setData({
          CustomerID: "",
          EmployeeID: "",
          ShipVia: "",
          OrderDate: today,
          RequiredDate: new Date(today.getTime() + 14 * DAY),
          Freight: 0,
          ShipName: "",
          ShipAddress: "",
          ShipCity: "",
          ShipPostalCode: "",
          ShipCountry: "",
          items: [],
          errors: {},
          errorSummary: "",
          totalText: formatter.amount(0),
        });
        this._dirty = false;
      },

      // ---------- Formatters da view ----------
      itemsTitle(items) {
        return this._bundle.getText("itemsTitle", [items?.length ?? 0]);
      },

      lineTotal(price, quantity, discountPct) {
        return price ? formatter.lineTotal(price, quantity, (discountPct || 0) / 100) : "";
      },

      // ---------- Eventos do formulário ----------
      onCustomerChange(event) {
        const customer = event.getParameter("selectedItem")?.getBindingContext()?.getObject();
        if (customer) {
          // Sugere o endereço de entrega a partir do cadastro do cliente
          const model = this.getView().getModel("newOrder");
          model.setProperty("/ShipName", customer.CompanyName);
          model.setProperty("/ShipAddress", customer.Address);
          model.setProperty("/ShipCity", customer.City);
          model.setProperty("/ShipPostalCode", customer.PostalCode ?? "");
          model.setProperty("/ShipCountry", customer.Country);
        }
        this.onFieldChange();
      },

      onFieldChange() {
        this._dirty = true;
        // Depois da primeira tentativa de salvar, revalida a cada alteração
        if (this._triedToSave) this._validate();
      },

      onAddItem() {
        const model = this.getView().getModel("newOrder");
        model.setProperty("/items", [
          ...model.getProperty("/items"),
          { ProductID: "", ProductName: "", UnitPrice: null, Quantity: 1, DiscountPct: 0, error: "" },
        ]);
        this._dirty = true;
        this.recalculate();
      },

      onRemoveItem(event) {
        const path = event.getSource().getBindingContext("newOrder").getPath();
        const index = Number(path.split("/").pop());
        const model = this.getView().getModel("newOrder");
        model.setProperty("/items", model.getProperty("/items").filter((_, i) => i !== index));
        this.recalculate();
      },

      onProductChange(event) {
        const itemContext = event.getSource().getBindingContext("newOrder");
        const product = event.getParameter("selectedItem")?.getBindingContext()?.getObject();
        const model = this.getView().getModel("newOrder");
        model.setProperty("UnitPrice", product ? Number(product.UnitPrice) : null, itemContext);
        model.setProperty("ProductName", product?.ProductName ?? "", itemContext);
        this.recalculate();
      },

      recalculate() {
        const model = this.getView().getModel("newOrder");
        const total = model
          .getProperty("/items")
          .reduce((sum, it) => sum + (it.UnitPrice || 0) * it.Quantity * (1 - (it.DiscountPct || 0) / 100), 0);
        model.setProperty("/totalText", formatter.amount(total));
        this.onFieldChange();
      },

      // ---------- Validação ----------
      _validate() {
        const model = this.getView().getModel("newOrder");
        const order = model.getData();
        const { errors, itemErrors, summary } = orderValidator.validate(order);
        const t = (e) => (e ? this._bundle.getText(e.key, e.args) : "");

        model.setProperty("/errors", Object.fromEntries(Object.entries(errors).map(([k, e]) => [k, t(e)])));
        order.items.forEach((_, i) => model.setProperty(`/items/${i}/error`, t(itemErrors[i])));
        model.setProperty("/errorSummary", summary.length ? summary.map(t).join(" ") : "");
        return summary.length === 0;
      },

      // ---------- Salvar ----------
      async onSave() {
        // Evita pedidos duplicados por clique duplo (o indicador de ocupado tem atraso)
        if (this._saving) return;
        this._triedToSave = true;
        if (!this._validate()) return;

        const order = this.getView().getModel("newOrder").getData();
        const odata = this.getView().getModel();
        const page = this.byId("createPage");
        this._saving = true;
        page.setBusyIndicatorDelay(0);
        page.setBusy(true);

        let created = null;
        const createdItems = [];
        try {
          // 1) cria o cabeçalho; o backend gera o OrderID
          created = await this._create(odata, "/Orders", orderValidator.toOrderPayload(order));
          // 2) cria os itens vinculados ao novo pedido. allSettled espera todos
          //    terminarem, para o rollback conhecer cada item que chegou a ser gravado.
          const results = await Promise.allSettled(
            orderValidator.toItemPayloads(order, created.OrderID).map((item) => this._create(odata, "/Order_Details", item))
          );
          results.forEach((r) => r.status === "fulfilled" && createdItems.push(r.value));
          const failure = results.find((r) => r.status === "rejected");
          if (failure) throw failure.reason;

          odata.refresh(true);
          MessageToast.show(this._bundle.getText("created", [created.OrderID]));
          this._dirty = false;
          this._triedToSave = false;
          this.getOwnerComponent().getRouter().navTo("detail", { orderId: created.OrderID }, true);
        } catch (e) {
          // Sem $batch, cabeçalho e itens não são atômicos: desfaz o que já foi gravado
          // para não deixar um pedido incompleto. Os dados do formulário são mantidos.
          if (created) await this._rollback(odata, created, createdItems);
          MessageBox.error(this._bundle.getText("saveError"));
        } finally {
          this._saving = false;
          page.setBusy(false);
        }
      },

      _create(model, path, data) {
        return new Promise((resolve, reject) => model.create(path, data, { success: resolve, error: reject }));
      },

      _remove(model, path) {
        return new Promise((resolve) => model.remove(path, { success: resolve, error: resolve }));
      },

      async _rollback(model, order, items) {
        await Promise.all(
          items.map((it) => this._remove(model, `/Order_Details(OrderID=${it.OrderID},ProductID=${it.ProductID})`))
        );
        await this._remove(model, `/Orders(${order.OrderID})`);
        model.refresh(true);
      },

      // ---------- Navegação ----------
      onCancel() {
        const leave = () => {
          this._dirty = false;
          this._triedToSave = false;
          this.getOwnerComponent().getRouter().navTo("list");
        };
        if (!this._dirty) return leave();
        MessageBox.confirm(this._bundle.getText("discardConfirm"), {
          onClose: (action) => action === MessageBox.Action.OK && leave(),
        });
      },

      onToggleFullScreen() {
        const appView = this.getOwnerComponent().getModel("appView");
        const full = !appView.getProperty("/fullScreen");
        appView.setProperty("/fullScreen", full);
        appView.setProperty("/layout", full ? "MidColumnFullScreen" : "TwoColumnsMidExpanded");
      },
    });
  }
);
