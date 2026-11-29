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

  /* ---------- 彩蛋：连点三次顶栏名字 → 抖音主页 ---------- */
  // ✏️ 换成别的链接：改下面这一行即可（当前是抖音号 66097963412 的主页）
  var DOUYIN_URL = 'https://www.douyin.com/user/MS4wLjABAAAA1zNTzVEeo_hR1j7ExNYrjsihHheTTXZSDB53lSa3iLmGqJtd_u82Rdq_TGNWobYn';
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

  /* ---------- 点赞 + 彩蛋 ---------- */
  (function initLikeEgg() {
    var btn = document.getElementById('likeBtn');
    if (!btn) return;

    var textEl = document.getElementById('likeText');
    var totalEl = document.getElementById('likeTotal');
    var mineEl = document.getElementById('likeMine');
    var egg = document.getElementById('egg');
    var eggClose = document.getElementById('eggClose');
    var eggForm = document.getElementById('eggForm');
    var eggInput = document.getElementById('eggInput');
    var eggError = document.getElementById('eggError');
    var videoWrap = document.getElementById('eggVideo');
    var videoEl = document.getElementById('eggVideoEl');
    var videoClose = document.getElementById('eggVideoClose');
    var canvas = document.getElementById('eggConfetti');

    var MAX = 10;
    var CODE = '114';
    var STORE_KEY = 'lpc_like_mine_v1';
    var API = 'https://abacus.jasoncameron.dev';
    var NS = 'liupengcheng-online';
    var COUNTER_KEY = 'likes-v2';

    var mine = parseInt(window.localStorage.getItem(STORE_KEY) || '0', 10);
    if (isNaN(mine) || mine < 0) mine = 0;
    if (mine > MAX) mine = MAX;

    var total = null;
    var particles = [];
    var confettiRaf = null;

    function renderMine() {
      if (mineEl) mineEl.textContent = mine;
      if (mine >= MAX) {
        btn.classList.add('is-max');
        if (textEl) textEl.textContent = '已点满 10 次';
      }
    }

    function setTotal(n) {
      total = n;
      if (totalEl) totalEl.textContent = (typeof n === 'number') ? n.toLocaleString('en-US') : '—';
    }

    function request(path) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
      return fetch(API + path, ctrl ? { signal: ctrl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (res) {
          window.clearTimeout(timer);
          if (res.status === 404) return { value: 0 };
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .catch(function (err) {
          window.clearTimeout(timer);
          throw err;
        });
    }

    request('/get/' + NS + '/' + COUNTER_KEY)
      .then(function (data) { setTotal(data && typeof data.value === 'number' ? data.value : 0); })
      .catch(function () { setTotal(null); });

    function popPlus() {
      var el = document.createElement('span');
      el.className = 'like-pop';
      el.textContent = '+1';
      btn.appendChild(el);
      window.setTimeout(function () { el.remove(); }, 820);
    }

    function like() {
      if (mine >= MAX) { openEgg(); return; }

      mine = Math.min(MAX, mine + 1);
      window.localStorage.setItem(STORE_KEY, String(mine));
      renderMine();
      popPlus();

      request('/hit/' + NS + '/' + COUNTER_KEY)
        .then(function (data) {
          if (data && typeof data.value === 'number') {
            if (total === null || data.value >= total) setTotal(data.value);
          } else if (total !== null) {
            setTotal(total + 1);
          }
        })
        .catch(function () {
          if (total !== null) setTotal(total + 1);
        });

      if (mine >= MAX) window.setTimeout(openEgg, 420);
    }

    btn.addEventListener('click', like);
    renderMine();

    /* ---- 彩带 ---- */
    var ctx = canvas ? canvas.getContext('2d') : null;
    var COLORS = ['#7FF3C0', '#B8F26B', '#FFFFFF', '#F5B740', '#FF8B96'];

    function sizeCanvas() {
      if (!canvas || !ctx) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn(n) {
      for (var i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * window.innerHeight * 0.5,
          w: 5 + Math.random() * 7,
          h: 8 + Math.random() * 9,
          vx: (Math.random() - 0.5) * 1.8,
          vy: 1.6 + Math.random() * 3.2,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.32,
          color: COLORS[(Math.random() * COLORS.length) | 0]
        });
      }
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter(function (p) { return p.y < window.innerHeight + 60; });
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.028;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (particles.length) {
        confettiRaf = window.requestAnimationFrame(draw);
      } else {
        confettiRaf = null;
      }
    }

    function startConfetti() {
      if (reduceMotion || !ctx) return;
      sizeCanvas();
      spawn(150);
      if (!confettiRaf) confettiRaf = window.requestAnimationFrame(draw);
      window.setTimeout(function () { if (!egg.hidden) spawn(90); }, 500);
    }

    function stopConfetti() {
      particles = [];
      if (confettiRaf) { window.cancelAnimationFrame(confettiRaf); confettiRaf = null; }
      if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    /* ---- 弹窗 ---- */
    function openEgg() {
      if (!egg) return;
      egg.hidden = false;
      document.body.classList.add('egg-open');
      if (eggError) eggError.hidden = true;
      if (eggInput) {
        eggInput.value = '';
        window.setTimeout(function () { eggInput.focus(); }, 80);
      }
      startConfetti();
    }

    function closeEgg() {
      if (!egg) return;
      egg.hidden = true;
      document.body.classList.remove('egg-open');
      stopConfetti();
    }

    function openVideo() {
      if (!videoWrap) return;
      videoWrap.hidden = false;
      document.body.classList.add('egg-open');
      var p = videoEl && videoEl.play();
      if (p && p.catch) p.catch(function () {});
      if (videoClose) videoClose.focus();
    }

    function closeVideo() {
      if (!videoWrap) return;
      if (videoEl) {
        videoEl.pause();
        videoEl.currentTime = 0;
      }
      videoWrap.hidden = true;
      document.body.classList.remove('egg-open');
    }

    if (eggClose) eggClose.addEventListener('click', closeEgg);
    if (videoClose) videoClose.addEventListener('click', closeVideo);
    if (videoEl) {
      videoEl.addEventListener('error', function () {
        var note = document.getElementById('eggVideoNote');
        if (note) note.hidden = false;
      });
    }
    if (egg) {
      egg.addEventListener('click', function (e) {
        if (e.target === egg) closeEgg();
      });
    }
    if (videoWrap) {
      videoWrap.addEventListener('click', function (e) {
        if (e.target === videoWrap) closeVideo();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (videoWrap && !videoWrap.hidden) closeVideo();
      else if (egg && !egg.hidden) closeEgg();
    });
    window.addEventListener('resize', function () {
      if (egg && !egg.hidden) sizeCanvas();
    });

    if (eggForm) {
      eggForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var value = (eggInput && eggInput.value ? eggInput.value : '').replace(/\s/g, '');
        if (value === CODE) {
          closeEgg();
          openVideo();
          return;
        }
        if (eggError) {
          eggError.hidden = false;
          eggError.classList.remove('shake');
          void eggError.offsetWidth;
          eggError.classList.add('shake');
        }
        if (eggInput) {
          eggInput.value = '';
          eggInput.focus();
        }
      });
    }
  })();

  /* ---------- 求学轨迹：点卡片看校园照片 ---------- */
  (function initSchoolPhotos() {
    var modal = document.getElementById('schoolModal');
    if (!modal) return;

    var media = document.getElementById('schoolMedia');
    var kicker = document.getElementById('schoolKicker');
    var title = document.getElementById('schoolTitle');
    var lastTrigger = null;

    var DATA = {
      primary: { kicker: '小学 · 2013 — 2019', title: '吉庆镇中心小学', tpl: 'photos-primary' },
      junior: { kicker: '初中 · 2019 — 2022', title: '新化县安正学校', tpl: 'photos-junior' },
      senior: { kicker: '高中 · 2022 — 2025', title: '新化县第一中学', tpl: 'photos-senior' },
      university: { kicker: '大学 · 2025 — 至今', title: '湖南农业大学', tpl: 'photos-university' }
    };

    function open(key, trigger) {
      var data = DATA[key];
      if (!data) return;
      var tpl = document.getElementById(data.tpl);
      if (!tpl) return;

      media.innerHTML = '';
      media.appendChild(tpl.content.cloneNode(true));
      media.setAttribute('data-count', String(media.children.length));
      if (kicker) kicker.textContent = data.kicker;
      if (title) title.textContent = data.title;

      lastTrigger = trigger || null;
      modal.hidden = false;
      document.body.classList.add('school-open');
      var closeBtn = modal.querySelector('.school-close');
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove('school-open');
      if (lastTrigger) lastTrigger.focus();
      lastTrigger = null;
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-school]'), function (btn) {
      btn.addEventListener('click', function () {
        open(btn.getAttribute('data-school'), btn);
      });
    });

    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) close();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
  })();

  /* ---------- 未完待续：按住向右滑才展开 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-teaser]'), function (root) {
    var stage = root.querySelector('.teaser-stage');
    var cover = root.querySelector('.teaser-cover');
    if (!stage || !cover) return;

    var startX = 0;
    var dx = 0;
    var dragging = false;

    function stageWidth() { return stage.clientWidth || 1; }

    function reset() {
      cover.style.transition = '';
      cover.style.transform = '';
    }

    function open() {
      root.classList.add('is-open');
      cover.style.transition = '';
      cover.style.transform = '';
      cover.setAttribute('aria-hidden', 'true');
      cover.tabIndex = -1;
    }

    cover.addEventListener('pointerdown', function (e) {
      if (root.classList.contains('is-open') || e.button > 0) return;
      dragging = true;
      startX = e.clientX;
      dx = 0;
      cover.style.transition = 'none';
      try { cover.setPointerCapture(e.pointerId); } catch (err) {}
    });

    cover.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dx = Math.max(0, e.clientX - startX);
      cover.style.transform = 'translateX(' + Math.min(dx, stageWidth()) + 'px)';
    });

    function release() {
      if (!dragging) return;
      dragging = false;
      if (dx > stageWidth() * 0.3) open();
      else reset();
    }

    cover.addEventListener('pointerup', release);
    cover.addEventListener('lostpointercapture', release);
    cover.addEventListener('pointercancel', function () {
      dragging = false;
      reset();
    });

    cover.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        open();
      }
    });
  });

  /* ---------- 背景音乐 ---------- */
  (function initBgm() {
    var audio = document.getElementById('bgm');
    var player = document.getElementById('bgmPlayer');
    if (!audio || !player) return;

    var toggle = document.getElementById('bgmToggle');
    var volume = document.getElementById('bgmVolume');
    var closeBtn = document.getElementById('bgmClose');
    var VOL_KEY = 'lpc_bgm_vol';
    var OFF_KEY = 'lpc_bgm_off';
    var started = false;

    var savedVolume = parseFloat(window.localStorage.getItem(VOL_KEY) || '');
    audio.volume = isNaN(savedVolume) ? 0.45 : Math.min(1, Math.max(0, savedVolume));
    if (volume) volume.value = String(audio.volume);

    function showPlayer() {
      if (window.sessionStorage.getItem(OFF_KEY) === '1') return;
      if (player.hidden) {
        player.hidden = false;
        document.body.classList.add('has-bgm');
      }
    }

    function hidePlayer() {
      player.hidden = true;
      document.body.classList.remove('has-bgm');
    }

    function setPlaying(playing) {
      player.classList.toggle('is-playing', playing);
      if (toggle) toggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
      if (playing) player.classList.remove('needs-tap');
    }

    function tryPlay() {
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          // 浏览器拦了自动播放，等用户第一次交互
          player.classList.add('needs-tap');
        });
      }
    }

    audio.addEventListener('loadedmetadata', function () { showPlayer(); });
    audio.addEventListener('playing', function () {
      started = true;
      setPlaying(true);
    });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('error', function () { hidePlayer(); });

    // 已在缓存里的话，metadata 事件可能不触发
    if (audio.readyState >= 1) showPlayer();
    window.setTimeout(function () {
      if (audio.readyState >= 1 && isFinite(audio.duration)) showPlayer();
    }, 1200);

    if (toggle) {
      toggle.addEventListener('click', function () {
        if (audio.paused) tryPlay();
        else audio.pause();
      });
    }

    if (volume) {
      volume.addEventListener('input', function () {
        var v = Math.min(1, Math.max(0, parseFloat(volume.value) || 0));
        audio.volume = v;
        window.localStorage.setItem(VOL_KEY, String(v));
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        audio.pause();
        hidePlayer();
        try { window.sessionStorage.setItem(OFF_KEY, '1'); } catch (e) {}
      });
    }

    // 先试着自动播放；被拦就在第一次点击/滚动/按键时补播
    if (window.sessionStorage.getItem(OFF_KEY) !== '1') {
      player.classList.add('needs-tap');
      tryPlay();
      var events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
      function resumeOnce() {
        if (started || audio.paused) tryPlay();
        events.forEach(function (ev) { window.removeEventListener(ev, resumeOnce); });
      }
      events.forEach(function (ev) {
        window.addEventListener(ev, resumeOnce, { passive: true, once: true });
      });
    }

    // 彩蛋视频播放时，先把背景音乐停掉，避免两个声音打架
    var eggVideoEl = document.getElementById('eggVideoEl');
    if (eggVideoEl) {
      eggVideoEl.addEventListener('play', function () { audio.pause(); });
    }
  })();

  /* ---------- 悄悄话：滑到最底部再往下滑触发 ----------

     想给某个「外号」加专属界面，只要在下面这个对象里加一条：
       window.WhisperScreens['外号'] = { title: '标题', body: '正文' };
       window.WhisperScreens['外号|别名1|别名2'] = { title: '…', body: '…', html: '<p>自定义 HTML</p>' };
       window.WhisperScreens['某个外号'] = function (mount, api) {
         mount.innerHTML = '<h3>你想干嘛</h3><p>随便写</p>';
         // api.close() 关掉弹窗；api.reset() 回到输入框
       };
     当前还没有配置任何外号，所以任何输入都会提示「这个外号我还没记住」。
  ------------------------------------------------------------- */
  (function initWhisper() {
    var modal = document.getElementById('whisper');
    if (!modal) return;

    var openBtn = document.getElementById('whisperOpen');
    var closeBtn = document.getElementById('whisperClose');
    var form = document.getElementById('whisperForm');
    var input = document.getElementById('whisperInput');
    var errorEl = document.getElementById('whisperError');
    var resultEl = document.getElementById('whisperResult');
    var questionEl = document.getElementById('whisperQuestion');
    var hintEl = modal.querySelector('.whisper-hint');
    var progressEl = document.getElementById('whisperProgress');
    var canvas = document.getElementById('whisperConfetti');

    var THRESHOLD = 320;
    var acc = 0;
    var isOpen = false;
    var lastTouchY = null;
    var particles = [];
    var raf = null;
    var ctx = canvas ? canvas.getContext('2d') : null;
    var COLORS = ['#7FF3C0', '#B8F26B', '#FFFFFF', '#F5B740', '#FF8B96'];

    document.WhisperScreens = window.WhisperScreens = {
      '干部': '彬皇',
      '何少': '误闯天家',
      '武少': '误闯天家',
      '张少': '误闯天家',
      '欧柏啊': '误闯天家',
      '椰子香': '卷',
      '等相接': '喜欢我花钱买的python吗',
      // 特殊彩蛋：整屏玫瑰红 + 像素爱心雨 + 打字
      '王妍玉|王支书': function (mount, api) {
        startRomance(api);
      }
    };

    function normalize(text) {
      return String(text || '')
        .replace(/\s+/g, '')
        .replace(/[，。！？、,.!?~～:：;；"'“”‘’()（）]/g, '')
        .toLowerCase();
    }

    function findScreen(text) {
      var key = normalize(text);
      if (!key) return null;
      var screens = window.WhisperScreens || {};
      for (var name in screens) {
        if (!Object.prototype.hasOwnProperty.call(screens, name)) continue;
        var aliases = String(name).split('|');
        for (var i = 0; i < aliases.length; i++) {
          if (normalize(aliases[i]) === key) return screens[name];
        }
      }
      return null;
    }

    function api() {
      return { close: closeWhisper, reset: resetWhisper, open: openWhisper };
    }

    function renderScreen(screen) {
      // 先记下「说给我听」按钮的位置，回复要从这里弹出来
      var submitBtn = form ? form.querySelector('.whisper-submit') : null;
      var origin = submitBtn ? submitBtn.getBoundingClientRect() : null;

      cancelFly();
      resultEl.classList.remove('is-waiting');
      resultEl.innerHTML = '';
      resultEl.hidden = false;
      if (form) form.hidden = true;
      if (questionEl) questionEl.hidden = true;
      if (hintEl) hintEl.hidden = true;
      if (errorEl) errorEl.hidden = true;

      var replyText = '';

      if (typeof screen === 'function') {
        screen(resultEl, api());
      } else if (typeof screen === 'string') {
        replyText = screen;
        var reply = document.createElement('h3');
        reply.className = 'whisper-reply';
        reply.textContent = screen;
        resultEl.appendChild(reply);
      } else if (screen && typeof screen === 'object') {
        replyText = screen.title || '我认得这个外号';
        var h = document.createElement('h3');
        h.className = 'whisper-reply';
        h.textContent = replyText;
        resultEl.appendChild(h);
        if (screen.body) {
          var p = document.createElement('p');
          p.textContent = screen.body;
          resultEl.appendChild(p);
        }
        if (screen.html) {
          var box = document.createElement('div');
          box.innerHTML = screen.html;
          resultEl.appendChild(box);
        }
      }

      var again = document.createElement('button');
      again.type = 'button';
      again.className = 'whisper-again';
      again.textContent = '换个外号再试';
      again.addEventListener('click', resetWhisper);
      resultEl.appendChild(again);

      if (origin && replyText && !reduceMotion) {
        // 答案先变成会飞会闪的字，落定后再归位到卡片里
        resultEl.classList.add('is-waiting');
        flyReply(replyText, origin, function () {
          resultEl.classList.remove('is-waiting');
        });
      } else if (origin) {
        popFromButton(resultEl, origin);
      }
    }

    /* ---- 答案在窗口里漂浮闪烁 ---- */
    var flyNode = null;
    var flyRaf = null;

    function cancelFly() {
      if (flyRaf) {
        window.cancelAnimationFrame(flyRaf);
        flyRaf = null;
      }
      if (flyNode) {
        flyNode.remove();
        flyNode = null;
      }
    }

    function flyReply(text, origin, onDone) {
      cancelFly();

      var node = document.createElement('div');
      node.className = 'whisper-floater';
      node.textContent = text;
      node.setAttribute('aria-hidden', 'true');
      // fixed 坐标要挂到 body 上，弹窗有 backdrop-filter 会改变定位参照
      document.body.appendChild(node);
      flyNode = node;

      var w = node.offsetWidth || 140;
      var h = node.offsetHeight || 44;
      var padX = Math.max(18, (window.innerWidth - w) * 0.5 - 40);
      var padY = 22;
      var maxX = Math.max(padY, window.innerWidth - w - padX);
      var maxY = Math.max(padY, window.innerHeight - h - padY);

      var x = Math.min(Math.max(padX, origin.left + origin.width / 2 - w / 2), maxX);
      var y = Math.min(Math.max(padY, origin.top + origin.height / 2 - h / 2), maxY);
      var vx = 0;
      var vy = 0;
      var target = { x: x, y: y };
      var nextTargetAt = 0;
      var start = performance.now();
      var DURATION = 4300;
      var finished = false;

      node.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(.3)';

      function finish() {
        if (finished) return;
        finished = true;
        cancelFly();
        if (onDone) onDone();
      }

      // 兜底：标签页切后台时 rAF 会被冻结，用定时器保证回复一定能落定
      window.setTimeout(finish, DURATION + 900);

      function pick() {
        target = {
          x: padX + Math.random() * Math.max(20, maxX - padX),
          y: padY + Math.random() * Math.max(20, maxY - padY)
        };
        nextTargetAt = performance.now() + 620 + Math.random() * 560;
      }

      function frame(now) {
        if (finished) return;
        var t = now - start;
        if (now > nextTargetAt) pick();

        vx += (target.x - x) * 0.045;
        vy += (target.y - y) * 0.045;
        vx *= 0.9;
        vy *= 0.9;
        x += vx;
        y += vy;

        if (x < padX) { x = padX; vx = Math.abs(vx) * 0.55; }
        if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.55; }
        if (y < padY) { y = padY; vy = Math.abs(vy) * 0.55; }
        if (y > maxY) { y = maxY; vy = -Math.abs(vy) * 0.55; }

        var rot = Math.max(-9, Math.min(9, vx * 0.55));
        var scale = t < 400 ? 0.3 + 0.7 * (t / 400) : 1;
        node.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg) scale(' + scale + ')';

        if (t < DURATION) {
          flyRaf = window.requestAnimationFrame(frame);
          return;
        }

        node.style.animation = 'none';
        node.style.opacity = '1';
        void node.offsetWidth;
        node.style.transition = 'opacity .5s ease';
        node.style.opacity = '0';
        flyRaf = null;
        window.setTimeout(finish, 520);
      }

      flyRaf = window.requestAnimationFrame(frame);
    }

    /* ---- 从按钮位置「弹」出来 ---- */
    function popFromButton(el, origin) {
      var r = el.getBoundingClientRect();
      var dx = (origin.left + origin.width / 2) - (r.left + r.width / 2);
      var dy = (origin.top + origin.height / 2) - (r.top + r.height / 2);

      if (reduceMotion) {
        el.classList.add('is-popping');
        return;
      }

      el.style.transition = 'none';
      el.style.transformOrigin = '50% 0%';
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.16) rotate(-10deg)';
      el.style.opacity = '0';

      void el.offsetWidth;

      el.classList.add('is-popping');
      el.style.transition = 'transform .72s cubic-bezier(.18, 1.45, .36, 1), opacity .34s ease';
      el.style.transform = 'translate(0, 0) scale(1) rotate(0deg)';
      el.style.opacity = '1';

      sparkBurst(origin);

      window.setTimeout(function () {
        el.style.transition = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.style.transformOrigin = '';
        el.classList.remove('is-popping');
      }, 820);
    }

    /* ---- 按钮处迸出的小火花 ---- */
    function sparkBurst(origin) {
      if (reduceMotion) return;
      var cx = origin.left + origin.width / 2;
      var cy = origin.top + origin.height / 2;
      for (var i = 0; i < 12; i++) {
        var s = document.createElement('span');
        s.className = 'whisper-spark';
        s.style.left = cx + 'px';
        s.style.top = cy + 'px';
        var angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
        var dist = 46 + Math.random() * 74;
        s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
        s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
        s.style.background = COLORS[i % COLORS.length];
        // fixed 坐标要挂到 body 上，弹窗有 backdrop-filter 会改变定位参照
        document.body.appendChild(s);
        (function (node) {
          window.setTimeout(function () { node.remove(); }, 760);
        })(s);
      }
    }

    /* ---------- 浪漫彩蛋：玫瑰红全屏 + 像素爱心雨 + 逐字打字 ---------- */
    var romance = {
      layer: null, canvas: null, ctx: null, raf: 0,
      hearts: [], W: 0, H: 0, spawnUntil: 0, token: 0
    };

    var HEART_GRID = [
      '0110110',
      '1111111',
      '1111111',
      '0111110',
      '0011100',
      '0001000'
    ];
    var HEART_COLORS = ['#FF8FAE', '#FFC2D1', '#FFFFFF', '#FF5C86'];

    function heartSprite(color, cell) {
      var rows = HEART_GRID.length;
      var cols = HEART_GRID[0].length;
      var c = document.createElement('canvas');
      c.width = cell * cols;
      c.height = cell * rows;
      var g = c.getContext('2d');
      g.fillStyle = color;
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          if (HEART_GRID[y].charAt(x) === '1') g.fillRect(x * cell, y * cell, cell, cell);
        }
      }
      return c;
    }

    function buildHeartSprites() {
      var out = [];
      [2, 3, 4].forEach(function (cell) {
        HEART_COLORS.forEach(function (color) {
          var img = heartSprite(color, cell);
          out.push({ img: img, w: img.width, h: img.height });
        });
      });
      return out;
    }

    function endRomance() {
      if (romance.raf) {
        window.cancelAnimationFrame(romance.raf);
        romance.raf = 0;
      }
      if (romance.layer && romance.layer.parentNode) {
        romance.layer.parentNode.removeChild(romance.layer);
      }
      romance.layer = null;
      romance.hearts = [];
      document.body.classList.remove('romance');
    }

    function startRomance(api) {
      endRomance();
      var myToken = ++romance.token;
      document.body.classList.add('romance');

      var layer = document.createElement('div');
      layer.className = 'romance-layer';
      layer.innerHTML =
        '<canvas class="romance-hearts"></canvas>' +
        '<div class="romance-stage">' +
          '<p class="romance-line" aria-live="polite"></p>' +
          '<span class="romance-hint">轻触任意处关闭</span>' +
        '</div>';
      document.body.appendChild(layer);

      var canvas = layer.querySelector('.romance-hearts');
      var ctx = canvas.getContext('2d');
      var line = layer.querySelector('.romance-line');
      romance.layer = layer;
      romance.canvas = canvas;
      romance.ctx = ctx;

      var dpr = Math.min(2, window.devicePixelRatio || 1);
      function fit() {
        romance.W = window.innerWidth;
        romance.H = window.innerHeight;
        canvas.width = Math.round(romance.W * dpr);
        canvas.height = Math.round(romance.H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      fit();

      window.requestAnimationFrame(function () {
        if (romance.layer === layer) layer.classList.add('is-on');
      });

      var sprites = buildHeartSprites();
      var hearts = romance.hearts = [];
      var start = performance.now();
      var last = start;
      var MAX_HEARTS = 380;
      romance.spawnUntil = start + 2400;

      function newHeart(fromBottom) {
        var s = sprites[(Math.random() * sprites.length) | 0];
        return {
          img: s.img, w: s.w, h: s.h,
          x: Math.random() * romance.W,
          y: fromBottom ? romance.H + 24 + Math.random() * 140 : Math.random() * romance.H,
          vy: 150 + Math.random() * 190,
          sway: 10 + Math.random() * 28,
          phase: Math.random() * Math.PI * 2,
          freq: 0.5 + Math.random() * 0.9,
          alpha: 0.72 + Math.random() * 0.28
        };
      }

      // 一进来先铺满一屏，密度立刻拉起来
      for (var k = 0; k < 90; k++) hearts.push(newHeart(false));

      function frame(now) {
        if (romance.layer !== layer) return;
        var dt = Math.min(0.048, (now - last) / 1000);
        last = now;

        if (now < romance.spawnUntil && hearts.length < MAX_HEARTS) {
          for (var i = 0; i < 3; i++) hearts.push(newHeart(true));
        }

        ctx.clearRect(0, 0, romance.W, romance.H);
        for (var j = hearts.length - 1; j >= 0; j--) {
          var p = hearts[j];
          p.y -= p.vy * dt;
          if (p.y < -p.h - 20) { hearts.splice(j, 1); continue; }
          var x = p.x + Math.sin(now / 780 * p.freq + p.phase) * p.sway;
          var fade = p.y < 240 ? Math.max(0, p.y / 240) : 1;
          ctx.globalAlpha = p.alpha * fade;
          ctx.drawImage(p.img, x - p.w / 2, p.y - p.h / 2, p.w, p.h);
        }
        ctx.globalAlpha = 1;

        if (now >= romance.spawnUntil && hearts.length === 0) {
          window.setTimeout(function () {
            if (romance.token === myToken) startTyping(layer, line, myToken);
          }, 260);
          return;
        }
        romance.raf = window.requestAnimationFrame(frame);
      }
      romance.raf = window.requestAnimationFrame(frame);

      layer.addEventListener('click', function () {
        if (api && api.close) api.close();
      });
    }

    function startTyping(layer, line, myToken) {
      var text = '我喜欢你';
      var i = 0;
      var caret = document.createElement('span');
      caret.className = 'romance-caret';
      line.appendChild(caret);

      function step() {
        if (romance.token !== myToken || romance.layer !== layer) return;
        if (i >= text.length) {
          caret.remove();
          layer.classList.add('is-typed');
          return;
        }
        var ch = document.createElement('span');
        ch.className = 'romance-char';
        ch.textContent = text.charAt(i);
        i += 1;
        line.insertBefore(ch, caret);
        window.setTimeout(step, 320);
      }
      window.setTimeout(step, 420);
    }

    function resetWhisper() {
      cancelFly();
      endRomance();
      resultEl.classList.remove('is-waiting');
      resultEl.hidden = true;
      resultEl.innerHTML = '';
      if (form) form.hidden = false;
      if (questionEl) questionEl.hidden = false;
      if (hintEl) hintEl.hidden = false;
      if (errorEl) errorEl.hidden = true;
      if (input) {
        input.value = '';
        window.setTimeout(function () { input.focus(); }, 40);
      }
    }

    /* ---- 彩带 ---- */
    function sizeCanvas() {
      if (!canvas || !ctx) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawnConfetti(n) {
      for (var i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * window.innerHeight * 0.5,
          w: 5 + Math.random() * 7,
          h: 8 + Math.random() * 9,
          vx: (Math.random() - 0.5) * 1.7,
          vy: 1.5 + Math.random() * 3,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          color: COLORS[(Math.random() * COLORS.length) | 0]
        });
      }
    }

    function drawConfetti() {
      if (!ctx) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter(function (p) { return p.y < window.innerHeight + 60; });
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.026;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (particles.length) raf = window.requestAnimationFrame(drawConfetti);
      else raf = null;
    }

    function startConfetti() {
      if (reduceMotion || !ctx) return;
      sizeCanvas();
      spawnConfetti(160);
      if (!raf) raf = window.requestAnimationFrame(drawConfetti);
      window.setTimeout(function () { if (isOpen) spawnConfetti(80); }, 480);
    }

    function stopConfetti() {
      particles = [];
      if (raf) { window.cancelAnimationFrame(raf); raf = null; }
      if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }

    /* ---- 开关 ---- */
    var vv = window.visualViewport || null;

    // 手机弹出键盘时，可视视口会变矮：让弹窗跟着缩，卡片始终在键盘上方
    function fitViewport() {
      if (!isOpen || !vv) return;
      modal.style.height = vv.height + 'px';
      modal.style.top = vv.offsetTop + 'px';
    }

    function openWhisper() {
      if (isOpen) return;
      isOpen = true;
      modal.hidden = false;
      document.body.classList.add('is-whisper-open');
      document.documentElement.classList.add('whisper-lock');
      resetWhisper();
      startConfetti();
      fitViewport();
    }

    function closeWhisper() {
      if (!isOpen) return;
      isOpen = false;
      cancelFly();
      endRomance();
      modal.hidden = true;
      document.body.classList.remove('is-whisper-open');
      document.documentElement.classList.remove('whisper-lock');
      modal.style.height = '';
      modal.style.top = '';
      stopConfetti();
      acc = 0;
      setProgress(0);
    }

    if (vv) {
      vv.addEventListener('resize', fitViewport);
      vv.addEventListener('scroll', fitViewport);
    }
    window.addEventListener('orientationchange', function () {
      window.setTimeout(fitViewport, 260);
    });

    /* ---- 底部继续下滑 ---- */
    function atBottom() {
      var doc = document.documentElement;
      return window.innerHeight + window.scrollY >= doc.scrollHeight - 8;
    }

    function setProgress(pct) {
      if (progressEl) progressEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
    }

    function bump(delta) {
      if (isOpen) return;
      if (!atBottom()) {
        acc = 0;
        setProgress(0);
        return;
      }
      acc = Math.max(0, acc + delta);
      setProgress(acc / THRESHOLD * 100);
      if (acc >= THRESHOLD) {
        acc = 0;
        setProgress(0);
        openWhisper();
      }
    }

    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey) return;
      bump(e.deltaY > 0 ? e.deltaY : -Math.min(60, -e.deltaY));
    }, { passive: true });

    window.addEventListener('touchstart', function (e) {
      lastTouchY = e.touches && e.touches[0] ? e.touches[0].clientY : null;
    }, { passive: true });

    window.addEventListener('touchmove', function (e) {
      if (!e.touches || !e.touches[0] || lastTouchY === null) return;
      var y = e.touches[0].clientY;
      var dy = lastTouchY - y;
      lastTouchY = y;
      bump(dy > 0 ? dy : -Math.min(40, -dy));
    }, { passive: true });

    window.addEventListener('touchend', function () { lastTouchY = null; }, { passive: true });

    window.addEventListener('scroll', function () {
      if (!atBottom()) { acc = 0; setProgress(0); }
    }, { passive: true });

    if (openBtn) openBtn.addEventListener('click', openWhisper);
    if (closeBtn) closeBtn.addEventListener('click', closeWhisper);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeWhisper(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) closeWhisper();
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var screen = findScreen(input ? input.value : '');
        if (!screen) {
          if (errorEl) {
            errorEl.hidden = false;
            errorEl.classList.remove('shake');
            void errorEl.offsetWidth;
            errorEl.classList.add('shake');
          }
          if (input) {
            input.select();
          }
          return;
        }
        // 收起手机键盘，别挡住刚弹出来的回复
        if (input && document.activeElement === input) input.blur();
        renderScreen(screen);
      });
    }

    if (input) {
      input.addEventListener('input', function () {
        if (errorEl) errorEl.hidden = true;
      });

      // 键盘弹起后把输入框滚到可视区域中间
      input.addEventListener('focus', function () {
        if (!isOpen) return;
        window.setTimeout(function () {
          if (!isOpen) return;
          fitViewport();
          try {
            input.scrollIntoView({ block: 'center', behavior: 'smooth' });
          } catch (err) {
            input.scrollIntoView();
          }
        }, 300);
      });
    }
  })();

  /* ---------- 液态玻璃开关（含低配设备自动降级） ---------- */
  (function initGlass() {
    var btn = document.getElementById('glassToggle');
    if (!btn) return;

    var KEY = 'lpc_glass_v1';
    var LITE_KEY = 'lpc_glass_lite_v1';
    var label = btn.querySelector('.glass-btn-text strong');
    var sub = btn.querySelector('.glass-btn-text em');
    var body = document.body;

    var on = false;
    var lite = false;
    var probed = false;

    function read(store, key) {
      try { return store.getItem(key); } catch (err) { return null; }
    }
    function write(store, key, value) {
      try { store.setItem(key, value); } catch (err) {}
    }

    /* 1. 先看硬件和网络：内存、核心数、省流模式、2G 网络 */
    (function detectDevice() {
      var memory = navigator.deviceMemory || 0;
      var cores = navigator.hardwareConcurrency || 0;
      var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
      var saveData = !!conn.saveData;
      var slowNet = /(^|-)2g$/.test(conn.effectiveType || '');

      lite = saveData || slowNet || (memory > 0 && memory <= 2) || (cores > 0 && cores <= 2);
      if (!lite && read(window.sessionStorage, LITE_KEY) === '1') lite = true;
    })();

    function updateText() {
      if (!label || !sub) return;
      if (on) {
        label.textContent = lite ? '轻量玻璃已开启' : '液态玻璃已开启';
        sub.textContent = lite ? '设备性能较低，已自动减少模糊层' : '再点一下，回到清爽绿';
      } else {
        label.textContent = '液态玻璃模式';
        sub.textContent = lite ? '你的设备较省电，会使用轻量玻璃' : '点一下，整个网站换成苹果味的玻璃质感';
      }
    }

    function setLite(value, notify) {
      if (lite === value) { updateText(); return; }
      lite = value;
      body.classList.toggle('glass-lite', value);
      if (value) write(window.sessionStorage, LITE_KEY, '1');
      updateText();
      if (notify && value && typeof showToast === 'function') {
        showToast('设备性能有限，已切换到轻量玻璃');
      }
    }

    /* 2. 开玻璃后再实测 900ms 帧率，低于 42fps 自动降级 */
    function probeFps() {
      if (probed || document.hidden) return;
      probed = true;
      window.setTimeout(function () {
        var frames = 0;
        var start = 0;
        function loop(now) {
          if (!start) start = now;
          frames += 1;
          if (now - start < 900) {
            window.requestAnimationFrame(loop);
            return;
          }
          var fps = frames / ((now - start) / 1000);
          if (fps < 42) setLite(true, true);
        }
        window.requestAnimationFrame(loop);
      }, 520);
    }

    var glassAnimTimer = 0;

    function apply(value, animate) {
      on = value;

      // 只在这 0.7 秒内给玻璃属性加过渡，避免把页面本身的 reveal / hover 动效覆盖掉
      if (animate !== false) {
        body.classList.add('glass-animating');
        void body.offsetWidth;
        window.clearTimeout(glassAnimTimer);
        glassAnimTimer = window.setTimeout(function () {
          body.classList.remove('glass-animating');
        }, 720);
      }

      body.classList.toggle('glass', value);
      btn.setAttribute('aria-pressed', value ? 'true' : 'false');
      updateText();
      write(window.localStorage, KEY, value ? '1' : '0');
      if (value) probeFps();
    }

    body.classList.toggle('glass-lite', lite);
    if (read(window.localStorage, KEY) === '1') apply(true, false);
    else updateText();

    btn.addEventListener('click', function () {
      apply(!body.classList.contains('glass'));
    });
  })();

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
