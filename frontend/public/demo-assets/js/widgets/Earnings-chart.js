'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#Earnings-chart',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
          datasets: [
            {
              label: 'series1',
              data: [30, 55, 80, 60, 70, 70, 110, 90, 130],
              borderColor: '#1dc4e9',
              borderWidth: 3,
              fill: true,
              // cyan -> purple vertical fill, fully opaque
              backgroundColor: AdmindekChart.gradient(['#1dc4e9', '#A389D4', '#A389D4']),
              pointHoverRadius: 5,
              pointHoverBackgroundColor: '#1dc4e9',
              pointHoverBorderColor: '#fff'
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: { top: 3, right: 0, bottom: 0, left: 0 } },
          plugins: {
            tooltip: {
              enabled: true,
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
          }
        })
      },
      { height: 230 }
    );
  }, 500);
});
