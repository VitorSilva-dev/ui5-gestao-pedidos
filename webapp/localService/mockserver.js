sap.ui.define(["sap/ui/core/util/MockServer", "sap/base/Log"], (MockServer, Log) => {
  "use strict";

  // Mesmo URI declarado em manifest.json > sap.app.dataSources.mainService
  const ROOT_URI = "/V2/Northwind/Northwind.svc/";
  // Pedidos cadastrados na demo ficam salvos no navegador
  const STORAGE_KEY = "vitorsantos.pedidos.criados";
  const PERSISTED_SETS = ["Orders", "Order_Details"];

  const loadSaved = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  };

  const save = (entitySet, entity) => {
    const saved = loadSaved();
    const plain = Object.fromEntries(Object.entries(entity).filter(([, v]) => v === null || typeof v !== "object"));
    (saved[entitySet] ||= []).push(plain);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  };

  const KEYS = { Orders: ["OrderID"], Order_Details: ["OrderID", "ProductID"] };

  /** Remove do localStorage a entidade apagada por DELETE (ex.: no rollback do cadastro) */
  const forget = (entitySet, url) => {
    const match = decodeURIComponent(url).match(new RegExp(`${entitySet}\\(([^)]*)\\)`));
    if (!match) return;
    const parts = match[1].split(",");
    const key =
      parts.length === 1
        ? { [KEYS[entitySet][0]]: Number(parts[0]) }
        : Object.fromEntries(parts.map((p) => p.split("=")).map(([k, v]) => [k, Number(v)]));
    const saved = loadSaved();
    saved[entitySet] = (saved[entitySet] || []).filter((e) => !Object.entries(key).every(([k, v]) => e[k] === v));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  };

  /**
   * Os registros lidos no simulate() ganham __metadata e links de navegação
   * (__deferred), usados pelo MockServer no $expand. Os pedidos restaurados do
   * localStorage precisam da mesma estrutura, copiada de um registro existente.
   */
  const enrich = (entitySet, entity, template) => {
    const keys = KEYS[entitySet];
    const keyPart =
      keys.length === 1 ? String(entity[keys[0]]) : keys.map((k) => `${k}=${entity[k]}`).join(",");
    const uri = `${ROOT_URI}${entitySet}(${keyPart})`;
    const result = { ...entity, __metadata: { ...template.__metadata, id: uri, uri } };
    Object.entries(template).forEach(([prop, value]) => {
      if (value?.__deferred) result[prop] = { __deferred: { uri: `${uri}/${prop}` } };
    });
    return result;
  };

  return {
    init() {
      const params = new URLSearchParams(window.location.search);
      const delay = parseInt(params.get("serverDelay") ?? "400", 10);

      MockServer.config({ autoRespond: true, autoRespondAfter: delay });

      const server = new MockServer({ rootUri: ROOT_URI });
      const localPath = sap.ui.require.toUrl("vitorsantos/pedidos/localService");

      server.simulate(`${localPath}/metadata.xml`, {
        sMockdataBaseUrl: `${localPath}/mockdata`,
        bGenerateMissingMockData: false,
        // Só as entidades usadas pelo app (há um JSON para cada em /mockdata)
        aEntitySetsNames: ["Orders", "Order_Details", "Products", "Customers", "Employees", "Shippers"],
      });

      // Restaura os pedidos cadastrados em visitas anteriores
      const saved = loadSaved();
      PERSISTED_SETS.forEach((set) => {
        if (saved[set]?.length) {
          const current = server.getEntitySetData(set);
          const restored = saved[set].map((entity) => enrich(set, entity, current[0]));
          server.setEntitySetData(set, current.concat(restored));
        }
      });

      // Simula a coluna IDENTITY do Northwind: OrderID = maior ID + 1
      server.attachBefore(
        MockServer.HTTPMETHOD.POST,
        (event) => {
          const xhr = event.getParameter("oXhr");
          const body = JSON.parse(xhr.requestBody);
          body.OrderID = Math.max(...server.getEntitySetData("Orders").map((o) => o.OrderID)) + 1;
          xhr.requestBody = JSON.stringify(body);
        },
        "Orders"
      );

      PERSISTED_SETS.forEach((set) => {
        server.attachAfter(MockServer.HTTPMETHOD.POST, (event) => save(set, event.getParameter("oEntity")), set);
        server.attachAfter(MockServer.HTTPMETHOD.DELETE, (event) => forget(set, event.getParameter("oXhr").url), set);
      });

      server.start();
      Log.info(`MockServer ativo em ${ROOT_URI} (atraso ${delay}ms)`);
    },

    /** Apaga os pedidos cadastrados na demo (usado pelo botão "Restaurar dados") */
    clearSaved() {
      localStorage.removeItem(STORAGE_KEY);
    },
  };
});
