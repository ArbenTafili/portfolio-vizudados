// Entry point — carrega o CSV no DuckDB, ordena por ano de nascimento,
// dispara o line chart.

import { DB } from './db.js';
import { drawLineChart } from './plot.js';

window.onload = async () => {
    try {
        const db = new DB();
        await db.init();
        await db.loadCsv('life-at-war.csv', 'cohorts');

        // CAST AS DOUBLE para o D3 (read_csv pode devolver decimal/BigInt
        // do arrow-js dependendo da versão).
        const data = await db.query(`
            SELECT
                CAST(birth_year       AS INTEGER) AS birth_year,
                CAST(pct_life_at_war  AS DOUBLE)  AS pct_life_at_war
            FROM cohorts
            ORDER BY birth_year;
        `);

        drawLineChart('#chart', data);

    } catch (err) {
        console.error(err);
        const errBox = document.createElement('div');
        errBox.style.cssText = 'padding:14px;border:1px solid #8c2a1a;background:#fff;color:#8c2a1a;font-family:monospace;white-space:pre-wrap;border-radius:4px;';
        errBox.textContent = `[ERRO] ${err?.message ?? err}\n\n${err?.stack ?? ''}`;
        document.querySelector('.panel:last-of-type').appendChild(errBox);
    }
};
