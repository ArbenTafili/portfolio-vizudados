// Dois painéis coordenados horizontais — eixo Y compartilhado (Product Type):
//   - Painel esquerdo: TOTAL de inspeções (bar chart absoluto).
//   - Painel direito: 100% STACKED (NAI/VAI/OAI) — taxa de classificação.
//
// Ancoragem nos slides:
//   - [slide 10.pdf] Bar chart: "comparação numérica entre categorias distintas".
//   - [slide 10.pdf] "Sempre comece a escala do zero!".
//   - [slide 7.pdf] Posição em escala comum (canal #1) — usada nos dois painéis.
//   - [slide 10.pdf] Stacked bar a 100% normalizado preserva a topologia
//     parte/todo SEM o problema da baseline não-alinhada do stacked absoluto
//     (todas as barras vão de 0 a 100% no mesmo eixo).
//
// Estrutura espelha:
//   - curso/07 - d3js & duckdb/src/plot.js   blocos -- Escalas / Eixos / Marcas
//   - curso/05 - d3js (parte 01)/src/main 02.js  selectAll('rect').data().join()

import * as d3 from 'd3';

const CLS_ORDER  = ['No Action Indicated (NAI)', 'Voluntary Action Indicated (VAI)', 'Official Action Indicated (OAI)'];
const CLS_SHORT  = { 'No Action Indicated (NAI)': 'NAI', 'Voluntary Action Indicated (VAI)': 'VAI', 'Official Action Indicated (OAI)': 'OAI' };
const CLS_COLORS = {
    'No Action Indicated (NAI)':         '#2e8a4a',   // verde — sem ação requerida (compliance)
    'Voluntary Action Indicated (VAI)':  '#d97726',   // âmbar — ação voluntária
    'Official Action Indicated (OAI)':   '#b8392a',   // vermelho — ação oficial (grave)
};
const COLOR_TOTAL = '#2d4a64';   // slate-blue p/ as barras de total

