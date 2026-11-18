'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    floatchart();
  }, 500);
});

function floatchart() {
  (function () {
    // Surface-coloured ring around hover markers (white in light mode, card colour in dark mode)
    var surface = function () {
      return AdmindekChart.color('surface');
    };
    var index = function (n) {
      return Array.from({ length: n }, function (_, i) {
        return String(i + 1);
      });
    };

    // [ revenue-analytics-chart ] area
    AdmindekChart.create(
      '#revenue-analytics-chart',
      {
        type: 'line',
        data: {
          labels: index(16),
          datasets: [
            {
              label: 'Revenue',
              data: [200, 320, 320, 275, 275, 400, 400, 300, 440, 320, 320, 275, 275, 400, 300, 440],
              borderColor: '#f4c22b',
              borderWidth: 1,
              backgroundColor: AdmindekChart.gradient('#f4c22b', { from: 0.5, to: 0 }),
              pointBackgroundColor: '#f4c22b',
              pointBorderColor: surface,
              pointHoverRadius: 4,
              fill: true
            },
            {
              label: 'Sales',
              data: [200, 250, 240, 300, 340, 320, 320, 400, 350, 250, 240, 300, 340, 320, 400, 350],
              borderColor: '#04a9f5',
              borderWidth: 1,
              backgroundColor: AdmindekChart.gradient('#04a9f5', { from: 0.5, to: 0 }),
              pointBackgroundColor: '#04a9f5',
              pointBorderColor: surface,
              pointHoverRadius: 4,
              fill: true
            }
          ]
        },
        options: {
          plugins: { legend: { position: 'top' } },
          scales: {
            x: { grid: { display: false } },
            y: { grid: { display: false } }
          }
        }
      },
      { height: 300 }
    );

    // [ membership-state-chart ] radialBar (190-degree gauge)
    AdmindekChart.radial('#membership-state-chart', {
      values: [76],
      colors: ['#04a9f5'],
      labels: ['Average Results'],
      trackColor: AdmindekChart.alpha('#04a9f5', 0.15),
      height: 80,
      cutout: '74%',
      circumference: 190,
      rotation: -95,
      text: '76%',
      textSize: 20
    });

    // [ activity-line-chart ] line
    AdmindekChart.create(
      '#activity-line-chart',
      {
        type: 'line',
        data: {
          labels: index(7),
          datasets: [
            {
              label: 'Active',
              data: [20, 90, 65, 85, 20, 80, 30],
              borderColor: '#1de9b6',
              backgroundColor: '#1de9b6',
              borderWidth: 3,
              pointBackgroundColor: '#1de9b6',
              pointBorderColor: surface,
              pointHoverRadius: 4
            },
            {
              label: 'Inactive',
              data: [70, 30, 40, 15, 60, 40, 95],
              borderColor: AdmindekChart.alpha('#1de9b6', 0.3),
              backgroundColor: AdmindekChart.alpha('#1de9b6', 0.3),
              borderWidth: 3,
              pointBackgroundColor: AdmindekChart.alpha('#1de9b6', 0.5),
              pointBorderColor: surface,
              pointHoverRadius: 4
            }
          ]
        },
        options: {
          plugins: { legend: { position: 'top' } },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, grid: { display: false }, ticks: { maxTicksLimit: 2 } }
          }
        }
      },
      { height: 150 }
    );
  })();
}
