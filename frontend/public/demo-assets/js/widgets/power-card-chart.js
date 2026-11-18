'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#power-card-chart',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5'],
          datasets: [
            {
              label: 'Car',
              data: [85, 65, 140, 110, 180],
              borderColor: '#04a9f5',
              borderWidth: 3,
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: '#04a9f5'
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: 4 },
          plugins: {
            tooltip: {
              enabled: true,
              callbacks: {
                title: function () {
                  return '';
                }
              }
            }
          },
          elements: { point: { hoverRadius: 4 } }
        })
      },
      { height: 100 }
    );
  }, 500);
});
