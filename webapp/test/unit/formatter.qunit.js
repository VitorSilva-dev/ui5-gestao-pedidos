sap.ui.define(["vitorsantos/pedidos/model/formatter", "sap/ui/core/library"], (formatter, coreLibrary) => {
  "use strict";

  const { ValueState } = coreLibrary;
  const required = new Date("1998-06-03T00:00:00Z");

  QUnit.module("statusKey / statusState");

  QUnit.test("pedido sem data de envio é pendente", (assert) => {
    assert.strictEqual(formatter.statusKey(null, required), "pending");
    assert.strictEqual(formatter.statusState(null, required), ValueState.Warning);
  });

  QUnit.test("enviado dentro do prazo", (assert) => {
    const shipped = new Date("1998-06-01T00:00:00Z");
    assert.strictEqual(formatter.statusKey(shipped, required), "shipped");
    assert.strictEqual(formatter.statusState(shipped, required), ValueState.Success);
  });

  QUnit.test("enviado no próprio dia do prazo não é atraso", (assert) => {
    assert.strictEqual(formatter.statusKey(new Date(required), required), "shipped");
  });

  QUnit.test("enviado depois do prazo é atraso", (assert) => {
    const shipped = new Date("1998-06-10T00:00:00Z");
    assert.strictEqual(formatter.statusKey(shipped, required), "late");
    assert.strictEqual(formatter.statusState(shipped, required), ValueState.Error);
  });

  QUnit.module("valores");

  QUnit.test("lineTotal aplica quantidade e desconto", (assert) => {
    // 19,00 × 24 × (1 − 20%) = 364,80
    assert.strictEqual(formatter.lineTotal("19.0000", 24, 0.2), formatter.amount(364.8));
  });

  QUnit.test("lineTotal sem desconto", (assert) => {
    assert.strictEqual(formatter.lineTotal("10.0000", 4, 0), formatter.amount(40));
  });

  QUnit.test("amount trata vazio", (assert) => {
    assert.strictEqual(formatter.amount(null), "");
    assert.strictEqual(formatter.amount(""), "");
  });

  QUnit.test("percent mostra traço quando não há desconto", (assert) => {
    assert.strictEqual(formatter.percent(0), "—");
    assert.ok(formatter.percent(0.15).includes("15"));
  });
});
