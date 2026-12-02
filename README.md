# Gestão de Pedidos · SAP UI5

App **SAP UI5 / Fiori** no padrão *list-detail* com `FlexibleColumnLayout` para **consultar e cadastrar pedidos**
sobre o serviço **OData V2 Northwind**. Roda 100% no navegador: um **MockServer** responde às chamadas OData com o
`$metadata` e dados reais do Northwind salvos no projeto. Por isso há uma demo ao vivo no GitHub Pages,
sem backend.

**🔗 Demo:** https://vitorsilva-dev.github.io/ui5-gestao-pedidos/
<!-- Adicione aqui um print ou GIF do app: ![Gestão de Pedidos](docs/screenshot.png) -->

## Funcionalidades

- Lista de pedidos com **busca tolerante enquanto você digita** (número, cliente, contato, cidade ou país; ignora
  maiúsculas e acentos, aceita partes de palavras e nomes de país em português), **filtro por status** e contador
- **Status calculado**: *Pendente*, *Enviado* ou *Enviado com atraso* (envio depois do prazo), com cor na linha
- **Detalhe** em `ObjectPageLayout`: cabeçalho com total, vendedor e transportadora, e seções de
  itens, entrega e cliente (âncoras)
- **Total do pedido** calculado a partir dos itens (preço × qtd × desconto)
- **Roteamento** com URL própria por pedido (`#/pedido/11077`) e volta à lista quando o ID não existe
- **Tela cheia** do detalhe e layout responsivo (pop-in de colunas no celular)
- **Tema claro/escuro** (SAP Horizon), **i18n** e formatação de datas e números em pt-BR
- **Cadastro de pedido** (`#/novo`):
  - cliente (busca com país), vendedor, transportadora, datas e frete
  - endereço de entrega **preenchido a partir do cliente** (editável)
  - itens com produto, preço unitário automático, quantidade, desconto e **subtotal e total em tempo real**
  - **validação**: campos obrigatórios, prazo ≥ data do pedido, frete ≥ 0, ao menos um item, produto
    sem repetição (a chave de `Order_Details` é `OrderID + ProductID`)
  - gravação via **OData `create` (POST)**: primeiro o cabeçalho (o backend gera o `OrderID`), depois os itens
  - aviso ao descartar um rascunho e navegação para o pedido criado
- Pedidos cadastrados ficam salvos no navegador (`localStorage`), e o botão ↺ restaura os dados originais
- **Testes unitários** QUnit para os formatters e para as regras de validação do cadastro

## Tecnologias e conceitos

`OpenUI5 1.148 (LTS)` · `MVC + XML Views` · `OData V2 ($expand, $inlinecount, create/POST)` · `sap.f.FlexibleColumnLayout` ·
`sap.f.routing.Router` · `sap.uxap.ObjectPageLayout` · `MockServer` · `JSONModel` · `ResourceModel (i18n)` ·
`Formatters` · `Validação de formulário` · `MessageBox / MessageToast` · `QUnit`

## Estrutura

```
webapp/
├── Component.js            # componente + modelos de UI
├── manifest.json           # dataSource OData, modelos, rotas e targets
├── initMockServer.js       # inicia o MockServer antes do componente
├── controller/             # App, List, Detail, Create
├── view/                   # App, List (DynamicPage + Table), Detail (ObjectPage), Create (formulário)
├── model/formatter.js      # status, valores, percentuais
├── model/orderValidator.js # regras do cadastro + conversão para payload OData
├── i18n/i18n.properties
├── localService/
│   ├── mockserver.js       # OData V2 simulado + IDs sequenciais + persistência local
│   ├── metadata.xml        # $metadata do Northwind
│   └── mockdata/*.json     # 150 pedidos, itens, produtos, clientes...
└── test/unit/              # QUnit
```

## Rodar localmente

Qualquer servidor estático serve. Na raiz do projeto, rode:

```bash
python -m http.server 8080
```

- App: http://localhost:8080/webapp/index.html
- Testes: http://localhost:8080/webapp/test/unit/unitTests.qunit.html

Também dá para usar a extensão **Live Server** do VS Code. Parâmetro opcional: `?serverDelay=1000` simula a latência do backend.

## Decisões técnicas

- **Por que MockServer?** O serviço público do Northwind não envia cabeçalhos CORS, então o navegador
  bloqueia chamadas diretas a partir de outro domínio. O MockServer intercepta as requisições OData V2
  usando o `$metadata` real, e o app fica igual ao que falaria com um backend SAP.
- **Lista em `operationMode: "Client"`**: com poucas centenas de registros, carregar tudo uma vez deixa
  a busca e o filtro de status instantâneos. Isso também contorna um limite do MockServer, que não
  filtra `ShippedDate eq null`. Num backend grande, o próximo passo seria usar filtros no servidor.
- **Regras de negócio fora do controller**: `orderValidator.js` não depende de UI, então é testado
  isoladamente. O controller só traduz os erros (chaves i18n) para os campos da tela.
- **Cabeçalho e itens em duas etapas**: o MockServer não suporta *deep insert*. O app cria o `Order`,
  lê o `OrderID` gerado e cria os `Order_Details`. Se algum item falhar, o app desfaz o que já foi
  gravado (itens e cabeçalho) e mantém o formulário preenchido. Num backend SAP, isso iria num único
  `$batch` (changeset) para ser atômico.
- **Sem pedidos duplicados**: o botão Salvar ignora cliques enquanto a gravação está em andamento.
- **Total do pedido**: o Northwind não expõe o total, então ele é calculado a partir de
  `Order_Details` carregados via `$expand`.

## Publicar no GitHub Pages

1. Crie o repositório `ui5-gestao-pedidos` e envie os arquivos.
2. Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`.
3. O `index.html` da raiz redireciona para `webapp/index.html`.

## Próximos passos

- Testes de integração com **OPA5** (lista → cadastro → detalhe)
- Edição e cancelamento de pedidos (`update` / `remove`)
- Versão com **SAP CAP** como backend real (OData V4) e **Fiori Elements**
