sap.ui.define([], () => {
  "use strict";

  /**
   * Regras de negócio do cadastro de pedido, sem dependência de UI
   * (testadas em test/unit/orderValidator.qunit.js).
   * Os erros vêm como { key, args } — chaves do i18n.
   */
  const orderValidator = {
    validate(order) {
      const errors = {};
      const itemErrors = [];
      const summary = [];
      const required = { key: "errRequired" };

      ["CustomerID", "EmployeeID", "ShipVia", "OrderDate", "RequiredDate"].forEach((field) => {
        if (!order[field]) errors[field] = required;
      });

      if (order.OrderDate && order.RequiredDate && new Date(order.RequiredDate) < new Date(order.OrderDate)) {
        errors.RequiredDate = { key: "errRequiredDate" };
      }

      if (!(Number(order.Freight) >= 0)) errors.Freight = { key: "errFreight" };

      const items = order.items || [];
      if (!items.length) summary.push({ key: "errNoItems" });

      const seen = new Set();
      items.forEach((item, i) => {
        if (!item.ProductID) {
          itemErrors[i] = { key: "errItemProduct" };
        } else if (seen.has(String(item.ProductID))) {
          // Order_Details tem chave (OrderID, ProductID): produto repetido violaria a chave
          itemErrors[i] = { key: "errDuplicateProduct", args: [item.ProductName || item.ProductID] };
        }
        seen.add(String(item.ProductID));
      });

      if (Object.keys(errors).length || itemErrors.some(Boolean)) {
        summary.unshift({ key: "errSummary" });
      }
      return { errors, itemErrors, summary };
    },

    /** Converte o formulário no payload OData V2 de Order */
    toOrderPayload(order) {
      return {
        CustomerID: order.CustomerID,
        EmployeeID: Number(order.EmployeeID),
        ShipVia: Number(order.ShipVia),
        OrderDate: order.OrderDate,
        RequiredDate: order.RequiredDate,
        ShippedDate: null,
        Freight: Number(order.Freight || 0).toFixed(4), // Edm.Decimal → string
        ShipName: order.ShipName,
        ShipAddress: order.ShipAddress,
        ShipCity: order.ShipCity,
        ShipPostalCode: order.ShipPostalCode,
        ShipCountry: order.ShipCountry,
      };
    },

    /** Converte os itens no payload OData V2 de Order_Detail */
    toItemPayloads(order, orderId) {
      return order.items.map((item) => ({
        OrderID: orderId,
        ProductID: Number(item.ProductID),
        UnitPrice: Number(item.UnitPrice).toFixed(4), // Edm.Decimal → string
        Quantity: Number(item.Quantity),
        Discount: Number(item.DiscountPct || 0) / 100, // Edm.Single: fração (0.15 = 15%)
      }));
    },
  };

  return orderValidator;
});
