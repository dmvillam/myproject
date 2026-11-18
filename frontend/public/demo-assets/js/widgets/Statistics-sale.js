'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    // Some dashboards give the container a taller inline height; keep whichever is larger
    var box = document.querySelector('#Statistics-sale');
    var height = Math.max(245, (box && parseFloat(box.style.height)) || 0);
    AdmindekChart.create(
      '#Statistics-sale',
      {
        type: 'line',
        data: {
          labels: ['2023', '2024', '2025'],
          datasets: [
            {
              label: 'Statistics',
              data: [45, 30, 55],
              borderColor: '#fff',
              borderWidth: 4,
              tension: 0,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: '#04a9f5',
              pointBorderColor: '#fff',
              pointBorderWidth: 2
            }
          ]
        },
        options: {
          layout: { padding: { left: 10, right: 10, top: 10 } },
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                title: function () {
                  return '';
                },
                label: function (item) {
                  return 'Statistics : ' + item.formattedValue;
                }
              }
            }
          },
          scales: {
            // white labels on the bg-primary card
            x: { ticks: { color: '#fff' } },
            y: { display: false }
          }
        }
      },
      { height: height }
    );
  }, 500);
});
