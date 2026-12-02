sap.ui.define(["vitorsantos/pedidos/localService/mockserver"], (mockserver) => {
  "use strict";

  // Inicia o MockServer antes do componente, para que todas as chamadas
  // OData V2 feitas pelo app sejam respondidas com os dados locais.
  mockserver.init();

  // Carrega o componente declarado no index.html (data-sap-ui-component)
  sap.ui.require(["sap/ui/core/ComponentSupport"]);
});
