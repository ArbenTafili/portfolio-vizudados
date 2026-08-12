// Entry point — carrega o CSV (country, price_usd), dispara os 2 painéis
// (Top mais caros + Top mais baratos).

import { DB } from './db.js';
import { drawByContinent } from './plot.js';

window.onload = async () => {
    try {
        const db = new DB();
        await db.init();
        await db.loadCsv('mobile-data-cost.csv', 'mob');

        // CAST AS DOUBLE p/ não receber BigInt do arrow-js.
        const data = await db.query(`
            SELECT
                country,
                CAST(price_usd AS DOUBLE) AS price_usd
            FROM mob
            ORDER BY price_usd DESC;
        `);

        drawByContinent('#chart', data);

    } catch (err) {
        console.error(err);
        const errBox = document.createElement('div');
        errBox.style.cssText = 'padding:14px;border:1px solid #b35a1a;background:#fff;color:#b35a1a;font-family:monospace;white-space:pre-wrap;border-radius:4px;';
        errBox.textContent = `[ERRO] ${err?.message ?? err}\n\n${err?.stack ?? ''}`;
        document.querySelector('.panel:nth-of-type(2)').appendChild(errBox);
    }
};
