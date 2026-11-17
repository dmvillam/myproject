/**
=========================================================================
Template Name: Admindek - Admin Template
Author: DashboardPack
Support: https://dashboardpack.com/
File: chart-theme.js
Description: Shared Chart.js (MIT) theme preset for every chart in the
             template. Load it right after chart.umd.min.js.

  - Sets Chart.defaults from the template's CSS variables (font, text,
    grid, surface and palette colours).
  - Re-reads those colours and repaints every chart when the customizer
    switches dark/light mode, RTL/LTR or the preset colour.
  - Exposes window.AdmindekChart with small helpers used by the page
    scripts: create(), radial(), sparkline(), gradient(), alpha(),
    color() and palette().
=========================================================================
*/
(function () {
  'use strict';

  if (typeof window.Chart === 'undefined') return;
  var Chart = window.Chart;
  var merge = Chart.helpers.merge;
  var baseGenerateLabels = Chart.defaults.plugins.legend.labels.generateLabels;
  var baseLabelColor = Chart.defaults.plugins.tooltip.callbacks.labelColor;

  // Legend/tooltip swatches: line and radar series use their line colour, because their fill is
  // often a fading area gradient (or the faint default fill) that would look empty in the swatch.
  function solidSwatch(fill, stroke, isLine) {
    return isLine && typeof stroke === 'string' && stroke !== 'transparent' ? stroke : fill;
  }
  function isLineDataset(chart, index) {
    var meta = chart.getDatasetMeta(index);
    return meta && (meta.type === 'line' || meta.type === 'radar');
  }

  // ---------------------------------------------------------------------
  // Theme tokens (read from CSS variables on <body>)
  // ---------------------------------------------------------------------
  var theme = {};

  function cssVar(name, fallback) {
    var value = getComputedStyle(document.body || document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  function isDark() {
    return !!document.body && document.body.getAttribute('data-pc-theme') === 'dark';
  }

  function isRtl() {
    return (
      document.documentElement.getAttribute('dir') === 'rtl' ||
      (!!document.body && document.body.getAttribute('data-pc-direction') === 'rtl')
    );
  }

  function readTheme() {
    var dark = isDark();
    var card = document.querySelector('.card');
    var surface = (card && getComputedStyle(card).getPropertyValue('--bs-card-bg').trim()) || (dark ? '#2b2c2f' : '#ffffff');
    theme = {
      dark: dark,
      rtl: isRtl(),
      font: cssVar('--bs-body-font-family', "'Inter', sans-serif"),
      text: cssVar('--bs-body-color', dark ? '#bfbfbf' : '#888888'),
      heading: cssVar('--pc-heading-color', dark ? 'rgba(255, 255, 255, 0.8)' : '#1d2630'),
      grid: dark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(29, 38, 48, 0.07)',
      border: cssVar('--bs-border-color', dark ? '#46484c' : '#f1f1f1'),
      surface: surface,
      track: dark ? 'rgba(255, 255, 255, 0.08)' : '#eef0f3',
      tooltipBg: dark ? '#35363a' : 'rgba(29, 38, 48, 0.94)',
      tooltipText: dark ? 'rgba(255, 255, 255, 0.85)' : '#ffffff',
      tooltipBorder: dark ? '#46484c' : 'rgba(29, 38, 48, 0.94)',
      primary: cssVar('--bs-primary', '#4680ff'),
      secondary: cssVar('--bs-secondary', '#5b6b79'),
      success: cssVar('--bs-success', '#2ecc71'),
      danger: cssVar('--bs-danger', '#e74c3c'),
      warning: cssVar('--bs-warning', '#f1c40f'),
      info: cssVar('--bs-cyan', '#3ebfea'),
      indigo: cssVar('--bs-indigo', '#7c4dff'),
      teal: cssVar('--bs-teal', '#1abc9c'),
      orange: cssVar('--bs-orange', '#fd7e14'),
      pink: cssVar('--bs-pink', '#e83e8c'),
      purple: cssVar('--bs-purple', '#9b59b6')
    };
    return theme;
  }

  /** Current value of a theme token: color('primary'), color('text'), color('track') ... */
  function color(name) {
    return theme[name] !== undefined ? theme[name] : name;
  }

  /** Default series palette, starting with the active preset colour. */
  function palette() {
    return [theme.primary, theme.success, theme.warning, theme.danger, theme.indigo, theme.info, theme.orange, theme.pink];
  }

  /** '#4680ff' + 0.2 -> 'rgba(70, 128, 255, 0.2)'. Accepts #rgb, #rrggbb, rgb() and rgba(). */
  function alpha(input, a) {
    var c = String(color(input)).trim();
    var r, g, b;
    if (c.charAt(0) === '#') {
      var hex = c.slice(1);
      if (hex.length === 3) hex = hex.replace(/(.)/g, '$1$1');
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else {
      var m = c.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
      if (!m) return c;
      r = +m[1];
      g = +m[2];
      b = +m[3];
    }
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')';
  }

  /**
   * Scriptable canvas gradient across the chart area.
   *   gradient('#4680ff')                      -> vertical fade 0.4 -> 0 (area fills)
   *   gradient('#4680ff', { from: 0.6, to: 0.05 })
   *   gradient(['#1de9b6', '#1dc4e9'])          -> two-colour gradient (bars, rings)
   *   gradient([...], { direction: 'horizontal' })
   * Colours may be theme token names ('primary') and are re-read on theme change.
   */
  function gradient(colors, opts) {
    opts = opts || {};
    return function (ctx) {
      var chart = ctx.chart;
      var area = chart.chartArea;
      var list = Array.isArray(colors) ? colors : [colors];
      var stops =
        list.length > 1
          ? list.map(function (c) {
              return color(c);
            })
          : [alpha(list[0], opts.from !== undefined ? opts.from : 0.4), alpha(list[0], opts.to !== undefined ? opts.to : 0)];
      if (!area) return stops[0];
      var horizontal = opts.direction === 'horizontal';
      var g = horizontal
        ? chart.ctx.createLinearGradient(area.left, 0, area.right, 0)
        : chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
      stops.forEach(function (s, i) {
        g.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), s);
      });
      return g;
    };
  }

  // ---------------------------------------------------------------------
  // Chart.defaults
  // ---------------------------------------------------------------------
  function set(obj, path, value) {
    var keys = path.split('.');
    var last = keys.pop();
    keys.forEach(function (k) {
      if (!obj[k] || typeof obj[k] !== 'object') obj[k] = {};
      obj = obj[k];
    });
    obj[last] = value;
  }

  function applyDefaults() {
    var d = Chart.defaults;
    d.font.family = theme.font;
    d.font.size = 12;
    d.color = theme.text;
    d.borderColor = theme.grid;
    d.animation.duration = 800;
    d.animation.easing = 'easeOutQuart';

    // Scales: subtle horizontal grid, no axis lines, no tick marks
    d.scale.border.display = false;
    d.scale.grid.color = theme.grid;
    d.scale.grid.drawTicks = false;
    d.scale.grid.tickLength = 0;
    d.scale.ticks.padding = 8;
    d.scale.ticks.color = theme.text;
    set(d.scales.category, 'grid.display', false); // no vertical grid on line/bar charts
    set(d.scales.radialLinear, 'grid.color', theme.grid);
    set(d.scales.radialLinear, 'angleLines.color', theme.grid);
    set(d.scales.radialLinear, 'pointLabels.color', theme.text);
    set(d.scales.radialLinear, 'ticks.backdropColor', 'transparent');

    // Elements
    d.elements.line.tension = 0.4;
    d.elements.line.borderWidth = 2;
    d.elements.line.borderCapStyle = 'round';
    d.elements.point.radius = 0;
    d.elements.point.hoverRadius = 5;
    d.elements.point.hitRadius = 12;
    d.elements.point.borderWidth = 2;
    d.elements.point.hoverBorderWidth = 2;
    d.elements.point.pointStyle = 'circle';
    d.elements.bar.borderRadius = 4;
    d.elements.bar.borderSkipped = 'start';
    d.elements.arc.borderWidth = 2;
    d.elements.arc.borderColor = theme.surface;
    d.elements.arc.hoverOffset = 4;

    // Legend
    var legend = d.plugins.legend;
    legend.position = 'bottom';
    legend.rtl = theme.rtl;
    legend.textDirection = theme.rtl ? 'rtl' : 'ltr';
    legend.labels.color = theme.text;
    legend.labels.usePointStyle = true;
    legend.labels.pointStyle = 'circle';
    legend.labels.boxWidth = 8;
    legend.labels.boxHeight = 8;
    legend.labels.padding = 16;
    legend.labels.font = { size: 12 };
    legend.labels.generateLabels = function (chart) {
      return baseGenerateLabels(chart).map(function (item) {
        if (item.datasetIndex !== undefined) {
          item.fillStyle = solidSwatch(item.fillStyle, item.strokeStyle, isLineDataset(chart, item.datasetIndex));
        }
        return item;
      });
    };

    // Tooltip
    var tip = d.plugins.tooltip;
    tip.rtl = theme.rtl;
    tip.textDirection = theme.rtl ? 'rtl' : 'ltr';
    tip.backgroundColor = theme.tooltipBg;
    tip.titleColor = theme.tooltipText;
    tip.bodyColor = theme.tooltipText;
    tip.footerColor = theme.tooltipText;
    tip.borderColor = theme.tooltipBorder;
    tip.borderWidth = 1;
    tip.padding = 10;
    tip.cornerRadius = 6;
    tip.caretSize = 5;
    tip.boxPadding = 4;
    tip.boxWidth = 8;
    tip.boxHeight = 8;
    tip.usePointStyle = true;
    tip.titleFont = { weight: '600', size: 12 };
    tip.bodyFont = { size: 12 };
    tip.titleMarginBottom = 6;
    tip.callbacks.labelColor = function (item) {
      var c = baseLabelColor.call(this, item);
      var line = isLineDataset(item.chart, item.datasetIndex);
      var fill = solidSwatch(c.backgroundColor, c.borderColor, line);
      return merge(c, { backgroundColor: fill, borderColor: line ? fill : c.borderColor });
    };

    // Shared (index) tooltips on cartesian charts: one tooltip lists every series at that x
    ['line', 'bar'].forEach(function (type) {
      Chart.overrides[type].interaction = { mode: 'index', intersect: false };
    });
  }

  // ---------------------------------------------------------------------
  // Plugins (tiny, in-house)
  // ---------------------------------------------------------------------

  // Centre text for doughnut gauges: options.plugins.centerText = { text, sub, color, size }
  // text/sub may be functions (chart) => string.
  var centerTextPlugin = {
    id: 'centerText',
    defaults: { text: null, sub: null, color: null, subColor: null, size: null, weight: '600' },
    afterDraw: function (chart, args, opts) {
      if (!opts || opts.text === null || opts.text === undefined) return;
      var area = chart.chartArea;
      var meta = chart.getDatasetMeta(0);
      var arc = meta && meta.data && meta.data[0];
      var cx = arc ? arc.x : (area.left + area.right) / 2;
      var cy = arc ? arc.y : (area.top + area.bottom) / 2;
      var inner = arc ? arc.innerRadius : Math.min(area.width, area.height) / 3;
      var text = typeof opts.text === 'function' ? opts.text(chart) : String(opts.text);
      var sub = typeof opts.sub === 'function' ? opts.sub(chart) : opts.sub;
      var size = opts.size || Math.max(12, Math.min(28, Math.round(inner * 0.42)));
      var ctx = chart.ctx;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = opts.color || theme.heading;
      ctx.font = opts.weight + ' ' + size + 'px ' + theme.font;
      ctx.fillText(text, cx, sub ? cy - size * 0.35 : cy);
      if (sub) {
        ctx.fillStyle = opts.subColor || theme.text;
        ctx.font = '400 ' + Math.max(10, Math.round(size * 0.5)) + 'px ' + theme.font;
        ctx.fillText(sub, cx, cy + size * 0.55);
      }
      ctx.restore();
    }
  };

  // Value labels on bars / slices: options.plugins.valueLabels = { display: true, formatter, color }
  var valueLabelsPlugin = {
    id: 'valueLabels',
    defaults: { display: false, color: '#ffffff', formatter: null, size: 11 },
    afterDatasetsDraw: function (chart, args, opts) {
      if (!opts || !opts.display) return;
      var ctx = chart.ctx;
      ctx.save();
      ctx.font = '600 ' + opts.size + 'px ' + theme.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      chart.data.datasets.forEach(function (ds, di) {
        var meta = chart.getDatasetMeta(di);
        if (meta.hidden) return;
        var total = 0;
        if (meta.type === 'pie' || meta.type === 'doughnut' || meta.type === 'polarArea') {
          ds.data.forEach(function (v, i) {
            if (chart.getDataVisibility(i)) total += +v || 0;
          });
        }
        meta.data.forEach(function (el, i) {
          if (meta.type !== 'bar' && !chart.getDataVisibility(i)) return;
          var value = ds.data[i];
          if (value === null || value === undefined) return;
          var label = opts.formatter
            ? opts.formatter(value, { chart: chart, datasetIndex: di, dataIndex: i, total: total })
            : total
              ? ((value / total) * 100).toFixed(1) + '%'
              : value;
          if (label === '' || label === null) return;
          var pos = el.tooltipPosition(true);
          if (meta.type === 'bar' && el.base !== undefined) {
            pos = el.horizontal ? { x: (el.x + el.base) / 2, y: el.y } : { x: el.x, y: (el.y + el.base) / 2 };
          }
          ctx.fillStyle = typeof opts.color === 'function' ? opts.color({ datasetIndex: di, dataIndex: i }) : opts.color;
          ctx.fillText(label, pos.x, pos.y);
        });
      });
      ctx.restore();
    }
  };

  Chart.register(centerTextPlugin, valueLabelsPlugin);

  // ---------------------------------------------------------------------
  // Helpers used by the page scripts
  // ---------------------------------------------------------------------

  /**
   * Create a chart inside a container element (the page keeps a plain <div> target).
   *   AdmindekChart.create('#bar-chart', { type: 'bar', data, options }, { height: 250 })
   * - target: selector, element or <canvas>. Returns null when the element is missing.
   * - height (px or CSS length): fixes the container height (maintainAspectRatio off).
   * - width  (px): fixes the container width (tiny inline charts).
   * Re-creating a chart in the same container destroys the previous one.
   */
  function create(target, config, opts) {
    opts = opts || {};
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return null;
    var canvas = el.tagName === 'CANVAS' ? el : el.querySelector(':scope > canvas.admindek-chart');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'admindek-chart';
      canvas.setAttribute('role', 'img');
      var label = el.getAttribute('aria-label') || opts.label;
      if (label) canvas.setAttribute('aria-label', label);
      el.appendChild(canvas);
    }
    var existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    var box = el.tagName === 'CANVAS' ? el.parentElement : el;
    box.style.position = 'relative';
    if (opts.height !== undefined) box.style.height = typeof opts.height === 'number' ? opts.height + 'px' : opts.height;
    if (opts.width !== undefined) {
      box.style.width = typeof opts.width === 'number' ? opts.width + 'px' : opts.width;
      if (getComputedStyle(box).display === 'inline') box.style.display = 'inline-block';
    }

    config.options = config.options || {};
    if (opts.height !== undefined && config.options.maintainAspectRatio === undefined) {
      config.options.maintainAspectRatio = false;
    }
    return new Chart(canvas, config);
  }

  /** Options for axis-less, legend-less, tooltip-less sparklines. Merge extra options in. */
  function sparkline(extra) {
    var base = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 600 },
      layout: { padding: 2 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
      elements: { point: { radius: 0, hoverRadius: 0 }, line: { borderWidth: 2 } }
    };
    return extra ? merge(base, extra) : base;
  }

  /**
   * Radial progress / gauge: a doughnut per ring with an optional centre label.
   *   AdmindekChart.radial('#goal', {
   *     values: [76], colors: ['success'], labels: ['Completed'],
   *     height: 250, cutout: '72%', circumference: 360, rotation: 0,
   *     text: '76%', sub: 'Completed', max: 100, rounded: true
   *   })
   * values: one number per ring (outer ring first). text/sub: centre label (string or fn(chart)).
   */
  function radial(target, o) {
    o = o || {};
    var values = o.values || [];
    var max = o.max || 100;
    var colors = o.colors || palette();
    var labels = o.labels || values.map(function (v, i) {
      return 'Series ' + (i + 1);
    });
    var datasets = values.map(function (v, i) {
      var c = colors[i % colors.length];
      var fill = function (ctx) {
        if (ctx.dataIndex !== 0) return o.trackColor ? color(o.trackColor) : theme.track;
        return typeof c === 'function' ? c(ctx) : color(c);
      };
      return {
        label: labels[i],
        data: [v, Math.max(0, max - v)],
        backgroundColor: fill,
        hoverBackgroundColor: fill,
        borderWidth: 0,
        borderRadius: o.rounded === false ? 0 : values.length > 1 ? 8 : 20,
        hoverOffset: 0,
        spacing: 0,
        weight: 1
      };
    });
    var cfg = {
      type: 'doughnut',
      data: { labels: [labels[0] || '', ''], datasets: datasets },
      options: merge(
        {
          cutout: o.cutout || (values.length > 1 ? '35%' : '72%'),
          circumference: o.circumference || 360,
          rotation: o.rotation || 0,
          animation: { animateRotate: true },
          layout: { padding: o.padding !== undefined ? o.padding : 4 },
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: o.tooltip !== false,
              filter: function (item) {
                return item.dataIndex === 0;
              },
              callbacks: {
                label: function (item) {
                  return ' ' + item.dataset.label + ': ' + item.raw + (o.suffix !== undefined ? o.suffix : '%');
                }
              }
            },
            centerText: { text: o.text !== undefined ? o.text : null, sub: o.sub || null, size: o.textSize || null, color: o.textColor || null }
          }
        },
        o.options || {}
      )
    };
    // Rings: give every dataset a gap so concentric rings read as separate tracks
    if (values.length > 1) {
      datasets.forEach(function (ds) {
        ds.borderWidth = 3;
        ds.borderColor = function () {
          return theme.surface;
        };
      });
    }
    return create(target, cfg, { height: o.height, width: o.width, label: o.label });
  }

  // ---------------------------------------------------------------------
  // Live theme switching (dark/light, RTL, preset colour)
  // ---------------------------------------------------------------------
  function each(fn) {
    Object.keys(Chart.instances).forEach(function (k) {
      fn(Chart.instances[k]);
    });
  }

  // Chart.js copies the scale defaults into each chart's config when the chart is created,
  // so colours that came from the previous theme are swapped for the new ones here.
  function swapColors(obj, map, depth) {
    if (!obj || typeof obj !== 'object' || depth > 4) return;
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      if (typeof v === 'string' && Object.prototype.hasOwnProperty.call(map, v)) obj[k] = map[v];
      else if (v && typeof v === 'object' && !Array.isArray(v)) swapColors(v, map, depth + 1);
    });
  }

  function refresh() {
    var prev = theme;
    readTheme();
    applyDefaults();
    var map = {};
    Object.keys(theme).forEach(function (k) {
      if (typeof prev[k] === 'string' && prev[k] !== theme[k] && k !== 'font') map[prev[k]] = theme[k];
    });
    each(function (chart) {
      if (Object.keys(map).length) swapColors(chart.config.options.scales, map, 0);
      chart.update('none');
    });
  }

  readTheme();
  applyDefaults();

  function watch() {
    var pending = null;
    var observer = new MutationObserver(function () {
      if (pending) return;
      pending = requestAnimationFrame(function () {
        pending = null;
        refresh();
      });
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-pc-theme', 'data-pc-direction', 'data-pc-preset'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    // Themes are applied by inline scripts at the end of <body>; pick them up once parsing is done.
    refresh();
  }
  if (document.body) watch();
  else document.addEventListener('DOMContentLoaded', watch);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);

  // Charts inside tabs, modals, collapses and dropdowns: resize once they are shown
  ['shown.bs.tab', 'shown.bs.modal', 'shown.bs.collapse', 'shown.bs.offcanvas', 'shown.bs.dropdown'].forEach(function (evt) {
    document.addEventListener(evt, function () {
      each(function (chart) {
        chart.resize();
      });
    });
  });

  window.AdmindekChart = {
    create: create,
    radial: radial,
    sparkline: sparkline,
    gradient: gradient,
    alpha: alpha,
    color: color,
    palette: palette,
    refresh: refresh,
    merge: merge
  };
})();
