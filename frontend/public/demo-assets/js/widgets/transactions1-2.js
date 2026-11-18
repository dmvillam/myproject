'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // Tiny bar sparkline. The container keeps its inline size from the HTML; the bars use the
    // top 45px of it like before (the rest is bottom padding).
    function transactionsChart(selector, color, data) {
      var el = document.querySelector(selector);
      if (!el) return null;
      return AdmindekChart.create(el, {
        type: 'bar',
        data: {
          labels: data.map(function (v, i) {
            return String(i + 1);
          }),
          datasets: [
            {
              label: 'Amount Spent',
              data: data,
              backgroundColor: color,
              borderRadius: 0,
              categoryPercentage: 1,
              barPercentage: 0.4
            }
          ]
        },
        options: AdmindekChart.sparkline({
          maintainAspectRatio: false,
          layout: { padding: { top: 0, left: 0, right: 0, bottom: Math.max(0, el.clientHeight - 45) } },
          scales: { y: { beginAtZero: true } },
          plugins: {
            tooltip: {
              enabled: true,
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Amount Spent : ' + item.formattedValue;
                }
              }
            }
          }
        })
      });
    }
    transactionsChart('#transactions1', '#a389d4', [48, 30, 25, 30, 20, 40, 30]);
    transactionsChart('#transactions2', '#1dc4e9', [44, 26, 22, 35, 28, 35, 28]);
  }, 500);
});
