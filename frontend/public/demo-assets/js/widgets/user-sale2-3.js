'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // Smooth 3px line sparkline (height 50) with a value-only tooltip
    function userSale(data, color) {
      return {
        type: 'line',
        data: {
          labels: data.map(function (v, i) {
            return i + 1;
          }),
          datasets: [
            {
              label: 'series1',
              data: data,
              borderColor: color,
              borderWidth: 3,
              tension: 0.4
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: 3 },
          plugins: {
            tooltip: {
              enabled: true,
              displayColors: false,
              padding: 6,
              caretSize: 0,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return item.formattedValue;
                }
              }
            }
          }
        })
      };
    }

    var options2 = userSale([45, 66, 41, 89, 25, 44, 9, 54], '#8C9CD4');
    var chart = AdmindekChart.create('#user-sale2', options2, { height: 50 });

    var options3 = userSale([54, 9, 44, 25, 89, 41, 66, 45], '#8C9CD4');
    var chart = AdmindekChart.create('#user-sale3', options3, { height: 50 });
  }, 500);
});
