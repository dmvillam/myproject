'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var options = {
      type: 'bar',
      data: {
        labels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
        datasets: [
          {
            label: 'Sales',
            data: [10, 20, 10, 27, 10, 20, 15, 24, 16, 20, 10, 18, 20, 10, 5],
            backgroundColor: '#1de9b6',
            borderRadius: 0,
            categoryPercentage: 1,
            barPercentage: 0.6
          }
        ]
      },
      options: AdmindekChart.sparkline({
        plugins: {
          tooltip: {
            enabled: true,
            displayColors: false,
            padding: 6,
            caretSize: 0,
            callbacks: {
              title: function () {
                return '';
              },
              label: function (item) {
                return 'Sales : ' + item.formattedValue;
              }
            }
          }
        }
      })
    };
    var chart = AdmindekChart.create('#sale-view-second', options, { width: 100, height: 80 });
  }, 500);
});
