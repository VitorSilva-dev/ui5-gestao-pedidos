sap.ui.define(["vitorsantos/pedidos/model/search"], (search) => {
  "use strict";

  // Valores pesquisáveis de um pedido de exemplo: número, código, cliente, contato, destinatário, cidade, país
  const hanari = [11052, "HANAR", "Hanari Carnes", "Mario Pontes", "Hanari Carnes", "Rio de Janeiro", "Brazil"];
  const frankenversand = [11046, "WANDK", "Die Wandernde Kuh", "Rita Müller", "Die Wandernde Kuh", "Stuttgart", "Germany"];
  const pericles = [11073, "PERIC", "Pericles Comidas clásicas", "Guillermo Fernández", "Pericles Comidas clásicas", "México D.F.", "Mexico"];
  const find = (query, record) => search.matcher(query)(record);

  QUnit.module("search.normalize");

  QUnit.test("ignora acentos, caixa e espaços extras", (assert) => {
    assert.strictEqual(search.normalize("  São   PAULO "), "sao paulo");
    assert.strictEqual(search.normalize(null), "");
    assert.strictEqual(search.normalize(11052), "11052");
  });

  QUnit.module("search.matcher");

  QUnit.test("busca vazia aceita tudo", (assert) => {
    assert.ok(find("", hanari));
    assert.ok(find("   ", hanari));
  });

  QUnit.test("parte do nome, em qualquer caixa", (assert) => {
    assert.ok(find("hanar", hanari));
    assert.ok(find("CARNES", hanari));
    assert.notOk(find("carnes", frankenversand));
  });

  QUnit.test("acentos não importam, nos dois sentidos", (assert) => {
    assert.ok(find("clasicas", pericles), "sem acento encontra com acento");
    assert.ok(find("méxico", pericles), "com acento encontra sem acento");
    assert.ok(find("muller", frankenversand));
  });

  QUnit.test("vários termos em qualquer ordem e em campos diferentes", (assert) => {
    assert.ok(find("rio jan", hanari));
    assert.ok(find("janeiro hanari", hanari));
    assert.notOk(find("rio stuttgart", hanari), "todos os termos precisam aparecer");
  });

  QUnit.test("número do pedido, inclusive parcial", (assert) => {
    assert.ok(find("11052", hanari));
    assert.ok(find("1105", hanari));
    assert.notOk(find("11046", hanari));
  });

  QUnit.test("código do cliente", (assert) => {
    assert.ok(find("wandk", frankenversand));
  });

  QUnit.test("país em português encontra o nome em inglês", (assert) => {
    assert.ok(find("Brasil", hanari));
    assert.ok(find("bras", hanari), "começo do nome também vale");
    assert.ok(find("alemanha", frankenversand));
    assert.ok(find("México", pericles));
    assert.notOk(find("alemanha", hanari));
  });

  QUnit.test("país com mais de uma palavra", (assert) => {
    const uk = [10953, "AROUT", "Around the Horn", "Thomas Hardy", "Around the Horn", "London", "UK"];
    assert.ok(find("reino unido", uk));
    assert.ok(find("london reino unido", uk));
    assert.deepEqual(search.terms("reino unido london"), ["reino unido", "london"]);
  });

  QUnit.test("termos curtos não viram país por engano", (assert) => {
    assert.deepEqual(search.variants("es"), ["es"], "'es' não vira Espanha nem Estados Unidos");
    assert.ok(search.variants("esp").includes("spain"));
  });
});
