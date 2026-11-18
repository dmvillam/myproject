'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#chart-percent',
      {
        type: 'doughnut',
        data: {
          labels: ['page done', 'page progress', 'page outstanding', 'page started'],
          datasets: [
            {
              data: [23, 14, 35, 28],
              backgroundColor: ['#1de9b6', '#f4c22b', '#a389d4', '#04a9f5']
            }
          ]
        },
        options: {
          cutout: '85%',
          plugins: { legend: { display: false } }
        }
      },
      { height: 250 }
    );
  }, 500);
});
