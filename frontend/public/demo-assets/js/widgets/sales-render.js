'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var from = ['#a389d4', '#1de9b6'];
    var to = ['#899ed4', '#1dc4e9'];
    AdmindekChart.create(
      '#sales-render',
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
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [
            {
              label: 'Series 1',
              data: [100, 60, 100, 100, 100, 80]
            },
            {
              label: 'Series 2',
              data: [80, 90, 80, 110, 40, 115]
            }
          ].map(function (ds, i) {
            var fill = AdmindekChart.gradient([from[i], to[i]], { direction: 'horizontal' });
            ds.backgroundColor = fill;
            ds.borderColor = fill;
            ds.borderWidth = 2;
            ds.fill = true;
            ds.tension = 0;
            ds.pointRadius = 0;
            ds.pointHoverRadius = 4;
            ds.pointBackgroundColor = from[i];
            ds.order = 1 - i; // 'Series 2' on top
            return ds;
          })
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            r: {
              beginAtZero: true,
              ticks: {
                stepSize: 20,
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
      { height: 230 }
    );
  }, 500);
});
