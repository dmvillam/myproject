'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#Widget-line-chart1',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [
            {
              label: 'Statistics',
              data: [10, 60, 45, 72, 45, 86],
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
            y: { display: false }
          }
        }
      },
      { height: 250 }
    );
  }, 500);
});
