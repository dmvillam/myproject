'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    floatchart();
  }, 500);
});

function floatchart() {
  const dataTable1 = new simpleDatatables.DataTable('#pc-dt-simple-1', { sortable: false });
  const dataTable2 = new simpleDatatables.DataTable('#pc-dt-simple-2', { sortable: false });
  const dataTable3 = new simpleDatatables.DataTable('#pc-dt-simple-3', { sortable: false });
  const dataTable4 = new simpleDatatables.DataTable('#pc-dt-simple-4', { sortable: false });
  (function () {
    // Area sparklines in the three summary cards
    function invoiceSparkline(selector, color, data) {
      AdmindekChart.create(
        selector,
        {
          type: 'line',
          data: {
            labels: data.map(function (v, i) {
              return i + 1;
            }),
            datasets: [
              {
                label: 'Ticket',
                data: data,
                borderColor: color,
                borderWidth: 2,
                backgroundColor: AdmindekChart.gradient(color, { from: 0.5, to: 0 }),
                pointBackgroundColor: color,
                fill: true
              }
            ]
          },
          options: AdmindekChart.sparkline({
            elements: { point: { hoverRadius: 4 } },
            plugins: {
              tooltip: {
                enabled: true,
                displayColors: false,
                callbacks: {
                  title: function () {
                    return '';
                  },
                  label: function (item) {
                    return 'Ticket: ' + item.raw;
                  }
                }
              }
            }
          })
        },
        { height: 55 }
      );
    }

    invoiceSparkline('#total-invoice-1-chart', '#1de9b6', [0, 20, 10, 45, 30, 55, 20, 30]);
    invoiceSparkline('#total-invoice-2-chart', '#f4c22b', [30, 20, 55, 30, 45, 10, 20, 0]);
    invoiceSparkline('#total-invoice-3-chart', '#f44236', [0, 20, 10, 45, 30, 55, 20, 30]);
  })();
}
