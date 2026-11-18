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
    var from = ['#1de9b6', '#a389d4', '#04a9f5', '#f44236'];
    var to = ['#1dc4e9', '#899ed4', '#049df5', '#f48f36'];
    // Some dashboards give the container a taller inline height; keep whichever is larger
    var box = document.querySelector('#bar-chart1');
    var height = Math.max(250, (box && parseFloat(box.style.height)) || 0);
    AdmindekChart.create(
      '#bar-chart1',
      {
        type: 'bar',
        data: {
          labels: ['Sport', 'Music', 'Travel', 'News'],
          datasets: [
            {
              label: 'News',
              data: [53, 13, 30, 4],
              // one gradient per bar (distributed bars)
              backgroundColor: function (ctx) {
                return barGradient(to[ctx.dataIndex], from[ctx.dataIndex])(ctx);
              },
              categoryPercentage: 0.9,
              barPercentage: 0.72
            }
          ]
        },
        options: {
          plugins: {
            legend: { display: false },
            valueLabels: { display: true, size: 12 }
          },
          scales: {
            y: { display: false, beginAtZero: true }
          }
        }
      },
      { height: height }
    );
  }, 500);
});
