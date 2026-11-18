'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var fill = AdmindekChart.gradient(['#1de9b6', '#1dc4e9'], { direction: 'horizontal' });
    AdmindekChart.create(
      '#webchart',
      {
        type: 'radar',
        // tick values stay readable on top of the filled series (the web stays underneath)
        plugins: [
          {
            id: 'radarTicksOnTop',
            afterDatasetsDraw: function (chart) {
              if (chart.scales.r) chart.scales.r.drawLabels();
            }
          }
        ],
        data: {
          labels: ['Sales', 'Visits', 'Views', 'Clicks'],
          datasets: [
            {
              label: 'Series 1',
              data: [15, 13, 11.1, 15],
              backgroundColor: fill,
              borderColor: fill,
              borderWidth: 2,
              fill: true,
              tension: 0,
              pointRadius: 0,
              pointHoverRadius: 4,
              pointBackgroundColor: '#1de9b6'
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            r: {
              beginAtZero: true,
              ticks: {
                stepSize: 5,
                font: { size: 10 },
                // tick values sit on the fill: use the heading colour for contrast
                color: function () {
                  return AdmindekChart.color('heading');
                }
              },
              pointLabels: { font: { size: 11 } }
            }
          }
        }
      },
      { height: 270 }
    );
  }, 500);
});
