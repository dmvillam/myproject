'use strict';
(function () {
  // Compact one-line tooltip for the 40px KPI sparklines ("Employees: 248")
  function sparkTooltip(title) {
    return {
      enabled: true,
      displayColors: false,
      padding: 6,
      caretSize: 0,
      callbacks: {
        title: function () {
          return '';
        },
        label: function (item) {
          return title + ' ' + item.formattedValue;
        }
      }
    };
  }

  // Area / line / bar sparkline inside a KPI card
  function sparkline(target, type, color, data, title) {
    var dataset = { data: data, borderColor: color };
    if (type === 'bar') {
      dataset.backgroundColor = color;
      dataset.borderRadius = 2;
      dataset.categoryPercentage = 1;
      dataset.barPercentage = 0.5;
    } else {
      dataset.tension = 0.4;
      dataset.fill = type === 'area';
      dataset.backgroundColor = type === 'area' ? AdmindekChart.gradient(color, { from: 0.5, to: 0.1 }) : 'transparent';
    }
    return AdmindekChart.create(
      target,
      {
        type: type === 'bar' ? 'bar' : 'line',
        data: { labels: data.map(function (v, i) { return i + 1; }), datasets: [dataset] },
        options: AdmindekChart.sparkline({ plugins: { tooltip: sparkTooltip(title) } })
      },
      { height: 40 }
    );
  }

  // ============================================================
  // Total Employees Sparkline
  // ============================================================
  var employeesEl = document.querySelector('#hr-employees-chart');
  if (employeesEl) {
    sparkline(employeesEl, 'area', '#4680ff', [210, 215, 218, 222, 225, 228, 230, 234, 237, 240, 244, 248], 'Employees:');
  }

  // ============================================================
  // Open Positions Sparkline
  // ============================================================
  var positionsEl = document.querySelector('#hr-positions-chart');
  if (positionsEl) {
    sparkline(positionsEl, 'bar', '#00bcd4', [8, 12, 10, 14, 11, 18, 15, 13, 17, 14, 12, 16], 'Positions:');
  }

  // ============================================================
  // Attendance Rate Sparkline
  // ============================================================
  var attendanceEl = document.querySelector('#hr-attendance-chart');
  if (attendanceEl) {
    sparkline(
      attendanceEl,
      'line',
      '#4caf50',
      [91.5, 92.0, 91.8, 92.5, 93.0, 92.8, 93.2, 93.5, 93.8, 94.0, 93.9, 94.2],
      'Attendance %:'
    );
  }

  // ============================================================
  // Avg Tenure Sparkline
  // ============================================================
  var tenureEl = document.querySelector('#hr-tenure-chart');
  if (tenureEl) {
    sparkline(tenureEl, 'area', '#ff9800', [2.6, 2.7, 2.7, 2.8, 2.8, 2.9, 2.9, 3.0, 3.0, 3.1, 3.1, 3.2], 'Years:');
  }

  // ============================================================
  // Headcount Trend Area Chart
  // ============================================================
  var headcountEl = document.querySelector('#hr-headcount-trend');
  if (headcountEl) {
    AdmindekChart.create(
      headcountEl,
      {
        type: 'line',
        data: {
          labels: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
          datasets: [
            {
              label: 'Employees',
              data: [210, 215, 218, 222, 225, 228, 230, 234, 237, 240, 244, 248],
              borderColor: '#4680ff',
              pointBackgroundColor: '#4680ff',
              backgroundColor: AdmindekChart.gradient('#4680ff', { from: 0.25, to: 0.02 }),
              fill: true,
              tension: 0.4
            }
          ]
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return item.dataset.label + ': ' + item.raw + ' employees';
                }
              }
            }
          },
          scales: {
            y: {
              min: 200,
              ticks: {
                maxTicksLimit: 6,
                callback: function (val) {
                  return val.toFixed(0);
                }
              }
            }
          }
        }
      },
      { height: 300 }
    );
  }

  // ============================================================
  // Department Breakdown Donut Chart
  // ============================================================
  var deptEl = document.querySelector('#hr-department-breakdown');
  if (deptEl) {
    AdmindekChart.create(
      deptEl,
      {
        type: 'doughnut',
        data: {
          labels: ['Engineering', 'Marketing', 'Sales', 'Design', 'Operations', 'HR'],
          datasets: [
            {
              data: [35, 18, 22, 10, 8, 7],
              backgroundColor: ['#4680ff', '#7c4dff', '#4caf50', '#ff9800', '#00bcd4', '#f44336']
            }
          ]
        },
        options: {
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom' },
            valueLabels: { display: true },
            centerText: { text: '248', sub: 'Total' }
          }
        }
      },
      { height: 300 }
    );
  }

  // ============================================================
  // Gender Distribution RadialBar Chart
  // ============================================================
  var genderEl = document.querySelector('#hr-gender-distribution');
  if (genderEl) {
    AdmindekChart.radial(genderEl, {
      values: [54, 42, 4],
      colors: ['#4680ff', '#ff9800', '#7c4dff'],
      labels: ['Male', 'Female', 'Non-binary'],
      height: 280,
      cutout: '62%',
      text: '248',
      sub: 'Total'
    });
  }

  // ============================================================
  // Attendance This Week Stacked Column Chart
  // ============================================================
  var weekEl = document.querySelector('#hr-attendance-week');
  if (weekEl) {
    AdmindekChart.create(
      weekEl,
      {
        type: 'bar',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
          datasets: [
            { label: 'Present', data: [215, 220, 210, 225, 218], backgroundColor: '#4caf50', borderRadius: 0 },
            { label: 'Remote', data: [18, 15, 20, 12, 16], backgroundColor: '#4680ff', borderRadius: 0 },
            { label: 'Absent', data: [15, 13, 18, 11, 14], backgroundColor: '#f44336', borderRadius: 3 }
          ]
        },
        options: {
          datasets: { bar: { categoryPercentage: 1, barPercentage: 0.5 } },
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return item.dataset.label + ': ' + item.raw + ' employees';
                }
              }
            }
          },
          scales: {
            x: { stacked: true },
            y: {
              stacked: true,
              ticks: {
                callback: function (val) {
                  return val.toFixed(0);
                }
              }
            }
          }
        }
      },
      { height: 280 }
    );
  }
})();
