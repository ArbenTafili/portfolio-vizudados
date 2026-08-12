// Small multiples por continente — 5 "cards" (retângulos) empilhados.
//
// Cada card tem:
//   1. Título: continente + nº de países + mediana.
//   2. Beeswarm dos países do continente (eixo X compartilhado entre cards).
//   3. Legenda combinada (10 países numerados 1-10):
//        nº 1-5 = mais baratos do continente, ascendentes.
//        nº 6-10 = mais caros do continente, ascendentes.
//      As bolinhas da legenda usam a MESMA COR dos pontos no gráfico
//      (OrRd sequencial pelo preço) — então o gradiente claro→escuro fica
//      explícito na legenda também.
//
// Ancoragem nos slides:
//   - [slide 7.pdf]  Posição em escala comum (canal #1) — X = preço, compartilhado.
//   - [slide 7.pdf]  Codificação redundante — cor + posição + numeração.
//   - [slide 8.pdf]  Cor sequencial p/ quantitativo ordenado.
//   - [slide 10.pdf] "Sempre comece a escala do zero!" — eixo X em 0.
//   - [slide 11.pdf] Small multiples; usar retângulos como "facetas" reforça
//                    a categoria continente sem precisar de cores categóricas.

import * as d3 from 'd3';
import { CONTINENT_OF, CONTINENT_ORDER } from './continents.js';

const DOT_R                = 4.2;
const DOT_R_LABELED        = 5.8;
const TOP_LABELS_PER_STRIP = 5;
const BOT_LABELS_PER_STRIP = 5;

// Card layout (medidas em px dentro do retângulo)
const CARD_PAD_X     = 12;
const CARD_PAD_Y     = 6;
const CARD_TITLE_H   = 14;
const CARD_AXIS_H    = 18;        // mini-eixo X dentro de cada card
const CARD_LEGEND_H  = 28;        // 2 linhas (caros + baratos) × 14
const CARD_GAP_Y     = 10;

// Linhas de referência: média global de preço por nº de operadoras móveis.
// Vêm do callout lateral da infografia original (Visual Capitalist / Cable.co.uk).
const REF_LINES = [
    { x: 5.25,  label: '4+ redes ($5,25)' },
    { x: 9.17,  label: '3 redes ($9,17)' },
    { x: 13.03, label: '2 redes ($13,03)' },
];

// Cor POR PAÍS — cada país tem sua cor única. Estratégia:
//   - Cada continente tem uma "família" de cor (Oranges, Blues, etc.).
//   - Dentro da família, o tom varia por preço (claro=barato, escuro=caro).
//   - Resultado: 155 cores distintas + visual ainda comunica continente + preço.
//
// É o melhor que dá sem reproduzir 155 bandeiras (slide 11 limita cores
// categóricas a ~6, mas aqui temos uma escala sequencial DENTRO de cada
// uma das 5 famílias, o que é perceptualmente viável).
const CONTINENT_INTERPOLATOR = {
    'África':   d3.interpolateOranges,
    'Ásia':     d3.interpolateBlues,
    'Europa':   d3.interpolateGreens,
    'Américas': d3.interpolatePurples,
    'Oceania':  d3.interpolateYlOrBr,
};

// Constrói um mapa { país: cor única } percorrendo cada continente.
// Dentro do continente, ordena por preço asc; cada país recebe um tom no
// intervalo [0.30, 0.92] do interpolador (evita extremos branco/preto).
function buildCountryColorMap(enriched, byContinent) {
    const map = {};
    for (const continent of Object.keys(CONTINENT_INTERPOLATOR)) {
        const rows = (byContinent.get(continent) || [])
            .slice()
            .sort((a, b) => a.price_usd - b.price_usd);
        const interp = CONTINENT_INTERPOLATOR[continent];
        const n = rows.length;
        rows.forEach((c, i) => {
            const t = n === 1 ? 0.6 : 0.30 + (i / (n - 1)) * 0.62;
            map[c.country] = interp(t);
        });
    }
    return map;
}

