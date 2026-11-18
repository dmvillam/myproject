'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var cashflow_bar_chart_options = {
      type: 'bar',
      data: {
        labels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        datasets: [
          {
            label: 'Income',
            data: [180, 90, 135, 114, 120, 145, 180, 90, 135, 114, 120, 145],
            backgroundColor: '#04a9f5'
          },
          {
            label: 'Expends',
            data: [120, 45, 78, 150, 168, 99, 120, 45, 78, 150, 168, 99],
            backgroundColor: AdmindekChart.alpha('#04a9f5', 0.4)
          }
        ]
      },
      options: {
        datasets: {
          bar: { categoryPercentage: 0.7, barPercentage: 0.65, borderRadius: 2 }
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { pointStyle: 'rectRounded', boxWidth: 10, boxHeight: 10, padding: 15 }
          }
        },
        scales: {
          x: { ticks: { maxRotation: 0 } },
          y: { beginAtZero: true, ticks: { display: false } }
        }
      }
    };
    var chart = AdmindekChart.create('#cashflow-bar-chart', cashflow_bar_chart_options, { height: 210 });
  }, 500);
});
