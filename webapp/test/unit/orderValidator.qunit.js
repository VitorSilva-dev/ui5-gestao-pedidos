sap.ui.define(["vitorsantos/pedidos/model/orderValidator"], (orderValidator) => {
  "use strict";

  const validOrder = () => ({
    CustomerID: "HANAR",
    EmployeeID: "4",
    ShipVia: "2",
    OrderDate: new Date(2026, 11, 2),
    RequiredDate: new Date(2026, 11, 16),
    Freight: 12.5,
    ShipName: "Hanari Carnes",
    items: [
      { ProductID: "2", ProductName: "Chang", UnitPrice: 19, Quantity: 3, DiscountPct: 5 },
      { ProductID: "10", ProductName: "Ikura", UnitPrice: 31, Quantity: 1, DiscountPct: 0 },
    ],
  });

  QUnit.module("orderValidator.validate");

  QUnit.test("pedido completo é válido", (assert) => {
    const { errors, itemErrors, summary } = orderValidator.validate(validOrder());
    assert.deepEqual(errors, {});
    assert.notOk(itemErrors.some(Boolean));
    assert.strictEqual(summary.length, 0);
  });

  QUnit.test("campos obrigatórios", (assert) => {
    const order = { ...validOrder(), CustomerID: "", EmployeeID: "", ShipVia: "" };
    const { errors, summary } = orderValidator.validate(order);
    assert.deepEqual(Object.keys(errors).sort(), ["CustomerID", "EmployeeID", "ShipVia"]);
    assert.strictEqual(summary[0].key, "errSummary");
  });

  QUnit.test("prazo anterior à data do pedido", (assert) => {
    const order = { ...validOrder(), RequiredDate: new Date(2026, 11, 1) };
    assert.strictEqual(orderValidator.validate(order).errors.RequiredDate.key, "errRequiredDate");
  });

  QUnit.test("prazo no mesmo dia é aceito", (assert) => {
    const order = validOrder();
    order.RequiredDate = new Date(order.OrderDate);
    assert.notOk(orderValidator.validate(order).errors.RequiredDate);
  });

  QUnit.test("frete negativo é inválido", (assert) => {
    const order = { ...validOrder(), Freight: -1 };
    assert.strictEqual(orderValidator.validate(order).errors.Freight.key, "errFreight");
  });

  QUnit.test("pedido sem itens", (assert) => {
    const { summary } = orderValidator.validate({ ...validOrder(), items: [] });
    assert.ok(summary.some((e) => e.key === "errNoItems"));
  });

  QUnit.test("item sem produto", (assert) => {
    const order = validOrder();
    order.items[1].ProductID = "";
    const { itemErrors } = orderValidator.validate(order);
    assert.notOk(itemErrors[0]);
    assert.strictEqual(itemErrors[1].key, "errItemProduct");
  });

  QUnit.test("produto repetido marca a segunda ocorrência", (assert) => {
    const order = validOrder();
    order.items[1] = { ...order.items[0] };
    const { itemErrors } = orderValidator.validate(order);
    assert.notOk(itemErrors[0]);
    assert.deepEqual(itemErrors[1], { key: "errDuplicateProduct", args: ["Chang"] });
  });

  QUnit.module("orderValidator payloads");

  QUnit.test("toOrderPayload converte tipos para OData V2", (assert) => {
    const payload = orderValidator.toOrderPayload(validOrder());
    assert.strictEqual(payload.EmployeeID, 4);
    assert.strictEqual(payload.ShipVia, 2);
    assert.strictEqual(payload.Freight, "12.5000", "Edm.Decimal vai como string");
    assert.strictEqual(payload.ShippedDate, null);
    assert.notOk("items" in payload);
  });

  QUnit.test("toItemPayloads usa o OrderID gerado e desconto em fração", (assert) => {
    const [first, second] = orderValidator.toItemPayloads(validOrder(), 11078);
    assert.deepEqual(first, { OrderID: 11078, ProductID: 2, UnitPrice: "19.0000", Quantity: 3, Discount: 0.05 });
    assert.strictEqual(second.Discount, 0);
  });
});