const ABBR = {
    'Russian Federation': 'Rússia',
    'United States': 'EUA',
    'United Kingdom': 'UK',
    'United Arab Emirates': 'EAU',
    'Central African Republic': 'Rep. C. Africana',
    'Bosnia and Herzegovina': 'BiH',
    'Trinidad and Tobago': 'Trinidad e T.',
    'Czech Republic': 'Tchéquia',
    'Equatorial Guinea': 'G. Equatorial',
    'Dominican Republic': 'Rep. Dominicana',
    'Papua New Guinea': 'P. N. Guiné',
    'New Zealand': 'N. Zelândia',
    'South Korea': 'Coreia do Sul',
    "Côte d'Ivoire": 'C. Marfim',
    'South Africa': 'Áf. do Sul',
    'Saudi Arabia': 'Arábia Saudita',
    'El Salvador': 'El Salv.',
    'Sierra Leone': 'S. Leoa',
    'Western Sahara': 'Saara Oc.',
    'Hong Kong': 'Hong K.',
    'Guinea-Bissau': 'Guiné-B.',
    'Burkina Faso': 'B. Faso',
};
const abbr = name => ABBR[name] || name;

// Tooltip flutuante (HTML div, anexado ao body) — único entre todos os
// pontos. Criado uma vez e reaproveitado.
let tooltipEl = null;
function getTooltip() {
    if (tooltipEl && document.body.contains(tooltipEl)) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'chart-tooltip';
    document.body.appendChild(tooltipEl);
    return tooltipEl;
}
function bindTooltip(sel) {
    const tip = getTooltip();
    sel
        .on('mouseenter', function (event, d) {
            d3.select(this).attr('stroke-width', 2).attr('stroke', '#1c1f29');
            tip.innerHTML = `
                <div class="t-country">${d.country}</div>
                <div class="t-meta">${d.continent}</div>
                <div class="t-price">$${d.price_usd.toFixed(2)} / GB</div>
            `;
            tip.style.display = 'block';
        })
        .on('mousemove', function (event) {
            tip.style.left = (event.pageX + 14) + 'px';
            tip.style.top  = (event.pageY - 14) + 'px';
        })
        .on('mouseleave', function (event, d) {
            // Restaura stroke conforme o ponto era labeled ou não
            d3.select(this)
                .attr('stroke-width', this.dataset.labeled === '1' ? 1.2 : 0.5)
                .attr('stroke', this.dataset.labeled === '1'
                    ? '#1c1f29'
                    : this.dataset.strokeColor);
            tip.style.display = 'none';
        });
}

