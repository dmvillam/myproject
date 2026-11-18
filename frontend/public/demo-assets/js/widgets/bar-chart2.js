'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // Vertical gradient spanning each bar (top colour -> bottom colour), like the original bar fills
    function barGradient(top, bottom) {
      return function (ctx) {
        var chart = ctx.chart;
        var scale = chart.scales.y;
        if (!chart.chartArea || !scale || !ctx.parsed) return bottom;
        var y0 = scale.getPixelForValue(ctx.parsed.y);
        var y1 = scale.getPixelForValue(0);
        if (!isFinite(y0) || !isFinite(y1) || y0 === y1) return bottom;
        var g = chart.ctx.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, top);
        g.addColorStop(1, bottom);
        return g;
      };
    }
    function series(label, data, from, to) {
      return {
        label: label,
        data: data,
        backgroundColor: barGradient(to, from),
        // transparent 2px stroke = small gap between grouped bars
        borderColor: 'transparent',
        borderWidth: 2,
        categoryPercentage: 0.45,
        barPercentage: 1
      };
    }
    AdmindekChart.create(
      '#bar-chart2',
      {
        type: 'bar',
        data: {
          labels: ['2022', '2023', '2024', '2025'],
          datasets: [
            series('Net Profit', [20, 40, 20, 45], '#1de9b6', '#1dc4e9'),
            series('Revenue', [40, 70, 30, 60], '#a389d4', '#899ed4'),
            series('Free Cash Flow', [30, 50, 40, 40], '#04a9f5', '#049df5')
          ]
        },
        options: {
          plugins: {
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': $ ' + item.formattedValue + ' thousands';
                }
              }
            }
          },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 20 } }
          }
        }
      },
      { height: 350 }
    );
  }, 500);
});
