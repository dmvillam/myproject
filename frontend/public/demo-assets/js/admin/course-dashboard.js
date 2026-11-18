'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    floatchart();
  }, 500);
  if (!!document.querySelector('.user-scroll')) {
    new SimpleBar(document.querySelector('.user-scroll'));
  }
  if (!!document.querySelector('.feed-scroll')) {
    new SimpleBar(document.querySelector('.feed-scroll'));
  }
  if (document.querySelector('#pc-datepicker-6')) {
    flatpickr('#pc-datepicker-6', { inline: true });
  }
  // Chart.js donut sparklines (replaced peity). Accepts "5/7" (5 of 7) or "3,2,1".
  document.querySelectorAll('.donut').forEach(function (el) {
    var raw = el.textContent.trim();
    var values;
    if (raw.indexOf('/') !== -1) {
      var parts = raw.split('/').map(Number);
      values = [parts[0], Math.max(0, parts[1] - parts[0])];
    } else {
      values = raw.split(',').map(Number);
    }
    if (values.some(isNaN)) return;
    el.setAttribute('aria-label', raw);
    el.textContent = '';
    var colors = ['#ff9900', '#ffd592'];
    AdmindekChart.create(
      el,
      {
        type: 'doughnut',
        data: {
          labels: values.map(function (v, i) {
            return 'Value ' + (i + 1);
          }),
          datasets: [
            {
              data: values,
              borderWidth: 0,
              hoverOffset: 0,
              backgroundColor: function (ctx) {
                if (ctx.dataIndex === 0) return colors[0];
                // "rest" slice follows the theme (light tint in light mode, subtle track in dark)
                if (values.length === 2) return AdmindekChart.color('dark') ? AdmindekChart.alpha('#ff9900', 0.2) : '#fff4dd';
                return colors[(ctx.dataIndex - 1) % colors.length];
              }
            }
          ]
        },
        options: {
          cutout: '65%',
          animation: { duration: 600 },
          layout: { padding: 0 },
          events: [],
          plugins: { legend: { display: false }, tooltip: { enabled: false } }
        }
      },
      { width: 32, height: 32 }
    );
  });
});

