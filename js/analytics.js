/* =========================================================
   analytics.js - charts drawn with inline SVG (no chart library)
   1. Expenses by category (donut + legend + table)
   2. Income vs expenses for 6 months (grouped bars)
   3. Spending trend (line)
   4. Top spending categories (list, also used by the dashboard)
   Every chart also has a text table, so colour is never the only clue.
   ========================================================= */
(function () {
  'use strict';

  var App = window.App;
  var U = App.Utils;

  var MONTHS_SHOWN = 6;

  // Show or hide a whole chart block and its empty message
  function toggleChart(areaId, emptyId, hasData) {
    var area = U.$(areaId);
    var panel = area.closest('.panel');
    area.closest('figure').hidden = !hasData;
    var details = panel.querySelector('details');
    if (details) { details.hidden = !hasData; }
    U.$(emptyId).hidden = hasData;
  }

  function fillTable(tableId, rows) {
    var body = U.$(tableId).querySelector('tbody');
    U.clear(body);
    rows.forEach(function (cells) {
      var tr = U.el('tr');
      cells.forEach(function (text, i) {
        tr.appendChild(U.el('td', { text: text, 'class': i > 0 ? 'cell-amount' : '' }));
      });
      body.appendChild(tr);
    });
  }

  // Pick a tidy top value and step for the y axis (e.g. 47000 -> step 20000, max 60000)
  function niceScale(maxValue) {
    if (maxValue <= 0) { return { max: 1000, step: 250 }; }
    var rough = maxValue / 4;
    var mag = Math.pow(10, Math.floor(Math.log(rough) / Math.LN10));
    var norm = rough / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    step *= mag;
    return { max: step * Math.ceil(maxValue / step), step: step };
  }

  function newSvg(width, height) {
    return U.svgEl('svg', {
      'class': 'chart-svg', viewBox: '0 0 ' + width + ' ' + height,
      'aria-hidden': 'true', focusable: 'false'
    });
  }

  /* ---------- 1. DONUT CHART ---------- */

  function polar(cx, cy, r, angle) {
    return (cx + r * Math.cos(angle)).toFixed(2) + ' ' + (cy + r * Math.sin(angle)).toFixed(2);
  }

  function slicePath(cx, cy, outer, inner, start, end) {
    var large = end - start > Math.PI ? 1 : 0;
    return 'M ' + polar(cx, cy, outer, start) +
      ' A ' + outer + ' ' + outer + ' 0 ' + large + ' 1 ' + polar(cx, cy, outer, end) +
      ' L ' + polar(cx, cy, inner, end) +
      ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + polar(cx, cy, inner, start) + ' Z';
  }

  // A full ring (used when there is only one category)
  function ringPath(cx, cy, outer, inner) {
    return 'M ' + (cx + outer) + ' ' + cy +
      ' A ' + outer + ' ' + outer + ' 0 1 1 ' + (cx - outer) + ' ' + cy +
      ' A ' + outer + ' ' + outer + ' 0 1 1 ' + (cx + outer) + ' ' + cy + ' Z' +
      ' M ' + (cx + inner) + ' ' + cy +
      ' A ' + inner + ' ' + inner + ' 0 1 0 ' + (cx - inner) + ' ' + cy +
      ' A ' + inner + ' ' + inner + ' 0 1 0 ' + (cx + inner) + ' ' + cy + ' Z';
  }

  function renderCategoryChart(month) {
    var data = App.Transactions.categoryTotals(month, 'expense');
    var total = U.sum(data.map(function (d) { return d.total; }));
    toggleChart('category-chart', 'category-chart-empty', data.length > 0);

    var area = U.$('category-chart');
    var legend = U.$('category-legend');
    U.clear(area);
    U.clear(legend);
    if (data.length === 0) { fillTable('category-table', []); return; }

    var size = 200, cx = 100, cy = 100, outer = 92, inner = 56;
    var svg = newSvg(size, size);
    svg.style.maxWidth = '17rem';
    svg.style.margin = '0 auto';

    var angle = -Math.PI / 2; // start at the top
    data.forEach(function (d) {
      var share = d.total / total;
      var cls = 'chart-slice ' + App.Categories.seriesClass(d.category);
      var title = U.svgEl('title', { text: d.category + ': ' + U.formatMoney(d.total) + ' (' + U.formatPercent(share * 100) + ')' });
      var path;
      if (data.length === 1) {
        path = U.svgEl('path', { d: ringPath(cx, cy, outer, inner), 'fill-rule': 'evenodd', 'class': cls }, title);
      } else {
        var end = angle + share * Math.PI * 2;
        path = U.svgEl('path', { d: slicePath(cx, cy, outer, inner, angle, end), 'class': cls }, title);
        angle = end;
      }
      svg.appendChild(path);
    });

    // Total in the middle of the ring
    var label = U.svgEl('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', 'class': 'chart-label', text: 'Total spent' });
    var amount = U.svgEl('text', { x: cx, y: cy + 16, 'text-anchor': 'middle', 'class': 'chart-label', text: U.formatMoneyShort(total) });
    amount.style.fill = 'var(--text)';
    amount.style.fontSize = '16px';
    amount.style.fontWeight = '700';
    svg.appendChild(label);
    svg.appendChild(amount);
    area.appendChild(svg);

    // Legend and table: names, amounts and percentages
    var tableRows = [];
    data.forEach(function (d) {
      var percent = U.formatPercent((d.total / total) * 100);
      legend.appendChild(U.el('li', null, [
        U.el('span', { 'class': 'legend-swatch ' + App.Categories.seriesClass(d.category), 'aria-hidden': 'true' }),
        U.el('span', { 'class': 'legend-name', text: d.category }),
        U.el('span', { 'class': 'legend-value', text: U.formatMoney(d.total) + ' (' + percent + ')' })
      ]));
      tableRows.push([d.category, U.formatMoney(d.total), percent]);
    });
    fillTable('category-table', tableRows);
    area.setAttribute('aria-label', 'Expenses by category for ' + U.monthLabel(month) + ': ' +
      data.map(function (d) { return d.category + ' ' + U.formatMoney(d.total); }).join(', '));
  }

  /* ---------- 2. INCOME VS EXPENSES BARS ---------- */

  var W = 480, H = 260, PAD = { top: 16, right: 12, bottom: 34, left: 54 };

  // Grid lines, y-axis labels and month labels shared by the bar and line charts
  function drawAxes(svg, months, scale) {
    var plotW = W - PAD.left - PAD.right;
    var plotH = H - PAD.top - PAD.bottom;

    for (var v = 0; v <= scale.max + 0.001; v += scale.step) {
      var y = PAD.top + plotH - (v / scale.max) * plotH;
      svg.appendChild(U.svgEl('line', { x1: PAD.left, x2: W - PAD.right, y1: y, y2: y, 'class': 'chart-grid' }));
      svg.appendChild(U.svgEl('text', {
        x: PAD.left - 8, y: y + 4, 'text-anchor': 'end', 'class': 'chart-label', text: U.formatMoneyShort(v)
      }));
    }
    months.forEach(function (key, i) {
      var x = PAD.left + (plotW / months.length) * (i + 0.5);
      svg.appendChild(U.svgEl('text', {
        x: x, y: H - 10, 'text-anchor': 'middle', 'class': 'chart-label', text: U.monthShort(key)
      }));
    });
    return { plotW: plotW, plotH: plotH };
  }

  function renderMonthlyChart(month) {
    var months = U.lastMonths(month, MONTHS_SHOWN);
    var data = App.Transactions.monthlyTotals(months);
    var hasData = data.some(function (d) { return d.income > 0 || d.expense > 0; });
    toggleChart('monthly-chart', 'monthly-chart-empty', hasData);

    var area = U.$('monthly-chart');
    U.clear(area);
    fillTable('monthly-table', data.map(function (d) {
      return [U.monthLabel(d.key), U.formatMoney(d.income), U.formatMoney(d.expense)];
    }));
    if (!hasData) { return; }

    var biggest = Math.max.apply(null, data.map(function (d) { return Math.max(d.income, d.expense); }));
    var scale = niceScale(biggest);
    var svg = newSvg(W, H);
    var plot = drawAxes(svg, months, scale);

    var slot = plot.plotW / months.length;
    var barW = Math.min(24, slot * 0.3);

    data.forEach(function (d, i) {
      var cx = PAD.left + slot * (i + 0.5);
      [['income', d.income, cx - barW - 1], ['expense', d.expense, cx + 1]].forEach(function (b) {
        if (b[1] <= 0) { return; }
        var h = Math.max(1.5, (b[1] / scale.max) * plot.plotH);
        svg.appendChild(U.svgEl('rect', {
          x: b[2], y: PAD.top + plot.plotH - h, width: barW, height: h, rx: 2,
          'class': b[0] === 'income' ? 'chart-bar-income' : 'chart-bar-expense'
        }, U.svgEl('title', {
          text: U.monthLabel(d.key) + ' ' + (b[0] === 'income' ? 'income' : 'expenses') + ': ' + U.formatMoney(b[1])
        })));
      });
    });
    area.appendChild(svg);
    area.setAttribute('aria-label', 'Income versus expenses for the six months up to ' + U.monthLabel(month) +
      '. Details are in the table below the chart.');
  }

  /* ---------- 3. SPENDING TREND LINE ---------- */

  function renderTrendChart(month) {
    var months = U.lastMonths(month, MONTHS_SHOWN);
    var data = App.Transactions.monthlyTotals(months);
    var hasData = data.some(function (d) { return d.expense > 0; });
    toggleChart('trend-chart', 'trend-chart-empty', hasData);

    var area = U.$('trend-chart');
    var summary = U.$('trend-summary');
    U.clear(area);
    summary.textContent = '';
    fillTable('trend-table', data.map(function (d) { return [U.monthLabel(d.key), U.formatMoney(d.expense)]; }));
    if (!hasData) { return; }

    var scale = niceScale(Math.max.apply(null, data.map(function (d) { return d.expense; })));
    var svg = newSvg(W, H);
    var plot = drawAxes(svg, months, scale);
    var slot = plot.plotW / months.length;

    var points = data.map(function (d, i) {
      return {
        x: PAD.left + slot * (i + 0.5),
        y: PAD.top + plot.plotH - (d.expense / scale.max) * plot.plotH,
        d: d
      };
    });

    svg.appendChild(U.svgEl('path', {
      'class': 'chart-line',
      d: points.map(function (p, i) { return (i === 0 ? 'M ' : 'L ') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ')
    }));
    points.forEach(function (p) {
      svg.appendChild(U.svgEl('circle', { cx: p.x, cy: p.y, r: 4.5, 'class': 'chart-dot' },
        U.svgEl('title', { text: U.monthLabel(p.d.key) + ': ' + U.formatMoney(p.d.expense) })));
    });
    area.appendChild(svg);
    area.setAttribute('aria-label', 'Monthly spending trend for the six months up to ' + U.monthLabel(month) +
      '. Details are in the table below the chart.');

    // One sentence comparing the selected month with the month before it
    var now = data[data.length - 1].expense;
    var before = data[data.length - 2].expense;
    var text = 'You spent ' + U.formatMoney(now) + ' in ' + U.monthLabel(month) + '. ';
    if (before <= 0) {
      text += 'There is no spending recorded in ' + U.monthLabel(months[months.length - 2]) + ' to compare with.';
    } else if (now === before) {
      text += 'That is the same as ' + U.monthLabel(months[months.length - 2]) + '.';
    } else {
      var change = ((now - before) / before) * 100;
      text += 'That is ' + U.formatPercent(Math.abs(change)) + (change > 0 ? ' more' : ' less') +
        ' than ' + U.monthLabel(months[months.length - 2]) + ' (' + U.formatMoney(before) + ').';
    }
    summary.textContent = text;
  }

  /* ---------- 4. TOP CATEGORIES (shared with the dashboard) ---------- */

  function buildTopCategories(listEl, emptyEl, month) {
    var data = App.Transactions.categoryTotals(month, 'expense');
    var total = U.sum(data.map(function (d) { return d.total; }));
    U.clear(listEl);
    listEl.hidden = data.length === 0;
    emptyEl.hidden = data.length > 0;

    data.slice(0, 5).forEach(function (d, i) {
      listEl.appendChild(U.el('li', { 'class': 'list-row' }, [
        U.el('div', { 'class': 'row-main' }, [
          U.el('div', { 'class': 'row-title', text: (i + 1) + '. ' + d.category }),
          U.el('div', { 'class': 'row-sub', text: U.formatPercent((d.total / total) * 100) + ' of expenses' })
        ]),
        U.el('div', { 'class': 'row-amount amount-expense', text: U.formatMoney(d.total) })
      ]));
    });
  }

  function render() {
    var month = App.State.month;
    renderCategoryChart(month);
    renderMonthlyChart(month);
    renderTrendChart(month);
    buildTopCategories(U.$('top-categories'), U.$('top-categories-empty'), month);
  }

  App.Analytics = {
    render: render,
    buildTopCategories: buildTopCategories
  };
})();
