'use strict';
setTimeout(function () {
  (function () {
    if (typeof window.Chart === 'undefined' || typeof window.AdmindekChart === 'undefined') return;
    var Chart = window.Chart;
    var AC = window.AdmindekChart;

    // The UMD builds of chartjs-chart-matrix, chartjs-chart-financial and chartjs-plugin-zoom register
    // themselves; register them here only if a build did not (e.g. loaded as a module).
    (function () {
      function has(kind, id) {
        try {
          return !!Chart.registry['get' + kind](id);
        } catch (e) {
          return false;
        }
      }
      var matrix = window['chartjs-chart-matrix'];
      if (!has('Controller', 'matrix') && matrix && matrix.MatrixController) {
        Chart.register(matrix.MatrixController, matrix.MatrixElement);
      }
      if (!has('Plugin', 'zoom') && window.ChartZoom) {
        Chart.register(window.ChartZoom);
      }
    })();

    // ---------------------------------------------------------------------
    // Small helpers shared by the examples on this page
    // ---------------------------------------------------------------------
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var DAY = 86400000;
    var HOUR = 3600000;

    function pad(n) {
      return (n < 10 ? '0' : '') + n;
    }

    // fmtDate(ts, 'dd MMM yyyy HH:mm') -> '19 Jul 2025 00:00' (local time).
    // The leading left-to-right mark keeps '19 Jul 00:00' in order on RTL pages.
    function fmtDate(ts, pattern) {
      var d = new Date(ts);
      return '\u200e' + pattern.replace(/yyyy|yy|MMM|MM|dd|HH|mm/g, function (token) {
        switch (token) {
          case 'yyyy':
            return d.getFullYear();
          case 'yy':
            return String(d.getFullYear()).slice(-2);
          case 'MMM':
            return MONTHS[d.getMonth()];
          case 'MM':
            return pad(d.getMonth() + 1);
          case 'dd':
            return pad(d.getDate());
          case 'HH':
            return pad(d.getHours());
          default:
            return pad(d.getMinutes());
        }
      });
    }

    /**
     * Datetime x axis without a date adapter: a linear scale over numeric timestamps whose ticks are
     * placed on whole hours / days / months (local time) and formatted as dates.
     */
    function timeAxis(opts) {
      opts = opts || {};
      var maxTicks = opts.maxTicks || 7;
      return AC.merge(
        {
          type: 'linear',
          bounds: 'data',
          grid: { display: false },
          afterBuildTicks: function (axis) {
            var min = axis.min;
            var max = axis.max;
            var range = max - min;
            var ticks = [];
            var t;
            if (range > 62 * DAY) {
              var d = new Date(min);
              d = new Date(d.getFullYear(), d.getMonth() + (d.getDate() > 1 || d.getHours() > 0 ? 1 : 0), 1);
              var months = [];
              while (d.getTime() <= max) {
                months.push(d.getTime());
                d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
              }
              var stride = Math.max(1, Math.ceil(months.length / maxTicks));
              for (var i = 0; i < months.length; i += stride) ticks.push({ value: months[i] });
              axis.$unit = 'month';
            } else {
              var step = range > 2 * DAY ? DAY : HOUR;
              while (range / step > maxTicks) step *= 2;
              var off = -new Date(min).getTimezoneOffset() * 60000;
              for (t = Math.ceil((min + off) / step) * step - off; t <= max; t += step) ticks.push({ value: t });
              axis.$unit = step >= DAY ? 'day' : 'hour';
            }
            axis.ticks = ticks;
          },
          ticks: {
            maxRotation: 0,
            callback: function (value) {
              if (opts.format) return fmtDate(value, opts.format);
              if (this.$unit === 'month') return fmtDate(value, "MMM 'yy");
              if (this.$unit === 'hour') return fmtDate(value, 'dd MMM HH:mm');
              return fmtDate(value, 'dd MMM');
            }
          }
        },
        opts.scale || {}
      );
    }

    // Tooltip title for charts with a timestamp x value
    function timeTitle(pattern) {
      return function (items) {
        return items.length ? fmtDate(items[0].parsed.x, pattern) : '';
      };
    }

    // Wheel + drag-to-zoom (chartjs-plugin-zoom), double-click resets.
    function zoomOptions(mode) {
      return {
        zoom: {
          wheel: { enabled: true },
          drag: { enabled: true, backgroundColor: AC.alpha('primary', 0.1) },
          mode: mode
        }
      };
    }

    function resetOnDoubleClick(chart) {
      if (!chart) return;
      chart.canvas.addEventListener('dblclick', function () {
        chart.resetZoom();
      });
    }

    // Theme-aware colour of the chart background (white in light mode, card colour in dark mode)
    function surface() {
      return AC.color('surface');
    }

    // Alternating background bands: between y ticks (cartesian) or between rings (radar).
    // options.plugins.bands = { color: string | function }
    var bandsPlugin = {
      id: 'bands',
      beforeDraw: function (chart, args, opts) {
        if (!opts || !opts.color) return;
        var ctx = chart.ctx;
        var area = chart.chartArea;
        var color = typeof opts.color === 'function' ? opts.color() : opts.color;
        var i;
        ctx.save();
        ctx.fillStyle = color;
        var r = chart.scales.r;
        if (r) {
          var sides = chart.data.labels.length;
          var polygon = function (value) {
            var dist = r.getDistanceFromCenterForValue(value);
            for (var s = 0; s < sides; s++) {
              var p = r.getPointPosition(s, dist);
              if (s === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
          };
          // outermost ring first, then every other ring
          for (i = r.ticks.length - 1; i > 0; i -= 2) {
            ctx.beginPath();
            polygon(r.ticks[i].value);
            polygon(r.ticks[i - 1].value);
            ctx.fill('evenodd');
          }
        } else if (chart.scales.y) {
          var px = chart.scales.y.ticks
            .map(function (t) {
              return chart.scales.y.getPixelForValue(t.value);
            })
            .sort(function (a, b) {
              return a - b;
            });
          // top row first, then every other row
          for (i = 0; i < px.length - 1; i += 2) {
            ctx.fillRect(area.left, px[i], area.right - area.left, px[i + 1] - px[i]);
          }
        }
        ctx.restore();
      }
    };

    function bandColor() {
      return AC.color('dark') ? 'rgba(255, 255, 255, 0.03)' : 'rgba(243, 246, 255, 0.9)';
    }

    // Value labels at the end of horizontal bars (inside the bar)
    var barEndLabelsPlugin = {
      id: 'barEndLabels',
      afterDatasetsDraw: function (chart, args, opts) {
        if (!opts || !opts.display) return;
        var ctx = chart.ctx;
        ctx.save();
        ctx.font = '600 12px ' + Chart.defaults.font.family;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = opts.color || '#ffffff';
        chart.data.datasets.forEach(function (ds, di) {
          var meta = chart.getDatasetMeta(di);
          if (meta.hidden) return;
          meta.data.forEach(function (el, i) {
            var p = el.getProps(['x', 'y', 'base'], true);
            if (Math.abs(p.x - p.base) < 20) return;
            ctx.fillText(ds.data[i], p.x - 6, p.y);
          });
        });
        ctx.restore();
      }
    };

    // Horizontal/vertical reference lines with a label box (y: value line, x: timestamp line)
    // options.plugins.refLines = { lines: [{ axis: 'y'|'x', value, color, label, labelBg }] }
    var refLinesPlugin = {
      id: 'refLines',
      afterDatasetsDraw: function (chart, args, opts) {
        if (!opts || !opts.lines) return;
        var ctx = chart.ctx;
        var area = chart.chartArea;
        ctx.save();
        ctx.font = '500 11px ' + Chart.defaults.font.family;
        ctx.textBaseline = 'middle';
        opts.lines.forEach(function (line) {
          var scale = chart.scales[line.axis];
          if (!scale) return;
          var pos = scale.getPixelForValue(line.value);
          var isY = line.axis === 'y';
          if (isY ? pos < area.top || pos > area.bottom : pos < area.left || pos > area.right) return;
          ctx.strokeStyle = line.color;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          if (isY) {
            ctx.moveTo(area.left, pos);
            ctx.lineTo(area.right, pos);
          } else {
            ctx.moveTo(pos, area.top);
            ctx.lineTo(pos, area.bottom);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          if (!line.label) return;
          var w = ctx.measureText(line.label).width + 10;
          var h = 18;
          var x = isY ? area.right - w : Math.min(pos + 2, area.right - w);
          var y = isY ? pos - h / 2 : area.top;
          ctx.fillStyle = line.labelBg;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.fillText(line.label, x + 5, y + h / 2);
        });
        ctx.restore();
      }
    };

    // Legend items that show coloured text and no marker
    function colorTextLegend(textFn, colorFn) {
      return {
        labels: {
          boxWidth: 0,
          boxHeight: 0,
          usePointStyle: false,
          generateLabels: function (chart) {
            return chart.data.datasets.map(function (ds, i) {
              var c = colorFn ? colorFn(ds, i) : ds.$legendColor || ds.borderColor || ds.backgroundColor;
              var visible = chart.isDatasetVisible(i);
              return {
                text: textFn ? textFn(ds, i) : ds.label,
                fontColor: visible ? c : AC.alpha(c, 0.4),
                fillStyle: 'transparent',
                strokeStyle: 'transparent',
                lineWidth: 0,
                hidden: false,
                datasetIndex: i
              };
            });
          }
        }
      };
    }

    // Default legend, but with solid series colours (area fills are gradients) and dataset order kept
    function solidLegend() {
      return {
        labels: {
          sort: function (a, b) {
            return a.datasetIndex - b.datasetIndex;
          },
          generateLabels: function (chart) {
            return Chart.defaults.plugins.legend.labels.generateLabels(chart).map(function (item) {
              var ds = chart.data.datasets[item.datasetIndex];
              var c = ds.$legendColor || ds.borderColor;
              if (typeof c === 'string') {
                item.fillStyle = c;
                item.strokeStyle = c;
              }
              return item;
            });
          }
        }
      };
    }

    // Bubble z value -> pixel radius (4 - 22 px)
    function bubbleRadius(z) {
      return 4 + ((z - 15) / (75 - 15)) * 18;
    }

    // [[x, y, z], ...] -> [{ x, y, r }, ...]
    function toBubbles(rows) {
      return rows.map(function (row) {
        return { x: row[0], y: row[1], r: bubbleRadius(row[2]), z: row[2] };
      });
    }

    // Matrix cell size from the chart area
    function cellWidth(cols) {
      return function (ctx) {
        var a = ctx.chart.chartArea;
        return a ? Math.max(1, (a.right - a.left) / cols - 2) : 0;
      };
    }

    function cellHeight(rows) {
      return function (ctx) {
        var a = ctx.chart.chartArea;
        return a ? Math.max(1, (a.bottom - a.top) / rows - 2) : 0;
      };
    }

    // ---------------------------------------------------------------------
    // Basic line chart
    // ---------------------------------------------------------------------
    AC.create(
      '#line-chart-1',
      {
        type: 'line',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'],
          datasets: [
            {
              label: 'Desktops',
              data: [10, 41, 35, 51, 49, 62, 69, 91, 148],
              borderColor: '#04a9f5',
              backgroundColor: '#04a9f5',
              borderWidth: 3,
              tension: 0
            }
          ]
        },
        options: {
          plugins: { legend: { display: false }, bands: { color: bandColor } }
        },
        plugins: [bandsPlugin]
      },
      { height: 300 }
    );

    // ---------------------------------------------------------------------
    // Real-time line chart (a new point every 2 s, trimmed to 10 points every 60 s)
    // ---------------------------------------------------------------------
    var lastDate = 0;
    var data = [];
    var REALTIME_RANGE = 777600000; // 9 days visible

    function getDayWiseTimeSeries(baseval, count, yrange) {
      var i = 0;
      while (i < count) {
        var x = baseval;
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;

        data.push({
          x: x,
          y: y
        });
        lastDate = baseval;
        baseval += DAY;
        i++;
      }
    }

    getDayWiseTimeSeries(new Date('11 Jul 2025 GMT').getTime(), 10, {
      min: 10,
      max: 90
    });

    function getNewSeries(baseval, yrange) {
      var newDate = baseval + DAY;
      lastDate = newDate;
      data.push({
        x: newDate,
        y: Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min
      });
    }

    function resetData() {
      data = data.slice(data.length - 10, data.length);
    }

    var chart_real_time = AC.create(
      '#line-chart-2',
      {
        type: 'line',
        data: {
          datasets: [
            {
              label: 'Value',
              data: data,
              borderColor: '#04a9f5',
              backgroundColor: '#04a9f5',
              borderWidth: 3,
              tension: 0.4
            }
          ]
        },
        options: {
          animation: { duration: 1000, easing: 'linear' },
          scales: {
            x: timeAxis({ maxTicks: 10, scale: { min: lastDate - REALTIME_RANGE, max: lastDate } }),
            y: { min: 0, max: 100 }
          },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { title: timeTitle('dd MMM yyyy') } }
          }
        }
      },
      { height: 300 }
    );

    function refreshRealtime() {
      if (!chart_real_time) return;
      chart_real_time.data.datasets[0].data = data;
      chart_real_time.options.scales.x.min = lastDate - REALTIME_RANGE;
      chart_real_time.options.scales.x.max = lastDate;
      chart_real_time.update();
    }

    window.setInterval(function () {
      getNewSeries(lastDate, {
        min: 10,
        max: 90
      });
      refreshRealtime();
    }, 2000);

    // every 60 seconds, we reset the data
    window.setInterval(function () {
      resetData();
      refreshRealtime();
    }, 60000);

    // ---------------------------------------------------------------------
    // Different line chart
    // ---------------------------------------------------------------------
    var differentTitles = [
      function (val) {
        return val + ' (mins)';
      },
      function (val) {
        return val + ' per session';
      },
      function (val) {
        return val;
      }
    ];
    AC.create(
      '#line-chart-3',
      {
        type: 'line',
        data: {
          labels: ['01 Jan', '02 Jan', '03 Jan', '04 Jan', '05 Jan', '06 Jan', '07 Jan', '08 Jan', '09 Jan', '10 Jan', '11 Jan', '12 Jan'],
          datasets: [
            {
              label: 'Session Duration',
              data: [45, 52, 38, 24, 33, 26, 21, 20, 6, 8, 15, 10],
              borderColor: '#1de9b6',
              backgroundColor: '#1de9b6',
              borderWidth: 5,
              tension: 0,
              pointHoverRadius: 6
            },
            {
              label: 'Page Views',
              data: [35, 41, 62, 42, 13, 18, 29, 37, 36, 51, 32, 35],
              borderColor: '#f4c22b',
              backgroundColor: '#f4c22b',
              borderWidth: 7,
              borderDash: [8, 8],
              borderCapStyle: 'butt',
              tension: 0,
              pointHoverRadius: 6
            },
            {
              label: 'Total Visits',
              data: [87, 57, 74, 99, 75, 38, 62, 47, 82, 56, 45, 47],
              borderColor: '#f44236',
              backgroundColor: '#f44236',
              borderWidth: 5,
              borderDash: [5, 5],
              borderCapStyle: 'butt',
              tension: 0,
              pointHoverRadius: 6
            }
          ]
        },
        options: {
          plugins: {
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + differentTitles[item.datasetIndex](item.dataset.label) + ': ' + item.formattedValue;
                }
              }
            }
          }
        }
      },
      { height: 300 }
    );

    // ---------------------------------------------------------------------
    // Area chart
    // ---------------------------------------------------------------------
    var areaTimes = [
      '2025-07-19T00:00:00',
      '2025-07-19T01:30:00',
      '2025-07-19T02:30:00',
      '2025-07-19T03:30:00',
      '2025-07-19T04:30:00',
      '2025-07-19T05:30:00',
      '2025-07-19T06:30:00'
    ].map(function (s) {
      return new Date(s).getTime();
    });

    function withTimes(values) {
      return values.map(function (v, i) {
        return { x: areaTimes[i], y: v };
      });
    }

    AC.create(
      '#area-chart-1',
      {
        type: 'line',
        data: {
          datasets: [
            {
              label: 'series1',
              data: withTimes([31, 40, 28, 51, 42, 109, 100]),
              borderColor: '#f4c22b',
              backgroundColor: AC.gradient('#f4c22b', { from: 0.55, to: 0.1 }),
              borderWidth: 3,
              fill: 'origin'
            },
            {
              label: 'series2',
              data: withTimes([11, 32, 45, 32, 34, 52, 41]),
              borderColor: '#f44236',
              backgroundColor: AC.gradient('#f44236', { from: 0.55, to: 0.1 }),
              borderWidth: 3,
              fill: 'origin'
            }
          ]
        },
        options: {
          scales: {
            x: timeAxis({ maxTicks: 5, scale: { min: areaTimes[0], max: areaTimes[areaTimes.length - 1] } }),
            y: { beginAtZero: true }
          },
          plugins: {
            legend: solidLegend(),
            tooltip: { callbacks: { title: timeTitle('dd/MM/yy HH:mm') } }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Area chart with range buttons (1M / 6M / 1Y / YTD / ALL)
    // ---------------------------------------------------------------------
    // The sample prices run from Jan 2012 to Feb 2013; shift them so the series ends on 27 Jul 2025,
    // the end date the range buttons use.
    var AREA_END = new Date('27 Jul 2025').getTime();
    var areaShift = AREA_END - 1361919600000;
    var areaSeries = [
      [1327359600000, 30.95],
      [1327446000000, 31.34],
      [1327532400000, 31.18],
      [1327618800000, 31.05],
      [1327878000000, 31.0],
      [1327964400000, 30.95],
      [1328050800000, 31.24],
      [1328137200000, 31.29],
      [1328223600000, 31.85],
      [1328482800000, 31.86],
      [1328569200000, 32.28],
      [1328655600000, 32.1],
      [1328742000000, 32.65],
      [1328828400000, 32.21],
      [1329087600000, 32.35],
      [1329174000000, 32.44],
      [1329260400000, 32.46],
      [1329346800000, 32.86],
      [1329433200000, 32.75],
      [1329778800000, 32.54],
      [1329865200000, 32.33],
      [1329951600000, 32.97],
      [1330038000000, 33.41],
      [1330297200000, 33.27],
      [1330383600000, 33.27],
      [1330470000000, 32.89],
      [1330556400000, 33.1],
      [1330642800000, 33.73],
      [1330902000000, 33.22],
      [1330988400000, 31.99],
      [1331074800000, 32.41],
      [1331161200000, 33.05],
      [1331247600000, 33.64],
      [1331506800000, 33.56],
      [1331593200000, 34.22],
      [1331679600000, 33.77],
      [1331766000000, 34.17],
      [1331852400000, 33.82],
      [1332111600000, 34.51],
      [1332198000000, 33.16],
      [1332284400000, 33.56],
      [1332370800000, 33.71],
      [1332457200000, 33.81],
      [1332712800000, 34.4],
      [1332799200000, 34.63],
      [1332885600000, 34.46],
      [1332972000000, 34.48],
      [1333058400000, 34.31],
      [1333317600000, 34.7],
      [1333404000000, 34.31],
      [1333490400000, 33.46],
      [1333576800000, 33.59],
      [1333922400000, 33.22],
      [1334008800000, 32.61],
      [1334095200000, 33.01],
      [1334181600000, 33.55],
      [1334268000000, 33.18],
      [1334527200000, 32.84],
      [1334613600000, 33.84],
      [1334700000000, 33.39],
      [1334786400000, 32.91],
      [1334872800000, 33.06],
      [1335132000000, 32.62],
      [1335218400000, 32.4],
      [1335304800000, 33.13],
      [1335391200000, 33.26],
      [1335477600000, 33.58],
      [1335736800000, 33.55],
      [1335823200000, 33.77],
      [1335909600000, 33.76],
      [1335996000000, 33.32],
      [1336082400000, 32.61],
      [1336341600000, 32.52],
      [1336428000000, 32.67],
      [1336514400000, 32.52],
      [1336600800000, 31.92],
      [1336687200000, 32.2],
      [1336946400000, 32.23],
      [1337032800000, 32.33],
      [1337119200000, 32.36],
      [1337205600000, 32.01],
      [1337292000000, 31.31],
      [1337551200000, 32.01],
      [1337637600000, 32.01],
      [1337724000000, 32.18],
      [1337810400000, 31.54],
      [1337896800000, 31.6],
      [1338242400000, 32.05],
      [1338328800000, 31.29],
      [1338415200000, 31.05],
      [1338501600000, 29.82],
      [1338760800000, 30.31],
      [1338847200000, 30.7],
      [1338933600000, 31.69],
      [1339020000000, 31.32],
      [1339106400000, 31.65],
      [1339365600000, 31.13],
      [1339452000000, 31.77],
      [1339538400000, 31.79],
      [1339624800000, 31.67],
      [1339711200000, 32.39],
      [1339970400000, 32.63],
      [1340056800000, 32.89],
      [1340143200000, 31.99],
      [1340229600000, 31.23],
      [1340316000000, 31.57],
      [1340575200000, 30.84],
      [1340661600000, 31.07],
      [1340748000000, 31.41],
      [1340834400000, 31.17],
      [1340920800000, 32.37],
      [1341180000000, 32.19],
      [1341266400000, 32.51],
      [1341439200000, 32.53],
      [1341525600000, 31.37],
      [1341784800000, 30.43],
      [1341871200000, 30.44],
      [1341957600000, 30.2],
      [1342044000000, 30.14],
      [1342130400000, 30.65],
      [1342389600000, 30.4],
      [1342476000000, 30.65],
      [1342562400000, 31.43],
      [1342648800000, 31.89],
      [1342735200000, 31.38],
      [1342994400000, 30.64],
      [1343080800000, 30.02],
      [1343167200000, 30.33],
      [1343253600000, 30.95],
      [1343340000000, 31.89],
      [1343599200000, 31.01],
      [1343685600000, 30.88],
      [1343772000000, 30.69],
      [1343858400000, 30.58],
      [1343944800000, 32.02],
      [1344204000000, 32.14],
      [1344290400000, 32.37],
      [1344376800000, 32.51],
      [1344463200000, 32.65],
      [1344549600000, 32.64],
      [1344808800000, 32.27],
      [1344895200000, 32.1],
      [1344981600000, 32.91],
      [1345068000000, 33.65],
      [1345154400000, 33.8],
      [1345413600000, 33.92],
      [1345500000000, 33.75],
      [1345586400000, 33.84],
      [1345672800000, 33.5],
      [1345759200000, 32.26],
      [1346018400000, 32.32],
      [1346104800000, 32.06],
      [1346191200000, 31.96],
      [1346277600000, 31.46],
      [1346364000000, 31.27],
      [1346709600000, 31.43],
      [1346796000000, 32.26],
      [1346882400000, 32.79],
      [1346968800000, 32.46],
      [1347228000000, 32.13],
      [1347314400000, 32.43],
      [1347400800000, 32.42],
      [1347487200000, 32.81],
      [1347573600000, 33.34],
      [1347832800000, 33.41],
      [1347919200000, 32.57],
      [1348005600000, 33.12],
      [1348092000000, 34.53],
      [1348178400000, 33.83],
      [1348437600000, 33.41],
      [1348524000000, 32.9],
      [1348610400000, 32.53],
      [1348696800000, 32.8],
      [1348783200000, 32.44],
      [1349042400000, 32.62],
      [1349128800000, 32.57],
      [1349215200000, 32.6],
      [1349301600000, 32.68],
      [1349388000000, 32.47],
      [1349647200000, 32.23],
      [1349733600000, 31.68],
      [1349820000000, 31.51],
      [1349906400000, 31.78],
      [1349992800000, 31.94],
      [1350252000000, 32.33],
      [1350338400000, 33.24],
      [1350424800000, 33.44],
      [1350511200000, 33.48],
      [1350597600000, 33.24],
      [1350856800000, 33.49],
      [1350943200000, 33.31],
      [1351029600000, 33.36],
      [1351116000000, 33.4],
      [1351202400000, 34.01],
      [1351638000000, 34.02],
      [1351724400000, 34.36],
      [1351810800000, 34.39],
      [1352070000000, 34.24],
      [1352156400000, 34.39],
      [1352242800000, 33.47],
      [1352329200000, 32.98],
      [1352415600000, 32.9],
      [1352674800000, 32.7],
      [1352761200000, 32.54],
      [1352847600000, 32.23],
      [1352934000000, 32.64],
      [1353020400000, 32.65],
      [1353279600000, 32.92],
      [1353366000000, 32.64],
      [1353452400000, 32.84],
      [1353625200000, 33.4],
      [1353884400000, 33.3],
      [1353970800000, 33.18],
      [1354057200000, 33.88],
      [1354143600000, 34.09],
      [1354230000000, 34.61],
      [1354489200000, 34.7],
      [1354575600000, 35.3],
      [1354662000000, 35.4],
      [1354748400000, 35.14],
      [1354834800000, 35.48],
      [1355094000000, 35.75],
      [1355180400000, 35.54],
      [1355266800000, 35.96],
      [1355353200000, 35.53],
      [1355439600000, 37.56],
      [1355698800000, 37.42],
      [1355785200000, 37.49],
      [1355871600000, 38.09],
      [1355958000000, 37.87],
      [1356044400000, 37.71],
      [1356303600000, 37.53],
      [1356476400000, 37.55],
      [1356562800000, 37.3],
      [1356649200000, 36.9],
      [1356908400000, 37.68],
      [1357081200000, 38.34],
      [1357167600000, 37.75],
      [1357254000000, 38.13],
      [1357513200000, 37.94],
      [1357599600000, 38.14],
      [1357686000000, 38.66],
      [1357772400000, 38.62],
      [1357858800000, 38.09],
      [1358118000000, 38.16],
      [1358204400000, 38.15],
      [1358290800000, 37.88],
      [1358377200000, 37.73],
      [1358463600000, 37.98],
      [1358809200000, 37.95],
      [1358895600000, 38.25],
      [1358982000000, 38.1],
      [1359068400000, 38.32],
      [1359327600000, 38.24],
      [1359414000000, 38.52],
      [1359500400000, 37.94],
      [1359586800000, 37.83],
      [1359673200000, 38.34],
      [1359932400000, 38.1],
      [1360018800000, 38.51],
      [1360105200000, 38.4],
      [1360191600000, 38.07],
      [1360278000000, 39.12],
      [1360537200000, 38.64],
      [1360623600000, 38.89],
      [1360710000000, 38.81],
      [1360796400000, 38.61],
      [1360882800000, 38.63],
      [1361228400000, 38.99],
      [1361314800000, 38.77],
      [1361401200000, 38.34],
      [1361487600000, 38.55],
      [1361746800000, 38.11],
      [1361833200000, 38.59],
      [1361919600000, 39.6]
    ].map(function (p) {
      return { x: p[0] + areaShift, y: p[1] };
    });

    var areaRanges = {
      one_month: [new Date('27 Jun 2025').getTime(), AREA_END],
      six_months: [new Date('27 Jan 2025').getTime(), AREA_END],
      one_year: [new Date('27 Jul 2024').getTime(), AREA_END],
      ytd: [new Date('01 Jan 2025').getTime(), AREA_END],
      all: [undefined, undefined]
    };

    var chart_area_range = AC.create(
      '#area-chart-2',
      {
        type: 'line',
        data: {
          datasets: [
            {
              label: 'Price',
              data: areaSeries,
              borderColor: '#04a9f5',
              backgroundColor: AC.gradient('#04a9f5', { from: 0.6, to: 0.05 }),
              borderWidth: 2,
              tension: 0,
              fill: 'origin'
            }
          ]
        },
        options: {
          scales: {
            x: timeAxis({ maxTicks: 7, scale: { min: areaRanges.one_year[0], max: areaRanges.one_year[1] } }),
            y: {
              ticks: {
                callback: function (value) {
                  return Number(value).toFixed(2);
                }
              }
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: timeTitle('dd MMM yyyy'),
                label: function (item) {
                  return ' ' + item.parsed.y.toFixed(2);
                }
              }
            },
            refLines: {
              lines: [
                { axis: 'y', value: 30, color: '#999999', label: 'Support', labelBg: '#00E396' },
                { axis: 'x', value: new Date('14 Nov 2012').getTime() + areaShift, color: '#999999', label: 'Rally', labelBg: '#775DD0' }
              ]
            }
          }
        },
        plugins: [refLinesPlugin]
      },
      { height: 320 }
    );

    var rangeButtons = document.querySelectorAll('.toolbar button');
    var resetCssClasses = function (activeEl) {
      // only the buttons of this toolbar (the old code cleared every button on the page)
      Array.prototype.forEach.call(rangeButtons, function (el) {
        el.classList.remove('active');
      });

      activeEl.target.classList.add('active');
    };
    Object.keys(areaRanges).forEach(function (id) {
      var btn = document.querySelector('#' + id);
      if (!btn || !chart_area_range) return;
      btn.addEventListener('click', function (e) {
        resetCssClasses(e);
        chart_area_range.options.scales.x.min = areaRanges[id][0];
        chart_area_range.options.scales.x.max = areaRanges[id][1];
        chart_area_range.update();
      });
    });

    // ---------------------------------------------------------------------
    // Bar chart
    // ---------------------------------------------------------------------
    var barColors1 = ['#1de9b6', '#04a9f5', '#13c2c2'];
    AC.create(
      '#bar-chart-1',
      {
        type: 'bar',
        data: {
          labels: ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
          datasets: [
            { label: 'Net Profit', data: [44, 55, 57, 56, 61, 58, 63] },
            { label: 'Revenue', data: [76, 85, 101, 98, 87, 105, 91] },
            { label: 'Free Cash Flow', data: [35, 41, 36, 26, 45, 48, 52] }
          ].map(function (ds, i) {
            ds.backgroundColor = barColors1[i];
            ds.borderColor = 'transparent';
            ds.borderWidth = 2;
            ds.borderRadius = 2;
            ds.categoryPercentage = 0.55;
            ds.barPercentage = 1;
            return ds;
          })
        },
        options: {
          plugins: {
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': $ ' + item.raw + ' thousands';
                }
              }
            }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Bar chart stacked (zoomable)
    // ---------------------------------------------------------------------
    var barColors2 = ['#04a9f5', '#1de9b6', '#f4c22b', '#13c2c2'];
    var chart_bar_chart_2 = AC.create(
      '#bar-chart-2',
      {
        type: 'bar',
        data: {
          labels: ['01/01/2025 GMT', '01/02/2025 GMT', '01/03/2025 GMT', '01/04/2025 GMT', '01/05/2025 GMT', '01/06/2025 GMT'].map(function (s) {
            return fmtDate(new Date(s).getTime(), 'dd MMM');
          }),
          datasets: [
            { label: 'PRODUCT A', data: [44, 55, 41, 67, 22, 43] },
            { label: 'PRODUCT B', data: [13, 23, 20, 8, 13, 27] },
            { label: 'PRODUCT C', data: [11, 17, 15, 15, 21, 14] },
            { label: 'PRODUCT D', data: [21, 7, 25, 13, 22, 8] }
          ].map(function (ds, i) {
            ds.backgroundColor = barColors2[i];
            ds.borderRadius = 0;
            ds.categoryPercentage = 0.7;
            ds.barPercentage = 1;
            return ds;
          })
        },
        options: {
          scales: {
            x: { stacked: true },
            y: { stacked: true }
          },
          plugins: {
            valueLabels: { display: true },
            zoom: zoomOptions('x')
          }
        }
      },
      { height: 350 }
    );
    resetOnDoubleClick(chart_bar_chart_2);

    // ---------------------------------------------------------------------
    // Bar chart horizontal
    // ---------------------------------------------------------------------
    AC.create(
      '#bar-chart-3',
      {
        type: 'bar',
        data: {
          labels: [2025, 2025, 2025, 2022, 2023, 2024, 2025],
          datasets: [
            { label: 'series-1', data: [44, 55, 41, 64, 22, 43, 21], backgroundColor: '#04a9f5' },
            { label: 'series-2', data: [53, 32, 33, 52, 13, 44, 32], backgroundColor: '#1de9b6' }
          ].map(function (ds) {
            ds.borderColor = surface;
            ds.borderWidth = 1;
            ds.borderRadius = 0;
            ds.borderSkipped = false;
            ds.categoryPercentage = 0.7;
            ds.barPercentage = 1;
            return ds;
          })
        },
        options: {
          indexAxis: 'y',
          interaction: { mode: 'index', axis: 'y', intersect: false },
          scales: {
            x: { beginAtZero: true, grid: { display: true } },
            y: { grid: { display: false } }
          },
          plugins: {
            barEndLabels: { display: true, color: '#ffffff' }
          }
        },
        plugins: [barEndLabelsPlugin]
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Bar chart horizontal stacked (100%)
    // ---------------------------------------------------------------------
    var stackRaw = [
      { label: 'Marine Sprite', data: [44, 55, 41, 37, 22, 43, 21], color: '#04a9f5' },
      { label: 'Striking Calf', data: [53, 32, 33, 52, 13, 43, 32], color: '#13c2c2' },
      { label: 'Tank Picture', data: [12, 17, 11, 9, 15, 11, 20], color: '#1de9b6' },
      { label: 'Bucket Slope', data: [9, 7, 5, 8, 6, 9, 4], color: '#f4c22b' },
      { label: 'Reborn Kid', data: [25, 12, 19, 32, 25, 24, 10], color: '#f44236' }
    ];
    var stackTotals = stackRaw[0].data.map(function (v, i) {
      return stackRaw.reduce(function (sum, s) {
        return sum + s.data[i];
      }, 0);
    });
    AC.create(
      '#bar-chart-4',
      {
        type: 'bar',
        data: {
          labels: [2025, 2025, 2025, 2022, 2023, 2024, 2025],
          datasets: stackRaw.map(function (s) {
            return {
              label: s.label,
              raw: s.data,
              data: s.data.map(function (v, i) {
                return (v / stackTotals[i]) * 100;
              }),
              backgroundColor: s.color,
              borderColor: surface,
              borderWidth: 1,
              borderRadius: 0,
              borderSkipped: false,
              categoryPercentage: 0.7,
              barPercentage: 1
            };
          })
        },
        options: {
          indexAxis: 'y',
          interaction: { mode: 'index', axis: 'y', intersect: false },
          scales: {
            x: { stacked: true, min: 0, max: 100, grid: { display: true } },
            y: { stacked: true, grid: { display: false } }
          },
          plugins: {
            legend: { position: 'top', align: 'start' },
            valueLabels: {
              display: true,
              formatter: function (value) {
                return Math.round(value) + '%';
              }
            },
            tooltip: {
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': ' + item.dataset.raw[item.dataIndex] + 'K';
                }
              }
            }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Mixed chart (column + line)
    // ---------------------------------------------------------------------
    AC.create(
      '#mixed-chart-1',
      {
        type: 'bar',
        data: {
          labels: [
            '01 Jan 2025',
            '02 Jan 2025',
            '03 Jan 2025',
            '04 Jan 2025',
            '05 Jan 2025',
            '06 Jan 2025',
            '07 Jan 2025',
            '08 Jan 2025',
            '09 Jan 2025',
            '10 Jan 2025',
            '11 Jan 2025',
            '12 Jan 2025'
          ].map(function (s) {
            return fmtDate(new Date(s).getTime(), 'dd MMM');
          }),
          datasets: [
            {
              label: 'Website Blog',
              type: 'bar',
              data: [440, 505, 414, 671, 227, 413, 201, 352, 752, 320, 257, 160],
              backgroundColor: '#04a9f5',
              borderRadius: 2,
              categoryPercentage: 0.7,
              barPercentage: 1,
              order: 1
            },
            {
              label: 'Social Media',
              type: 'line',
              data: [23, 42, 35, 27, 43, 22, 17, 31, 22, 22, 12, 16],
              borderColor: '#f44236',
              backgroundColor: '#f44236',
              borderWidth: 4,
              tension: 0,
              order: 0
            }
          ]
        },
        options: {
          scales: {
            x: { ticks: { maxRotation: 0 } }
          },
          plugins: {
            legend: solidLegend()
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Mixed chart (column + area + line)
    // ---------------------------------------------------------------------
    AC.create(
      '#mixed-chart-2',
      {
        type: 'bar',
        data: {
          labels: [
            '01/01/2025',
            '02/01/2025',
            '03/01/2025',
            '04/01/2025',
            '05/01/2025',
            '06/01/2025',
            '07/01/2025',
            '08/01/2025',
            '09/01/2025',
            '10/01/2025',
            '11/01/2025'
          ].map(function (s) {
            return fmtDate(new Date(s).getTime(), 'MMM yyyy');
          }),
          datasets: [
            {
              label: 'Facebook',
              type: 'bar',
              data: [23, 11, 22, 27, 13, 22, 37, 21, 44, 22, 30],
              backgroundColor: AC.alpha('#f44236', 0.85),
              $legendColor: '#f44236',
              borderRadius: 2,
              categoryPercentage: 0.5,
              barPercentage: 1,
              order: 1
            },
            {
              label: 'Vine',
              type: 'line',
              data: [44, 55, 41, 67, 22, 43, 21, 41, 56, 27, 43],
              borderColor: '#04a9f5',
              backgroundColor: AC.alpha('#04a9f5', 0.25),
              borderWidth: 2,
              tension: 0.4,
              fill: 'origin',
              order: 2
            },
            {
              label: 'Dribbble',
              type: 'line',
              data: [30, 25, 36, 30, 45, 35, 64, 52, 59, 36, 39],
              borderColor: '#f4c22b',
              backgroundColor: '#f4c22b',
              borderWidth: 5,
              tension: 0.4,
              order: 0
            }
          ]
        },
        options: {
          scales: {
            x: { ticks: { maxRotation: 0 } },
            y: { min: 0 }
          },
          plugins: {
            legend: colorTextLegend(),
            tooltip: {
              callbacks: {
                label: function (item) {
                  var y = item.raw;
                  return ' ' + item.dataset.label + ': ' + (typeof y !== 'undefined' ? y.toFixed(0) + ' views' : y);
                }
              }
            }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Candlestick chart (chartjs-chart-financial, linear time axis)
    // ---------------------------------------------------------------------
    var candleData = [
      {
        x: new Date(1538778600000),
        y: [6629.81, 6650.5, 6623.04, 6633.33]
      },
      {
        x: new Date(1538780400000),
        y: [6632.01, 6643.59, 6620, 6630.11]
      },
      {
        x: new Date(1538782200000),
        y: [6630.71, 6648.95, 6623.34, 6635.65]
      },
      {
        x: new Date(1538784000000),
        y: [6635.65, 6651, 6629.67, 6638.24]
      },
      {
        x: new Date(1538785800000),
        y: [6638.24, 6640, 6620, 6624.47]
      },
      {
        x: new Date(1538787600000),
        y: [6624.53, 6636.03, 6621.68, 6624.31]
      },
      {
        x: new Date(1538789400000),
        y: [6624.61, 6632.2, 6617, 6626.02]
      },
      {
        x: new Date(1538791200000),
        y: [6627, 6627.62, 6584.22, 6603.02]
      },
      {
        x: new Date(1538793000000),
        y: [6605, 6608.03, 6598.95, 6604.01]
      },
      {
        x: new Date(1538794800000),
        y: [6604.5, 6614.4, 6602.26, 6608.02]
      },
      {
        x: new Date(1538796600000),
        y: [6608.02, 6610.68, 6601.99, 6608.91]
      },
      {
        x: new Date(1538798400000),
        y: [6608.91, 6618.99, 6608.01, 6612]
      },
      {
        x: new Date(1538800200000),
        y: [6612, 6615.13, 6605.09, 6612]
      },
      {
        x: new Date(1538802000000),
        y: [6612, 6624.12, 6608.43, 6622.95]
      },
      {
        x: new Date(1538803800000),
        y: [6623.91, 6623.91, 6615, 6615.67]
      },
      {
        x: new Date(1538805600000),
        y: [6618.69, 6618.74, 6610, 6610.4]
      },
      {
        x: new Date(1538807400000),
        y: [6611, 6622.78, 6610.4, 6614.9]
      },
      {
        x: new Date(1538809200000),
        y: [6614.9, 6626.2, 6613.33, 6623.45]
      },
      {
        x: new Date(1538811000000),
        y: [6623.48, 6627, 6618.38, 6620.35]
      },
      {
        x: new Date(1538812800000),
        y: [6619.43, 6620.35, 6610.05, 6615.53]
      },
      {
        x: new Date(1538814600000),
        y: [6615.53, 6617.93, 6610, 6615.19]
      },
      {
        x: new Date(1538816400000),
        y: [6615.19, 6621.6, 6608.2, 6620]
      },
      {
        x: new Date(1538818200000),
        y: [6619.54, 6625.17, 6614.15, 6620]
      },
      {
        x: new Date(1538820000000),
        y: [6620.33, 6634.15, 6617.24, 6624.61]
      },
      {
        x: new Date(1538821800000),
        y: [6625.95, 6626, 6611.66, 6617.58]
      },
      {
        x: new Date(1538823600000),
        y: [6619, 6625.97, 6595.27, 6598.86]
      },
      {
        x: new Date(1538825400000),
        y: [6598.86, 6598.88, 6570, 6587.16]
      },
      {
        x: new Date(1538827200000),
        y: [6588.86, 6600, 6580, 6593.4]
      },
      {
        x: new Date(1538829000000),
        y: [6593.99, 6598.89, 6585, 6587.81]
      },
      {
        x: new Date(1538830800000),
        y: [6587.81, 6592.73, 6567.14, 6578]
      },
      {
        x: new Date(1538832600000),
        y: [6578.35, 6581.72, 6567.39, 6579]
      },
      {
        x: new Date(1538834400000),
        y: [6579.38, 6580.92, 6566.77, 6575.96]
      },
      {
        x: new Date(1538836200000),
        y: [6575.96, 6589, 6571.77, 6588.92]
      },
      {
        x: new Date(1538838000000),
        y: [6588.92, 6594, 6577.55, 6589.22]
      },
      {
        x: new Date(1538839800000),
        y: [6589.3, 6598.89, 6589.1, 6596.08]
      },
      {
        x: new Date(1538841600000),
        y: [6597.5, 6600, 6588.39, 6596.25]
      },
      {
        x: new Date(1538843400000),
        y: [6598.03, 6600, 6588.73, 6595.97]
      },
      {
        x: new Date(1538845200000),
        y: [6595.97, 6602.01, 6588.17, 6602]
      },
      {
        x: new Date(1538847000000),
        y: [6602, 6607, 6596.51, 6599.95]
      },
      {
        x: new Date(1538848800000),
        y: [6600.63, 6601.21, 6590.39, 6591.02]
      },
      {
        x: new Date(1538850600000),
        y: [6591.02, 6603.08, 6591, 6591]
      },
      {
        x: new Date(1538852400000),
        y: [6591, 6601.32, 6585, 6592]
      },
      {
        x: new Date(1538854200000),
        y: [6593.13, 6596.01, 6590, 6593.34]
      },
      {
        x: new Date(1538856000000),
        y: [6593.34, 6604.76, 6582.63, 6593.86]
      },
      {
        x: new Date(1538857800000),
        y: [6593.86, 6604.28, 6586.57, 6600.01]
      },
      {
        x: new Date(1538859600000),
        y: [6601.81, 6603.21, 6592.78, 6596.25]
      },
      {
        x: new Date(1538861400000),
        y: [6596.25, 6604.2, 6590, 6602.99]
      },
      {
        x: new Date(1538863200000),
        y: [6602.99, 6606, 6584.99, 6587.81]
      },
      {
        x: new Date(1538865000000),
        y: [6587.81, 6595, 6583.27, 6591.96]
      },
      {
        x: new Date(1538866800000),
        y: [6591.97, 6596.07, 6585, 6588.39]
      },
      {
        x: new Date(1538868600000),
        y: [6587.6, 6598.21, 6587.6, 6594.27]
      },
      {
        x: new Date(1538870400000),
        y: [6596.44, 6601, 6590, 6596.55]
      },
      {
        x: new Date(1538872200000),
        y: [6598.91, 6605, 6596.61, 6600.02]
      },
      {
        x: new Date(1538874000000),
        y: [6600.55, 6605, 6589.14, 6593.01]
      },
      {
        x: new Date(1538875800000),
        y: [6593.15, 6605, 6592, 6603.06]
      },
      {
        x: new Date(1538877600000),
        y: [6603.07, 6604.5, 6599.09, 6603.89]
      },
      {
        x: new Date(1538879400000),
        y: [6604.44, 6604.44, 6600, 6603.5]
      },
      {
        x: new Date(1538881200000),
        y: [6603.5, 6603.99, 6597.5, 6603.86]
      },
      {
        x: new Date(1538883000000),
        y: [6603.85, 6605, 6600, 6604.07]
      },
      {
        x: new Date(1538884800000),
        y: [6604.98, 6606, 6604.07, 6606]
      }
    ].map(function (d) {
      return { x: d.x.getTime(), o: d.y[0], h: d.y[1], l: d.y[2], c: d.y[3] };
    });
    AC.create(
      '#candlestick-chart-1',
      {
        type: 'candlestick',
        data: {
          datasets: [
            {
              label: 'Price',
              data: candleData,
              backgroundColors: { up: '#00b746', down: '#ef403c', unchanged: '#999999' },
              borderColors: { up: '#00b746', down: '#ef403c', unchanged: '#999999' },
              borderWidth: 1
            }
          ]
        },
        options: {
          scales: {
            x: timeAxis({ maxTicks: 10, scale: { offset: false, min: candleData[0].x - 1800000, max: candleData[candleData.length - 1].x + 1800000 } }),
            y: {
              ticks: {
                callback: function (value) {
                  return Number(value).toFixed(2);
                }
              }
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: timeTitle('dd MMM yyyy HH:mm'),
                label: function (item) {
                  var p = item.raw;
                  return [' Open: ' + p.o.toFixed(2), ' High: ' + p.h.toFixed(2), ' Low: ' + p.l.toFixed(2), ' Close: ' + p.c.toFixed(2)];
                }
              }
            }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Bubble chart
    // ---------------------------------------------------------------------
    function generateBubbleData(baseval, count, yrange) {
      var i = 0;
      var series = [];
      while (i < count) {
        var x = Math.floor(Math.random() * (750 - 1 + 1)) + 1;
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;
        var z = Math.floor(Math.random() * (75 - 15 + 1)) + 15;

        series.push([x, y, z]);
        baseval += DAY;
        i++;
      }
      return series;
    }

    var bubbleColors = ['#04a9f5', '#1de9b6', '#f4c22b', '#f44236'];
    var bubbleTooltip = function (xFormat) {
      return {
        callbacks: {
          label: function (item) {
            var x = xFormat ? fmtDate(item.raw.x, xFormat) : item.raw.x;
            return ' ' + item.dataset.label + ': (' + x + ', ' + item.raw.y + ') size ' + item.raw.z;
          }
        }
      };
    };

    AC.create(
      '#bubble-chart-1',
      {
        type: 'bubble',
        data: {
          datasets: ['Bubble1', 'Bubble2', 'Bubble3', 'Bubble4'].map(function (name, i) {
            return {
              label: name,
              data: toBubbles(
                generateBubbleData(new Date('11 Jul 2025 GMT').getTime(), 20, {
                  min: 10,
                  max: 60
                })
              ),
              backgroundColor: AC.alpha(bubbleColors[i], 0.8),
              borderColor: surface,
              borderWidth: 1,
              hoverBorderWidth: 2
            };
          })
        },
        options: {
          scales: {
            x: { type: 'linear', grid: { display: false }, ticks: { maxTicksLimit: 13 } },
            y: { min: 0, max: 70 }
          },
          plugins: { tooltip: bubbleTooltip() }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Bubble chart 3d (radial gradient fill, datetime x)
    // ---------------------------------------------------------------------
    function generateDatasehratheatbubble3d(baseval, count, yrange) {
      var i = 0;
      var series = [];
      while (i < count) {
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;
        var z = Math.floor(Math.random() * (75 - 15 + 1)) + 15;

        series.push([baseval, y, z]);
        baseval += DAY;
        i++;
      }
      return series;
    }

    function bubbleGradient(color) {
      return function (ctx) {
        if (ctx.type !== 'data' || !ctx.raw) return AC.alpha(color, 0.85);
        var chart = ctx.chart;
        var xs = chart.scales.x;
        var ys = chart.scales.y;
        if (!xs || !ys || !chart.chartArea) return AC.alpha(color, 0.85);
        var x = xs.getPixelForValue(ctx.raw.x);
        var y = ys.getPixelForValue(ctx.raw.y);
        var r = ctx.raw.r;
        var g = chart.ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
        g.addColorStop(0, AC.alpha(color, 0.35));
        g.addColorStop(1, AC.alpha(color, 0.95));
        return g;
      };
    }

    var bubble3dStart = new Date('11 Jul 2025 GMT').getTime();
    AC.create(
      '#bubble-chart-2',
      {
        type: 'bubble',
        data: {
          datasets: ['Product1', 'Product2', 'Product3', 'Product4'].map(function (name, i) {
            return {
              label: name,
              data: toBubbles(
                generateDatasehratheatbubble3d(bubble3dStart, 20, {
                  min: 10,
                  max: 60
                })
              ),
              backgroundColor: bubbleGradient(bubbleColors[i]),
              borderColor: surface,
              borderWidth: 1,
              hoverBorderWidth: 2
            };
          })
        },
        options: {
          scales: {
            x: timeAxis({ maxTicks: 10, scale: { min: bubble3dStart - DAY, max: bubble3dStart + 20 * DAY } }),
            y: { min: 0, max: 70 }
          },
          plugins: { tooltip: bubbleTooltip('dd MMM') }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Scatter chart (zoom xy)
    // ---------------------------------------------------------------------
    function toPoints(rows) {
      return rows.map(function (row) {
        return { x: row[0], y: row[1] };
      });
    }

    var scatterColors = ['#04a9f5', '#1de9b6', '#f44236', '#f4c22b', '#13c2c2'];
    var chart_scatter_chart_1 = AC.create(
      '#scatter-chart-1',
      {
        type: 'scatter',
        data: {
          datasets: [
            {
              label: 'SAMPLE A',
              data: toPoints([
                [16.4, 5.4],
                [21.7, 2],
                [25.4, 3],
                [19, 2],
                [10.9, 1],
                [13.6, 3.2],
                [10.9, 7.4],
                [10.9, 0],
                [10.9, 8.2],
                [16.4, 0],
                [16.4, 1.8],
                [13.6, 0.3],
                [13.6, 0],
                [29.9, 0],
                [27.1, 2.3],
                [16.4, 0],
                [13.6, 3.7],
                [10.9, 5.2],
                [16.4, 6.5],
                [10.9, 0],
                [24.5, 7.1],
                [10.9, 0],
                [8.1, 4.7],
                [19, 0],
                [21.7, 1.8],
                [27.1, 0],
                [24.5, 0],
                [27.1, 0],
                [29.9, 1.5],
                [27.1, 0.8],
                [22.1, 2]
              ])
            },
            {
              label: 'SAMPLE B',
              data: toPoints([
                [36.4, 13.4],
                [1.7, 11],
                [5.4, 8],
                [9, 17],
                [1.9, 4],
                [3.6, 12.2],
                [1.9, 14.4],
                [1.9, 9],
                [1.9, 13.2],
                [1.4, 7],
                [6.4, 8.8],
                [3.6, 4.3],
                [1.6, 10],
                [9.9, 2],
                [7.1, 15],
                [1.4, 0],
                [3.6, 13.7],
                [1.9, 15.2],
                [6.4, 16.5],
                [0.9, 10],
                [4.5, 17.1],
                [10.9, 10],
                [0.1, 14.7],
                [9, 10],
                [12.7, 11.8],
                [2.1, 10],
                [2.5, 10],
                [27.1, 10],
                [2.9, 11.5],
                [7.1, 10.8],
                [2.1, 12]
              ])
            },
            {
              label: 'SAMPLE C',
              data: toPoints([
                [21.7, 3],
                [23.6, 3.5],
                [24.6, 3],
                [29.9, 3],
                [21.7, 20],
                [23, 2],
                [10.9, 3],
                [28, 4],
                [27.1, 0.3],
                [16.4, 4],
                [13.6, 0],
                [19, 5],
                [22.4, 3],
                [24.5, 3],
                [32.6, 3],
                [27.1, 4],
                [29.6, 6],
                [31.6, 8],
                [21.6, 5],
                [20.9, 4],
                [22.4, 0],
                [32.6, 10.3],
                [29.7, 20.8],
                [24.5, 0.8],
                [21.4, 0],
                [21.7, 6.9],
                [28.6, 7.7],
                [15.4, 0],
                [18.1, 0],
                [33.4, 0],
                [16.4, 0]
              ])
            }
          ].map(function (ds, i) {
            ds.backgroundColor = scatterColors[i];
            ds.borderColor = scatterColors[i];
            ds.pointRadius = 5;
            ds.pointHoverRadius = 7;
            return ds;
          })
        },
        options: {
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                maxTicksLimit: 11,
                callback: function (val) {
                  return parseFloat(val).toFixed(1);
                }
              }
            },
            y: {
              ticks: {
                maxTicksLimit: 8,
                callback: function (val) {
                  return parseFloat(val).toFixed(1);
                }
              }
            }
          },
          plugins: {
            zoom: zoomOptions('xy')
          }
        }
      },
      { height: 350 }
    );
    resetOnDoubleClick(chart_scatter_chart_1);

    // ---------------------------------------------------------------------
    // Scatter chart datetime (zoom xy)
    // ---------------------------------------------------------------------
    function generateDayWiseTimeSeries(baseval, count, yrange) {
      var i = 0;
      var series = [];
      while (i < count) {
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;

        series.push([baseval, y]);
        baseval += DAY;
        i++;
      }
      return series;
    }

    var scatterStart = new Date('11 Jul 2025 GMT').getTime();
    var chart_scatter_chart_2 = AC.create(
      '#scatter-chart-2',
      {
        type: 'scatter',
        data: {
          datasets: [
            { name: 'TEAM 1', count: 20 },
            { name: 'TEAM 2', count: 20 },
            { name: 'TEAM 3', count: 30 },
            { name: 'TEAM 4', count: 10 },
            { name: 'TEAM 5', count: 30 }
          ].map(function (s, i) {
            return {
              label: s.name,
              data: toPoints(
                generateDayWiseTimeSeries(scatterStart, s.count, {
                  min: 10,
                  max: 60
                })
              ),
              backgroundColor: scatterColors[i],
              borderColor: scatterColors[i],
              pointRadius: 5,
              pointHoverRadius: 7
            };
          })
        },
        options: {
          scales: {
            x: timeAxis({ maxTicks: 8, scale: { grid: { display: true } } }),
            y: { max: 70 }
          },
          plugins: {
            tooltip: { callbacks: { title: timeTitle('dd MMM yyyy') } },
            zoom: zoomOptions('xy')
          }
        }
      },
      { height: 350 }
    );
    resetOnDoubleClick(chart_scatter_chart_2);

    // ---------------------------------------------------------------------
    // Heatmap chart (chartjs-chart-matrix, shades of one colour)
    // ---------------------------------------------------------------------
    function generateDatasehratheat(count, yrange) {
      var i = 0;
      var series = [];
      while (i < count) {
        var x = 'w' + (i + 1).toString();
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;

        series.push({
          x: x,
          y: y
        });
        i++;
      }
      return series;
    }

    // [{ name, data: [{ x, y }] }] -> matrix cells [{ x, y: name, v }]
    function toCells(series) {
      var cells = [];
      series.forEach(function (s) {
        s.data.forEach(function (p) {
          cells.push({ x: p.x, y: s.name, v: p.y });
        });
      });
      return cells;
    }

    var heatTooltip = {
      callbacks: {
        title: function (items) {
          return items.length ? items[0].raw.y : '';
        },
        label: function (item) {
          return ' ' + item.raw.x + ': ' + item.raw.v;
        }
      }
    };

    var heat1Rows = ['Metric1', 'Metric2', 'Metric3', 'Metric4', 'Metric5', 'Metric6', 'Metric7', 'Metric8', 'Metric9'];
    var heat1Cols = [];
    for (var hc = 1; hc <= 12; hc++) heat1Cols.push('w' + hc);
    AC.create(
      '#heatmap-chart-1',
      {
        type: 'matrix',
        data: {
          datasets: [
            {
              label: 'Heatmap',
              data: toCells(
                heat1Rows.map(function (name) {
                  return {
                    name: name,
                    data: generateDatasehratheat(12, {
                      min: 0,
                      max: 90
                    })
                  };
                })
              ),
              backgroundColor: function (ctx) {
                var v = ctx.raw ? ctx.raw.v : 0;
                return AC.alpha('#04a9f5', 0.12 + 0.88 * (v / 90));
              },
              borderWidth: 0,
              width: cellWidth(heat1Cols.length),
              height: cellHeight(heat1Rows.length)
            }
          ]
        },
        options: {
          scales: {
            x: { type: 'category', labels: heat1Cols, offset: true, grid: { display: false } },
            y: { type: 'category', labels: heat1Rows, offset: true, reverse: true, grid: { display: false } }
          },
          plugins: {
            legend: { display: false },
            tooltip: heatTooltip
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Heatmap chart rounded (colour ranges + value labels)
    // ---------------------------------------------------------------------
    function generateDatasehrat(count, yrange) {
      var i = 0;
      var series = [];
      while (i < count) {
        var x = (i + 1).toString();
        var y = Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min;

        series.push({
          x: x,
          y: y
        });
        i++;
      }
      return series;
    }

    var heatRanges = [
      { from: 0, to: 50, color: '#f4c22b' },
      { from: 51, to: 100, color: '#f44236' }
    ];
    function heatRangeColor(v) {
      for (var i = 0; i < heatRanges.length; i++) {
        if (v >= heatRanges[i].from && v <= heatRanges[i].to) return heatRanges[i].color;
      }
      return heatRanges[heatRanges.length - 1].color;
    }

    var heat2Rows = ['Metric1', 'Metric2', 'Metric3', 'Metric4', 'Metric5', 'Metric6', 'Metric7', 'Metric8', 'Metric9'];
    var heat2Cols = [];
    for (var hc2 = 1; hc2 <= 15; hc2++) heat2Cols.push(String(hc2));
    var heat2Width = cellWidth(heat2Cols.length);
    var heat2Height = cellHeight(heat2Rows.length);
    AC.create(
      '#heatmap-chart-2',
      {
        type: 'matrix',
        data: {
          datasets: [
            {
              label: 'Heatmap',
              data: toCells(
                heat2Rows.map(function (name) {
                  return {
                    name: name,
                    data: generateDatasehrat(15, {
                      min: 0,
                      max: 90
                    })
                  };
                })
              ),
              backgroundColor: function (ctx) {
                return heatRangeColor(ctx.raw ? ctx.raw.v : 0);
              },
              borderWidth: 0,
              width: heat2Width,
              height: heat2Height,
              borderRadius: function (ctx) {
                return Math.min(30, Math.min(heat2Width(ctx), heat2Height(ctx)) / 2);
              }
            }
          ]
        },
        options: {
          scales: {
            x: { type: 'category', labels: heat2Cols, offset: true, grid: { display: false } },
            y: { type: 'category', labels: heat2Rows, offset: true, reverse: true, grid: { display: false } }
          },
          plugins: {
            legend: {
              position: 'top',
              onClick: function () {},
              labels: {
                usePointStyle: true,
                pointStyle: 'rectRounded',
                generateLabels: function () {
                  return heatRanges.map(function (r) {
                    return {
                      text: r.from + ' - ' + r.to,
                      fillStyle: r.color,
                      strokeStyle: r.color,
                      lineWidth: 0,
                      pointStyle: 'rectRounded',
                      hidden: false,
                      fontColor: AC.color('text')
                    };
                  });
                }
              }
            },
            tooltip: heatTooltip,
            valueLabels: {
              display: true,
              size: 10,
              formatter: function (value) {
                return value.v;
              }
            }
          }
        }
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Pie chart
    // ---------------------------------------------------------------------
    var pieColors = ['#04a9f5', '#1de9b6', '#13c2c2', '#f4c22b', '#f44236'];
    AC.create(
      '#pie-chart-1',
      {
        type: 'pie',
        data: {
          labels: ['Team A', 'Team B', 'Team C', 'Team D', 'Team E'],
          datasets: [{ data: [44, 55, 13, 43, 22], backgroundColor: pieColors }]
        },
        options: {
          layout: { padding: 8 },
          plugins: { valueLabels: { display: true } }
        }
      },
      { height: 320 }
    );

    // ---------------------------------------------------------------------
    // Donut chart
    // ---------------------------------------------------------------------
    AC.create(
      '#pie-chart-2',
      {
        type: 'doughnut',
        data: {
          labels: ['series-1', 'series-2', 'series-3', 'series-4', 'series-5'],
          datasets: [{ data: [44, 55, 41, 17, 15], backgroundColor: pieColors }]
        },
        options: {
          cutout: '62%',
          layout: { padding: 8 },
          plugins: { valueLabels: { display: true } }
        }
      },
      { height: 320 }
    );

    // ---------------------------------------------------------------------
    // Radial bar
    // ---------------------------------------------------------------------
    AC.radial('#radialBar-chart-1', {
      values: [70],
      colors: ['#04a9f5'],
      labels: ['Cricket'],
      height: 350,
      cutout: '84%',
      rounded: false,
      text: 'Cricket',
      textColor: '#04a9f5',
      textSize: 20,
      sub: '70%'
    });

    // ---------------------------------------------------------------------
    // Radial bar custom angle (270 degrees, one ring per series, legend on the left)
    // ---------------------------------------------------------------------
    var radialColors = ['#04a9f5', '#1de9b6', '#f4c22b', '#f44236'];
    AC.radial('#radialBar-chart-2', {
      values: [76, 67, 61, 90],
      colors: radialColors,
      labels: ['Vimeo', 'Messenger', 'Facebook', 'LinkedIn'],
      height: 350,
      cutout: '30%',
      circumference: 270,
      rotation: 0,
      rounded: false,
      options: {
        plugins: {
          legend: AC.merge(
            {
              display: true,
              position: 'left',
              align: 'start',
              onClick: function () {}
            },
            colorTextLegend(
              function (ds) {
                return ds.label + ':  ' + ds.data[0];
              },
              function (ds, i) {
                return radialColors[i];
              }
            )
          )
        }
      }
    });

    // ---------------------------------------------------------------------
    // Radar chart
    // ---------------------------------------------------------------------
    AC.create(
      '#radar-chart-1',
      {
        type: 'radar',
        data: {
          labels: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          datasets: [
            {
              label: 'Series 1',
              data: [20, 100, 40, 30, 50, 80, 33],
              borderColor: '#f44236',
              backgroundColor: AC.alpha('#f44236', 0.2),
              borderWidth: 2,
              tension: 0,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: surface,
              pointBorderColor: '#f44236',
              pointBorderWidth: 2
            }
          ]
        },
        options: {
          scales: {
            r: {
              min: 0,
              max: 140,
              ticks: {
                stepSize: 20,
                callback: function (val, i) {
                  return i % 2 === 1 ? val : '';
                }
              }
            }
          },
          plugins: {
            legend: { display: false },
            bands: { color: bandColor }
          }
        },
        plugins: [bandsPlugin]
      },
      { height: 350 }
    );

    // ---------------------------------------------------------------------
    // Radar chart multiple series
    // ---------------------------------------------------------------------
    var radarColors = ['#04a9f5', '#1de9b6', '#f44236'];
    var chart_radar_chart_2 = AC.create(
      '#radar-chart-2',
      {
        type: 'radar',
        data: {
          labels: ['2025', '2025', '2022', '2023', '2024', '2025'],
          datasets: [
            { label: 'Series 1', data: [80, 50, 30, 40, 100, 20] },
            { label: 'Series 2', data: [20, 30, 40, 80, 20, 80] },
            { label: 'Series 3', data: [44, 76, 78, 13, 43, 10] }
          ].map(function (ds, i) {
            ds.borderColor = radarColors[i];
            ds.backgroundColor = AC.alpha(radarColors[i], 0.7);
            ds.borderWidth = 0;
            ds.tension = 0;
            ds.fill = true;
            ds.pointRadius = 0;
            ds.pointHoverRadius = 4;
            ds.pointBackgroundColor = radarColors[i];
            return ds;
          })
        },
        options: {
          scales: {
            r: { min: 0, max: 100, ticks: { stepSize: 20 } }
          }
        }
      },
      { height: 350 }
    );

    // Randomise the multi-series radar (not wired to a control by default)
    // eslint-disable-next-line no-unused-vars
    function update() {
      function randomSeries() {
        var arr = [];
        for (var i = 0; i < 6; i++) {
          arr.push(Math.floor(Math.random() * 100));
        }
        return arr;
      }
      if (!chart_radar_chart_2) return;
      chart_radar_chart_2.data.datasets.forEach(function (ds) {
        ds.data = randomSeries();
      });
      chart_radar_chart_2.update();
    }
  })();
}, 700);
