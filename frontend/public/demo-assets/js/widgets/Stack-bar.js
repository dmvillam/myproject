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
    AdmindekChart.create(
      '#Stack-bar',
      {
        type: 'bar',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [
            {
              label: 'Statistics',
              data: [10, 13, 20, 28, 25, 4],
              backgroundColor: barGradient('#1dc4e9', '#1de9b6'),
              categoryPercentage: 0.6,
              barPercentage: 0.5
            }
          ]
        },
        options: {
          layout: { padding: { left: 10 } },
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Statistics : ' + item.formattedValue;
                }
              }
            }
          },
          scales: {
            y: { display: false, beginAtZero: true }
          }
        }
      },
      { height: 260 }
    );
  }, 500);
});
