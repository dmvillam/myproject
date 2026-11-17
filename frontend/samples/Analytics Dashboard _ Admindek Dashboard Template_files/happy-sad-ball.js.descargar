'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    function ball(selector, value, label, color) {
      AdmindekChart.create(
        selector,
        {
          type: 'doughnut',
          data: {
            labels: [label, 'All'],
            datasets: [
              {
                data: [value, 100 - value],
                backgroundColor: function (ctx) {
                  return ctx.dataIndex === 0 ? color : AdmindekChart.color('track');
                }
              }
            ]
          },
          options: {
            cutout: '70%',
            plugins: { legend: { display: false } }
          }
        },
        { height: 110 }
      );
    }
    ball('#sadball', 26, 'NEGATIVE', '#f44236');
    ball('#happyball', 74, 'POSITIVE', '#1de9b6');
  }, 500);
});
