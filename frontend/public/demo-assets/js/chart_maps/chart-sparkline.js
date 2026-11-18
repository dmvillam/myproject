'use strict';

// ==============================
// Chart.js Sparkline Demo Charts
// ==============================

(function () {
  // --- Helpers ---
  function labelsFor(data) {
    return data.map(function (v, i) {
      return i + 1;
    });
  }

  // Compact value-only tooltip that fits inside a 40px sparkline
  var valueTooltip = {
    enabled: true,
    displayColors: false,
    padding: 6,
    caretSize: 0,
    callbacks: {
      title: function () {
        return '';
      }
    }
  };

  // Line / area sparkline
  function renderLine(selector, data, color, height, area) {
    return AdmindekChart.create(
      selector,
      {
        type: 'line',
        data: {
          labels: labelsFor(data),
          datasets: [
            {
              data: data,
              borderColor: color,
              borderWidth: 2,
              tension: 0.4,
              fill: !!area,
              backgroundColor: area ? AdmindekChart.gradient(color, { from: 0.35, to: 0.05 }) : 'transparent'
            }
          ]
        },
        options: AdmindekChart.sparkline({ plugins: { tooltip: valueTooltip } })
      },
      { height: height }
    );
  }

  // Column sparkline (columnWidth 60%)
  function renderBar(selector, data, color, height) {
    return AdmindekChart.create(
      selector,
      {
        type: 'bar',
        data: {
          labels: labelsFor(data),
          datasets: [
            {
              data: data,
              backgroundColor: color,
              borderRadius: 0,
              borderSkipped: false,
              categoryPercentage: 1,
              barPercentage: 0.6
            }
          ]
        },
        options: AdmindekChart.sparkline({ plugins: { tooltip: valueTooltip } })
      },
      { height: height }
    );
  }

  // 60 x 60 pie / donut: legend and tooltip off, no slice borders.
  // colors: one per slice; a string for slice 2 of a two-slice chart may be a
  // function so the pale "rest" slice follows the dark/light theme.
  function renderPie(selector, type, data, colors, cutout) {
    return AdmindekChart.create(
      selector,
      {
        type: type,
        data: {
          labels: labelsFor(data),
          datasets: [
            {
              data: data,
              backgroundColor: function (ctx) {
                var c = colors[ctx.dataIndex];
                return typeof c === 'function' ? c() : c;
              },
              borderWidth: 0,
              hoverOffset: 0
            }
          ]
        },
        options: {
          cutout: cutout || 0,
          layout: { padding: 1 },
          plugins: { legend: { display: false }, tooltip: { enabled: false } }
        }
      },
      { width: 60, height: 60 }
    );
  }

  // Theme-aware "rest" slices: the original pale tint in light mode, a soft tint in dark mode
  function rest(lightHex, baseColor) {
    return function () {
      if (AdmindekChart.color('dark') === true) {
        return baseColor ? AdmindekChart.alpha(baseColor, 0.2) : AdmindekChart.color('track');
      }
      return lightHex;
    };
  }

  // 60 x 60 radial progress ring (radialBar sparkline, no labels)
  function renderRadial(selector, value, color) {
    return AdmindekChart.radial(selector, {
      values: [value],
      colors: [color],
      width: 60,
      height: 60,
      cutout: '80%',
      padding: 10,
      tooltip: false
    });
  }

  // ==============================
  // Sparkline Line Charts
  // ==============================
  renderLine('#sparkline-line-1', [25, 66, 41, 89, 63, 25, 44, 12, 36, 9, 54], '#4680ff', 40);
  renderLine('#sparkline-line-2', [15, 42, 30, 55, 20, 45, 35, 50, 25, 60], '#1de9b6', 40);
  renderLine('#sparkline-line-3', [40, 20, 55, 35, 60, 30, 15, 45, 25, 50], '#f44236', 40);

  // ==============================
  // Sparkline Bar Charts
  // ==============================
  renderBar('#sparkline-bar-1', [5, 3, 9, 6, 5, 9, 7, 3, 5, 2], '#04a9f5', 40);
  renderBar('#sparkline-bar-2', [5, 3, 2, -1, -3, -2, 2, 3, 5, 2], '#1de9b6', 40);
  renderBar('#sparkline-bar-3', [0, -3, -6, -4, -5, -4, -7, -3, -5, -2], '#f44236', 40);

  // ==============================
  // Sparkline Area Charts
  // ==============================
  renderLine('#sparkline-area-1', [25, 66, 41, 89, 63, 25, 44, 12, 36, 9, 54], '#4680ff', 40, true);
  renderLine('#sparkline-area-2', [15, 42, 30, 55, 20, 45, 35, 50, 25, 60], '#ffa21d', 40, true);
  renderLine('#sparkline-area-3', [40, 20, 55, 35, 60, 30, 15, 45, 25, 50], '#1de9b6', 40, true);

  // ==============================
  // Sparkline Pie Charts
  // ==============================
  renderPie('#sparkline-pie-1', 'pie', [20, 80], ['#58508d', rest('#eeeeee')]);
  renderPie('#sparkline-pie-2', 'pie', [63, 37], ['#ffa600', rest('#eeeeee')]);
  renderPie('#sparkline-pie-3', 'pie', [33, 67], ['#ff6361', rest('#eeeeee')]);
  renderPie('#sparkline-pie-4', 'pie', [10, 20, 30, 20, 20], ['#4680ff', '#1de9b6', '#ffa21d', '#f44236', '#58508d']);

  // ==============================
  // Sparkline Donut Charts
  // ==============================
  renderPie('#sparkline-donut-1', 'doughnut', [20, 80], ['#ff9900', rest('#fff4dd', '#ff9900')], '60%');
  renderPie('#sparkline-donut-2', 'doughnut', [63, 37], ['#04a9f5', rest('#e0f5fe', '#04a9f5')], '60%');
  renderPie('#sparkline-donut-3', 'doughnut', [33, 67], ['#1de9b6', rest('#e0f5fe', '#1de9b6')], '60%');
  renderPie('#sparkline-donut-4', 'doughnut', [10, 20, 30, 20, 20], ['#4680ff', '#1de9b6', '#ffa21d', '#f44236', '#58508d'], '60%');

  // ==============================
  // Sparkline Radial Bar Charts
  // ==============================
  renderRadial('#sparkline-radial-1', 20, '#ff6361');
  renderRadial('#sparkline-radial-2', 45, '#ffa600');
  renderRadial('#sparkline-radial-3', 72, '#04a9f5');
  renderRadial('#sparkline-radial-4', 95, '#1de9b6');

  // ==============================
  // Full Width Sparkline Charts
  // ==============================
  renderLine('#sparkline-full-line', [5, 3, 9, 6, 5, 9, 7, 3, 5, 2, 3, 5, 5, 1, 8, 4, 7, 2, 6, 9], '#04a9f5', 125);
  renderBar('#sparkline-full-bar', [5, 3, 9, 6, 5, 9, 7, 3, 5, 2], '#04a9f5', 125);
  renderLine('#sparkline-full-area', [5, 3, 9, 6, 5, 9, 7, 3, 5, 2, 5, 3, 9, 6, 5, 9, 7, 3, 5, 2], '#04a9f5', 125, true);
})();
