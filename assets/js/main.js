/* =========================================================
   刘鹏程 · 个人网站 · 轻交互
   - 顶部滚动进度条
   - 导航滚动状态 / 移动端菜单 / 当前区块高亮
   - 滚动进场动画（IntersectionObserver）
   - 头像卡片轻微视差
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 年份 ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 顶部进度条 + 导航状态 ---------- */
  var progressBar = document.getElementById('progressBar');
  var header = document.getElementById('siteHeader');
  var toTopEl = document.getElementById('toTop');
  var ticking = false;

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;

    if (progressBar) progressBar.style.width = (ratio * 100).toFixed(2) + '%';
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    if (toTopEl) toTopEl.classList.toggle('show', window.scrollY > 700);

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ---------- 移动端菜单 ---------- */
  var nav = document.getElementById('nav');
  var navToggle = document.getElementById('navToggle');

  function setMenu(open) {
    if (!header || !navToggle) return;
    header.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(!header.classList.contains('nav-open'));
    });
  }

  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  document.addEventListener('click', function (e) {
    if (!header || !header.classList.contains('nav-open')) return;
    if (!e.target.closest('#nav') && !e.target.closest('#navToggle')) setMenu(false);
  });

  /* ---------- 滚动进场 ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealItems.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- 当前区块高亮 ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href').slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { sectionObserver.observe(section); });
  }

  /* ---------- 复制微信号 ---------- */
  var wechatBtn = document.getElementById('copyWechat');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (err) {
        document.body.removeChild(ta);
        reject(err);
      }
    });
  }

  if (wechatBtn) {
    wechatBtn.addEventListener('click', function () {
      var id = wechatBtn.getAttribute('data-copy') || '';
      copyText(id).then(function () {
        showToast('微信号已复制：' + id);
      }).catch(function () {
        showToast('复制失败，请手动添加：' + id);
      });
    });
  }

  /* ---------- 标签说明弹窗 ---------- */
  var dialog = document.getElementById('tagDialog');
  var dlgContent = document.getElementById('dlgContent');
  var lastTagTrigger = null;
  var dialogTimer = null;

  function openTagDialog(id, trigger) {
    if (!dialog || !dlgContent) return;
    var tpl = document.getElementById('tag-' + id);
    if (!tpl) return;

    dlgContent.innerHTML = '';
    dlgContent.appendChild(tpl.content.cloneNode(true));
    var title = dlgContent.querySelector('h3');
    if (title) title.id = 'dlgTitle';

    lastTagTrigger = trigger || null;
    window.clearTimeout(dialogTimer);
    dialog.hidden = false;
    document.body.classList.add('dialog-open');
    requestAnimationFrame(function () {
      dialog.classList.add('is-open');
    });
    var closeBtn = dialog.querySelector('.dialog-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeTagDialog() {
    if (!dialog || dialog.hidden) return;
    dialog.classList.remove('is-open');
    document.body.classList.remove('dialog-open');
    window.clearTimeout(dialogTimer);
    dialogTimer = window.setTimeout(function () {
      dialog.hidden = true;
      if (dlgContent) dlgContent.innerHTML = '';
    }, 260);
    if (lastTagTrigger) lastTagTrigger.focus();
    lastTagTrigger = null;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-tag]'), function (btn) {
    btn.addEventListener('click', function () {
      openTagDialog(btn.getAttribute('data-tag'), btn);
    });
  });

  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) closeTagDialog();
    });

    // 键盘 Tab 不要跑出弹窗
    dialog.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var nodes = dialog.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog && !dialog.hidden) closeTagDialog();
  });

  /* ---------- 彩蛋：连点三次顶栏名字 → 抖音 ---------- */
  // ✏️ 想换成你的抖音主页链接：抖音 App → 我 → 分享主页 → 复制链接，替换下面的地址
  var DOUYIN_URL = 'https://www.douyin.com/search/66097963412';
  var brand = document.querySelector('.brand');
  var brandMark = document.getElementById('brandMark');
  var brandClicks = 0;
  var brandTimer = null;

  if (brand) {
    brand.addEventListener('click', function () {
      brandClicks += 1;
      window.clearTimeout(brandTimer);
      brandTimer = window.setTimeout(function () { brandClicks = 0; }, 1200);

      if (brandClicks < 3) return;

      brandClicks = 0;
      window.clearTimeout(brandTimer);

      if (brandMark) {
        brandMark.classList.remove('is-spinning');
        void brandMark.offsetWidth;
        brandMark.classList.add('is-spinning');
      }
      showToast('🎉 彩蛋解锁：正在打开抖音…');
      window.open(DOUYIN_URL, '_blank', 'noopener');
    });
  }

  /* ---------- 回到顶部 ---------- */
  var toTop = toTopEl;

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 生活照轮播 ---------- */
  var carousel = document.getElementById('lifeCarousel');

  if (carousel) {
    var track = document.getElementById('carouselTrack');
    var dotsWrap = document.getElementById('carouselDots');
    var countEl = document.getElementById('carouselCount');
    var slides = Array.prototype.slice.call(track.querySelectorAll('.slide'));

    // 按图片原始比例算出每张卡片的宽度，保证照片完整显示、不被裁切
    slides.forEach(function (slide) {
      var img = slide.querySelector('img');
      if (!img) return;
      var w = parseFloat(img.getAttribute('width')) || img.naturalWidth;
      var h = parseFloat(img.getAttribute('height')) || img.naturalHeight;
      if (w && h) slide.style.setProperty('--ar', (w / h).toFixed(4));
    });
    var prevBtn = carousel.querySelector('[data-dir="-1"]');
    var nextBtn = carousel.querySelector('[data-dir="1"]');
    var current = 0;
    var autoTimer = null;
    var stopped = false;
    var scrollBehavior = reduceMotion ? 'auto' : 'smooth';

    var dots = slides.map(function (slide, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
      dot.addEventListener('click', function () { goTo(i, true); });
      dotsWrap.appendChild(dot);
      return dot;
    });

    function nearestIndex() {
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) {
        return slides.length - 1;
      }
      var trackLeft = track.getBoundingClientRect().left;
      var best = 0;
      var bestDist = Infinity;
      slides.forEach(function (slide, i) {
        var r = slide.getBoundingClientRect();
        var d = Math.abs(r.left - trackLeft);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }

    function update() {
      current = nearestIndex();
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === current);
        dot.setAttribute('aria-current', i === current ? 'true' : 'false');
      });
      if (countEl) countEl.textContent = (current + 1) + ' / ' + slides.length;
      if (prevBtn) prevBtn.disabled = current === 0;
      if (nextBtn) nextBtn.disabled = current === slides.length - 1;
    }

    function goTo(index, manual) {
      if (manual) {
        stopped = true;
        stopAuto();
      }
      index = Math.max(0, Math.min(slides.length - 1, index));
      var trackLeft = track.getBoundingClientRect().left;
      var r = slides[index].getBoundingClientRect();
      var left = track.scrollLeft + (r.left - trackLeft);
      track.scrollTo({ left: Math.max(0, left), behavior: scrollBehavior });
    }

    function stopAuto() {
      if (autoTimer) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function startAuto() {
      if (reduceMotion || stopped) return;
      stopAuto();
      autoTimer = window.setInterval(function () {
        goTo((current + 1) % slides.length, false);
      }, 5200);
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1, true); });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);
    carousel.addEventListener('touchstart', function () { stopped = true; stopAuto(); }, { passive: true });
    carousel.addEventListener('focusin', stopAuto);

    carousel.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1, true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1, true); }
    });

    var scrollTick = false;
    track.addEventListener('scroll', function () {
      if (scrollTick) return;
      scrollTick = true;
      window.requestAnimationFrame(function () {
        update();
        scrollTick = false;
      });
    }, { passive: true });

    update();
    startAuto();
  }

  /* ---------- 头像卡片轻微视差 ---------- */
  var portrait = document.querySelector('.portrait-card');
  var visual = document.querySelector('.hero-visual');

  if (portrait && visual && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    visual.addEventListener('mousemove', function (e) {
      var rect = visual.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      portrait.style.transform =
        'rotate(' + (x * 2.4).toFixed(2) + 'deg) translate3d(' +
        (x * 8).toFixed(1) + 'px,' + (y * 8).toFixed(1) + 'px,0)';
    });
    visual.addEventListener('mouseleave', function () {
      portrait.style.transform = '';
    });
  }
})();