function floatchart() {
  (function () {
    // Surface-coloured ring around hover markers (white in light mode, card colour in dark mode)
    var surface = function () {
      return AdmindekChart.color('surface');
    };
    var index = function (n) {
      return Array.from({ length: n }, function (_, i) {
        return String(i + 1);
      });
    };

    // [ revenue-sales-chart ] area
    AdmindekChart.create(
      '#revenue-sales-chart',
      {
        type: 'line',
        data: {
          labels: index(16),
          datasets: [
            {
              label: 'Revenue',
              data: [200, 320, 320, 275, 275, 400, 400, 300, 440, 320, 320, 275, 275, 400, 300, 440],
              borderColor: '#f4c22b',
              backgroundColor: AdmindekChart.gradient('#f4c22b', { from: 0.5, to: 0 }),
              pointBackgroundColor: '#f4c22b',
              pointBorderColor: surface,
              pointHoverRadius: 4,
              fill: true
            },
            {
              label: 'Sales',
              data: [200, 250, 240, 300, 340, 320, 320, 400, 350, 250, 240, 300, 340, 320, 400, 350],
              borderColor: '#4680ff',
              backgroundColor: AdmindekChart.gradient('#4680ff', { from: 0.5, to: 0 }),
              pointBackgroundColor: '#4680ff',
              pointBorderColor: surface,
              pointHoverRadius: 4,
              fill: true
            }
          ]
        },
        options: {
          plugins: { legend: { position: 'top' } },
          scales: {
            x: { grid: { display: false } },
            y: { grid: { display: false } }
          }
        }
      },
      { height: 250 }
    );

    // [ invites-goal-chart ] radialBar (190-degree gauge)
    AdmindekChart.radial('#invites-goal-chart', {
      values: [76],
      colors: ['#04a9f5'],
      labels: ['Average Results'],
      trackColor: 'track',
      height: 140,
      cutout: '82%',
      circumference: 190,
      rotation: -95,
      text: '76%',
      textSize: 20
    });

    // [ course-report-bar-chart ] bar
    AdmindekChart.create(
      '#course-report-bar-chart',
      {
        type: 'bar',
        data: {
          labels: index(12),
          datasets: [
            {
              label: 'Net Profit',
              data: [180, 90, 135, 114, 120, 145, 180, 90, 135, 114, 120, 145],
              backgroundColor: '#04a9f5'
            },
            {
              label: 'Revenue',
              data: [120, 45, 78, 150, 168, 99, 120, 45, 78, 150, 168, 99],
              backgroundColor: '#ffa21d'
            }
          ]
        },
        options: {
          datasets: { bar: { borderRadius: 3, categoryPercentage: 0.6, barPercentage: 0.8 } },
          plugins: {
            legend: {
              position: 'top',
              align: 'end',
              labels: { pointStyle: 'rectRounded', boxWidth: 10, boxHeight: 10 }
            }
          },
          scales: {
            y: { display: false, beginAtZero: true }
          }
        }
      },
      { height: 210 }
    );

    // [ total-revenue-line-1/2-chart ] line sparklines
    function lineSparkline(selector, color, data) {
      AdmindekChart.create(
        selector,
        {
          type: 'line',
          data: {
            labels: data.map(function (v, i) {
              return i + 1;
            }),
            datasets: [{ label: 'series1', data: data, borderColor: color, borderWidth: 3, tension: 0, pointHoverRadius: 4, pointBackgroundColor: color }]
          },
          options: AdmindekChart.sparkline({
            scales: { y: { min: 0, max: 30 } },
            elements: { point: { hoverRadius: 4 }, line: { borderWidth: 3 } },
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
        { height: 60 }
      );
    }
    lineSparkline('#total-revenue-line-1-chart', '#1de9b6', [20, 10, 18, 12, 25, 10, 20]);
    lineSparkline('#total-revenue-line-2-chart', '#f44236', [20, 10, 25, 18, 18, 10, 12]);

    // [ student-states-chart ] donut
    AdmindekChart.create(
      '#student-states-chart',
      {
        type: 'doughnut',
        data: {
          labels: ['Total Signups', 'Active Student'],
          datasets: [
            {
              data: [76.7, 30],
              backgroundColor: ['#04a9f5', AdmindekChart.alpha('#04a9f5', 0.5)]
            }
          ]
        },
        options: {
          cutout: '65%',
          plugins: { legend: { position: 'bottom' } }
        }
      },
      { height: 250 }
    );

    // [ activity-line-chart ] line
    AdmindekChart.create(
      '#activity-line-chart',
      {
        type: 'line',
        data: {
          labels: index(7),
          datasets: [
            {
              label: 'Free Course',
              data: [20, 90, 65, 85, 20, 80, 30],
              borderColor: '#1de9b6',
              backgroundColor: '#1de9b6',
              borderWidth: 3,
              pointBackgroundColor: '#1de9b6',
              pointBorderColor: surface,
              pointHoverRadius: 4
            },
            {
              label: 'Subscription',
              data: [70, 30, 40, 15, 60, 40, 95],
              borderColor: '#4680ff',
              backgroundColor: '#4680ff',
              borderWidth: 3,
              pointBackgroundColor: '#4680ff',
              pointBorderColor: surface,
              pointHoverRadius: 4
            }
          ]
        },
        options: {
          plugins: { legend: { position: 'top' } },
          scales: {
            y: { beginAtZero: true, ticks: { maxTicksLimit: 6 }, border: { dash: [4, 4] } }
          }
        }
      },
      { height: 300 }
    );

    // [ visitors-bar-chart ] bar
    AdmindekChart.create(
      '#visitors-bar-chart',
      {
        type: 'bar',
        data: {
          labels: ['2025', '2025', '2022', '2023', '2024', '2025'],
          datasets: [
            {
              label: 'series-1',
              data: [20, 15, 22, 25, 32, 50],
              backgroundColor: '#04a9f5',
              borderRadius: 2,
              categoryPercentage: 1,
              barPercentage: 0.5
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { maxTicksLimit: 4 }, border: { dash: [4, 4] } }
          }
        }
      },
      { height: 220 }
    );

    // [ earning-courses-line-chart ] line
    AdmindekChart.create(
      '#earning-courses-line-chart',
      {
        type: 'line',
        data: {
          labels: index(6),
          datasets: [
            {
              label: 'Last Month',
              data: [200, 320, 275, 400, 300, 440],
              borderColor: '#f4c22b',
              backgroundColor: '#f4c22b',
              borderWidth: 3,
              tension: 0,
              pointBackgroundColor: '#f4c22b',
              pointBorderColor: surface,
              pointHoverRadius: 4
            }
          ]
        },
        options: {
          plugins: { legend: { display: false } },
          scales: {
            y: { border: { dash: [4, 4] } }
          }
        }
      },
      { height: 230 }
    );
  })();
}
