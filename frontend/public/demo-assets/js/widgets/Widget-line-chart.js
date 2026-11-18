'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#Widget-line-chart',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [
            {
              label: 'Statistics',
              data: [10, 60, 45, 72, 45, 86],
              borderColor: '#fff',
              borderWidth: 4,
              tension: 0,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: 'rgba(255, 255, 255, 0.9)',
              pointBorderColor: '#fff'
            }
          ]
        },
        options: {
          layout: { padding: { left: 10, right: 10, top: 10 } },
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
            // white labels on the bg-primary card
            x: { ticks: { color: '#fff' } },
            y: { display: false }
          }
        }
      },
      { height: 210 }
    );
  }, 500);
});
