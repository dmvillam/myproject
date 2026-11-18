/**
=========================================================================
File: map-google.js
Description: Google Maps examples for chart/map-gmap.html.
  Without an API key (assets/js/config.js -> googleMapsApiKey) every
  example keeps its static preview. With a key, the Maps JavaScript API
  is loaded with the documented script tag and each preview is replaced
  by the interactive map.
=========================================================================
*/
'use strict';
(function () {
  var config = window.AdmindekConfig || {};
  var key = String(config.googleMapsApiKey || '').trim();
  var examples = document.querySelectorAll('[data-gmap-example]');
  if (!key || !examples.length) return; // keep the previews

  var builders = {
    // Basic map: same centre and zoom as the preview
    basic: function (el) {
      new google.maps.Map(el, {
        center: { lat: -34.397, lng: 150.644 },
        zoom: 8
      });
    },
    // Marker with an info window
    marker: function (el) {
      var position = { lat: 47.6205, lng: -122.3493 };
      var map = new google.maps.Map(el, {
        center: position,
        zoom: 12,
        mapId: config.googleMapsMapId || 'DEMO_MAP_ID'
      });
      var info = new google.maps.InfoWindow({
        content: '<strong>Space Needle</strong><br>400 Broad St, Seattle, WA'
      });
      var marker = new google.maps.marker.AdvancedMarkerElement({ map: map, position: position, title: 'Space Needle' });
      marker.addListener('click', function () {
        info.open({ anchor: marker, map: map });
      });
      info.open({ anchor: marker, map: map });
    }
  };

  window.admindekInitGoogleMaps = function () {
    examples.forEach(function (example) {
      var build = builders[example.getAttribute('data-gmap-example')];
      var canvas = example.querySelector('.gmap-canvas');
      if (!build || !canvas) return;
      example.classList.add('is-live');
      build(canvas);
    });
  };

  var script = document.createElement('script');
  script.src =
    'https://maps.googleapis.com/maps/api/js?key=' +
    encodeURIComponent(key) +
    '&libraries=marker&loading=async&callback=admindekInitGoogleMaps&v=weekly';
  script.async = true;
  script.onerror = function () {
    console.warn('Google Maps could not be loaded: check googleMapsApiKey in assets/js/config.js.');
  };
  document.head.appendChild(script);
})();
