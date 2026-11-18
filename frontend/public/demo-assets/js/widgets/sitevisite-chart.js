'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // White line and fill on the coloured card
    AdmindekChart.create(
      '#sitevisite-chart',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5', '6', '7'],
          datasets: [
            {
              label: 'Visite',
              data: [20, 25, 33, 28, 25, 35, 28],
              borderColor: '#ffffff',
              borderWidth: 5,
              fill: 'start',
              backgroundColor: AdmindekChart.gradient('#ffffff', { from: 0.45, to: 0.1 }),
              pointHoverRadius: 7,
              pointHoverBackgroundColor: '#ffffff',
              pointHoverBorderColor: '#a389d4'
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: { top: 4, left: 0, right: 0, bottom: 0 } },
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
          },
          elements: { point: { hoverRadius: 7 }, line: { borderWidth: 5 } }
        })
      },
      { height: 170 }
    );
  }, 500);
});