export function drawByContinent(selector, data) {
    const svg = d3.select(selector);
    if (!svg.node()) return;

    const margens = { left: 56, right: 28, top: 64, bottom: 48 };
    const totalW = svg.node().getBoundingClientRect().width;
    const totalH = svg.node().getBoundingClientRect().height;

    svg.selectAll('*').remove();
    const innerW = totalW - margens.left - margens.right;
    const innerH = totalH - margens.top  - margens.bottom;

    const enriched = data.map(d => ({ ...d, continent: CONTINENT_OF[d.country] || '—' }));
    const missing = enriched.filter(d => d.continent === '—');
    if (missing.length) console.warn('Países sem continente:', missing.map(d => d.country));

    const byContinent = d3.group(enriched, d => d.continent);
    const xMax = d3.max(enriched, d => d.price_usd);
    // Escala POW com expoente 0.7 — meio termo entre linear (1.0) e sqrt (0.5).
    // A distribuição de preços é assimétrica (cauda zero-densa: maioria <$5;
    // poucos países chegam a $20+). Linear amontoa baratos; sqrt comprime
    // demais a cauda e disfarça a disparidade real. 0.7 espalha o cluster
    // pobre o suficiente pra leitura e mantém a sensação de "$27 é muito mais
    // que $1".
    const mapX = d3.scalePow().exponent(0.7)
        .domain([0, xMax])
        .range([CARD_PAD_X, innerW - CARD_PAD_X]);

    // Mapa { país → cor única }. 155 cores no total, com famílias por continente.
    const countryColor = buildCountryColorMap(enriched, byContinent);
    const colorFor = d => countryColor[d.country] || '#888';

    const strips = CONTINENT_ORDER.map(name => {
        const rows = byContinent.get(name) || [];
        return { name, rows };
    });

    // Cada card: 2*PAD_Y + TITLE_H + PAD_Y + dotH + PAD_Y + LEGEND_H
    //         = 4*PAD_Y + TITLE_H + LEGEND_H + dotH
    //         = 24 + 14 + 28 + dotH = 66 + dotH
    // Overhead = 5*PAD_Y (acima do título, abaixo dele, abaixo dos pontos,
    // entre o eixo e a legenda, abaixo da legenda) + título + eixo + legenda
    const cardOverhead = 5 * CARD_PAD_Y + CARD_TITLE_H + CARD_AXIS_H + CARD_LEGEND_H;
    const fixedOverhead = cardOverhead * strips.length + CARD_GAP_Y * (strips.length - 1);
    const availableDotH = innerH - fixedOverhead;
    const dotHPerStrip = Math.max(38, availableDotH / strips.length);

    let runningY = 0;
    strips.forEach(s => {
        s.dotH = dotHPerStrip;
        s.cardH = cardOverhead + s.dotH;
        s.y0 = runningY;
        runningY = s.y0 + s.cardH + CARD_GAP_Y;
    });

    const root = svg.append('g')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);

    // Hierarquia no topo, de cima p/ baixo (com folga vertical entre cada item):
    //   1. Título (panel-title)
    //   2. Subtítulo (panel-sub)
    //   3. Labels das linhas de referência (alinhadas pela posição X de cada linha)
    root.append('text')
        .attr('class', 'panel-title')
        .attr('x', 0).attr('y', -48)
        .text(`Preço de 1 GB de dados móveis por continente — base com ${enriched.length} países`);
    root.append('text')
        .attr('class', 'panel-sub')
        .attr('x', 0).attr('y', -34)
        .text('1 ponto = 1 país · eixo X compartilhado · 5 mais baratos + 5 mais caros de cada continente numerados (legenda colorida)');

    // Linha-tracinho sobre as labels de referência, p/ separá-las visualmente
    // do subtítulo (uma linha fina horizontal abaixo do panel-sub).
    root.append('line')
        .attr('x1', 0).attr('x2', innerW)
        .attr('y1', -24).attr('y2', -24)
        .attr('stroke', '#e6e9f0').attr('stroke-width', 1);

    // Labels das linhas de referência (logo acima do 1º card; as linhas verticais
    // em si são desenhadas DENTRO de cada card, na área dos pontos).
    REF_LINES.forEach(ref => {
        root.append('text')
            .attr('x', mapX(ref.x)).attr('y', -10)
            .attr('text-anchor', 'middle')
            .attr('font-size', 9.5).attr('font-weight', 600).attr('fill', '#3a3370')
            .text(ref.label);
    });

    strips.forEach(s => drawCard(root, s, mapX, colorFor, innerW));

    // Nota de rodapé (sem eixo X global — cada card tem o seu próprio).
    root.append('text')
        .attr('class', 'panel-sub')
        .attr('x', innerW / 2)
        .attr('y', innerH + 14)
        .attr('text-anchor', 'middle')
        .text('Preço por 1 GB de dados móveis (USD) — fonte: Cable.co.uk');
}

