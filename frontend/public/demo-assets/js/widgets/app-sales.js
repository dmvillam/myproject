'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // [ app-sale ] start
    // Straight 3px line sparkline; a white-filled marker appears on hover
    function appSale(target, color, data) {
      return AdmindekChart.create(
        target,
        {
          type: 'line',
          data: {
            labels: data.map(function (v, i) {
              return i + 1;
            }),
            datasets: [
              {
                label: 'Car',
                data: data,
                borderColor: color,
                borderWidth: 3,
                tension: 0,
                pointRadius: 0,
                pointHoverRadius: 4,
                pointBackgroundColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointBorderColor: color,
                pointHoverBorderColor: color,
                pointHoverBorderWidth: 2
              }
            ]
          },
          options: AdmindekChart.sparkline({
            layout: { padding: 4 },
            elements: { point: { hoverRadius: 4 } },
            plugins: {
              tooltip: {
                enabled: true,
                displayColors: false,
                padding: 6,
                caretSize: 0,
                callbacks: {
                  title: function () {
                    return '';
                  }
                }
              }
            }
          })
        },
        { height: 40 }
      );
    }

    appSale('#app-sale', '#04a9f5', [85, 65, 140, 110, 180]);
    appSale('#app-sale1', '#f44236', [180, 110, 140, 65, 85]);
    appSale('#app-sale2', '#a389d4', [85, 65, 140, 110, 180]);
    appSale('#app-sale3', '#1de9b6', [180, 110, 140, 65, 85]);
    // [ app-sale ] end
  }, 500);
});
