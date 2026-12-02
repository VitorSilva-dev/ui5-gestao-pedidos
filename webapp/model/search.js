sap.ui.define([], () => {
  "use strict";

  /**
   * Busca tolerante da lista de pedidos, sem dependência de UI
   * (testada em test/unit/search.qunit.js):
   * - ignora maiúsculas/minúsculas e acentos ("mexico" encontra "México" e vice-versa);
   * - aceita partes de palavras e vários termos em qualquer ordem ("rio jan" encontra "Rio de Janeiro");
   *   cada termo precisa aparecer em pelo menos um campo;
   * - entende nomes de países em português ("Brasil", "Alemanha", "EUA"), já que os dados estão em inglês.
   */

  // Nome em português (sem acento, minúsculo) → valor usado nos dados
  const COUNTRIES_PT = {
    argentina: "Argentina",
    alemanha: "Germany",
    austria: "Austria",
    belgica: "Belgium",
    brasil: "Brazil",
    canada: "Canada",
    dinamarca: "Denmark",
    espanha: "Spain",
    "estados unidos": "USA",
    eua: "USA",
    finlandia: "Finland",
    franca: "France",
    inglaterra: "UK",
    irlanda: "Ireland",
    italia: "Italy",
    mexico: "Mexico",
    noruega: "Norway",
    polonia: "Poland",
    portugal: "Portugal",
    "reino unido": "UK",
    suecia: "Sweden",
    suica: "Switzerland",
    venezuela: "Venezuela",
  };

  const search = {
    /** "  São  PAULO " → "sao paulo" */
    normalize(value) {
      return String(value ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
    },

    /** Separa a busca em termos; nomes de país com espaço ("reino unido") contam como um termo só */
    terms(query) {
      let text = search.normalize(query);
      const found = [];
      Object.keys(COUNTRIES_PT)
        .filter((name) => name.includes(" "))
        .forEach((name) => {
          if (text.includes(name)) {
            found.push(name);
            text = text.replace(name, " ");
          }
        });
      return found.concat(text.split(" ").filter(Boolean));
    },

    /** Variações de um termo: ele mesmo e, se for o começo de um país em português, o nome em inglês */
    variants(term) {
      const result = [term];
      Object.entries(COUNTRIES_PT).forEach(([pt, en]) => {
        if (term.length >= 3 && pt.startsWith(term)) result.push(search.normalize(en));
      });
      return result;
    },

    /**
     * Cria a função que diz se um registro atende à busca.
     * @param {string} query texto digitado
     * @returns {(values: any[]) => boolean} recebe os valores pesquisáveis do registro
     */
    matcher(query) {
      const groups = search.terms(query).map(search.variants);
      if (!groups.length) return () => true;
      return (values) => {
        const haystack = values.map(search.normalize).join(" | ");
        return groups.every((variants) => variants.some((v) => haystack.includes(v)));
      };
    },
  };

  return search;
});