export function drawDualChart(selector, data) {
    const svg = d3.select(selector);
    if (!svg.node()) return;

    const margens = { left: 130, right: 70, top: 36, bottom: 36 };
    const totalW = svg.node().getBoundingClientRect().width;
    const totalH = svg.node().getBoundingClientRect().height;

    svg.selectAll('*').remove();
    const innerW = totalW - margens.left - margens.right;
    const innerH = totalH - margens.top  - margens.bottom;

    // Layout: dois painéis lado a lado dentro da área interna do SVG.
    // gap = 32 entre os painéis. Esquerdo = 45%, direito = 55%.
    const GAP = 32;
    const wLeft  = Math.round((innerW - GAP) * 0.46);
    const wRight = innerW - GAP - wLeft;

    // ---- Y compartilhado: tipos de produto, ordenados por total desc.
    const products = Array.from(new Set(data.map(d => d.product_type)));   // ORDER BY rank preserva a ordem
    const mapY = d3.scaleBand().domain(products).range([0, innerH]).padding(0.24);

    // Eixo Y único, posicionado entre os 2 painéis (na esquerda do painel direito,
    // espelhando o ponto onde os 2 se encontram para legibilidade).
    const yAxisG = svg.append('g')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);
    yAxisG.append('g')
        .attr('class', 'y axis')
        .call(d3.axisLeft(mapY).tickSize(0))
        .call(g => g.select('.domain').remove())
        .selectAll('text')
        .style('font-weight', 600);

    // ============================================================
    // Painel ESQUERDO — Total de inspeções por Product Type
    // ============================================================
    const leftRoot = svg.append('g')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);

    // Bar chart das barras de total — mapX começa em 0.
    const totals = products.map(p => ({ product_type: p, total: data.find(d => d.product_type === p).product_total }));
    const xMaxTotal = d3.max(totals, d => d.total);
    const mapXLeft = d3.scaleLinear().domain([0, xMaxTotal]).nice().range([0, wLeft]);

    // Eixo X esquerdo
    leftRoot.append('g')
        .attr('class', 'x axis')
        .attr('transform', `translate(0, ${innerH})`)
        .call(d3.axisBottom(mapXLeft).ticks(4).tickFormat(d => d >= 1000 ? `${Math.round(d / 1000)}k` : d).tickSize(-innerH))
        .call(g => g.select('.domain').remove());

    leftRoot.append('text')
        .attr('class', 'panel-title')
        .attr('x', 0)
        .attr('y', -14)
        .text('Total de inspeções');

    // Barras de total — com rx pra cantos arredondados
    leftRoot.selectAll('rect.bar-total')
        .data(totals)
        .join('rect')
        .attr('class', 'bar-total')
        .attr('x', 0)
        .attr('y', d => mapY(d.product_type))
        .attr('width', d => mapXLeft(d.total))
        .attr('height', mapY.bandwidth())
        .attr('rx', 4).attr('ry', 4)
        .attr('fill', COLOR_TOTAL);

    // Rótulo numérico após cada barra
    leftRoot.selectAll('text.bar-value')
        .data(totals)
        .join('text')
        .attr('class', 'bar-value')
        .attr('x', d => mapXLeft(d.total) + 6)
        .attr('y', d => mapY(d.product_type) + mapY.bandwidth() / 2 + 1)
        .attr('dominant-baseline', 'middle')
        .text(d => d.total.toLocaleString('pt-BR'));

    // ============================================================
    // Painel DIREITO — 100% stacked (NAI/VAI/OAI)
    // ============================================================
    const rightRoot = svg.append('g')
        .attr('transform', `translate(${margens.left + wLeft + GAP}, ${margens.top})`);

    const mapXRight = d3.scaleLinear().domain([0, 100]).range([0, wRight]);

    // Eixo X direito (0% a 100%)
    rightRoot.append('g')
        .attr('class', 'x axis')
        .attr('transform', `translate(0, ${innerH})`)
        .call(d3.axisBottom(mapXRight).ticks(5).tickFormat(d => `${d}%`).tickSize(-innerH))
        .call(g => g.select('.domain').remove());

    rightRoot.append('text')
        .attr('class', 'panel-title')
        .attr('x', 0)
        .attr('y', -14)
        .text('Taxa de classificação (% do total do produto)');

    // Mini-legenda alinhada à direita do painel — medindo textos de verdade
    // (variação anterior usava slots fixos de 50px e textos longos se
    // sobrepunham). Renderiza items em ordem, acumula cursorX e depois
    // translada o group inteiro pra encostar na borda direita.
    const legendG = rightRoot.append('g').attr('transform', `translate(0, -14)`);
    const RECT_W = 10, RECT_GAP = 5, ITEM_GAP = 16;
    let cursorX = 0;
    CLS_ORDER.forEach(cls => {
        const item = legendG.append('g').attr('transform', `translate(${cursorX}, 0)`);
        item.append('rect')
            .attr('width', RECT_W).attr('height', RECT_W)
            .attr('y', -RECT_W + 2)
            .attr('fill', CLS_COLORS[cls]);
        const txt = item.append('text')
            .attr('x', RECT_W + RECT_GAP).attr('y', -1)
            .attr('font-size', 10).attr('font-weight', 600).attr('fill', '#1a2733')
            .text(CLS_SHORT[cls]);
        const w = txt.node().getComputedTextLength();
        cursorX += RECT_W + RECT_GAP + w + ITEM_GAP;
    });
    const usedW = cursorX - ITEM_GAP;
    legendG.attr('transform', `translate(${wRight - usedW}, -14)`);

    // Para cada Product Type, computa segmentos NAI/VAI/OAI proporcionalmente
    const stackedData = products.map(p => {
        const rows = data.filter(d => d.product_type === p);
        const tot  = rows.length ? rows[0].product_total : 0;
        let acc = 0;
        const segs = CLS_ORDER.map(cls => {
            const row = rows.find(r => r.classification === cls);
            const n = row ? row.inspections : 0;
            const start = acc;
            acc += n;
            return {
                product_type: p,
                classification: cls,
                n,
                pct: tot > 0 ? (n / tot) * 100 : 0,
                x0: tot > 0 ? (start / tot) * 100 : 0,
                x1: tot > 0 ? (acc / tot) * 100 : 0,
            };
        });
        return { product_type: p, total: tot, segs };
    });

    const flatSegs = stackedData.flatMap(d => d.segs);

    rightRoot.selectAll('rect.stack-seg')
        .data(flatSegs)
        .join('rect')
        .attr('class', 'stack-seg')
        .attr('x', d => mapXRight(d.x0))
        .attr('y', d => mapY(d.product_type))
        .attr('width', d => Math.max(0.5, mapXRight(d.x1) - mapXRight(d.x0)))
        .attr('height', mapY.bandwidth())
        .attr('fill', d => CLS_COLORS[d.classification]);

    // Rótulos % DENTRO das fatias quando cabe (>= 28px de largura).
    rightRoot.selectAll('text.stack-pct')
        .data(flatSegs.filter(d => mapXRight(d.x1) - mapXRight(d.x0) >= 28))
        .join('text')
        .attr('class', 'stack-pct')
        .attr('x', d => (mapXRight(d.x0) + mapXRight(d.x1)) / 2)
        .attr('y', d => mapY(d.product_type) + mapY.bandwidth() / 2 + 1)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 10)
        .attr('font-weight', 600)
        .attr('fill', '#ffffff')
        .text(d => `${d.pct.toFixed(1)}%`);

    // Rótulos % FORA do bar (à direita) para fatias pequenas — caso típico do
    // OAI (0.9% – 6.9%). Sai do bar à direita, mesma cor da fatia, com leader
    // line conectando-a horizontalmente.
    const smallSegs = flatSegs.filter(d => {
        const w = mapXRight(d.x1) - mapXRight(d.x0);
        return d.pct > 0 && w < 28;
    });

    const calloutG = rightRoot.append('g').attr('class', 'callouts');

    calloutG.selectAll('line.callout-leader')
        .data(smallSegs)
        .join('line')
        .attr('class', 'callout-leader')
        .attr('x1', d => mapXRight(d.x1))                                   // borda direita da fatia
        .attr('x2', d => mapXRight(100) + 4)                                // pouco depois do 100%
        .attr('y1', d => mapY(d.product_type) + mapY.bandwidth() / 2)
        .attr('y2', d => mapY(d.product_type) + mapY.bandwidth() / 2)
        .attr('stroke', d => CLS_COLORS[d.classification])
        .attr('stroke-width', 1)
        .attr('opacity', 0.6);

    calloutG.selectAll('text.callout-pct')
        .data(smallSegs)
        .join('text')
        .attr('class', 'callout-pct')
        .attr('x', mapXRight(100) + 8)
        .attr('y', d => mapY(d.product_type) + mapY.bandwidth() / 2 + 1)
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 10)
        .attr('font-weight', 700)
        .attr('fill', d => CLS_COLORS[d.classification])
        .text(d => `${d.pct.toFixed(1)}%`);
}
