'use strict';
(function () {
  // Area sparkline shared by the three support cards
  function supportSparkline(selector, color) {
    AdmindekChart.create(
      selector,
      {
        type: 'line',
        data: {
          labels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          datasets: [
            {
              label: 'series1',
              data: [0, 20, 10, 45, 30, 55, 20, 30, 0],
              borderColor: color,
              borderWidth: 2,
              backgroundColor: AdmindekChart.gradient(color, { from: 0.55, to: 0.05 }),
              pointBackgroundColor: color,
              fill: true
            }
          ]
        },
        options: AdmindekChart.sparkline({
          layout: { padding: { top: 4, bottom: 0, left: 0, right: 0 } },
          scales: { y: { min: 0, max: 95 } },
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
                  return String(item.raw);
                }
              }
            }
          }
        })
      },
      { height: 100 }
    );
  }

  // [ support-chart ] start
  supportSparkline('#support-chart', '#3ebfea');
  // [ support-chart ] end
  // [ support-chart1 ] start
  supportSparkline('#support-chart1', '#04a9f5');
  // [ support-chart1 ] end
  // [ support-chart2 ] start
  supportSparkline('#support-chart2', '#1de9b6');
  // [ support-chart2 ] end
})();

// [ satisfaction-chart ] start
(function () {
  // Monochrome shades of #04a9f5 (darkest first), like the original theme
  function tint(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    var mix = function (c) {
      return Math.round(c + (255 - c) * amount);
    };
    return 'rgb(' + mix((n >> 16) & 255) + ', ' + mix((n >> 8) & 255) + ', ' + mix(n & 255) + ')';
  }
  var base = '#04a9f5';
  var legendPosition = function () {
    return window.innerWidth < 768 ? 'bottom' : 'right';
  };
  AdmindekChart.create(
    '#satisfaction-chart',
    {
      type: 'pie',
      data: {
        labels: ['Very Poor', 'Satisfied', 'Very Satisfied', 'Poor'],
        datasets: [
          {
            data: [66, 50, 40, 30],
            backgroundColor: [tint(base, 0), tint(base, 0.16), tint(base, 0.33), tint(base, 0.49)]
          }
        ]
      },
      options: {
        plugins: {
          legend: { position: legendPosition() },
          valueLabels: { display: true }
        },
        onResize: function (chart) {
          var pos = legendPosition();
          if (chart.options.plugins.legend.position !== pos) {
            chart.options.plugins.legend.position = pos;
            chart.update('none');
          }
        }
      }
    },
    { height: window.innerWidth < 768 ? 320 : 260 }
  );
})();
// [ satisfaction-chart ] end

// [ latest-scroll ] start
new SimpleBar(document.querySelector('.latest-scroll'));
// [ latest-scroll ] end
