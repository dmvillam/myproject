'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    floatchart();
  }, 500);
});

function floatchart() {
  (function () {
    // [ invoice-chart ] column + line
    AdmindekChart.create(
      '#invoice-chart',
      {
        type: 'bar',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [
            {
              type: 'bar',
              label: 'TEAM A',
              data: [23, 11, 22, 27, 13, 22, 37, 21, 44, 22, 30, 25],
              backgroundColor: AdmindekChart.gradient('#f4c22b', { from: 0, to: 0.3 }),
              borderRadius: 0,
              categoryPercentage: 1,
              barPercentage: 0.5,
              order: 1
            },
            {
              type: 'line',
              label: 'TEAM B',
              data: [30, 25, 36, 30, 45, 35, 64, 52, 59, 36, 39, 35],
              borderColor: '#f4c22b',
              backgroundColor: '#f4c22b',
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 5,
              pointBackgroundColor: function () {
                return AdmindekChart.color('surface');
              },
              pointBorderColor: '#f4c22b',
              pointBorderWidth: 2,
              order: 0
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { maxTicksLimit: 3 } }
          }
        }
      },
      { height: 300 }
    );

    // [ total-income-graph ] donut
    AdmindekChart.create(
      '#total-income-graph',
      {
        type: 'doughnut',
        data: {
          labels: ['Pending', 'Paid', 'Overdue', 'Draft'],
          datasets: [
            {
              data: [27, 23, 20, 17],
              backgroundColor: ['#f4c22b', '#1de9b6', '#f44236', AdmindekChart.alpha('#04a9f5', 0.3)]
            }
          ]
        },
        options: {
          cutout: '65%',
          plugins: {
            legend: { display: false },
            // Hovered slice name + value in the centre (desktop only, like the original)
            centerText: {
              text: function (chart) {
                var active = chart.getActiveElements()[0];
                return active && window.innerWidth >= 575 ? String(chart.data.datasets[0].data[active.index]) : '';
              },
              sub: function (chart) {
                var active = chart.getActiveElements()[0];
                return active && window.innerWidth >= 575 ? chart.data.labels[active.index] : '';
              }
            }
          }
        }
      },
      { height: window.innerWidth < 575 ? 250 : 280 }
    );
  })();
}
