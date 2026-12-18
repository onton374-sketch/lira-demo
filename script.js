(function () {
  'use strict';

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };
  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  /* ---------- Year ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header shadow on scroll ---------- */
  var header = $('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = $('.nav-toggle');
  var mobileNav = $('#mobile-nav');
  if (navToggle && mobileNav) {
    var setNav = function (open) {
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      mobileNav.hidden = !open;
    };

    navToggle.addEventListener('click', function () {
      setNav(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    $$('a', mobileNav).forEach(function (link) {
      link.addEventListener('click', function () {
        setNav(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setNav(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (navToggle.getAttribute('aria-expanded') !== 'true') return;
      if (header.contains(event.target)) return;
      setNav(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setNav(false);
    });
  }

  /* ---------- Open / closed status (Yekaterinburg time) ---------- */
  var openHour = 10;
  var closeHour = 20;

  var getYekatNow = function () {
    var parts = {};
    try {
      var fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Yekaterinburg',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      fmt.formatToParts(new Date()).forEach(function (part) {
        parts[part.type] = part.value;
      });
      var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var hour = parseInt(parts.hour, 10) % 24;
      return { day: map[parts.weekday], minutes: hour * 60 + parseInt(parts.minute, 10) };
    } catch (error) {
      var now = new Date();
      return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
    }
  };

  var pad = function (h) {
    return String(h).padStart(2, '0') + ':00';
  };

  var getStatus = function () {
    var now = getYekatNow();
    var openMin = openHour * 60;
    var closeMin = closeHour * 60;

    if (now.minutes >= openMin && now.minutes < closeMin) {
      return { open: true, text: 'Открыто до ' + pad(closeHour) };
    }
    if (now.minutes < openMin) {
      return { open: false, text: 'Закрыто · откроемся в ' + pad(openHour) };
    }
    return { open: false, text: 'Закрыто · откроемся завтра в ' + pad(openHour) };
  };

  var status = getStatus();
  $$('[data-status]').forEach(function (el) {
    el.classList.toggle('is-closed', !status.open);
  });
  $$('[data-status-text]').forEach(function (el) {
    el.textContent = status.text;
  });

  var nowY = getYekatNow();
  $$('.hours-table tr[data-day]').forEach(function (row) {
    var isToday = parseInt(row.getAttribute('data-day'), 10) === nowY.day;
    row.classList.toggle('today', isToday);
  });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* ---------- Gallery lightbox ---------- */
  var lightbox = $('#lightbox');
  var galleryItems = $$('.gallery-item');
  if (lightbox && galleryItems.length) {
    var lbImg = $('.lightbox-img', lightbox);
    var lbCap = $('.lightbox-cap', lightbox);
    var lbClose = $('.lightbox-close', lightbox);
    var lbPrev = $('.lightbox-prev', lightbox);
    var lbNext = $('.lightbox-next', lightbox);
    var current = 0;
    var lastTrigger = null;
    var slides = galleryItems.map(function (item) {
      var img = $('img', item);
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') : '',
        caption: item.getAttribute('data-caption') || (img ? img.getAttribute('alt') : '')
      };
    });

    var renderSlide = function () {
      var slide = slides[current];
      lbImg.src = slide.src;
      lbImg.alt = slide.alt;
      lbCap.textContent = slide.caption + ' · ' + (current + 1) + ' из ' + slides.length;
    };

    var openLightbox = function (index, trigger) {
      current = index;
      lastTrigger = trigger || null;
      renderSlide();
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    };

    var closeLightbox = function () {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      lbImg.src = '';
      if (lastTrigger) lastTrigger.focus();
    };

    var step = function (direction) {
      current = (current + direction + slides.length) % slides.length;
      renderSlide();
    };

    galleryItems.forEach(function (item, index) {
      item.addEventListener('click', function () {
        openLightbox(index, item);
      });
    });

    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { step(-1); });
    lbNext.addEventListener('click', function () { step(1); });

    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', function (event) {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') step(-1);
      else if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'Tab') {
        var focusables = [lbClose, lbPrev, lbNext];
        var idx = focusables.indexOf(document.activeElement);
        event.preventDefault();
        var next = event.shiftKey
          ? focusables[(idx <= 0 ? focusables.length : idx) - 1]
          : focusables[(idx + 1) % focusables.length];
        next.focus();
      }
    });
  }
})();
