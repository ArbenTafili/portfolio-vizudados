// Line chart — % da vida em guerra por coorte (ano de nascimento).
//
// Estrutura espelha:
//   - curso/15 - time (line chart)/src/plot.js   d3.line, scaleLinear, axisBottom/Left
//   - curso/07 - d3js & duckdb/src/plot.js       blocos // ---- Escalas / Eixos / Marcas
//   - curso/06 - d3js (parte 02)/src/eixos.js    getBoundingClientRect p/ dimensionar
//
// Ancoragem nos slides:
//   - [slide 10.pdf] Gráfico de linhas — "Exibe informações como uma série
//     de pontos de dados conectados por segmentos de reta. Frequentemente
//     usado para mostrar tendências e relacionamentos."
//   - [slide 7.pdf] Cleveland-McGill: posição em escala comum é canal #1
//     para quantitativo, contra ângulo (canal #4) dos 115 mini-donuts.
//
// Encoding:
//   - X (posição): birth_year (1905 → 2019), atributo ordinal temporal.
//   - Y (posição): pct_life_at_war (0% → 100%), atributo quantitativo.
//   - Faixas verticais (cor sutil): calendário das guerras dos EUA,
//     dão contexto histórico aos pontos de inflexão da curva.

import * as d3 from 'd3';

// Calendário das principais guerras dos EUA cobertas pelo dataset.
// Renderizadas como timeline horizontal ABAIXO do gráfico de linha,
// não mais como faixas verticais sobrepostas à curva — assim "wars"
// ficam num zonemento visual próprio e claro, separado dos dados.
const WARS = [
    { name: 'WWI',           start: 1917, end: 1918 },
    { name: 'WWII',          start: 1941, end: 1945 },
    { name: 'Korea',         start: 1950, end: 1953 },
    { name: 'Vietnam',       start: 1965, end: 1975 },
    { name: 'Gulf',          start: 1990, end: 1991 },
    { name: 'Afghanistan',   start: 2001, end: 2019 },  // ainda em curso no fim do dataset
    { name: 'Iraq',          start: 2003, end: 2011 },
];

// Atribui cada guerra a uma "linha" do strip de tal forma que guerras
// que se sobrepõem no tempo (Afghanistan + Iraq) caiam em linhas diferentes.
function assignRows(wars) {
    const sorted = [...wars].sort((a, b) => a.start - b.start);
    const rowEnds = [];   // último ano de cada linha
    for (const w of sorted) {
        let placed = false;
        for (let i = 0; i < rowEnds.length; i++) {
            if (rowEnds[i] < w.start) {
                w.row = i;
                rowEnds[i] = w.end;
                placed = true;
                break;
            }
        }
        if (!placed) {
            w.row = rowEnds.length;
            rowEnds.push(w.end);
        }
    }
    return { wars: sorted, nRows: rowEnds.length };
}

