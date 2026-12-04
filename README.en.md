# Order Management · SAP UI5

🇧🇷 [Leia em português](README.md)

**SAP UI5 / Fiori** app in a *list-detail* layout (`FlexibleColumnLayout`) to **browse and create sales orders**
on top of the **Northwind OData V2** service. It runs entirely in the browser: a **MockServer** answers the OData
calls using the real Northwind `$metadata` and data stored in the project, which is why there is a live demo on
GitHub Pages with no back-end.

**🔗 Demo:** https://vitorsilva-dev.github.io/ui5-gestao-pedidos/ (English: [`?sap-ui-language=en`](https://vitorsilva-dev.github.io/ui5-gestao-pedidos/?sap-ui-language=en))

## Features

- Order list with **forgiving search as you type** (order number, customer, contact, city or country; ignores
  case and accents, accepts partial words and Portuguese country names), **status filter** and a counter
- **Calculated status**: *Pending*, *Shipped* or *Shipped late* (shipped after the due date), with a row color
- **Details** in an `ObjectPageLayout`: header with total, sales rep and shipper, and sections for items,
  shipping and customer (anchors)
- **Order total** calculated from the items (price × qty × discount)
- **Routing** with one URL per order (`#/pedido/11077`) and a fallback to the list when the ID does not exist
- **Full screen** details and a responsive layout (column pop-in on phones)
- **Light/dark theme** (SAP Horizon) and **two languages** (English and Portuguese), with dates and numbers in each language's format
- **Order form** (`#/novo`):
  - customer (searchable, with country), sales rep, shipper, dates and freight
  - shipping address **pre-filled from the customer** (editable)
  - items with product, automatic unit price, quantity, discount and a **live subtotal and total**
  - **validation**: required fields, due date ≥ order date, freight ≥ 0, at least one item, no repeated
    product (the `Order_Details` key is `OrderID + ProductID`)
  - saved through **OData `create` (POST)**: first the header (the back-end generates the `OrderID`), then the items
  - warning before discarding a draft and navigation to the new order
- Created orders are kept in the browser (`localStorage`), and the ↺ button restores the original data
- **QUnit tests** for the formatters, the form validation rules and the search (28 tests)

## Technologies and concepts

`OpenUI5 1.148 (LTS)` · `MVC + XML Views` · `OData V2 ($expand, $inlinecount, create/POST)` · `sap.f.FlexibleColumnLayout` ·
`sap.f.routing.Router` · `sap.uxap.ObjectPageLayout` · `MockServer` · `JSONModel` · `ResourceModel (i18n)` ·
`Formatters` · `Form validation` · `MessageBox / MessageToast` · `QUnit`

## Languages

The app follows the browser language: Portuguese for Portuguese browsers, English for everyone else. To force one,
add `?sap-ui-language=en` or `?sap-ui-language=pt` to the URL. Texts live in `webapp/i18n/i18n.properties`
(English, default) and `webapp/i18n/i18n_pt.properties`. The sample data comes from Northwind, so it is in English.

## Structure

```
webapp/
├── Component.js            # component + UI models, tab title and page language
├── manifest.json           # OData dataSource, models, routes and targets
├── initMockServer.js       # starts the MockServer before the component
├── controller/             # App, List, Detail, Create
├── view/                   # App, List (DynamicPage + Table), Detail (ObjectPage), Create (form)
├── model/formatter.js      # status, amounts, percentages
├── model/orderValidator.js # order form rules + conversion to the OData payload
├── model/search.js         # forgiving list search
├── i18n/                   # i18n.properties (English) and i18n_pt.properties (Portuguese)
├── localService/
│   ├── mockserver.js       # mocked OData V2 + sequential IDs + local persistence
│   ├── metadata.xml        # Northwind $metadata
│   └── mockdata/*.json     # 150 orders, items, products, customers...
└── test/unit/              # QUnit
```

## Run locally

Any static server works. In the project root, run:

```bash
python -m http.server 8080
```

- App: http://localhost:8080/webapp/index.html
- Tests: http://localhost:8080/webapp/test/unit/unitTests.qunit.html

The VS Code **Live Server** extension also works. Optional parameter: `?serverDelay=1000` simulates back-end latency.

## Technical decisions

- **Why a MockServer?** The public Northwind service does not send CORS headers, so the browser blocks direct
  calls from another domain. The MockServer intercepts the OData V2 requests using the real `$metadata`, and the
  app behaves exactly as it would against an SAP back-end.
- **List in `operationMode: "Client"`**: with a few hundred records, loading everything once makes search and the
  status filter instant. It also works around a MockServer limitation (it cannot filter `ShippedDate eq null`).
  With a large back-end, the next step would be server-side filters.
- **Business rules outside the controller**: `orderValidator.js` and `search.js` do not depend on the UI, so they
  are tested in isolation. The controller only maps errors (i18n keys) to the screen fields.
- **Header and items in two steps**: the MockServer does not support *deep insert*. The app creates the `Order`,
  reads the generated `OrderID` and creates the `Order_Details`. If any item fails, the app rolls back what was
  already saved (items and header) and keeps the form filled in. On an SAP back-end this would go in a single
  `$batch` (changeset) to be atomic.
- **No duplicate orders**: the Save button ignores clicks while a save is in progress.
- **Order total**: Northwind does not expose the total, so it is calculated from the `Order_Details` loaded via `$expand`.

## Publish on GitHub Pages

1. Create the `ui5-gestao-pedidos` repository and push the files.
2. In **Settings → Pages**, choose the `main` branch and the `/ (root)` folder.
3. The root `index.html` redirects to `webapp/index.html` (keeping URL parameters such as `?sap-ui-language=en`).

## Next steps

- **OPA5** integration tests (list → order form → details)
- Editing and cancelling orders (`update` / `remove`)

## How it was built

Developed with the support of Claude (Anthropic's AI assistant), reviewed and approved by me.
