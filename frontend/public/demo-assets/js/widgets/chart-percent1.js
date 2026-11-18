'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#chart-percent1',
      {
        type: 'doughnut',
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
          cutout: '85%',
          plugins: { legend: { display: false } }
        }
      },
      { height: 180 }
    );
  }, 500);
});
