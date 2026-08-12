# Data Visualization Portfolio

Five interactive redesigns of published data visualizations, rebuilt to improve clarity, comparison and visual hierarchy. Each case combines **D3.js**, **DuckDB-Wasm** and **Vite** to query data directly in the browser and render a purpose-built visual experience.

🔗 **[Explore the live portfolio](https://portifolio-vizudados-1.netlify.app/)**

## Case studies

| Case | Subject | Main analytical goal |
|---|---|---|
| 01 | The Periodic Table of AI Startups | Compare categories, investment and growth across the AI ecosystem |
| 02 | It Pays to Join a Union | Make the wage gap between union and non-union workers easier to compare |
| 03 | A Lifetime at War | Show how much of each generation's lifetime the United States spent at war |
| 04 | FDA Inspections | Explore inspection classifications across product areas and time |
| 05 | Mobile Data Cost | Compare the price of 1 GB of mobile data across countries |

## Minha atuação

- Desenvolvimento completo das cinco visualizações interativas
- Tratamento e consulta dos dados no navegador com DuckDB-Wasm e SQL
- Construção dos gráficos, escalas, interações e tooltips com D3.js
- Redesign da hierarquia visual e da experiência de exploração dos dados
- Estruturação da landing page, integração dos estudos de caso e publicação no Netlify
- Produção da análise e documentação técnica do projeto

## Stack

- **Visualization:** D3.js 7
- **In-browser analytics:** DuckDB-Wasm 1.29
- **Build tool:** Vite 6
- **Languages:** JavaScript, HTML and CSS
- **Deployment:** Netlify

## Run locally

Each case is an independent Vite application.

```bash
cd ai-startups
npm ci
npm run dev
```

Replace `ai-startups` with any of the other case directories to explore it in development mode.

To build every case and open the complete landing page:

```bash
for project in ai-startups union-membership life-at-war fda-citations mobile-data-cost; do
  (cd "$project" && npm ci && npm run build)
done

python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Structure

```text
.
├── index.html
├── index.css
├── ai-startups/
├── union-membership/
├── life-at-war/
├── fda-citations/
├── mobile-data-cost/
└── RelatorioVizuDados_ArbenGiovana.pdf
```

The generated `dist/` folders and dependencies are intentionally not versioned. They can be reproduced with `npm ci && npm run build`.

## Academic context

This project was delivered as an academic group assignment by **Arben and Giovana**. The original report is available in [RelatorioVizuDados_ArbenGiovana.pdf](RelatorioVizuDados_ArbenGiovana.pdf).
