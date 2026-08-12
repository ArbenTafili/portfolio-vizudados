// Entry point: carrega o CSV no DuckDB, monta as séries dos 3 painéis
// (overall / por gênero / por raça-origem) e renderiza cada um.
//
// Padrão direto do curso/07 - d3js & duckdb (query DuckDB -> array de objetos
// -> chama o plot). As 3 chamadas a drawLineChart compartilham xDomain e
// yDomain calculados a partir do superset dos 3 painéis — pequenos múltiplos
// coordenados, como em curso/17 - time (multiple line charts).

import * as d3 from 'd3';
import { DB } from './db.js';
import { drawLineChart } from './plot.js';

window.onload = async () => {
    const db = new DB();
    await db.init();
    await db.loadCsv('union-wages.csv', 'bls');

    // ---- Painel 1: agregado (sindicalizado vs não-sindicalizado, ambos os sexos, todas as raças).
    const overall = await db.query(`
        SELECT
            CAST(year AS INTEGER)     AS year,
            CAST(earnings AS DOUBLE)  AS earnings,
            union_status              AS series_label
        FROM bls
        WHERE union_status IN ('Members of unions', 'Non-union')
          AND sex = 'Both Sexes'
          AND race = 'All Races'
          AND ethnic_origin = 'All Origins'
        ORDER BY series_label, year;
    `);

    // ---- Painel 2: por gênero, dentro de cada status sindical.
    const bySex = await db.query(`
        SELECT
            CAST(year AS INTEGER)     AS year,
            CAST(earnings AS DOUBLE)  AS earnings,
            union_status,
            sex,
            sex || ' · ' || CASE WHEN union_status = 'Members of unions' THEN 'Union' ELSE 'Non-union' END AS series_label
        FROM bls
        WHERE union_status IN ('Members of unions', 'Non-union')
          AND sex IN ('Men', 'Women')
          AND race = 'All Races'
          AND ethnic_origin = 'All Origins'
        ORDER BY series_label, year;
    `);

    // ---- Painel 3: por raça/origem.
    // White e Black vêm da coluna race com ethnic_origin = 'All Origins'.
    // Hispanic vem da coluna ethnic_origin com race = 'All Races'
    // (Hispanic é definido como ethnic_origin no esquema do BLS, não como race).
    const byRace = await db.query(`
        SELECT
            CAST(year AS INTEGER)     AS year,
            CAST(earnings AS DOUBLE)  AS earnings,
            union_status,
            CASE
                WHEN race = 'White'                         THEN 'White'
                WHEN race = 'Black or African American'     THEN 'Black'
                WHEN ethnic_origin = 'Hispanic or Latino'   THEN 'Hispanic'
            END AS race_group,
            CASE
                WHEN race = 'White'                         THEN 'White'
                WHEN race = 'Black or African American'     THEN 'Black'
                WHEN ethnic_origin = 'Hispanic or Latino'   THEN 'Hispanic'
            END || ' · ' || CASE WHEN union_status = 'Members of unions' THEN 'Union' ELSE 'Non-union' END AS series_label
        FROM bls
        WHERE union_status IN ('Members of unions', 'Non-union')
          AND sex = 'Both Sexes'
          AND (
              (race = 'White'                     AND ethnic_origin = 'All Origins') OR
              (race = 'Black or African American' AND ethnic_origin = 'All Origins') OR
              (race = 'All Races'                 AND ethnic_origin = 'Hispanic or Latino')
          )
        ORDER BY series_label, year;
    `);

    // ---- Domínio compartilhado entre os 3 painéis (eixo Y comum -> magnitudes comparáveis).
    const allRows = [...overall, ...bySex, ...byRace];
    const yDomain = [
        Math.floor(d3.min(allRows, d => d.earnings) / 100) * 100,
        Math.ceil(d3.max(allRows, d => d.earnings) / 100) * 100,
    ];
    const xDomain = d3.extent(allRows, d => d.year);

    // ---- Agrupa cada painel em séries: { label, isDashed, color, points: [{year, earnings}] }
    // O encoding visual:
    //   - cor (matiz) -> subgrupo (overall não tem subgrupo, então neutro)
    //   - stroke estilo (sólido/tracejado) -> status sindical (Union/Non-union)
    // Sólido = Sindicalizado; tracejado = Não-sindicalizado (encoding redundante e separável).

    // Painel 1: 2 séries com cores neutras (1 quente p/ Union, 1 cinza p/ Non-union).
    const overallSeries = group2Series(overall, d => d.series_label, {
        'Members of unions': { color: '#c0653a', label: 'Sindicalizado' },
        'Non-union':         { color: '#7a6a5a', label: 'Não-sindicalizado', dashed: true },
    });

    // Painel 2: schemeSet2 para cor por gênero, sólido/tracejado para status.
    const sexColors = { Men: '#5e8ab4', Women: '#c97a7a' };
    const sexSeries = bySex.length ? Object.entries(groupBy(bySex, d => d.series_label)).map(([label, points]) => {
        const sample = points[0];
        return {
            label,
            color: sexColors[sample.sex],
            dashed: sample.union_status === 'Non-union',
            points,
            shortLabel: `${sample.sex} (${sample.union_status === 'Members of unions' ? 'U' : 'NU'})`,
        };
    }) : [];

    // Painel 3: 3 cores categóricas (Set2 sem amarelo p/ contraste em fundo creme) + sólido/tracejado.
    const raceColors = { White: '#3a8b6c', Hispanic: '#c0653a', Black: '#6b4c8a' };
    const raceSeries = byRace.length ? Object.entries(groupBy(byRace, d => d.series_label)).map(([label, points]) => {
        const sample = points[0];
        return {
            label,
            color: raceColors[sample.race_group],
            dashed: sample.union_status === 'Non-union',
            points,
            shortLabel: `${sample.race_group} (${sample.union_status === 'Members of unions' ? 'U' : 'NU'})`,
        };
    }) : [];

    // ---- Renderiza os 3 painéis com escala compartilhada.
    drawLineChart('#chart-overall', overallSeries, { xDomain, yDomain });
    drawLineChart('#chart-sex',     sexSeries,     { xDomain, yDomain });
    drawLineChart('#chart-race',    raceSeries,    { xDomain, yDomain });
};

// Helpers minúsculos — mantenho aqui para não inflar plot.js com lógica de
// agrupamento que é específica da camada de dados deste redesign.
function groupBy(rows, keyFn) {
    const out = {};
    for (const r of rows) {
        const k = keyFn(r);
        if (!out[k]) out[k] = [];
        out[k].push(r);
    }
    return out;
}

function group2Series(rows, keyFn, styleMap) {
    return Object.entries(groupBy(rows, keyFn)).map(([k, points]) => ({
        label: styleMap[k]?.label ?? k,
        color: styleMap[k]?.color ?? '#666',
        dashed: !!styleMap[k]?.dashed,
        points,
        shortLabel: styleMap[k]?.label ?? k,
    }));
}
