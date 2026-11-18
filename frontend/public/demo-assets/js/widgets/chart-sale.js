'use strict';
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    AdmindekChart.radial('#chart-sale', {
      values: [85],
      labels: ['Sales'],
      colors: [AdmindekChart.gradient(['#1de9b6', '#1dc4e9'], { direction: 'horizontal' })],
      height: 220,
      cutout: '89%',
      padding: 26,
      text: '85',
      textSize: 36,
      textColor: null,
      options: { plugins: { centerText: { weight: '400' } } }
    });
  }, 500);
});
