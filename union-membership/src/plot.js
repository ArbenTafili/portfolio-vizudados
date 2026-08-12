// Multiple line chart reusável — um painel pequeno.
//
// Estrutura espelha:
//   - curso/17 - time (multiple line charts)/src/plot.js   (várias linhas no
//     mesmo SVG, cor por categoria, d3.line())
//   - curso/07 - d3js & duckdb/src/plot.js                  (blocos -- Escalas
//     / Eixos / Marcas; nomenclatura mapX, mapY)
//   - curso/06 - d3js (parte 02)/src/eixos.js               (getBoundingClientRect
//     para dimensionar)
//
// Ancoragem nos slides:
//   - [slide 10.pdf] Gráfico de linhas: "exibe informações como uma série de
//     pontos de dados conectados por segmentos de reta. Frequentemente usado
//     para mostrar tendências e relacionamentos (quando agrupados com outras
//     linhas)."  -> tarefa primária do caso.
//   - [slide 7.pdf] Cleveland-McGill: posição em escala comum é canal #1 p/
//     quantitativo (substitui as "faixas-braço" do original).
//   - [slide 7.pdf] Separabilidade: cor (matiz) + stroke estilo são canais
//     usáveis em paralelo, separáveis -> 2 atributos categóricos sem brigar.
//
// É chamada 3x a partir de main.js — uma por painel. xDomain e yDomain vêm
// COMPARTILHADOS entre as 3 chamadas: pequenos múltiplos coordenados.

import * as d3 from 'd3';