export function drawLineChart(selector, data) {
    const svg = d3.select(selector);
    if (!svg.node()) return;

    // Layout: top margin generoso pra acomodar os rótulos das guerras
    // empilhados em 2 linhas (row 0 mais alto + row 1 logo abaixo).
    // Margens laterais aumentadas pra acomodar os labels dos endpoints
    // POSICIONADOS FORA do chart, com leader line apontando para o ponto.
    // Esquerda mais larga: precisa caber "Hester Ford" + ticks "100%" do eixo Y.
    const margens = { left: 130, right: 130, top: 56, bottom: 50 };
    const totalW = svg.node().getBoundingClientRect().width;
    const totalH = svg.node().getBoundingClientRect().height;
    const width  = totalW - margens.left - margens.right;
    const height = totalH - margens.top  - margens.bottom;

    svg.selectAll('*').remove();
    const root = svg.append('g').attr('transform', `translate(${margens.left}, ${margens.top})`);

    // ---- Escalas (curso/aula 9)
    const xExtent = d3.extent(data, d => d.birth_year);
    const mapX = d3.scaleLinear().domain(xExtent).range([0, width]);
    const mapY = d3.scaleLinear().domain([0, 100]).range([height, 0]);

    // ---- Eixos
    const xAxis = d3.axisBottom(mapX)
        .ticks(8)
        .tickFormat(d3.format('d'))
        .tickSize(-height);
    root.append('g')
        .attr('class', 'x axis')
        .attr('transform', `translate(0, ${height})`)
        .call(xAxis)
        .call(g => g.select('.domain').remove());

    root.append('text')
        .attr('x', width / 2)
        .attr('y', height + 32)
        .attr('text-anchor', 'middle')
        .attr('font-size', 11)
        .attr('fill', '#5b6577')
        .text('Ano de nascimento');

    // ---- Faixas verticais das guerras (rendizadas ANTES da linha p/ ficar atrás).
    // Cada guerra é um retângulo translúcido cobrindo a faixa de anos no eixo X.
    // Rótulos empilhados em 2 linhas (rows) p/ evitar sobreposição quando guerras
    // ocorrem simultaneamente (Afghanistan 2001-2019 + Iraq 2003-2011).
    const warsClip = WARS.filter(w => w.end >= xExtent[0] && w.start <= xExtent[1]);
    const { wars: warsWithRow } = assignRows(warsClip);

    // War-bands verticais cobrindo toda a altura do chart, com cantos rx
    // (sutil) harmonizando com o tema editorial.
    root.selectAll('rect.war-band')
        .data(warsWithRow)
        .join('rect')
        .attr('class', 'war-band')
        .attr('rx', 3).attr('ry', 3)
        .attr('x', d => mapX(Math.max(d.start, xExtent[0])))
        .attr('y', 0)
        .attr('width', d => Math.max(2, mapX(Math.min(d.end, xExtent[1])) - mapX(Math.max(d.start, xExtent[0]))))
        .attr('height', height);

    // Rótulos das guerras — y depende da row para evitar sobreposição.
    //   row 0 -> y = -34  (linha de cima, mais distante da curva)
    //   row 1 -> y = -16  (linha de baixo, mais perto da curva)
    // Endpoint labels ficam em y >= +8 (abaixo do ponto, dentro do chart) -> sem colisão.
    const WAR_Y = { 0: -34, 1: -16 };

    root.selectAll('text.war-label')
        .data(warsWithRow)
        .join('text')
        .attr('class', 'war-label')
        .attr('x', d => {
            const x0 = mapX(Math.max(d.start, xExtent[0]));
            const x1 = mapX(Math.min(d.end, xExtent[1]));
            return (x0 + x1) / 2;
        })
        .attr('y', d => WAR_Y[d.row])
        .attr('text-anchor', 'middle')
        .text(d => d.name);

    // Traço fino conectando o label à sua faixa (importante p/ row 0 que está
    // longe do topo do retângulo). Esclarece visualmente "esse texto pertence
    // a essa banda".
    root.selectAll('line.war-tick')
        .data(warsWithRow)
        .join('line')
        .attr('class', 'war-tick')
        .attr('x1', d => {
            const x0 = mapX(Math.max(d.start, xExtent[0]));
            const x1 = mapX(Math.min(d.end, xExtent[1]));
            return (x0 + x1) / 2;
        })
        .attr('x2', d => {
            const x0 = mapX(Math.max(d.start, xExtent[0]));
            const x1 = mapX(Math.min(d.end, xExtent[1]));
            return (x0 + x1) / 2;
        })
        .attr('y1', d => WAR_Y[d.row] + 4)  // logo abaixo do texto
        .attr('y2', -2);                     // até o topo do retângulo

    const yAxis = d3.axisLeft(mapY)
        .ticks(5)
        .tickFormat(d => `${d}%`)
        .tickSize(-width);
    root.append('g')
        .attr('class', 'y axis')
        .call(yAxis)
        .call(g => g.select('.domain').remove());

    // ---- Marcas: a linha principal (curso/15 - line chart, d3.line).
    // curveMonotoneX suaviza a curva sem inventar oscilações falsas — a
    // tendência fica mais legível visualmente.
    const line = d3.line()
        .x(d => mapX(d.birth_year))
        .y(d => mapY(d.pct_life_at_war))
        .curve(d3.curveMonotoneX);

    // Gradient vertical pra área sob a curva — opacidade desce de 22% no topo
    // pra 0 no rodapé, dando a percepção de "magnitude acumulada".
    const defs = svg.append('defs');
    const grad = defs.append('linearGradient')
        .attr('id', 'area-gradient')
        .attr('x1', '0%').attr('x2', '0%')
        .attr('y1', '0%').attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', '#8c2a1a').attr('stop-opacity', 0.22);
    grad.append('stop').attr('offset', '100%').attr('stop-color', '#8c2a1a').attr('stop-opacity', 0);

    const area = d3.area()
        .x(d => mapX(d.birth_year))
        .y0(height)
        .y1(d => mapY(d.pct_life_at_war))
        .curve(d3.curveMonotoneX);
    root.append('path').datum(data)
        .attr('class', 'area-main')
        .attr('fill', 'url(#area-gradient)')
        .attr('d', area);

    root.append('path').datum(data)
        .attr('class', 'line-main')
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', line);

    // ---- Anotações: extremos da série temporal.
    // O original (WaPo) cita uma pessoa específica (Hester Ford, n. 1905,
    // a americana mais velha viva em 2019). Aqui generalizamos para
    // "Nascido em ANO" para não depender de contexto extra-gráfico.
    const annotations = [
        { year: 1905, label: 'Nascido em 1905' },
        { year: 2019, label: 'Nascido em 2019' },
    ];
    const annData = annotations.map(a => ({ ...a, pt: data.find(d => d.birth_year === a.year) }))
        .filter(a => a.pt);

    root.selectAll('circle.endpoint-dot')
        .data(annData)
        .join('circle')
        .attr('class', 'endpoint-dot')
        .attr('cx', d => mapX(d.year))
        .attr('cy', d => mapY(d.pt.pct_life_at_war))
        .attr('r', 5)
        .attr('stroke', '#fbf6ee').attr('stroke-width', 2);

    // Endpoint labels POSICIONADOS FORA do chart:
    //   - 1905 (esquerda) -> label na margem esquerda, text-anchor='end'
    //   - 2019 (direita)  -> label na margem direita, text-anchor='start'
    // Leader line fina conecta o ponto ao label, deixando claro a vinculação.

    // Leader: do ponto até o label (atravessa a borda do chart).
    root.selectAll('line.endpoint-leader')
        .data(annData)
        .join('line')
        .attr('class', 'endpoint-leader')
        .attr('x1', d => mapX(d.year))
        .attr('x2', d => d.year < (xExtent[0] + xExtent[1]) / 2 ? -4 : width + 4)
        .attr('y1', d => mapY(d.pt.pct_life_at_war))
        .attr('y2', d => mapY(d.pt.pct_life_at_war))
        .attr('stroke', '#8c2a1a')
        .attr('stroke-width', 1);

    const annGroups = root.selectAll('g.endpoint-ann')
        .data(annData)
        .join('g')
        .attr('class', 'endpoint-ann')
        .attr('transform', d => {
            const isLeft = d.year < (xExtent[0] + xExtent[1]) / 2;
            const x = isLeft ? -8 : width + 8;
            const y = mapY(d.pt.pct_life_at_war);
            return `translate(${x}, ${y})`;
        });

    annGroups.append('text')
        .attr('class', 'endpoint-label')
        .attr('text-anchor', d => d.year < (xExtent[0] + xExtent[1]) / 2 ? 'end' : 'start')
        .attr('y', -2)
        .text(d => d.label);

    annGroups.append('text')
        .attr('class', 'endpoint-label')
        .attr('text-anchor', d => d.year < (xExtent[0] + xExtent[1]) / 2 ? 'end' : 'start')
        .attr('y', 11)
        .attr('font-size', 10)
        .attr('font-weight', 600)
        .attr('fill', '#8c2a1a')
        .text(d => `${d.pt.pct_life_at_war.toFixed(1)}% em guerra`);

    // ---- Legenda das guerras: cards descritivos abaixo do chart.
    drawWarsLegend('#wars-legend');

    // ---- Interação: hover sobre o chart mostra ano, %, idade e guerras
    // vividas pela coorte sob o cursor.
    const bisect = d3.bisector(d => d.birth_year).left;
    const tooltip = d3.select('#hover-tooltip');
    const maxYear = data[data.length - 1].birth_year;   // último ano do dataset

    // Guideline vertical + dot — escondidos até o hover.
    const guideline = root.append('line')
        .attr('class', 'hover-guideline')
        .attr('y1', 0).attr('y2', height)
        .style('opacity', 0);
    const hoverDot = root.append('circle')
        .attr('class', 'hover-dot')
        .attr('r', 5)
        .style('opacity', 0);

    // Overlay invisível pra capturar mousemove em toda a área do chart.
    // Vem por último no DOM pra estar acima da linha e capturar o pointer.
    root.append('rect')
        .attr('class', 'hover-overlay')
        .attr('width', width).attr('height', height)
        .attr('fill', 'transparent')
        .style('cursor', 'crosshair')
        .on('mousemove', function (event) {
            const [mx] = d3.pointer(event);
            const yearAtCursor = mapX.invert(mx);
            const idx = bisect(data, yearAtCursor);
            // Pega o ponto mais próximo entre data[idx-1] e data[idx]
            const d0 = data[idx - 1], d1 = data[idx];
            const d = !d0 ? d1 : !d1 ? d0 :
                (yearAtCursor - d0.birth_year < d1.birth_year - yearAtCursor ? d0 : d1);
            if (!d) return;

            const x = mapX(d.birth_year);
            const y = mapY(d.pct_life_at_war);

            guideline.attr('x1', x).attr('x2', x).style('opacity', 0.5);
            hoverDot.attr('cx', x).attr('cy', y).style('opacity', 1);

            // Guerras que aconteceram durante a vida da coorte (start..end ∩ birth_year..maxYear)
            const livedWars = WARS.filter(w => w.end >= d.birth_year && w.start <= maxYear);
            const warsHTML = livedWars.length
                ? `<div class="t-wars-label">Viveu durante:</div>
                   <div class="t-wars">${livedWars.map(w => w.name).join(' · ')}</div>`
                : '';

            tooltip
                .classed('visible', true)
                .style('left', (event.clientX + 14) + 'px')
                .style('top',  (event.clientY + 14) + 'px')
                .html(`
                    <div class="t-year">Nascido em ${d.birth_year}</div>
                    <div class="t-pct">${d.pct_life_at_war.toFixed(1)}% da vida em guerra</div>
                    <div class="t-age">Idade em ${maxYear}: ${maxYear - d.birth_year} anos</div>
                    ${warsHTML}
                `);
        })
        .on('mouseleave', () => {
            guideline.style('opacity', 0);
            hoverDot.style('opacity', 0);
            tooltip.classed('visible', false);
        });
}

