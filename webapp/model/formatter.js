sap.ui.define(["sap/ui/core/format/NumberFormat", "sap/ui/core/library"], (NumberFormat, coreLibrary) => {
  "use strict";

  const { ValueState } = coreLibrary;
  const amountFormat = NumberFormat.getFloatInstance({ minFractionDigits: 2, maxFractionDigits: 2 });
  const percentFormat = NumberFormat.getPercentInstance({ maxFractionDigits: 0 });

  const formatter = {
    /**
     * Status do pedido a partir das datas de envio e de prazo.
     * @returns {"pending"|"late"|"shipped"}
     */
    statusKey(shippedDate, requiredDate) {
      if (!shippedDate) return "pending";
      if (requiredDate && new Date(shippedDate) > new Date(requiredDate)) return "late";
      return "shipped";
    },

    statusText(shippedDate, requiredDate) {
      const key = formatter.statusKey(shippedDate, requiredDate);
      const bundle = this?.getOwnerComponent?.().getModel("i18n").getResourceBundle();
      const texts = { pending: "statusPending", late: "statusLate", shipped: "statusShipped" };
      return bundle ? bundle.getText(texts[key]) : key;
    },

    statusState(shippedDate, requiredDate) {
      return {
        pending: ValueState.Warning,
        late: ValueState.Error,
        shipped: ValueState.Success,
      }[formatter.statusKey(shippedDate, requiredDate)];
    },

    /** Subtotal de um item: preço × quantidade × (1 − desconto) */
    lineTotal(unitPrice, quantity, discount) {
      const value = Number(unitPrice) * Number(quantity) * (1 - Number(discount || 0));
      return formatter.amount(value);
    },

    amount(value) {
      if (value === null || value === undefined || value === "") return "";
      return amountFormat.format(Number(value));
    },

    percent(value) {
      return Number(value) ? percentFormat.format(Number(value)) : "—";
    },
  };

  return formatter;
});
