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

  /* ---------- 复制（微信号 / 邮箱通用） ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy') || '';
      var label = btn.getAttribute('data-copy-label') || '内容';
      copyText(value).then(function () {
        showToast(label + '已复制：' + value);
      }).catch(function () {
        showToast('复制失败，请手动复制：' + value);
      });
    });
  });

  /* ---------- 邮件按钮：打开写邮件界面，并预填主题 ---------- */
  var mailBtn = document.getElementById('mailToMe');
  if (mailBtn) {
    mailBtn.addEventListener('click', function () {
      var addr = mailBtn.getAttribute('data-email') || '3522273140@qq.com';
      var subject = '来自 liupengcheng.online 的来信';
      var body = '你好，我在你的主页看到了你的联系方式，想和你聊聊：\n\n';
      mailBtn.setAttribute(
        'href',
        'mailto:' + addr +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body)
      );
      window.setTimeout(function () {
        if (document.hasFocus() && !document.hidden) {
          showToast('没弹出邮件窗口？可以点下面的「复制邮箱」');
        }
      }, 1500);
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
    var programmatic = false;
    var progTimer = 0;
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

    // 按钮/圆点/计数按「当前索引」渲染，不再每次从滚动位置反推
    function syncUI() {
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

      // 把目标卡片对齐到左边缘；超出可滚动范围时贴边（末尾几张会同时出现在视野里）
      var max = track.scrollWidth - track.clientWidth;
      var trackLeft = track.getBoundingClientRect().left;
      var r = slides[index].getBoundingClientRect();
      var target = Math.round(track.scrollLeft + (r.left - trackLeft));
      target = Math.max(0, Math.min(max, target));

      current = index;
      syncUI();

      // 程序滚动期间锁住索引：滚动事件每次进来都续命，停手 180ms 后解锁
      programmatic = true;
      window.clearTimeout(progTimer);
      progTimer = window.setTimeout(function () { programmatic = false; }, 220);

      track.scrollTo({ left: target, behavior: scrollBehavior });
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
        if (programmatic) {
          // 还在程序滚动中：续命，别用中间位置覆盖用户点的索引
          window.clearTimeout(progTimer);
          progTimer = window.setTimeout(function () { programmatic = false; }, 220);
        } else {
          var idx = nearestIndex();
          if (idx !== current) { current = idx; syncUI(); }
        }
        scrollTick = false;
      });
    }, { passive: true });

    syncUI();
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

  /* ---------- 留言板 ---------- */
  (function initGuestbook() {
    var listEl = document.getElementById('gbList');
    var openBtn = document.getElementById('gbOpen');
    var modal = document.getElementById('gbModal');
    if (!listEl || !modal) return;

    var form = document.getElementById('gbForm');
    var stepEl = document.getElementById('gbStep');
    var qEl = document.getElementById('gbQ');
    var textEl = document.getElementById('gbText');
    var nameEl = document.getElementById('gbName');
    var backBtn = document.getElementById('gbBack');
    var nextBtn = document.getElementById('gbNext');
    var errorEl = document.getElementById('gbError');
    var thanks = document.getElementById('gbThanks');
    var thanksClose = document.getElementById('gbThanksClose');
    var planes = document.getElementById('gbPlanes');
    var closeBtns = modal.querySelectorAll('[data-close]');

    var KEY = 'lpc_guestbook_v1';

    /* ===== 留言板后端 =====
       留空：本地模式，留言只保存在访客自己的浏览器里（其他人看不到）
       填 Twikoo 地址：用 Twikoo 的列表 + 表单，所有人共享，你能在管理面板看到
          · Netlify：https://xxx.netlify.app/.netlify/functions/twikoo
          · Vercel ：https://xxx.vercel.app
          · 腾讯云 ：环境ID（如 twikoo-1a2b3c）
       注意：Twikoo 不开放「自定义表单」接口，所以开启后会用 Twikoo 自带的输入框，
             下面那套两步弹窗只在本地模式生效。
    */
    var TWIKOO_ENV = 'https://twikoo-netlify-d561.netlify.app/.netlify/functions/twikoo';
    var TWIKOO_VER = '2.0.18';

    /* ===== Waline（保留两步 UI 的共享留言板）=====
       部署好 Waline 后，把服务地址填到 WALINE_SERVER（例：https://waline.xxx.app），
       留言会自动改走 Waline 的 REST API，列表和弹窗仍然用页面自己的 UI。
       优先级：Waline > Twikoo > 本地模式
    */
    var WALINE_SERVER = '';
    var WALINE_PATH = '/guestbook';
    var walineBusy = false;
    var walineList = [];

    var SAMPLE = {
      name: '刘鹏程',
      text: '如果你翻到了最底下，说明你真的把我的主页看完了。谢谢你愿意花时间认识我——有想说的，尽管写在这儿。',
      time: '2026-11-29',
      owner: true
    };
    var step = 1;

    function read() {
      try {
        var arr = JSON.parse(window.localStorage.getItem(KEY) || '[]');
        return Array.isArray(arr) ? arr.slice(0, 50) : [];
      } catch (e) {
        return [];
      }
    }

    function save(items) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(items.slice(0, 50)));
      } catch (e) {}
    }

    function today() {
      var d = new Date();
      return d.getFullYear() + '-' +
        ('0' + (d.getMonth() + 1)).slice(-2) + '-' +
        ('0' + d.getDate()).slice(-2);
    }

    function render() {
      renderItems([SAMPLE].concat(read()));
    }

    /* ---------- 加载动画：像素方块一格一格搭起来 ---------- */
    var loadingTimer = 0;

    function showLoading() {
      stopLoading();
      var seed = Math.random().toString(36).slice(2, 8).toUpperCase();
      listEl.innerHTML =
        '<div class="gb-loading">' +
          '<div class="gb-blocks" id="gbBlocks"></div>' +
          '<div class="gb-load-row">' +
            '<span class="gb-load-text">正在生成留言世界</span>' +
            '<span class="gb-load-pct" id="gbPct">0%</span>' +
          '</div>' +
          '<div class="gb-bar"><i id="gbBar"></i></div>' +
          '<p class="gb-seed">SEED · ' + seed + '</p>' +
        '</div>';

      var blocks = document.getElementById('gbBlocks');
      var cols = window.innerWidth < 640 ? 12 : 24;
      var rows = 3;
      if (blocks) {
        blocks.style.setProperty('--gb-cols', cols);
        for (var i = 0; i < cols * rows; i++) {
          var cell = document.createElement('span');
          var row = Math.floor(i / cols);
          cell.className = 'gb-block gb-row-' + row;
          // 从最下面一层开始往上搭，同一层从左往右
          cell.style.animationDelay = ((rows - 1 - row) * 480 + (i % cols) * 32) + 'ms';
          blocks.appendChild(cell);
        }
      }

      var bar = document.getElementById('gbBar');
      var pctEl = document.getElementById('gbPct');
      var started = Date.now();
      loadingTimer = window.setInterval(function () {
        var t = (Date.now() - started) / 1000;
        var pct = Math.min(92, Math.round(68 * (1 - Math.exp(-t / 0.65)) + 24 * (1 - Math.exp(-t / 5))));
        if (bar) bar.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
      }, 80);
    }

    function stopLoading() {
      if (loadingTimer) {
        window.clearInterval(loadingTimer);
        loadingTimer = 0;
      }
    }

    function finishLoading(done) {
      stopLoading();
      var bar = document.getElementById('gbBar');
      var pctEl = document.getElementById('gbPct');
      var textEl = document.querySelector('.gb-load-text');
      if (bar) bar.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      if (textEl) textEl.textContent = '世界生成完毕';
      window.setTimeout(done, 240);
    }

    function renderItems(items) {
      stopLoading();
      listEl.innerHTML = '';
      items.forEach(function (m) {
        var card = document.createElement('article');
        card.className = 'gb-item';

        var p = document.createElement('p');
        p.className = 'gb-item-text';
        p.textContent = m.text;
        card.appendChild(p);

        var meta = document.createElement('p');
        meta.className = 'gb-item-meta';
        var who = document.createElement('span');
        who.className = 'gb-item-name' + (m.owner ? ' gb-item-owner' : '');
        who.textContent = m.name || '匿名';
        var when = document.createElement('span');
        when.textContent = m.time || '';
        meta.appendChild(who);
        meta.appendChild(when);
        card.appendChild(meta);

        listEl.appendChild(card);
      });
    }

    function setStep(n) {
      step = n;
      var first = n === 1;
      if (stepEl) stepEl.textContent = first ? '第一步 · 留言内容' : '第二步 · 署名';
      if (qEl) qEl.textContent = first ? '请写下你想说在这里的话' : '你想以怎样的名字留下这句话';
      if (textEl) textEl.hidden = !first;
      if (nameEl) nameEl.hidden = first;
      if (backBtn) backBtn.hidden = first;
      if (nextBtn) nextBtn.textContent = first ? '下一步' : '留下这句话';
      if (errorEl) errorEl.hidden = true;
      window.setTimeout(function () {
        if (first && textEl) textEl.focus();
        else if (nameEl) nameEl.focus();
      }, 60);
    }

    function openModal() {
      modal.hidden = false;
      document.documentElement.classList.add('gb-lock');
      setStep(1);
    }

    function closeModal() {
      modal.hidden = true;
      if (thanks && !thanks.hidden) return;
      document.documentElement.classList.remove('gb-lock');
    }

    /* 触屏点按：先让水波荡一下，再开弹窗，手指也能看到效果 */
    if (openBtn) {
      openBtn.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        openBtn.classList.add('is-waving');
        window.setTimeout(function () {
          openBtn.classList.remove('is-waving');
        }, 1600);
      });
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    Array.prototype.forEach.call(closeBtns, function (b) {
      b.addEventListener('click', closeModal);
    });
    if (backBtn) backBtn.addEventListener('click', function () { setStep(1); });
    if (textEl) textEl.addEventListener('input', function () { if (errorEl) errorEl.hidden = true; });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();

        if (step === 1) {
          if (!textEl.value.trim()) {
            if (errorEl) {
              errorEl.textContent = '先写点什么吧，一句话也可以。';
              errorEl.hidden = false;
            }
            textEl.focus();
            return;
          }
          setStep(2);
          return;
        }

        var name = (nameEl.value || '').trim() || '匿名';
        var content = textEl.value.trim();

        if (WALINE_SERVER) {
          postToWaline(name, content);
          return;
        }

        if (TWIKOO_ENV) {
          postToTwikoo(name, content);
          return;
        }

        var items = read();
        items.unshift({ name: name, text: content, time: today() });
        save(items);
        render();
        form.reset();
        closeModal();
        showThanks();
      });
    }

    /* ---- 感谢弹窗 + 纸飞机 ---- */
    var PLANE_SVG = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M44 6L4 22l14 5 3 13 7-9 9 5z"/><path d="M18 27L44 6"/></svg>';
    var thanksTimer = 0;

    function spawnPlanes() {
      if (!planes) return;
      planes.innerHTML = '';
      for (var i = 0; i < 7; i++) {
        var p = document.createElement('span');
        p.className = 'gb-plane';
        p.innerHTML = PLANE_SVG;
        p.style.top = (6 + Math.random() * 76).toFixed(0) + 'vh';
        p.style.setProperty('--dur', (2.6 + Math.random() * 1.7).toFixed(2) + 's');
        p.style.setProperty('--delay', (i * 0.22 + Math.random() * 0.28).toFixed(2) + 's');
        var size = (26 + Math.random() * 22).toFixed(0) + 'px';
        p.style.width = size;
        p.style.height = size;
        planes.appendChild(p);
      }
    }

    function showThanks() {
      if (!thanks) return;
      thanks.hidden = false;
      document.documentElement.classList.add('gb-lock');
      spawnPlanes();
      window.clearTimeout(thanksTimer);
      thanksTimer = window.setTimeout(hideThanks, 6000);
      if (thanksClose) thanksClose.focus();
    }

    function hideThanks() {
      if (!thanks) return;
      thanks.hidden = true;
      window.clearTimeout(thanksTimer);
      if (planes) planes.innerHTML = '';
      if (modal.hidden) document.documentElement.classList.remove('gb-lock');
    }

    if (thanksClose) thanksClose.addEventListener('click', hideThanks);
    if (thanks) {
      thanks.addEventListener('click', function (e) {
        if (e.target === thanks) hideThanks();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (thanks && !thanks.hidden) { hideThanks(); return; }
      if (!modal.hidden) closeModal();
    });

    /* ---------- Waline 模式（保留现有两步 UI）---------- */
    function walineUrl(path) {
      return String(WALINE_SERVER || '').replace(/\/+$/, '') + path;
    }

    function stripHtml(html) {
      var d = document.createElement('div');
      d.innerHTML = html || '';
      return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
    }

    function renderWaline(list) {
      renderItems([SAMPLE].concat(list.map(function (c) {
        return {
          name: c.nick || '匿名',
          text: stripHtml(c.comment),
          time: String(c.insertedAt || '').slice(0, 10)
        };
      })));
    }

    function loadWaline() {
      var url = walineUrl('/comment?path=' + encodeURIComponent(WALINE_PATH) + '&pageSize=50&sortBy=insertedAt_desc');
      showLoading();
      return fetch(url, { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.errno === 0 && res.data) {
            var list = res.data.data || [];
            finishLoading(function () { renderWaline(list); });
            return true;
          }
          throw new Error((res && res.message) || 'load failed');
        })
        .catch(function () {
          stopLoading();
          listEl.innerHTML = '<p class="gb-tip">留言加载失败，稍后刷新试试。</p>';
          return false;
        });
    }

    function postToWaline(nick, comment) {
      if (walineBusy) return;
      walineBusy = true;
      fetch(walineUrl('/comment'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick: nick, comment: comment, url: WALINE_PATH })
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          walineBusy = false;
          if (!res || res.errno !== 0) throw new Error((res && res.message) || 'post failed');
          form.reset();
          closeModal();
          showThanks();
          loadWaline();
        })
        .catch(function () {
          walineBusy = false;
          if (errorEl) {
            errorEl.textContent = '发送失败，检查一下网络再试。';
            errorEl.hidden = false;
          }
        });
    }

    /* ---------- Twikoo API 模式（保留自己的两步 UI，Twikoo 只当后端）---------- */
    var TK_TOKEN_KEY = 'lpc_tk_token_v1';
    var tkToken = '';
    var tkPosting = false;

    function twikooCall(payload) {
      return fetch(TWIKOO_ENV, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); });
    }

    function getToken(force) {
      if (!force && tkToken) return Promise.resolve(tkToken);
      if (!force) {
        try { tkToken = window.localStorage.getItem(TK_TOKEN_KEY) || ''; } catch (e) {}
        if (tkToken) return Promise.resolve(tkToken);
      }
      return twikooCall({ event: 'GET_CONFIG' }).then(function (res) {
        tkToken = (res && res.accessToken) || '';
        try { window.localStorage.setItem(TK_TOKEN_KEY, tkToken); } catch (e) {}
        return tkToken;
      });
    }

    function loadTwikoo() {
      showLoading();
      return twikooCall({ event: 'COMMENT_GET', url: '/guestbook', pageSize: 50, page: 1 })
        .then(function (res) {
          if (!res || res.code !== 0) throw new Error((res && res.message) || 'load failed');
          var list = (res.data || []).map(function (c) {
            return {
              name: c.nick || '匿名',
              text: stripHtml(c.comment),
              time: c.created ? new Date(c.created).toISOString().slice(0, 10) : '',
              owner: !!c.master
            };
          });
          finishLoading(function () { renderItems([SAMPLE].concat(list)); });
        })
        .catch(function () {
          stopLoading();
          listEl.innerHTML = '<p class="gb-tip">留言加载失败，稍后刷新试试。</p>';
        });
    }

    function postToTwikoo(nick, comment, retried) {
      if (tkPosting && !retried) return;
      tkPosting = true;
      getToken(!!retried).then(function (token) {
        return twikooCall({
          event: 'COMMENT_SUBMIT',
          accessToken: token,
          nick: nick,
          mail: '',
          link: '',
          ua: navigator.userAgent,
          url: '/guestbook',
          comment: comment
        });
      }).then(function (res) {
        tkPosting = false;
        if (res && res.code === 0) {
          form.reset();
          closeModal();
          showThanks();
          loadTwikoo();
          return;
        }
        if (!retried && res && (res.code === 1002 || res.code === 1003)) {
          return postToTwikoo(nick, comment, true);
        }
        throw new Error((res && res.message) || 'post failed');
      }).catch(function () {
        tkPosting = false;
        if (errorEl) {
          errorEl.textContent = '发送失败，检查一下网络再试。';
          errorEl.hidden = false;
        }
      });
    }

    if (WALINE_SERVER) {
      loadWaline();
    } else if (TWIKOO_ENV) {
      // 滚动到留言板附近再拉数据，别拖慢首屏
      var gbSection = document.getElementById('guestbook');
      if ('IntersectionObserver' in window && gbSection) {
        var io = new IntersectionObserver(function (entries) {
          var hit = false;
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) hit = true;
          }
          if (hit) {
            io.disconnect();
            loadTwikoo();
          }
        }, { rootMargin: '500px 0px' });
        io.observe(gbSection);
      } else {
        loadTwikoo();
      }
    } else {
      render();
    }
  })();

  /* ---------- 悄悄话入口：按需加载 whisper.js ---------- */
  (function initWhisperLoader() {
    var loading = false;
    var loaded = false;
    var pending = false;

    function load() {
      if (loaded || loading) return;
      loading = true;
      var s = document.createElement('script');
      s.src = 'assets/js/whisper.js';
      s.async = true;
      s.onload = function () {
        loaded = true;
        loading = false;
        if (pending && window.Whisper) window.Whisper.open();
        pending = false;
      };
      s.onerror = function () { loading = false; };
      document.head.appendChild(s);
    }

    function requestOpen() {
      if (loaded && window.Whisper) { window.Whisper.open(); return; }
      pending = true;
      load();
    }

    var entry = document.getElementById('whisperEntry');
    var openBtn = document.getElementById('whisperOpen');
    if (entry) entry.addEventListener('pointerdown', function () { load(); }, { passive: true });
    if (openBtn) {
      openBtn.addEventListener('click', function (e) {
        e.preventDefault();
        requestOpen();
      });
    }

    // 快滚到底部时提前加载，滑到底触发时就不用等
    var near = false;
    function checkNear() {
      if (near) return;
      var se = document.documentElement;
      if (window.innerHeight + window.scrollY > se.scrollHeight - 1500) {
        near = true;
        load();
      }
    }
    window.addEventListener('scroll', checkNear, { passive: true });

    // 已经在底部还往下滚：立刻加载，别等到触发才发现脚本还没到
    window.addEventListener('wheel', function (e) {
      if (e.deltaY <= 0) return;
      var se = document.documentElement;
      if (window.innerHeight + window.scrollY >= se.scrollHeight - 40) load();
    }, { passive: true });

    // 空闲时预加载一次，滚到底就不用抢时间
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(function () { load(); }, { timeout: 2500 });
    } else {
      window.setTimeout(load, 1600);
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

    /* ---------- 🌍 world：页面最顶端继续向上滑进入 ---------- */
  (function initWorld() {
    var overlay = document.getElementById('world');
    if (!overlay) return;
    var canvas = document.getElementById('worldCanvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var OPEN_THRESHOLD = 900;    // 滚轮累计行程（调高，防误触）
    var TOUCH_THRESHOLD = 220;   // 触摸下拉距离
    var TAU = Math.PI * 2;

    var open = false;
    var raf = 0;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var stars = [];
    var openedAt = 0;
    var zoom = 1;
    var zoomTarget = 1;
    var glowOn = false;

    var rotY = 0;
    var rotX = -0.42;
    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    /* ---------- 材质：浮点 / 玻璃 / 地球仪 / 线框 ---------- */
    var MATERIALS = ['dots', 'glass', 'globe', 'wire'];
    var MATERIAL_LABEL = { dots: '浮点', glass: '玻璃', globe: '地球仪', wire: '线框' };
    var material = 'dots';
    var materialBtn = document.getElementById('worldMatBtn');
    var materialText = materialBtn ? materialBtn.querySelector('.world-mat-text') : null;

    /* 玻璃材质里可以放的照片：在 index.html 里给 window.WORLD_GLASS_PHOTOS 赋值 */
    var glassPhotos = [];
    (function loadGlassPhotos() {
      var list = window.WORLD_GLASS_PHOTOS;
      if (!list || !list.length) return;
      for (var i = 0; i < list.length; i++) {
        (function (src) {
          var img = new Image();
          img.onload = function () { glassPhotos.push(img); };
          img.src = src;
        })(list[i]);
      }
    })();

    // 球面锚点（斐波那契分布）
    var ANCHORS = [];
    (function () {
      var N = 1100;
      for (var i = 0; i < N; i++) {
        var y = 1 - (i + 0.5) * 2 / N;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var t = Math.PI * (1 + Math.sqrt(5)) * i;
        ANCHORS.push([Math.cos(t) * r, y, Math.sin(t) * r]);
      }
    })();

    // 照片在球面上的锚点：按照片数量均匀分布
    function photoAnchor(i, n) {
      var y = 1 - (i + 0.5) * 2 / n;
      var r = Math.sqrt(Math.max(0, 1 - y * y));
      var t = Math.PI * (1 + Math.sqrt(5)) * i;
      return [Math.cos(t) * r, y, Math.sin(t) * r];
    }

    // 粗略的陆地范围：纬度起、止，经度起、止，点数
    var LAND_BOXES = [
      [15, 70, -160, -60, 80],
      [-55, 12, -80, -35, 46],
      [36, 70, -10, 40, 36],
      [-35, 35, -18, 50, 62],
      [5, 75, 40, 140, 96],
      [-10, 20, 95, 140, 28],
      [-40, -10, 110, 155, 30],
      [-82, -64, -180, 180, 26]
    ];

    var LAND_DOTS = [];
    (function () {
      var seed = 20261201;
      function rnd() {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      }
      for (var b = 0; b < LAND_BOXES.length; b++) {
        var box = LAND_BOXES[b];
        for (var i = 0; i < box[4]; i++) {
          var lat = box[0] + rnd() * (box[1] - box[0]);
          var lon = box[2] + rnd() * (box[3] - box[2]);
          LAND_DOTS.push(ll(lat, lon));
        }
      }
    })();

    function ll(latDeg, lonDeg) {
      var a = latDeg * Math.PI / 180;
      var b = lonDeg * Math.PI / 180;
      return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
    }

    function project(v, w, h, R) {
      var cy = Math.cos(rotY);
      var sy = Math.sin(rotY);
      var x1 = v[0] * cy + v[2] * sy;
      var z1 = -v[0] * sy + v[2] * cy;
      var cx = Math.cos(rotX);
      var sx = Math.sin(rotX);
      var y2 = v[1] * cx - z1 * sx;
      var z2 = v[1] * sx + z1 * cx;
      var persp = 1 / (1 + z2 * 0.34);
      return { x: w / 2 + x1 * R * persp, y: h / 2 + y2 * R * persp, z: z2, s: persp };
    }

    function buildStars() {
      stars = [];
      for (var i = 0; i < 150; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random(),
          r: Math.random() * 1.1 + 0.35,
          a: Math.random() * 0.45 + 0.12
        });
      }
    }

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /* ---------- 画星星 ---------- */
    function drawStars(w, h) {
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        ctx.globalAlpha = s.a;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- 材质 1：白色浮点 ---------- */
    function drawDots(w, h, R) {
      for (var i = 0; i < ANCHORS.length; i++) {
        var pr = project(ANCHORS[i], w, h, R);
        var front = pr.z < 0;
        ctx.globalAlpha = front ? 1 : 0.14;
        ctx.fillStyle = front ? '#ffffff' : '#9fc4ff';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, (front ? 1.95 : 1.05) * pr.s, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- 材质 2：玻璃（可放照片） ---------- */
    function roundRectPath(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawCover(img, x, y, w, h) {
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      var scale = Math.max(w / iw, h / ih);
      var sw = w / scale;
      var sh = h / scale;
      ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
    }

    function drawGlassPhotos(w, h, R) {
      if (!glassPhotos.length) return;
      var n = glassPhotos.length;
      for (var i = 0; i < n; i++) {
        var pr = project(photoAnchor(i, n), w, h, R * 0.9);
        if (pr.z > -0.08) continue;                     // 只画朝向观众的
        var depth = Math.min(1, (-pr.z));
        var size = R * 0.3 * pr.s * (0.82 + depth * 0.35);
        var alpha = 0.3 + depth * 0.7;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pr.x, pr.y);
        ctx.rotate((i % 5 - 2) * 0.05);
        ctx.save();
        roundRectPath(-size / 2, -size / 2, size, size, size * 0.14);
        ctx.clip();
        drawCover(glassPhotos[i], -size / 2, -size / 2, size, size);
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.75)';
        ctx.lineWidth = 1.2;
        roundRectPath(-size / 2, -size / 2, size, size, size * 0.14);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawGlass(w, h, R) {
      var cx = w / 2;
      var cy = h / 2;

      var g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.08, cx, cy, R * 1.02);
      g.addColorStop(0, 'rgba(255,255,255,.24)');
      g.addColorStop(0.5, 'rgba(150,205,255,.1)');
      g.addColorStop(1, 'rgba(110,165,255,.035)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      drawGlassPhotos(w, h, R);

      // 边缘高光
      ctx.strokeStyle = 'rgba(200,232,255,.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();

      // 顶部反光
      var hg = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.62);
      hg.addColorStop(0, 'rgba(255,255,255,.5)');
      hg.addColorStop(0.6, 'rgba(255,255,255,.08)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();
    }

    /* ---------- 材质 3 / 4：经纬网格（地球仪 / 线框） ---------- */
    function strokeSegs(segs, color) {
      if (!segs.length) return;
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (var i = 0; i < segs.length; i++) {
        ctx.moveTo(segs[i][0].x, segs[i][0].y);
        ctx.lineTo(segs[i][1].x, segs[i][1].y);
      }
      ctx.stroke();
    }

    function drawGraticule(w, h, R) {
      var front = [];
      var back = [];
      var lat;
      var lon;
      var prev;
      var p;

      function push(a, b) {
        var z = (a.z + b.z) / 2;
        (z < 0 ? front : back).push([a, b]);
      }

      for (lon = 0; lon < 360; lon += 30) {
        prev = null;
        for (lat = -90; lat <= 90; lat += 5) {
          p = project(ll(lat, lon), w, h, R);
          if (prev) push(prev, p);
          prev = p;
        }
      }
      for (lat = -60; lat <= 60; lat += 30) {
        prev = null;
        for (lon = 0; lon <= 360; lon += 5) {
          p = project(ll(lat, lon), w, h, R);
          if (prev) push(prev, p);
          prev = p;
        }
      }

      ctx.lineWidth = 1;
      strokeSegs(front, 'rgba(220,238,255,.45)');
      strokeSegs(back, 'rgba(220,238,255,.1)');
    }

    function drawStand(w, h, R, front) {
      var cx = w / 2;
      var cy = h / 2;

      if (!front) {
        ctx.strokeStyle = 'rgba(200,222,255,.26)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, R * 1.14, R * 1.14, -0.32, 0, TAU);
        ctx.stroke();
        return;
      }

      var by = cy + R * 1.17;
      ctx.strokeStyle = 'rgba(190,215,255,.34)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy + R * 0.98);
      ctx.lineTo(cx, by);
      ctx.stroke();

      ctx.fillStyle = 'rgba(190,215,255,.22)';
      ctx.beginPath();
      ctx.ellipse(cx, by, R * 0.38, R * 0.085, 0, 0, TAU);
      ctx.fill();
    }

    function drawGlobe(w, h, R) {
      var cx = w / 2;
      var cy = h / 2;

      drawStand(w, h, R, false);

      var g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.32, R * 0.12, cx, cy, R);
      g.addColorStop(0, 'rgba(92,160,235,.55)');
      g.addColorStop(0.7, 'rgba(42,96,180,.5)');
      g.addColorStop(1, 'rgba(18,48,110,.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // 陆地
      for (var i = 0; i < LAND_DOTS.length; i++) {
        var pr = project(LAND_DOTS[i], w, h, R);
        if (pr.z > 0.08) continue;
        ctx.globalAlpha = 0.2 + (-pr.z) * 0.45;
        ctx.fillStyle = '#8fe6a8';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 1.8 * pr.s, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawGraticule(w, h, R);

      var hg = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, 0, cx - R * 0.4, cy - R * 0.45, R * 0.9);
      hg.addColorStop(0, 'rgba(255,255,255,.26)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      drawStand(w, h, R, true);
    }

    function drawWire(w, h, R) {
      var cx = w / 2;
      var cy = h / 2;
      ctx.strokeStyle = 'rgba(200,230,255,.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      drawGraticule(w, h, R);
    }

    /* ---------- 主循环 ---------- */
    function frame() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      drawStars(w, h);

      zoom += (zoomTarget - zoom) * 0.14;
      var R = Math.min(w, h) * 0.31 * zoom;

      if (material === 'glass') drawGlass(w, h, R);
      else if (material === 'globe') drawGlobe(w, h, R);
      else if (material === 'wire') drawWire(w, h, R);
      else drawDots(w, h, R);

      if (!reduce && !dragging) rotY += 0.0042;
      raf = window.requestAnimationFrame(frame);
    }

    /* ---------- 开关 / 交互 ---------- */
    function setMaterial(name) {
      material = name;
      var label = MATERIAL_LABEL[name] || name;
      if (materialText) materialText.textContent = '材质 · ' + label;
      if (materialBtn) materialBtn.setAttribute('aria-label', '切换地球材质，当前 ' + label);
    }

    if (materialBtn) {
      materialBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var i = MATERIALS.indexOf(material);
        setMaterial(MATERIALS[(i + 1) % MATERIALS.length]);
      });
    }

    function openWorld() {
      if (open) return;
      open = true;
      openedAt = Date.now();
      overlay.hidden = false;
      document.documentElement.classList.add('world-open');
      setGlow(false);
      setMaterial(material);
      zoom = 1;
      zoomTarget = 1;
      resize();
      buildStars();
      if (!raf) raf = window.requestAnimationFrame(frame);
      window.requestAnimationFrame(function () { overlay.classList.add('is-on'); });
    }

    function closeWorld() {
      if (!open) return;
      open = false;
      overlay.classList.remove('is-on');
      document.documentElement.classList.remove('world-open');
      window.setTimeout(function () { overlay.hidden = true; }, 300);
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    overlay.addEventListener('click', function () {
      if (Date.now() - openedAt < 320) return;
      closeWorld();
    });

    /* 灯带开关 */
    var glowBtn = document.getElementById('worldGlowBtn');
    var glowText = glowBtn ? glowBtn.querySelector('.world-glow-text') : null;

    function setGlow(on) {
      glowOn = on;
      overlay.classList.toggle('is-glow', on);
      if (glowBtn) glowBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (glowText) glowText.textContent = on ? '灯带 开' : '灯带 关';
    }

    if (glowBtn) {
      glowBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        setGlow(!glowOn);
      });
    }

    /* 滚轮缩放地球 */
    overlay.addEventListener('wheel', function (e) {
      e.preventDefault();
      var step = e.deltaY > 0 ? 0.92 : 1.08;
      zoomTarget = Math.min(2.6, Math.max(0.55, zoomTarget * step));
    }, { passive: false });

    /* 按住鼠标中键拖动旋转 */
    overlay.addEventListener('mousedown', function (e) {
      if (e.button !== 1) return;
      e.preventDefault();
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      overlay.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.007;
      rotX = Math.max(-1.3, Math.min(1.3, rotX + dy * 0.006));
    });

    window.addEventListener('mouseup', function (e) {
      if (e.button !== 1) return;
      dragging = false;
      overlay.classList.remove('is-dragging');
    });

    overlay.addEventListener('auxclick', function (e) {
      if (e.button === 1) e.preventDefault();
    });

    var closeBtn = document.getElementById('worldClose');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeWorld();
      });
    }

    window.addEventListener('keydown', function (e) {
      if (open && (e.key === 'Escape' || e.key === 'Esc')) closeWorld();
    });

    window.addEventListener('resize', function () {
      if (open) {
        resize();
        buildStars();
      }
    });

    /* ---- 顶端继续上滑触发 ---- */
    var acc = 0;
    var accTimer = 0;

    function resetAcc() {
      acc = 0;
    }

    window.addEventListener('wheel', function (e) {
      if (open) return;
      if (document.documentElement.classList.contains('bd-open')) {
        acc = 0;
        return;
      }
      if (window.scrollY > 2 || e.deltaY >= 0) {
        acc = 0;
        return;
      }
      acc += Math.min(120, -e.deltaY);
      window.clearTimeout(accTimer);
      accTimer = window.setTimeout(resetAcc, 520);
      if (acc >= OPEN_THRESHOLD) {
        resetAcc();
        openWorld();
      }
    }, { passive: true });

    var touchStartY = null;

    window.addEventListener('touchstart', function (e) {
      if (open || window.scrollY > 2) {
        touchStartY = null;
        return;
      }
      touchStartY = e.touches[0] ? e.touches[0].clientY : null;
    }, { passive: true });

    window.addEventListener('touchmove', function (e) {
      if (open || touchStartY === null) return;
      var dy = (e.touches[0] ? e.touches[0].clientY : touchStartY) - touchStartY;
      if (dy > TOUCH_THRESHOLD) {
        touchStartY = null;
        openWorld();
      }
    }, { passive: true });

    window.addEventListener('touchend', function () {
      touchStartY = null;
    }, { passive: true });
  })();
