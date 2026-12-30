// Restores elementorFrontend.waypoint (removed in Elementor 3.x) for the Consultio counter/progress widgets.
(function ($) {
  if (!$) return;
  $(window).on('elementor/frontend/init', function () {
    var ef = window.elementorFrontend;
    if (!ef || typeof ef.waypoint === 'function') return;
    ef.waypoint = function ($el, callback, options) {
      var opts = options || {};
      var bottom = parseInt(opts.offset, 10);
      var margin = isNaN(bottom) ? '0px' : '0px 0px ' + Math.max(0, bottom - 100) + '% 0px';
      $el.each(function () {
        var el = this;
        if (!('IntersectionObserver' in window)) return callback.call(el);
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            callback.call(el);
            if (opts.triggerOnce !== false) io.disconnect();
          });
        }, { rootMargin: margin });
        io.observe(el);
      });
      return $el;
    };
  });
})(window.jQuery);