// Cada guerra vira um card retangular com nome + período + duração.
// Substitui a leitura "olho nu" das faixas granada do strip por uma
// descrição explícita ordenada cronologicamente.
const WAR_DESCRIPTIONS = {
    'WWI':         'Primeira Guerra Mundial',
    'WWII':        'Segunda Guerra Mundial',
    'Korea':       'Guerra da Coreia',
    'Vietnam':     'Guerra do Vietnã',
    'Gulf':        'Guerra do Golfo',
    'Afghanistan': 'Guerra do Afeganistão',
    'Iraq':        'Guerra do Iraque',
};

function drawWarsLegend(selector) {
    const host = d3.select(selector);
    host.selectAll('*').remove();

    const sorted = [...WARS].sort((a, b) => a.start - b.start);

    const cards = host.selectAll('div.war-card')
        .data(sorted)
        .join('div')
        .attr('class', 'war-card');

    // Faixa granada no topo de cada card, espelhando o estilo das war-bands
    // sobrepostas ao chart.
    cards.append('div').attr('class', 'war-card-stripe');

    const body = cards.append('div').attr('class', 'war-card-body');
    body.append('div').attr('class', 'war-card-name').text(w => w.name);
    body.append('div').attr('class', 'war-card-full').text(w => WAR_DESCRIPTIONS[w.name] || '');
    body.append('div').attr('class', 'war-card-period').text(w => {
        const dur = w.end - w.start;
        const durTxt = dur === 0 ? '<1 ano' : dur === 1 ? '1 ano' : `${dur} anos`;
        return `${w.start}–${w.end}  ·  ${durTxt}`;
    });
}
