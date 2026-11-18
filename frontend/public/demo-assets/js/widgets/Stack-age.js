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
    var from = ['#1de9b6', '#a389d4', '#1de9b6', '#a389d4', '#1de9b6', '#a389d4'];
    var to = ['#1dc4e9', '#899ed4', '#1de9b6', '#a389d4', '#1de9b6', '#a389d4'];
    AdmindekChart.create(
      '#Stack-age',
      {
        type: 'bar',
        data: {
          labels: ['<20', '30', '40', '50', '60', '>70'],
          datasets: [
            {
              label: 'Statistics',
              data: [30, 35, 40, 30, 32, 38],
              // one gradient per bar (distributed bars)
              backgroundColor: function (ctx) {
                return barGradient(to[ctx.dataIndex], from[ctx.dataIndex])(ctx);
              },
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
