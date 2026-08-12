// Bar chart horizontal reutilizável.
//
// Estrutura e nomenclatura espelhadas em:
//   - 07 - d3js & duckdb / src/plot.js        (blocos -- Escalas / Eixos / Marcas)
//   - 06 - d3js (parte 02) / src/eixos.js     (margens e cálculo de tamanho)
//   - 08 - cores / src/plot.js                (d3.scaleOrdinal com schemeTableau10)
//   - 17 - time (multiple line charts)        (pequenos múltiplos, uma cor por categoria)
//
// Chamada 4× a partir de main.js, uma vez por grupo do ecossistema.
// X DOMAIN INDEPENDENTE por painel: cada grupo escala para o seu próprio
// máximo, então cada chart fica bem distribuído visualmente.

import * as d3 from 'd3';

export async function loadChart(svgId, data, margens = { left: 230, right: 220, top: 18, bottom: 32 }) {
    const svg = d3.select(svgId);
    if (!svg.node()) return;

    // ---- Tamanho do gráfico
    // Mede a largura pelo container pai: SVGs sem atributo width têm o quirk
    // de retornar 300px default em alguns browsers (mesmo com CSS width: 100%).
    const parentW = svg.node().parentNode.getBoundingClientRect().width;
    const totalH  = +svg.node().getBoundingClientRect().height;
    svg.attr('width', parentW).attr('height', totalH);

    const width  = parentW - margens.left - margens.right;
    const height = totalH  - margens.top  - margens.bottom;

    // ---- Escalas (aula 9)
    // X independente: domínio calculado do subconjunto deste painel.
    const xMax = d3.max(data, d => d.funding_billions);
    const mapX = d3.scaleLinear().domain([0, xMax]).nice().range([0, width]);
    const mapY = d3.scaleBand().domain(data.map(d => d.name)).range([0, height]).padding(0.22);

    // ---- Escala de cor categórica (aula 11 + exemplo 08 / 17)
    // Uma cor por categoria, usando schemeTableau10 (paleta padrão do curso).
    // O domínio é o conjunto de categorias DESTE painel (2 a 5), bem dentro
    // do limite perceptual de ~6 matizes da aula 11.
    const mapC = d3.scaleOrdinal(d3.schemeTableau10).domain(data.map(d => d.name));

    // ---- Eixos (aula 6 - eixos.js)
    // Nº de ticks adaptativo à largura disponível.
    const nTicks = width < 300 ? 3 : width < 600 ? 4 : 5;

    svg.selectAll('#axisX').data([0])
        .join('g')
        .attr('id', 'axisX').attr('class', 'x axis')
        .attr('transform', `translate(${margens.left}, ${margens.top + height})`)
        .call(d3.axisBottom(mapX).ticks(nTicks).tickFormat(d => `$${d}B`));

    // Eixo Y: nome da subcategoria + nº de startups dela ("Foundation Models · 15 startups").
    // O total absoluto da macro-categoria (ex: "Foundation Layer · 43 startups · $87B")
    // está no h4 acima do painel — isso aqui dá o detalhe linha-por-linha.
    const countByName = new Map(data.map(d => [d.name, d.startup_count]));
    svg.selectAll('#axisY').data([0])
        .join('g')
        .attr('id', 'axisY').attr('class', 'y axis')
        .attr('transform', `translate(${margens.left}, ${margens.top})`)
        .call(d3.axisLeft(mapY).tickSize(0).tickFormat(name => `${name} · ${countByName.get(name)} startups`))
        .call(sel => sel.select('.domain').remove());

    // ---- Barras (padrão rect das aulas 05 e 07)
    const group = svg.selectAll('#group').data([0])
        .join('g')
        .attr('id', 'group')
        .attr('transform', `translate(${margens.left}, ${margens.top})`);

    group.selectAll('rect.bar')
        .data(data)
        .join('rect')
        .attr('class', 'bar')
        .attr('x', 0)
        .attr('y', d => mapY(d.name))
        .attr('width', d => mapX(d.funding_billions))
        .attr('height', mapY.bandwidth())
        .attr('rx', 5).attr('ry', 5)            // cantos arredondados
        .style('fill', d => mapC(d.name));

    // ---- Rótulos: "$XB  ·  +YY% YoY" depois do fim da barra.
    // O nº de startups por subcategoria já está no tick do Y, então no rótulo
    // ficam só funding e YoY. A % de crescimento ganha cor por threshold em
    // ESCALA DE CRESCIMENTO (cinza neutro → azul-petróleo → verde-escuro)
    // p/ não carregar a conotação de "alerta" do vermelho — alto YoY aqui
    // sinaliza setor quente / capital fluindo, não "perigo". P5 (cor
    // sequencial p/ atributo ordenado).
    const colorYoY = d3.scaleThreshold()
        .domain([100, 200])
        .range(['#7a8694', '#3a6da3', '#2d7a3a']);

    const labels = group.selectAll('text.lbl')
        .data(data)
        .join('text')
        .attr('class', 'lbl')
        .attr('x', d => mapX(d.funding_billions) + 6)
        .attr('y', d => mapY(d.name) + mapY.bandwidth() / 2)
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 11)
        .attr('fill', '#222');

    // Limpa filhos prévios e re-monta os tspans (importante p/ re-renders).
    labels.selectAll('*').remove();
    labels.each(function (d) {
        const t = d3.select(this);
        t.append('tspan').text(`$${d.funding_billions}B`);
        t.append('tspan').text('  ·  ');
        t.append('tspan')
            .attr('fill', colorYoY(d.yoy_growth_pct))
            .attr('font-weight', 700)
            .text(`+${d.yoy_growth_pct}% YoY`);
    });
}
