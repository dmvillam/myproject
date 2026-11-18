'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var colors = ['#a389d4', '#1ddcc8'];
    // hollow markers: the fill follows the card surface (white in light mode)
    var hollow = function () {
      return AdmindekChart.color('surface');
    };
    AdmindekChart.create(
      '#line-chart2',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [
            {
              label: 'Car',
              data: [160, 140, 150, 95, 130, 55, 75, 65, 140, 120, 110, 180]
            },
            {
              label: 'Bike',
              data: [85, 95, 90, 125, 105, 120, 110, 140, 100, 95, 130, 80]
            }
          ].map(function (ds, i) {
            ds.borderColor = colors[i];
            ds.backgroundColor = colors[i];
            ds.pointBackgroundColor = hollow;
            ds.pointHoverBackgroundColor = hollow;
            ds.pointBorderColor = colors[i];
            ds.borderWidth = 2;
            ds.pointRadius = 4;
            ds.pointHoverRadius = 6;
            return ds;
          })
        },
        options: {
          plugins: {
            legend: {
              labels: {
                // filled legend dots (the points themselves are hollow)
                generateLabels: function (chart) {
                  return Chart.defaults.plugins.legend.labels.generateLabels(chart).map(function (item) {
                    item.fillStyle = colors[item.datasetIndex];
                    return item;
                  });
                }
              }
            }
          },
          scales: { y: { ticks: { maxTicksLimit: 5 } } }
        }
      },
      { height: 250 }
    );
  }, 500);
});
