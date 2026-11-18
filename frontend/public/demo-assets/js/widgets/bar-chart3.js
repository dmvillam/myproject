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
    // Some dashboards give the container a taller inline height; keep whichever is larger
    var box = document.querySelector('#bar-chart3');
    var height = Math.max(255, (box && parseFloat(box.style.height)) || 0);
    AdmindekChart.create(
      '#bar-chart3',
      {
        type: 'bar',
        data: {
          labels: ['Q1', 'Q2', 'Q3', 'Q4'],
          datasets: [
            series('Net Profit', [40, 70, 30, 60], '#1de9b6', '#1dc4e9'),
            series('Revenue', [20, 40, 20, 45], '#a389d4', '#899ed4')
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
      { height: height }
    );
  }, 500);
});
