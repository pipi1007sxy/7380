(function () {
  var heroBg = document.querySelector('.hero__parallax-bg');
  var ctaWrap = document.querySelector('.hero__cta-parallax');
  var title3d = document.querySelector('.hero__title-3d');
  var ctaBtn = document.querySelector('.hero__cta');
  var explore = document.getElementById('explore');
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  var titleSmooth = { ty: 0, rx: 0, sc: 1 };
  var titleRaf = null;

  function applyTitle3d() {
    if (!title3d || reduceMq.matches) {
      if (title3d) title3d.style.transform = '';
      titleRaf = null;
      return;
    }
    var y = Math.min(Math.max(window.pageYOffset || document.documentElement.scrollTop || 0, 0), 900);
    /* 中间层：比背景快、比按钮慢 */
    var targetTy = -y * 0.19;
    var targetRx = Math.min(y * 0.02, 4);
    var targetSc = 1 - Math.min(y * 0.00014, 0.04);

    titleSmooth.ty += (targetTy - titleSmooth.ty) * 0.22;
    titleSmooth.rx += (targetRx - titleSmooth.rx) * 0.22;
    titleSmooth.sc += (targetSc - titleSmooth.sc) * 0.22;

    title3d.style.transform =
      'translate3d(0,' +
      titleSmooth.ty +
      'px,0) rotateX(' +
      titleSmooth.rx +
      'deg) scale3d(' +
      titleSmooth.sc +
      ',' +
      titleSmooth.sc +
      ',1)';

    if (
      Math.abs(targetTy - titleSmooth.ty) > 0.04 ||
      Math.abs(targetRx - titleSmooth.rx) > 0.02 ||
      Math.abs(targetSc - titleSmooth.sc) > 0.002
    ) {
      titleRaf = requestAnimationFrame(applyTitle3d);
    } else {
      titleRaf = null;
    }
  }

  function kickTitle3d() {
    if (!title3d || reduceMq.matches) return;
    if (titleRaf) cancelAnimationFrame(titleRaf);
    titleRaf = requestAnimationFrame(applyTitle3d);
  }

  function onScroll() {
    if (reduceMq.matches) {
      if (heroBg) heroBg.style.transform = '';
      if (ctaWrap) ctaWrap.style.transform = '';
      if (title3d) title3d.style.transform = '';
      if (titleRaf) {
        cancelAnimationFrame(titleRaf);
        titleRaf = null;
      }
      return;
    }
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var t = Math.min(Math.max(y, 0), 900);
    /* 背景最慢；按钮最快；标题在中间层（见 applyTitle3d） */
    if (heroBg) heroBg.style.transform = 'translate3d(0,' + t * 0.12 + 'px,0)';
    if (ctaWrap) ctaWrap.style.transform = 'translate3d(0,' + t * 0.26 + 'px,0)';
    kickTitle3d();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (title3d && !reduceMq.matches) kickTitle3d();

  if (ctaBtn && explore) {
    ctaBtn.addEventListener('click', function () {
      explore.scrollIntoView({ behavior: reduceMq.matches ? 'auto' : 'smooth', block: 'start' });
    });
  }
})();

(function () {
  const track = document.getElementById('mptTrack');
  const prevBtn = document.getElementById('mptPrev');
  const nextBtn = document.getElementById('mptNext');

  if (!track || !prevBtn || !nextBtn) return;

  const visibleCount = 3;
  var cards = [];
  var currentIndex = 0;
  /** 真实 6 张在轨道中的起始下标（prepend 之后） */
  var realStart = 0;
  /** 左边界下标（含克隆）：可滑动 0 … maxLeft */
  var minLeft = 0;
  var maxLeft = 0;
  var isJumping = false;
  /** 原始卡片数量（克隆前） */
  var originalCardCount = 0;

  function applyCenterSpotlight() {
    var centerIdx = currentIndex + 1;
    cards.forEach(function (card, i) {
      var content = card.querySelector('.mpt-card__content');
      var isCenter = i === centerIdx;
      card.classList.toggle('mpt-card--featured', isCenter);
      card.classList.toggle('mpt-card--small', !isCenter);
      if (content) {
        content.classList.toggle('mpt-card__content--featured', isCenter);
        content.classList.toggle('mpt-card__content--small', !isCenter);
      }
    });
  }

  function setTransition(enabled) {
    if (enabled) {
      track.style.transition = '';
    } else {
      track.style.transition = 'none';
    }
  }

  function updateTrackPosition() {
    var target = cards[currentIndex];
    if (!target) return;
    track.style.transform = 'translateX(-' + target.offsetLeft + 'px)';
  }

  function buildInfiniteTrack() {
    var originals = Array.from(track.querySelectorAll('.mpt-card'));
    if (originals.length < visibleCount) return;

    originalCardCount = originals.length;

    var i;
    for (i = originals.length - 1; i >= originals.length - visibleCount; i--) {
      track.insertBefore(originals[i].cloneNode(true), track.firstChild);
    }
    for (i = 0; i < visibleCount; i++) {
      track.appendChild(originals[i].cloneNode(true));
    }

    cards = Array.from(track.querySelectorAll('.mpt-card'));
    realStart = visibleCount;
    minLeft = 0;
    maxLeft = cards.length - visibleCount;

    currentIndex = realStart;
  }

  function jumpIfCloneBoundary() {
    if (isJumping) return;
    if (currentIndex === maxLeft) {
      isJumping = true;
      setTransition(false);
      currentIndex = realStart;
      applyCenterSpotlight();
      updateTrackPosition();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          setTransition(true);
          isJumping = false;
        });
      });
      return;
    }
    if (currentIndex === minLeft) {
      isJumping = true;
      setTransition(false);
      currentIndex = realStart + originalCardCount - visibleCount;
      applyCenterSpotlight();
      updateTrackPosition();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          setTransition(true);
          isJumping = false;
        });
      });
    }
  }

  function onTrackTransitionEnd(e) {
    if (e.propertyName !== 'transform') return;
    if (isJumping) return;
    jumpIfCloneBoundary();
  }

  function move(delta) {
    if (isJumping) return;
    var next = currentIndex + delta;
    if (next < minLeft || next > maxLeft) return;

    currentIndex = next;
    applyCenterSpotlight();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        updateTrackPosition();
      });
    });
  }

  buildInfiniteTrack();

  if (cards.length === 0) return;

  track.addEventListener('transitionend', onTrackTransitionEnd);

  prevBtn.addEventListener('click', function () {
    move(-1);
  });

  nextBtn.addEventListener('click', function () {
    move(1);
  });

  window.addEventListener('resize', function () {
    setTransition(false);
    updateTrackPosition();
    requestAnimationFrame(function () {
      setTransition(true);
    });
  });

  applyCenterSpotlight();
  updateTrackPosition();
})();

