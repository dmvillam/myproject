'use strict';
(function () {
  // Compact one-line tooltip for the 40px KPI sparklines ("MRR ($K): 48")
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
  // MRR Sparkline
  // ============================================================
  var mrrEl = document.querySelector('#saas-mrr-chart');
  if (mrrEl) {
    sparkline(mrrEl, 'area', '#4680ff', [35, 38, 40, 42, 41, 44, 43, 46, 45, 47, 48, 48], 'MRR ($K):');
  }

  // ============================================================
  // ARR Sparkline
  // ============================================================
  var arrEl = document.querySelector('#saas-arr-chart');
  if (arrEl) {
    sparkline(arrEl, 'area', '#00bcd4', [420, 435, 450, 468, 480, 495, 510, 525, 540, 555, 565, 579], 'ARR ($K):');
  }

  // ============================================================
  // Churn Rate Sparkline
  // ============================================================
  var churnEl = document.querySelector('#saas-churn-chart');
  if (churnEl) {
    sparkline(churnEl, 'line', '#4caf50', [3.8, 3.5, 3.2, 3.0, 2.9, 2.8, 2.7, 2.6, 2.5, 2.5, 2.4, 2.4], 'Churn %:');
  }

  // ============================================================
  // LTV Sparkline
  // ============================================================
  var ltvEl = document.querySelector('#saas-ltv-chart');
  if (ltvEl) {
    sparkline(ltvEl, 'bar', '#ff9800', [980, 1010, 1040, 1065, 1090, 1100, 1120, 1145, 1170, 1195, 1215, 1240], 'LTV:');
  }

  // ============================================================
  // Revenue Growth Area Chart
  // ============================================================
  var revenueEl = document.querySelector('#saas-revenue-growth');
  if (revenueEl) {
    AdmindekChart.create(
      revenueEl,
      {
        type: 'line',
        data: {
          labels: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
          datasets: [
            {
              label: 'MRR',
              data: [35200, 37800, 39500, 41200, 40800, 43500, 42900, 45600, 44800, 46900, 47500, 48250],
              borderColor: '#4680ff',
              pointBackgroundColor: '#4680ff',
              backgroundColor: AdmindekChart.gradient('#4680ff', { from: 0.2, to: 0.02 }),
              fill: true,
              tension: 0.4
            },
            {
              label: 'ARR/12',
              data: [35000, 36250, 37500, 39000, 40000, 41250, 42500, 43750, 45000, 46250, 47083, 48250],
              borderColor: '#00bcd4',
              pointBackgroundColor: '#00bcd4',
              backgroundColor: AdmindekChart.gradient('#00bcd4', { from: 0.15, to: 0.02 }),
              fill: true,
              tension: 0.4
            }
          ]
        },
        options: {
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return item.dataset.label + ': $' + item.raw.toLocaleString();
                }
              }
            }
          },
          scales: {
            y: {
              ticks: {
                maxTicksLimit: 5,
                callback: function (val) {
                  return '$' + (val / 1000).toFixed(0) + 'K';
                }
              }
            }
          }
        }
      },
      { height: 350 }
    );
  }

  // ============================================================
  // Revenue by Plan Donut Chart
  // ============================================================
  var planEl = document.querySelector('#saas-revenue-plan');
  if (planEl) {
    AdmindekChart.create(
      planEl,
      {
        type: 'doughnut',
        data: {
          labels: ['Enterprise', 'Professional', 'Starter', 'Free Trial'],
          datasets: [
            {
              data: [40, 35, 18, 7],
              backgroundColor: ['#4680ff', '#7c4dff', '#4caf50', '#ff9800']
            }
          ]
        },
        options: {
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom' },
            valueLabels: { display: true },
            centerText: { text: '$48,250', sub: 'Total Revenue' }
          }
        }
      },
      { height: 350 }
    );
  }

  // ============================================================
  // Customer Growth Bar Chart
  // ============================================================
  var growthEl = document.querySelector('#saas-customer-growth');
  if (growthEl) {
    AdmindekChart.create(
      growthEl,
      {
        type: 'bar',
        data: {
          labels: ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],
          datasets: [
            { label: 'New Customers', data: [42, 38, 55, 47, 62, 58], backgroundColor: '#4caf50', borderRadius: 3 },
            { label: 'Churned', data: [-8, -12, -10, -7, -14, -11], backgroundColor: '#f44336', borderRadius: 3 }
          ]
        },
        options: {
          datasets: { bar: { categoryPercentage: 0.5, barPercentage: 0.9 } },
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return item.dataset.label + ': ' + Math.abs(item.raw) + ' customers';
                }
              }
            }
          },
          scales: {
            y: {
              ticks: {
                maxTicksLimit: 7,
                callback: function (val) {
                  return Math.abs(val);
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
