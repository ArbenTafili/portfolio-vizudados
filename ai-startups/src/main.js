// Entry point. Inicializa DuckDB, lê o CSV oficial da planilha do Voronoi
// e desenha um bar chart por grupo do ecossistema (pequenos múltiplos).

import * as d3 from 'd3';
import { DB } from './db.js';
import { loadChart } from './plot.js';

// 4 grupos do ecossistema na ordem semântica do original.
// Cada grupo é desenhado em um <svg> independente, com X scale própria.
const GROUPS = [
    { svgId: '#chart-foundation', label: 'Foundation Layer'    },
    { svgId: '#chart-horizontal', label: 'Horizontal AI'       },
    { svgId: '#chart-vertical',   label: 'Vertical AI'         },
    { svgId: '#chart-emerging',   label: 'Emerging & Frontier' },
];

window.onload = async () => {
    const db = new DB();
    await db.init();
    await db.loadCsv('ai-startups.csv', 'startups');

    // Schema oficial: name, group_label, funding_billions, startup_count, yoy_growth_pct.
    // CAST AS DOUBLE: read_csv_auto retorna BIGINT, que o D3 não suporta.
    const data = await db.query(`
        SELECT
            name,
            group_label,
            CAST(funding_billions AS DOUBLE) AS funding_billions,
            CAST(startup_count    AS DOUBLE) AS startup_count,
            CAST(yoy_growth_pct   AS DOUBLE) AS yoy_growth_pct
        FROM startups
        ORDER BY funding_billions DESC;
    `);

    // Desenha um bar chart por grupo — cada um com sua própria escala X.
    for (const g of GROUPS) {
        const subset = data.filter(d => d.group_label === g.label);

        // Total de funding + total de startups do grupo macro (soma de todas
        // as categorias dele). Ajuda o leitor a comparar magnitudes ENTRE
        // painéis (a escala X é independente em cada um). Bate com a label do
        // original (ex: "Foundation Layer — 43 startups · $87.0B").
        const totalFunding  = +d3.sum(subset, d => d.funding_billions).toFixed(1);
        const totalStartups =  d3.sum(subset, d => d.startup_count);
        const h4 = document.querySelector(g.svgId).parentNode.querySelector('h4');
        const totalSpan = document.createElement('span');
        totalSpan.className = 'maxlabel';
        totalSpan.textContent = `TOTAL $${totalFunding}B · ${totalStartups} startups`;
        h4.appendChild(totalSpan);

        await loadChart(g.svgId, subset);
    }
};
