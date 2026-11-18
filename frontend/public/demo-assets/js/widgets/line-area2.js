'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var colors = ['#1de9b6', '#10adf5'];
    AdmindekChart.create(
      '#line-area2',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [
            {
              label: 'Market Days',
              data: [5, 30, 25, 55, 45, 65, 60, 105, 80, 110, 120, 150]
            },
            {
              label: 'Market Days ALL',
              data: [80, 95, 87, 155, 140, 147, 130, 180, 160, 175, 165, 200]
            }
          ].map(function (ds, i) {
            ds.borderColor = colors[i];
            ds.backgroundColor = colors[i];
            ds.pointBackgroundColor = colors[i];
            ds.pointBorderColor = colors[i];
            ds.borderWidth = 2;
            ds.tension = 0;
            ds.pointRadius = 4;
            ds.pointHoverRadius = 6;
            return ds;
          })
        },
        options: {
          scales: { y: { beginAtZero: true, ticks: { maxTicksLimit: 6 } } }
        }
      },
      { height: 320 }
    );
  }, 500);
});
