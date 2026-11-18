'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // The original config set `color` (not `colors`), so the chart rendered in the
    // library's default blue; keep that look.
    var blue = '#008ffb';
    AdmindekChart.create(
      '#processed-bar',
      {
        type: 'line',
        data: {
          labels: ['1', '2', '3', '4', '5'],
          datasets: [
            {
              label: 'Sale',
              data: [10, 45, 35, 55, 40],
              tension: 0,
              borderWidth: 0,
              borderColor: 'transparent',
              fill: 'start',
              backgroundColor: AdmindekChart.gradient(blue, { from: 0.12, to: 0.55 }),
              pointHoverRadius: 7,
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: '#04a9f5'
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
                  return 'Sale : ' + item.formattedValue;
                }
              }
            }
          },
          elements: { point: { hoverRadius: 7 } }
        })
      },
      { height: 200 }
    );
  }, 500);
});
