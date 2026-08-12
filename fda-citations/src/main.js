// Entry point — carrega o CSV pré-agregado (Product Type × Classification),
// dispara os 2 painéis coordenados (totais + taxa 100% empilhada).

import { DB } from './db.js';
import { drawDualChart } from './plot.js';

window.onload = async () => {
    try {
        const db = new DB();
        await db.init();
        await db.loadCsv('fda-classifications.csv', 'cls');

        // CAST AS DOUBLE p/ não receber BigInt do arrow-js.
        const data = await db.query(`
            SELECT
                product_type,
                classification,
                CAST(inspections   AS DOUBLE)  AS inspections,
                CAST(product_total AS DOUBLE)  AS product_total,
                CAST(rank          AS INTEGER) AS rank
            FROM cls
            ORDER BY rank, classification;
        `);

        drawDualChart('#chart', data);

    } catch (err) {
        console.error(err);
        const errBox = document.createElement('div');
        errBox.style.cssText = 'padding:14px;border:1px solid #b35a1a;background:#fff;color:#b35a1a;font-family:monospace;white-space:pre-wrap;border-radius:4px;';
        errBox.textContent = `[ERRO] ${err?.message ?? err}\n\n${err?.stack ?? ''}`;
        document.querySelector('.panel:nth-of-type(2)').appendChild(errBox);
    }
};
