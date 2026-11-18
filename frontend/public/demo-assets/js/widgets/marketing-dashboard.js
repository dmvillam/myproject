'use strict';
(function () {
  // Compact one-line tooltip for the 40px KPI sparklines ("Leads: 125")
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

  function thousands(val) {
    return (val / 1000).toFixed(1) + 'K';
  }

  // ============================================================
  // Website Visitors Sparkline (area)
  // ============================================================
  var visitorsEl = document.querySelector('#mkt-visitors-chart');
  if (visitorsEl) {
    sparkline(visitorsEl, 'area', '#4680ff', [62, 65, 68, 70, 72, 71, 74, 76, 78, 80, 82, 84], 'Visitors (K):');
  }

  // ============================================================
  // Leads Generated Sparkline (bar)
  // ============================================================
  var leadsEl = document.querySelector('#mkt-leads-chart');
  if (leadsEl) {
    sparkline(leadsEl, 'bar', '#4caf50', [80, 95, 88, 102, 96, 110, 105, 115, 108, 120, 118, 125], 'Leads:');
  }

  // ============================================================
  // Conversion Rate Sparkline (line)
  // ============================================================
  var conversionEl = document.querySelector('#mkt-conversion-chart');
  if (conversionEl) {
    sparkline(conversionEl, 'line', '#ff9800', [2.8, 2.9, 3.0, 3.1, 3.0, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8], 'Rate %:');
  }

  // ============================================================
  // Ad Spend ROI Sparkline (area)
  // ============================================================
  var roiEl = document.querySelector('#mkt-roi-chart');
  if (roiEl) {
    sparkline(roiEl, 'area', '#00bcd4', [2.8, 3.0, 3.2, 3.1, 3.4, 3.5, 3.6, 3.8, 3.9, 4.0, 4.1, 4.2], 'ROI:');
  }

  // ============================================================
  // Campaign Performance Line Chart
  // ============================================================
  var campaignEl = document.querySelector('#mkt-campaign-chart');
  if (campaignEl) {
    var campaignColors = ['#4680ff', '#7c4dff', '#4caf50'];
    var campaignSeries = [
      { name: 'Email', data: [120, 135, 142, 158, 165, 178, 190, 210, 225, 240, 255, 270] },
      { name: 'Social', data: [80, 88, 95, 105, 115, 122, 130, 138, 148, 155, 162, 175] },
      { name: 'Paid Ads', data: [150, 160, 155, 170, 180, 195, 205, 215, 228, 235, 248, 260] }
    ];
    AdmindekChart.create(
      campaignEl,
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: campaignSeries.map(function (s, i) {
            return {
              label: s.name,
              data: s.data,
              borderColor: campaignColors[i],
              backgroundColor: campaignColors[i],
              pointBackgroundColor: campaignColors[i],
              tension: 0.4
            };
          })
        },
        options: {
          plugins: { legend: { position: 'top' } },
          scales: {
            y: {
              title: { display: true, text: 'Leads Generated', font: { weight: '600', size: 11 } },
              ticks: { maxTicksLimit: 6 }
            }
          }
        }
      },
      { height: 350 }
    );
  }

  // ============================================================
  // Traffic Sources Donut Chart
  // ============================================================
  var trafficEl = document.querySelector('#mkt-traffic-chart');
  if (trafficEl) {
    AdmindekChart.create(
      trafficEl,
      {
        type: 'doughnut',
        data: {
          labels: ['Organic Search', 'Direct', 'Social Media', 'Paid Ads', 'Referral'],
          datasets: [
            {
              data: [38, 22, 20, 12, 8],
              backgroundColor: ['#4680ff', '#4caf50', '#7c4dff', '#ff9800', '#00bcd4']
            }
          ]
        },
        options: {
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom' },
            centerText: { text: '100%', sub: 'Total' }
          }
        }
      },
      { height: 350 }
    );
  }

  // ============================================================
  // Social Media Horizontal Bar Chart
  // ============================================================
  var socialEl = document.querySelector('#mkt-social-chart');
  if (socialEl) {
    AdmindekChart.create(
      socialEl,
      {
        type: 'bar',
        data: {
          labels: ['Instagram', 'Twitter/X', 'LinkedIn', 'Facebook', 'YouTube'],
          datasets: [
            {
              label: 'Followers',
              data: [12400, 8700, 15200, 6300, 4100],
              backgroundColor: ['#E1306C', '#1DA1F2', '#0A66C2', '#1877F2', '#FF0000'],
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
            tooltip: {
              callbacks: {
                label: function (item) {
                  return item.dataset.label + ': ' + item.raw;
                }
              }
            },
            valueLabels: { display: true, color: '#fff', formatter: thousands }
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { display: false },
              ticks: { callback: thousands }
            }
          }
        }
      },
      { height: 280 }
    );
  }
})();