export function drawLineChart(selector, series, opts) {
    const svg = d3.select(selector);
    if (!svg.node()) return;

    const margens = opts.margens ?? { left: 56, right: 110, top: 16, bottom: 34 };
    const totalW = svg.node().getBoundingClientRect().width;
    const totalH = svg.node().getBoundingClientRect().height;
    const width  = totalW - margens.left - margens.right;
    const height = totalH - margens.top  - margens.bottom;

    svg.selectAll('*').remove();
    const root = svg.append('g')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);

    // ---- Escalas (curso/aula 9)
    // Domínios COMPARTILHADOS entre os 3 painéis (vêm do main.js):
    // mesmo eixo X (anos), mesmo eixo Y (salário) -> magnitude comparável.
    const mapX = d3.scaleLinear().domain(opts.xDomain).range([0, width]);
    const mapY = d3.scaleLinear().domain(opts.yDomain).range([height, 0]);

    // ---- Eixos
    const xTickStep = opts.xTickStep ?? 3;
    const xTickValues = d3.range(opts.xDomain[0], opts.xDomain[1] + 1, xTickStep);
    if (xTickValues[xTickValues.length - 1] !== opts.xDomain[1]) {
        xTickValues.push(opts.xDomain[1]);
    }

    const xAxis = d3.axisBottom(mapX)
        .tickValues(xTickValues)
        .tickFormat(d3.format('d'))
        .tickSize(-height);   // grid vertical sutil

    root.append('g')
        .attr('class', 'x axis')
        .attr('transform', `translate(0, ${height})`)
        .call(xAxis)
        .call(g => g.select('.domain').remove());

    const yAxis = d3.axisLeft(mapY)
        .ticks(5)
        .tickFormat(d => `$${d}`)
        .tickSize(-width);    // grid horizontal sutil

    root.append('g')
        .attr('class', 'y axis')
        .call(yAxis)
        .call(g => g.select('.domain').remove());

    // ---- Marcas: uma <path> por série (curso/17 - multiple line charts).
    // curveMonotoneX dá uma suavização preservando monotonicidade entre
    // pontos — visualmente "mais limpo" sem inventar oscilações falsas.
    const line = d3.line()
        .x(d => mapX(d.year))
        .y(d => mapY(d.earnings))
        .curve(d3.curveMonotoneX);

    root.selectAll('path.series-line')
        .data(series)
        .join('path')
        .attr('class', d => `series-line${d.dashed ? ' dashed' : ''}`)
        .attr('stroke', d => d.color)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', d => line(d.points));

    // Dots discretos no início e fim de cada série — ancoram visualmente.
    series.forEach(s => {
        const first = s.points[0];
        const last  = s.points[s.points.length - 1];
        [first, last].forEach(p => {
            root.append('circle')
                .attr('class', 'endpoint-marker')
                .attr('cx', mapX(p.year)).attr('cy', mapY(p.earnings))
                .attr('r', 3)
                .attr('fill', s.color)
                .attr('stroke', '#fbf6ee').attr('stroke-width', 1.5);
        });
    });

    // ---- Rótulo direto no fim da linha (anotação direta — recomendação Munzner
    // que evita ida-e-volta a uma legenda separada).
    // Quando duas séries terminam quase no mesmo Y, desempata empilhando.
    const labelData = series.map(s => {
        const last = s.points[s.points.length - 1];
        return { ...s, lastX: mapX(last.year), lastY: mapY(last.earnings) };
    }).sort((a, b) => a.lastY - b.lastY);

    // Resolve sobreposições verticais: empurra rótulos próximos.
    const MIN_GAP = 11;
    for (let i = 1; i < labelData.length; i++) {
        const gap = labelData[i].lastY - labelData[i - 1].lastY;
        if (gap < MIN_GAP) labelData[i].lastY = labelData[i - 1].lastY + MIN_GAP;
    }

    const labels = root.selectAll('g.label')
        .data(labelData)
        .join('g')
        .attr('class', 'label')
        .attr('transform', d => `translate(${d.lastX + 6}, ${d.lastY})`);

    labels.append('text')
        .attr('class', 'series-label')
        .attr('fill', d => d.color)
        .attr('dominant-baseline', 'middle')
        .text(d => d.shortLabel ?? d.label);

    // ---- Interação: hover mostra TODAS as séries no ano sob o cursor.
    // Bisector por ano em cada série pra achar o ponto mais próximo.
    const bisect = d3.bisector(d => d.year).left;
    const tooltip = d3.select('#hover-tooltip');

    const guideline = root.append('line')
        .attr('class', 'hover-guideline')
        .attr('y1', 0).attr('y2', height)
        .style('opacity', 0);

    const dotsLayer = root.append('g').attr('class', 'hover-dots');

    root.append('rect')
        .attr('class', 'hover-overlay')
        .attr('width', width).attr('height', height)
        .attr('fill', 'transparent')
        .style('cursor', 'crosshair')
        .on('mousemove', function (event) {
            const [mx] = d3.pointer(event);
            const yearAtCursor = mapX.invert(mx);

            // Pra cada série, ponto mais próximo do cursor por ano.
            const hits = series.map(s => {
                const idx = bisect(s.points, yearAtCursor);
                const d0 = s.points[idx - 1];
                const d1 = s.points[idx];
                const d = !d0 ? d1 : !d1 ? d0 :
                    (yearAtCursor - d0.year < d1.year - yearAtCursor ? d0 : d1);
                return d ? { series: s, point: d } : null;
            }).filter(Boolean);

            if (!hits.length) return;
            const refYear = hits[0].point.year;
            const xPos = mapX(refYear);

            guideline.attr('x1', xPos).attr('x2', xPos).style('opacity', 0.5);

            dotsLayer.selectAll('circle.hover-dot')
                .data(hits, h => h.series.label)
                .join('circle')
                .attr('class', 'hover-dot')
                .attr('cx', xPos)
                .attr('cy', h => mapY(h.point.earnings))
                .attr('r', 4.5)
                .attr('fill', h => h.series.color)
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 1.6);

            // Ordena por valor desc para o tooltip mostrar top-to-bottom.
            const sortedHits = [...hits].sort((a, b) => b.point.earnings - a.point.earnings);
            const itemsHtml = sortedHits.map(h => {
                const dashedStyle = h.series.dashed
                    ? `border-bottom: 2px dashed ${h.series.color}; background: transparent;`
                    : `background: ${h.series.color};`;
                const name = h.series.shortLabel || h.series.label;
                return `
                    <div class="t-row">
                        <span class="t-swatch" style="${dashedStyle}"></span>
                        <span class="t-name">${name}</span>
                        <span class="t-val">$${Math.round(h.point.earnings)}</span>
                    </div>
                `;
            }).join('');

            tooltip
                .classed('visible', true)
                .style('left', (event.clientX + 14) + 'px')
                .style('top',  (event.clientY + 14) + 'px')
                .html(`
                    <div class="t-year">${refYear}</div>
                    <div class="t-rows">${itemsHtml}</div>
                `);
        })
        .on('mouseleave', () => {
            guideline.style('opacity', 0);
            dotsLayer.selectAll('*').remove();
            tooltip.classed('visible', false);
        });
}
