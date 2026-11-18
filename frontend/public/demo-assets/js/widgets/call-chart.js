'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#call-chart',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5', '6', '7'],
          datasets: [
            {
              label: 'series1',
              data: [20, 25, 33, 28, 25, 35, 28],
              borderWidth: 0,
              borderColor: '#1de9b6',
              fill: true,
              // green -> cyan vertical fill, fully opaque
              backgroundColor: AdmindekChart.gradient(['#1de9b6', '#1dc4e9']),
              pointHoverRadius: 6,
              pointHoverBackgroundColor: '#1de9b6',
              pointHoverBorderColor: '#fff',
              pointHoverBorderWidth: 2
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: 0 },
          plugins: {
            tooltip: {
              enabled: true,
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Visite : ' + item.formattedValue;
                }
              }
            }
          }
        })
      },
      { height: 320 }
    );
  }, 500);
});
