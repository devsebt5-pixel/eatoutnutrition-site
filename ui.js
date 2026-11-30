/* EatOutNutrition — UI polish layer (progressive enhancement only)
   Nothing here touches calculator state; it only decorates the DOM
   app.js has already rendered. Safe to delete without breaking function.
*/
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    /* ---------- restore a deep link to a plain section (#menu, #guides, #faq…)
       app.js takes over location.hash for calculator state on load, which can
       steal a direct link to a page section. Honor whatever hash the page was
       actually requested with, once everything has finished rendering. ---------- */
    var initialHash = window.__initialHash || '';
    if (/^#(?!b=)[\w-]+$/.test(initialHash)) {
      var target = document.getElementById(initialHash.slice(1));
      if (target) {
        /* Web fonts and late layout can still reflow the page after we land,
           drifting the target out from under us — keep re-landing for a
           moment rather than guess which single event is "late enough". */
        var tries = 0;
        var iv = setInterval(function () {
          target.scrollIntoView({ block: 'start' });
          if (++tries >= 12) clearInterval(iv);
        }, 100);
      }
    }

    /* ---------- nav scrollspy ----------
       ".nav a[href='#top']" is excluded — it targets <main id="top">, which
       spans the whole page and would otherwise be "intersecting" almost all
       the time, permanently lighting up a primary-nav self-link and fighting
       with the subnav's own section highlighting. */
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"], .subnav a[href^="#"]'))
      .filter(function (a) { return a.getAttribute('href') !== '#top'; });
    var navSections = navLinks
      .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
      .filter(Boolean);

    if (navSections.length && 'IntersectionObserver' in window) {
      var current = null;
      var setActive = function (id) {
        if (id === current) return;
        current = id;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: '-88px 0px -70% 0px', threshold: 0 });
      navSections.forEach(function (s) { io.observe(s); });
    }

    /* ---------- guide reveal on scroll ---------- */
    var reveals = Array.prototype.slice.call(document.querySelectorAll('.guide.reveal'));
    if (reveals.length && 'IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            rio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      reveals.forEach(function (r) { rio.observe(r); });
    } else {
      reveals.forEach(function (r) { r.classList.add('in'); });
    }

    /* ---------- legend hover highlights the matching donut arc ---------- */
    var legend = document.getElementById('legend');
    var donutWrap = document.querySelector('.donut-wrap');
    if (legend && donutWrap) {
      var dims = ['dim-p', 'dim-c', 'dim-f'];
      Array.prototype.forEach.call(legend.children, function (li, i) {
        li.addEventListener('mouseenter', function () { donutWrap.classList.add(dims[i]); });
        li.addEventListener('mouseleave', function () { donutWrap.classList.remove(dims[i]); });
      });
    }

    /* ---------- back-to-top ---------- */
    var fab = document.getElementById('fab-top');
    if (fab) {
      fab.hidden = false;
      var onScroll = function () { fab.classList.toggle('show', window.scrollY > 700); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      fab.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  });
})();
