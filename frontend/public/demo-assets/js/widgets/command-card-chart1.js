'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.create(
      '#command-card-chart1',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5', '6'],
          datasets: [
            {
              label: 'Comments',
              data: [30, 55, 80, 60, 100, 70],
              borderColor: '#04a9f5',
              backgroundColor: '#04a9f5',
              borderWidth: 3,
              fill: 'start',
              pointHoverRadius: 7,
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: '#04a9f5'
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: 0 },
          scales: { y: { beginAtZero: true } },
          plugins: {
            tooltip: {
              enabled: true,
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Comments : ' + item.formattedValue;
                }
              }
            }
          },
          elements: { point: { hoverRadius: 7 } }
        })
      },
      { height: 190 }
    );
  }, 500);
});