(function () {
  var likes = document.querySelectorAll('.tailored-card__like');
  var toast = document.getElementById('tailoredToast');
  if (!likes.length) return;

  var hideTimer = null;

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    toast.offsetHeight;
    toast.classList.add('tailored-toast--show');
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      toast.classList.remove('tailored-toast--show');
      setTimeout(function () {
        toast.hidden = true;
      }, 300);
    }, 1600);
  }

  likes.forEach(function (btn) {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var saved = btn.classList.toggle('tailored-card__like--saved');
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
      btn.setAttribute('aria-label', saved ? 'Saved, click to remove' : 'Save');
      showToast(saved ? 'Saved' : 'Removed from favorites');
    });
  });
})();

(function () {
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var configs = [
    { root: document.querySelector('.mpt'), q: '.mpt-card' },
    { root: document.getElementById('tailored'), q: '.tailored-card' },
    { root: document.querySelector('.trending-board'), q: '.topic' },
    { root: document.querySelector('.trip-detail'), q: '.card-enter' }
  ];

  function initSection(cfg) {
    if (!cfg.root) return;
    var list = cfg.root.querySelectorAll(cfg.q);
    if (!list.length) return;

    list.forEach(function (el) {
      el.classList.add('card-enter');
    });

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var nodes = cfg.root.querySelectorAll(cfg.q);
          if (reduceMq.matches) {
            nodes.forEach(function (el) {
              el.classList.add('card-enter-visible');
            });
          } else {
            nodes.forEach(function (el, i) {
              setTimeout(function () {
                el.classList.add('card-enter-visible');
              }, i * 100);
            });
          }
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -8% 0px' }
    );

    io.observe(cfg.root);
  }

  configs.forEach(initSection);
})();

(function () {
  var acc = document.querySelector('[data-trip-accordion]');
  if (!acc) return;
  var items = acc.querySelectorAll('.trip-detail__acc-item');

  items.forEach(function (item) {
    var btn = item.querySelector('.trip-detail__acc-trigger');
    var panel = item.querySelector('.trip-detail__acc-panel');
    if (!btn || !panel) return;

    btn.addEventListener('click', function () {
      var wasOpen = item.classList.contains('is-open');
      items.forEach(function (other) {
        other.classList.remove('is-open');
        var b = other.querySelector('.trip-detail__acc-trigger');
        var p = other.querySelector('.trip-detail__acc-panel');
        if (b) b.setAttribute('aria-expanded', 'false');
        if (p) p.setAttribute('aria-hidden', 'true');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        panel.setAttribute('aria-hidden', 'false');
      }
    });
  });
})();

(function () {
  document.querySelectorAll('[data-trip-tabs]').forEach(function (root) {
    var tabs = root.querySelectorAll('.trip-detail__tab');
    var panels = root.querySelectorAll('.trip-detail__tab-panel');
    if (!tabs.length || !panels.length) return;

    function activate(index) {
      tabs.forEach(function (t, i) {
        var on = i === index;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p, i) {
        p.hidden = i !== index;
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(index);
      });
    });
  });
})();

