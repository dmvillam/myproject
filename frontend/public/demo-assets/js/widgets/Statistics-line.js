'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#Statistics-line',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr'],
          datasets: [
            {
              label: 'Statistics',
              data: [10, 60, 45, 72],
              borderColor: '#23d3d7',
              borderWidth: 4,
              tension: 0,
              pointRadius: 2,
              pointHoverRadius: 5,
              pointBackgroundColor: '#23d3d7',
              pointBorderColor: '#23d3d7'
            }
          ]
        },
        options: {
          layout: { padding: { left: 10 } },
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Statistics : ' + item.formattedValue;
                }
              }
            }
          },
          scales: {
            // points sit between the category ticks
            x: { offset: true },
            y: { beginAtZero: true, ticks: { stepSize: 20 } }
          }
        }
      },
      { height: 420 }
    );
  }, 500);
});