function drawCard(root, strip, mapX, colorFor, innerW) {
    const g = root.append('g').attr('transform', `translate(0, ${strip.y0})`);

    // Retângulo do card
    g.append('rect')
        .attr('class', 'card')
        .attr('x', 0).attr('y', 0)
        .attr('width', innerW).attr('height', strip.cardH)
        .attr('rx', 6).attr('ry', 6)
        .attr('fill', '#ffffff')
        .attr('stroke', '#cfd4e2')
        .attr('stroke-width', 1);

    // Posições internas: título → área dos pontos → eixo X mini → legenda
    const titleY  = CARD_PAD_Y + CARD_TITLE_H - 2;
    const dotY0   = CARD_PAD_Y + CARD_TITLE_H + CARD_PAD_Y;
    const dotY1   = dotY0 + strip.dotH;
    const axisY0  = dotY1 + CARD_PAD_Y;
    const legendY0 = axisY0 + CARD_AXIS_H + CARD_PAD_Y;

    // Título (continente + nº + mediana). pointer-events:none p/ não bloquear hover.
    const median = d3.median(strip.rows, r => r.price_usd);
    g.append('text')
        .attr('class', 'card-title')
        .attr('x', CARD_PAD_X).attr('y', titleY)
        .attr('font-size', 12)
        .attr('font-weight', 700)
        .attr('fill', '#1c1f29')
        .style('pointer-events', 'none')
        .text(strip.name);
    g.append('text')
        .attr('class', 'card-subtitle')
        .attr('x', CARD_PAD_X + measureWidth(strip.name, 12, 700) + 10)
        .attr('y', titleY)
        .attr('font-size', 10)
        .attr('fill', '#6b7383')
        .style('pointer-events', 'none')
        .text(`${strip.rows.length} países  ·  mediana $${median?.toFixed(2) ?? '—'}`);

    // Área de fundo dos pontos (sutil)
    g.append('rect')
        .attr('x', CARD_PAD_X).attr('y', dotY0)
        .attr('width', innerW - 2 * CARD_PAD_X)
        .attr('height', strip.dotH)
        .attr('fill', '#f7f5fb')
        .attr('rx', 3).attr('ry', 3);

    // Linhas de referência — atravessam a área dos pontos do card.
    REF_LINES.forEach(ref => {
        g.append('line')
            .attr('class', 'ref-line')
            .attr('x1', mapX(ref.x)).attr('x2', mapX(ref.x))
            .attr('y1', dotY0 + 2).attr('y2', dotY1 - 2)
            .attr('stroke', '#3a3370')
            .attr('stroke-width', 1)
            .attr('stroke-dasharray', '3 3')
            .attr('opacity', 0.55);
    });

    // Mediana — tick preto dentro do beeswarm
    if (median !== undefined) {
        g.append('line')
            .attr('x1', mapX(median)).attr('x2', mapX(median))
            .attr('y1', dotY0 + 3).attr('y2', dotY1 - 3)
            .attr('stroke', '#1c1f29')
            .attr('stroke-width', 1.4)
            .attr('opacity', 0.55);
    }

    // ----- Beeswarm -----
    const centerY = dotY0 + strip.dotH / 2;
    const nodes = strip.rows.map(d => ({
        ...d, x: mapX(d.price_usd), y: centerY, targetX: mapX(d.price_usd),
    }));
    const sim = d3.forceSimulation(nodes)
        .force('x', d3.forceX(d => d.targetX).strength(1))
        .force('y', d3.forceY(centerY).strength(0.18))
        .force('collide', d3.forceCollide(DOT_R_LABELED + 0.4))
        .stop();
    const ticks = Math.min(280, 120 + nodes.length * 4);
    for (let i = 0; i < ticks; i++) sim.tick();

    const yMinDot = dotY0 + DOT_R_LABELED + 2;
    const yMaxDot = dotY1 - DOT_R_LABELED - 2;
    nodes.forEach(n => {
        if (n.y < yMinDot) n.y = yMinDot;
        if (n.y > yMaxDot) n.y = yMaxDot;
    });

    // ----- Seleção dos 5 mais baratos + 5 mais caros (sequencial 1-10) -----
    const sortedAsc = [...nodes].sort((a, b) => a.price_usd - b.price_usd);
    const n = sortedAsc.length;
    const botCount = Math.min(BOT_LABELS_PER_STRIP, Math.floor(n / 2));
    const topCount = Math.min(TOP_LABELS_PER_STRIP, n - botCount);
    const cheap = sortedAsc.slice(0, botCount);                    // asc, 1=mais barato
    const exp = sortedAsc.slice(-topCount);                         // asc, ultimo=mais caro
    const allLabeled = [...cheap, ...exp];                          // sequencial 1..N

    const numByCountry = new Map();
    allLabeled.forEach((d, i) => numByCountry.set(d.country, i + 1));

    // ----- Pontos -----
    const dots = g.selectAll('circle.swarm')
        .data(nodes, d => d.country)
        .join('circle')
        .attr('class', 'swarm')
        .attr('cx', d => d.x).attr('cy', d => d.y)
        .attr('r', d => numByCountry.has(d.country) ? DOT_R_LABELED : DOT_R)
        .attr('fill', d => colorFor(d))
        .attr('stroke', d => {
            const labeled = numByCountry.has(d.country);
            return labeled ? '#1c1f29' : d3.color(colorFor(d)).darker(0.7).toString();
        })
        .attr('stroke-width', d => numByCountry.has(d.country) ? 1.2 : 0.5)
        .style('cursor', 'default')
        .each(function (d) {
            this.dataset.labeled = numByCountry.has(d.country) ? '1' : '0';
            this.dataset.strokeColor = d3.color(colorFor(d)).darker(0.7).toString();
        });

    bindTooltip(dots);

    // Dígitos brancos dentro dos pontos numerados.
    // pointer-events:none p/ o mouse "atravessar" o dígito e atingir o círculo
    // abaixo (resolve o flicker do tooltip ao passar exatamente sobre o número).
    nodes.forEach(d => {
        const num = numByCountry.get(d.country);
        if (!num) return;
        g.append('text')
            .attr('class', 'dot-num')
            .attr('x', d.x).attr('y', d.y)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'central')
            .attr('font-size', num >= 10 ? 7 : 8.5)
            .attr('font-weight', 800)
            .attr('fill', '#ffffff')
            .attr('stroke', '#1c1f29')
            .attr('stroke-width', 0.6)
            .attr('paint-order', 'stroke')
            .style('pointer-events', 'none')
            .text(num);
    });

    // ----- Legenda combinada (2 linhas: baratos + caros) -----
    // ----- Mini-eixo X do card (logo abaixo da área dos pontos) -----
    // Cada continente ganha sua própria referência de preço, sem precisar
    // descer até o eixo global no rodapé. Com sqrt scale, os ticks são
    // explícitos pra ficar legível ($0.5, $1, $2 onde mais países estão;
    // $5, $10, $25 para mostrar a cauda longa comprimida).
    const xTickVals = [0, 0.5, 1, 2, 5, 10, 15, 25];
    const xAxis = g.append('g')
        .attr('class', 'card-x-axis')
        .attr('transform', `translate(0, ${axisY0})`)
        .call(d3.axisBottom(mapX)
            .tickValues(xTickVals)
            .tickFormat(d => d === 0 ? '$0' : (d < 1 ? `$${d}` : `$${d}`))
            .tickSize(4));
    xAxis.select('.domain').attr('stroke', '#cfd4e2');
    xAxis.selectAll('.tick line').attr('stroke', '#cfd4e2');
    xAxis.selectAll('text')
        .attr('font-size', 9)
        .attr('fill', '#6b7383')
        .style('pointer-events', 'none');

    drawLegendLine(g, 'MAIS BARATOS', cheap, 1, legendY0,            colorFor, '#3a3370');
    drawLegendLine(g, 'MAIS CAROS',   exp,   botCount + 1, legendY0 + 14, colorFor, '#7a1d12');
}

