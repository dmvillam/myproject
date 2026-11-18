'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var colors = ['#212529', '#04a9f5', '#2ca87f'];
    var options = {
      type: 'doughnut',
      data: {
        labels: ['Saving', 'Spend', 'Income'],
        datasets: [
          {
            data: [25, 50, 25],
            // The near-black "Saving" slice would disappear on a dark card: lighten it in dark mode
            backgroundColor: function (ctx) {
              if (ctx.dataIndex === 0 && AdmindekChart.color('dark') === true) return '#adb5bd';
              return colors[ctx.dataIndex];
            }
          }
        ]
      },
      options: {
        cutout: '65%',
        plugins: {
          legend: { display: true, position: 'bottom' }
        }
      }
    };
    var chart = AdmindekChart.create('#category-donut-chart', options, { height: 300 });
  }, 500);
});
