/* 系列知识单元的交互：主题切换、手机端目录抽屉、滚动时高亮当前章节。
   主题与博客读同一个 localStorage.theme，从博客进来时深浅选择跟着走。 */
(function () {
  'use strict';

  var root = document.documentElement;

  var theme = document.getElementById('sr-theme');
  if (theme) {
    theme.addEventListener('click', function () {
      var isLight = root.getAttribute('data-theme') === 'light';
      if (isLight) {
        root.removeAttribute('data-theme');
      } else {
        root.setAttribute('data-theme', 'light');
      }
      try {
        localStorage.setItem('theme', isLight ? 'dark' : 'light');
      } catch (e) {}
    });
  }

  var menu = document.getElementById('sr-menu');
  var nav = document.getElementById('sr-nav');
  if (menu && nav) {
    var isOpen = function () {
      return document.body.classList.contains('sr-nav-open');
    };
    var setOpen = function (open) {
      document.body.classList.toggle('sr-nav-open', open);
      menu.setAttribute('aria-expanded', String(open));
    };
    menu.addEventListener('click', function () {
      setOpen(!isOpen());
    });
    // 点了目录里的链接（含章的锚点）就收起抽屉，正文露出来
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false);
    });
    document.addEventListener('click', function (event) {
      if (isOpen() && !nav.contains(event.target) && !menu.contains(event.target)) setOpen(false);
    });
  }

  var prose = document.querySelector('.sr-prose');
  if (!prose) return;

  var headings = Array.prototype.slice.call(prose.querySelectorAll('h2[id], h3[id]'));
  if (headings.length < 2) return;

  var links = Array.prototype.slice.call(document.querySelectorAll('.sr-nav-sub a, .sr-outline a'));
  var ticking = false;

  function update() {
    var current = headings[0];
    headings.forEach(function (heading) {
      if (heading.getBoundingClientRect().top <= 150) current = heading;
    });
    var target = '#' + current.id;
    links.forEach(function (link) {
      var active = link.getAttribute('href').slice(link.getAttribute('href').indexOf('#')) === target;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
    ticking = false;
  }

  function requestUpdate() {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }

  window.addEventListener('scroll', requestUpdate, {passive: true});
  window.addEventListener('resize', requestUpdate);
  update();
})();
