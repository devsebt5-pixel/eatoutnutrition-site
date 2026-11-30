/* EatOutNutrition — blog post enhancements (progressive enhancement only).
   Reading progress bar, table-of-contents scrollspy, and a copy-link button.
   The article reads and navigates fine with this file missing. */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    /* ---------- reading progress ---------- */
    var bar = document.getElementById('progress');
    var article = document.querySelector('.post-body');
    if (bar && article) {
      var ticking = false;
      var update = function () {
        ticking = false;
        var rect = article.getBoundingClientRect();
        var total = rect.height - window.innerHeight;
        var p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
        bar.style.transform = 'scaleX(' + p + ')';
      };
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      window.addEventListener('resize', update);
      update();
    }

    /* ---------- TOC scrollspy ----------
       Highlights the deepest section whose top has passed the header. The
       parent H2 link stays lit alongside a nested chain link. */
    var toc = document.querySelector('.toc');
    var links = toc ? Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]')) : [];
    var targets = links
      .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
      .filter(Boolean);

    if (targets.length) {
      var spyTicking = false;
      var spy = function () {
        spyTicking = false;
        var line = window.innerHeight * 0.25;
        var current = null;
        targets.forEach(function (t) {
          if (t.getBoundingClientRect().top <= line) current = t;
        });
        links.forEach(function (a) { a.classList.remove('active'); });
        if (!current) return;
        var link = toc.querySelector('a[href="#' + current.id + '"]');
        if (!link) return;
        link.classList.add('active');
        var parentLi = link.closest('ol ol') && link.closest('ol ol').parentElement;
        if (parentLi) {
          var parentLink = parentLi.querySelector(':scope > a');
          if (parentLink) parentLink.classList.add('active');
        }
      };
      window.addEventListener('scroll', function () {
        if (!spyTicking) { spyTicking = true; requestAnimationFrame(spy); }
      }, { passive: true });
      spy();
    }

    /* The TOC is a <details>: collapsed by default on phones (it sits above
       the article), always open on desktop where it's a sticky sidebar. */
    if (toc) {
      var mq = window.matchMedia('(min-width: 980px)');
      var syncToc = function () { toc.open = mq.matches; };
      syncToc();
      if (mq.addEventListener) mq.addEventListener('change', syncToc);
      links.forEach(function (a) {
        a.addEventListener('click', function () { if (!mq.matches) toc.open = false; });
      });
    }

    /* ---------- copy link / native share ---------- */
    var share = document.getElementById('share');
    if (share) {
      share.hidden = false;
      var label = share.querySelector('span');
      share.addEventListener('click', function () {
        var url = document.querySelector('link[rel="canonical"]').href;
        if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
          navigator.share({ title: document.title, url: url }).catch(function () {});
          return;
        }
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            var was = label.textContent;
            label.textContent = 'Link copied';
            setTimeout(function () { label.textContent = was; }, 1800);
          });
        }
      });
    }
  });
})();