(function () {
  var shell = document.getElementById('stayShell');
  var btn = document.getElementById('stayReadMore');
  if (!shell || !btn) return;

  btn.addEventListener('click', function () {
    var expanded = shell.classList.toggle('trip-detail__stay-shell--expanded');
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.textContent = expanded ? 'Read less' : 'Read more';
  });
})();

(function () {
  var strip = document.getElementById('tripGalleryStrip');
  if (!strip) return;

  document.querySelectorAll('[data-gallery-scroll]').forEach(function (arrow) {
    arrow.addEventListener('click', function () {
      var delta = parseInt(arrow.getAttribute('data-gallery-scroll'), 10) || 0;
      strip.scrollLeft += delta * 200;
    });
  });
})();

(function () {
  var root = document.getElementById('tripBookingThumbs');
  var heroImg = document.getElementById('tripBookingHeroImg');
  if (!root || !heroImg) return;

  var buttons = root.querySelectorAll('.trip-detail__gallery-thumb');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setActive(btn) {
    buttons.forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('trip-detail__gallery-thumb--current', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function swapTo(src) {
    if (heroImg.getAttribute('src') === src) return;
    var finish = function () {
      heroImg.setAttribute('src', src);
      if (!reduceMotion.matches) {
        heroImg.style.opacity = '1';
      }
    };
    if (reduceMotion.matches) {
      finish();
      return;
    }
    heroImg.style.opacity = '0';
    var loader = new Image();
    loader.onload = finish;
    loader.onerror = function () {
      heroImg.style.opacity = '1';
    };
    loader.src = src;
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var thumbImg = btn.querySelector('img');
      if (!thumbImg) return;
      var src = thumbImg.getAttribute('src');
      if (!src) return;
      setActive(btn);
      swapTo(src);
    });
  });
})();

(function () {
  var book = document.querySelector('.trip-detail__booking-strip .trip-detail__book');
  var photo = document.querySelector('.trip-detail__booking-photo');
  var thumbs = document.getElementById('tripBookingThumbs');
  if (!book || !photo || !thumbs) return;

  var GAP = 20;

  function syncPhotoHeight() {
    var hb = book.offsetHeight;
    var ht = thumbs.offsetHeight;
    var h = hb - GAP - ht;
    if (h < 80) h = 80;
    photo.style.height = Math.round(h) + 'px';
  }

  function schedule() {
    requestAnimationFrame(function () {
      requestAnimationFrame(syncPhotoHeight);
    });
  }

  schedule();
  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(schedule);
    ro.observe(book);
    ro.observe(thumbs);
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
})();

(function () {
  var modal = document.getElementById('tripReviewsModal');
  var openBtn = document.getElementById('tripReviewsModalOpen');
  if (!modal || !openBtn) return;

  var scrollY = 0;

  function openModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    openBtn.setAttribute('aria-expanded', 'true');
    scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.trip-detail__reviews-modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    window.scrollTo(0, scrollY);
    openBtn.focus();
  }

  openBtn.addEventListener('click', function () {
    openModal();
  });

  modal.querySelectorAll('[data-reviews-modal-close]').forEach(function (el) {
    el.addEventListener('click', function () {
      closeModal();
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!modal.classList.contains('is-open')) return;
    closeModal();
  });

  function applyRatingFilter() {
    var allowed = {};
    modal.querySelectorAll('.trip-detail__modal-filter-input').forEach(function (cb) {
      allowed[cb.value] = cb.checked;
    });
    modal.querySelectorAll('[data-review-rating]').forEach(function (article) {
      var r = article.getAttribute('data-review-rating');
      article.hidden = !allowed[r];
    });
  }

  modal.querySelectorAll('.trip-detail__modal-filter-input').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var checkedCount = modal.querySelectorAll('.trip-detail__modal-filter-input:checked').length;
      if (checkedCount === 0) {
        cb.checked = true;
        return;
      }
      applyRatingFilter();
    });
  });

  modal.querySelectorAll('[data-modal-read-more]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var clamp = btn.previousElementSibling;
      if (!clamp || !clamp.hasAttribute('data-modal-clamp')) return;
      var expanded = clamp.classList.toggle('is-expanded');
      btn.textContent = expanded ? 'Read less' : 'Read more';
    });
  });
})();

/* 首页 / 详情页共用：.page 使用 transform:scale 时文档高度仍为未缩放值，写入真实高度以收紧底部空白 */
(function () {
  var page = document.querySelector('.page-frame .page');
  if (!page || typeof ResizeObserver === 'undefined') return;

  function setPageContentHeight() {
    document.documentElement.style.setProperty('--page-content-height', page.offsetHeight + 'px');
  }

  var ro = new ResizeObserver(setPageContentHeight);
  ro.observe(page);
  window.addEventListener('resize', setPageContentHeight);
  window.addEventListener('load', setPageContentHeight);
  setPageContentHeight();
})();
