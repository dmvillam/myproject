'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var total_line_2_chart_options = {
      type: 'line',
      data: {
        labels: [1, 2, 3, 4, 5, 6, 7],
        datasets: [
          {
            label: 'series1',
            data: [20, 10, 18, 12, 25, 10, 20],
            borderColor: '#1de9b6',
            borderWidth: 3,
            borderCapStyle: 'round',
            tension: 0
          }
        ]
      },
      options: AdmindekChart.sparkline({
        scales: {
          y: { min: 0, max: 30 }
        },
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
                return item.formattedValue;
              }
            }
          }
        }
      })
    };
    var chart = AdmindekChart.create('#total-line-2-chart', total_line_2_chart_options, { height: 60 });
  }, 500);
});
