'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#chart-statistics',
      {
        type: 'doughnut',
        data: {
          labels: ['page  Views', 'page Clicks', 'page Likes', 'pages'],
          datasets: [
            {
              data: [24.7, 36.3, 23.5, 15.5],
              backgroundColor: ['#1de9b6', '#a389d4', '#04a9f5', '#f4c22b']
            }
          ]
        },
        options: {
          cutout: '90%',
          layout: { padding: 8 },
          plugins: { legend: { display: false } }
        }
      },
      { height: 200 }
    );
  }, 500);
});
