'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#device-chart',
      {
        type: 'pie',
        data: {
          labels: ['Desktop', 'Mobile', 'Tablet'],
          datasets: [
            {
              data: [23, 35, 28],
              backgroundColor: ['#1de9b6', '#a389d4', '#04a9f5']
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } }
        }
      },
      { height: 220 }
    );
  }, 500);
});
