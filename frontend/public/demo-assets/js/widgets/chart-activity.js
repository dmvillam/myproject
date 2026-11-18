'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#chart-activity',
      {
        type: 'doughnut',
        data: {
          labels: ['MAX', 'MIN'],
          datasets: [
            {
              data: [550, 237],
              // second slice is the grey track, so it follows light/dark mode
              backgroundColor: function (ctx) {
                return ctx.dataIndex === 0 ? '#1de9b6' : AdmindekChart.color('track');
              }
            }
          ]
        },
        options: {
          cutout: '90%',
          plugins: { legend: { display: false } }
        }
      },
      { height: 200 }
    );
  }, 500);
});