// Linha da legenda: heading + itens (bolinha colorida + numerada + nome + preço).
// Bolinhas da legenda também ganham binding de tooltip — hover na legenda
// mostra o painel idêntico ao do hover no gráfico.
function drawLegendLine(g, heading, items, startNum, y, colorFor, headingColor) {
    if (!items.length) return;

    const head = g.append('text')
        .attr('class', 'legend-heading')
        .attr('x', CARD_PAD_X).attr('y', y + 11)
        .attr('font-size', 9.5)
        .attr('font-weight', 700)
        .attr('fill', headingColor)
        .attr('letter-spacing', '0.04em')
        .style('pointer-events', 'none')
        .text(`${heading}:`);
    const headW = head.node().getComputedTextLength();

    let cursorX = CARD_PAD_X + headW + 10;

    items.forEach((it, i) => {
        const num = startNum + i;
        const itemG = g.append('g').attr('transform', `translate(${cursorX}, ${y})`);

        const fillC = colorFor(it);
        const legendDot = itemG.append('circle')
            .attr('class', 'legend-swarm')
            .attr('cx', DOT_R_LABELED).attr('cy', 11)
            .attr('r', DOT_R_LABELED)
            .attr('fill', fillC)
            .attr('stroke', '#1c1f29')
            .attr('stroke-width', 1)
            .style('cursor', 'default')
            .datum(it)
            .each(function (d) {
                this.dataset.labeled = '1';
                this.dataset.strokeColor = '#1c1f29';
            });
        bindTooltip(legendDot);

        itemG.append('text')
            .attr('x', DOT_R_LABELED).attr('y', 11)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'central')
            .attr('font-size', num >= 10 ? 7 : 8.5)
            .attr('font-weight', 800)
            .attr('fill', '#ffffff')
            .attr('stroke', '#1c1f29')
            .attr('stroke-width', 0.6)
            .attr('paint-order', 'stroke')
            .style('pointer-events', 'none')
            .text(num);

        const lbl = `${abbr(it.country)}  $${it.price_usd.toFixed(2)}`;
        const txt = itemG.append('text')
            .attr('x', 2 * DOT_R_LABELED + 4).attr('y', 11)
            .attr('dominant-baseline', 'central')
            .attr('font-size', 9.5)
            .attr('fill', '#1c1f29')
            .style('pointer-events', 'none')
            .text(lbl);
        const w = txt.node().getComputedTextLength();

        cursorX += 2 * DOT_R_LABELED + 4 + w + 12;
    });
}

// Mede largura de texto criando um node temporário (descartado).
function measureWidth(text, fontSize, fontWeight) {
    const svg = d3.select('svg#chart');
    const t = svg.append('text')
        .attr('font-size', fontSize)
        .attr('font-weight', fontWeight)
        .attr('visibility', 'hidden')
        .text(text);
    const w = t.node().getComputedTextLength();
    t.remove();
    return w;
}
