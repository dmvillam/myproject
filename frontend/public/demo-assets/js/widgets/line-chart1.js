'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var colors = ['#1de9b6', '#10adf5', '#fdda08'];
    AdmindekChart.create(
      '#line-chart1',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [
            {
              label: 'Market Days',
              data: [65, 105, 145, 105, 145, 185]
            },
            {
              label: 'Market Days2',
              data: [125, 80, 30, 70, 110, 150]
            },
            {
              label: 'Market Days ALL',
              data: [175, 190, 160, 190, 140, 100]
            }
          ].map(function (ds, i) {
            ds.borderColor = colors[i];
            ds.backgroundColor = colors[i];
            ds.pointBackgroundColor = colors[i];
            ds.pointBorderColor = colors[i];
            ds.borderWidth = 2;
            ds.pointRadius = 4;
            ds.pointHoverRadius = 6;
            return ds;
          })
        },
        options: {
          scales: { y: { beginAtZero: true, ticks: { maxTicksLimit: 6 } } }
        }
      },
      { height: 350 }
    );
  }, 500);
});
