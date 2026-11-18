'use strict';

(function () {
  // Tooltip that shows only the value (no title, no colour box)
  const valueTooltip = {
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
  };

  function sparklineLabels(data) {
    return data.map(function (_, i) {
      return i + 1;
    });
  }

  // Area / line sparkline for the stat cards
  function lineSparkline(el, color, data, area, width) {
    return AdmindekChart.create(
      el,
      {
        type: 'line',
        data: {
          labels: sparklineLabels(data),
          datasets: [
            {
              data: data,
              borderColor: color,
              borderWidth: width,
              backgroundColor: area ? AdmindekChart.gradient(color, { from: 0.4, to: 0.1 }) : color,
              pointBackgroundColor: color,
              fill: area
            }
          ]
        },
        options: AdmindekChart.sparkline({
          elements: { point: { hoverRadius: 4 } },
          plugins: { tooltip: valueTooltip }
        })
      },
      { height: 40 }
    );
  }

  // ============================================================
  // Sparkline: Total API Calls
  // ============================================================
  const apiCallsEl = document.querySelector('#api-calls-chart');
  if (apiCallsEl) {
    lineSparkline(apiCallsEl, '#4680FF', [25, 66, 41, 89, 63, 25, 44, 12, 36, 9, 54], true, 1.5);
  }

  // ============================================================
  // Sparkline: Tokens Used
  // ============================================================
  const tokensEl = document.querySelector('#tokens-chart');
  if (tokensEl) {
    lineSparkline(tokensEl, '#00C9DB', [12, 44, 55, 42, 70, 55, 30, 45, 65, 50, 48], true, 1.5);
  }

  // ============================================================
  // Sparkline: Total Cost
  // ============================================================
  const costEl = document.querySelector('#cost-chart');
  if (costEl) {
    lineSparkline(costEl, '#2CA87F', [35, 30, 32, 28, 25, 30, 22, 28, 24, 20, 18], false, 2);
  }

  // ============================================================
  // Sparkline: Avg Response Time
  // ============================================================
  const latencyEl = document.querySelector('#latency-chart');
  if (latencyEl) {
    const latency = [300, 280, 250, 310, 245, 220, 260, 230, 245, 210, 200];
    AdmindekChart.create(
      latencyEl,
      {
        type: 'bar',
        data: {
          labels: sparklineLabels(latency),
          datasets: [
            {
              data: latency,
              backgroundColor: '#E58A00',
              borderRadius: 2,
              categoryPercentage: 1,
              barPercentage: 0.6
            }
          ]
        },
        options: AdmindekChart.sparkline({
          scales: { y: { beginAtZero: true } },
          plugins: { tooltip: valueTooltip }
        })
      },
      { height: 40 }
    );
  }

  // ============================================================
  // Token Usage Over Time (Area Chart)
  // ============================================================
  const tokenUsageEl = document.querySelector('#token-usage-chart');
  if (tokenUsageEl) {
    const days = Array.from({ length: 30 }, function (_, i) { return 'Mar ' + (i + 1); });

    AdmindekChart.create(
      tokenUsageEl,
      {
        type: 'line',
        data: {
          labels: days,
          datasets: [
            {
              label: 'Input Tokens',
              data: [
                42000, 38000, 45000, 52000, 48000, 35000, 30000, 55000, 60000, 58000,
                62000, 54000, 49000, 47000, 51000, 63000, 70000, 65000, 58000, 72000,
                68000, 61000, 55000, 78000, 82000, 75000, 69000, 85000, 80000, 88000
              ],
              borderColor: '#4680FF',
              backgroundColor: AdmindekChart.gradient('#4680FF', { from: 0.3, to: 0.05 }),
              pointBackgroundColor: '#4680FF',
              fill: true
            },
            {
              label: 'Output Tokens',
              data: [
                28000, 25000, 32000, 38000, 34000, 22000, 20000, 40000, 42000, 39000,
                44000, 37000, 33000, 31000, 36000, 45000, 50000, 46000, 41000, 52000,
                48000, 43000, 38000, 56000, 58000, 53000, 49000, 60000, 57000, 64000
              ],
              borderColor: '#00C9DB',
              backgroundColor: AdmindekChart.gradient('#00C9DB', { from: 0.3, to: 0.05 }),
              pointBackgroundColor: '#00C9DB',
              fill: true
            }
          ]
        },
        options: {
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': ' + item.raw.toLocaleString() + ' tokens';
                }
              }
            }
          },
          scales: {
            x: {
              ticks: { maxRotation: 45, minRotation: 45, maxTicksLimit: 11, font: { size: 11 } }
            },
            y: {
              ticks: {
                callback: function (val) {
                  return (val / 1000).toFixed(0) + 'K';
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
  // Model Distribution (Donut Chart)
  // ============================================================
  const modelDistEl = document.querySelector('#model-distribution-chart');
  if (modelDistEl) {
    AdmindekChart.create(
      modelDistEl,
      {
        type: 'doughnut',
        data: {
          labels: ['GPT-4o', 'Claude Sonnet', 'Gemini Pro', 'GPT-4o Mini'],
          datasets: [
            {
              data: [45, 30, 15, 10],
              backgroundColor: ['#4680FF', '#7C3AED', '#2CA87F', '#E58A00']
            }
          ]
        },
        options: {
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom' },
            valueLabels: { display: true },
            centerText: { text: '125,430', sub: 'Total' }
          }
        }
      },
      { height: 320 }
    );
  }

  // ============================================================
  // Cost by Model (Horizontal Bar Chart)
  // ============================================================
  const costModelEl = document.querySelector('#cost-by-model-chart');
  if (costModelEl) {
    AdmindekChart.create(
      costModelEl,
      {
        type: 'bar',
        data: {
          labels: ['GPT-4o', 'Claude Sonnet', 'Gemini Pro', 'GPT-4o Mini', 'DALL-E 3'],
          datasets: [
            {
              label: 'Cost',
              data: [142, 98, 52, 28, 22.5],
              backgroundColor: '#4680FF',
              borderRadius: 4,
              categoryPercentage: 1,
              barPercentage: 0.5
            }
          ]
        },
        options: {
          indexAxis: 'y',
          plugins: {
            legend: { display: false },
            valueLabels: {
              display: true,
              formatter: function (val) {
                return '$' + val;
              }
            },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': $' + item.raw.toFixed(2);
                }
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: {
                callback: function (val) {
                  return '$' + val;
                }
              }
            },
            y: { ticks: { font: { size: 12 } } }
          }
        }
      },
      { height: 250 }
    );
  }
})();
