'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var from = ['#1de9b6', '#a389d4', '#04a9f5', '#f44236'];
    var to = ['#1dc4e9', '#899ed4', '#049df5', '#f48f36'];
    AdmindekChart.create(
      '#bar-chart',
      {
        type: 'bar',
        data: {
          labels: ['Sport', 'Music', 'Travel', 'News'],
          datasets: [
            {
              label: 'News',
              data: [53, 13, 30, 4],
              // one vertical gradient per bar, spanning the bar itself (distributed bars):
              // second colour at the top, first colour at the base
              backgroundColor: function (ctx) {
                var chart = ctx.chart;
                var y = chart.scales.y;
                var i = ctx.dataIndex;
                if (!chart.chartArea || !y || ctx.type !== 'data') return from[i];
                var top = y.getPixelForValue(ctx.raw);
                var base = y.getPixelForValue(0);
                if (!isFinite(top) || !isFinite(base) || top === base) return from[i];
                var g = chart.ctx.createLinearGradient(0, top, 0, base);
                g.addColorStop(0, to[i]);
                g.addColorStop(1, from[i]);
                return g;
              },
              categoryPercentage: 0.7,
              barPercentage: 0.5
            }
          ]
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return item.formattedValue;
                }
              }
            }
          },
          scales: {
            y: { display: false, beginAtZero: true }
          }
        }
      },
      { height: 250 }
    );
  }, 500);
});
