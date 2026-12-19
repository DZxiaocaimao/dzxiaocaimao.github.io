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

  /* ---------- 导航状态 ---------- */
  var header = document.getElementById('siteHeader');
  var toTopEl = document.getElementById('toTop');
  var ticking = false;

  function onScroll() {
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
    /**
     * 同一批进入视口的元素依次出现（错峰 90ms），
     * 已经手写了 --d 的元素保持自己的节奏。
     */
    function revealBatch(list) {
      var step = 0;
      list.forEach(function (el) {
        if (el.classList.contains('in')) return;
        if (!el.style.getPropertyValue('--d')) {
          el.style.setProperty('--d', (step * 0.09).toFixed(2) + 's');
          step += 1;
        }
        el.classList.add('in');
      });
    }

    var pending = [];

    var revealObserver = new IntersectionObserver(function (entries) {
      var batch = [];
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        batch.push(entry.target);
        revealObserver.unobserve(entry.target);
      });
      if (batch.length) revealBatch(batch);
    }, { threshold: 0.14, rootMargin: '0px 0px -10% 0px' });

    /* 首屏元素不进 observer：它们等首帧绘制完再依次出现，入场动画才看得见 */
    var initial = [];
    var below = [];

    revealItems.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var inView = r.top < window.innerHeight * 0.95 && r.bottom > 0;
      (inView ? initial : below).push(el);
    });

    below.forEach(function (el) { revealObserver.observe(el); });

    /* 首屏：如果生日门还挡着，就等它被划走那一刻再开始 */
    function startInitialReveal() {
      window.requestAnimationFrame(function () {
        window.setTimeout(function () { revealBatch(initial); }, 160);
      });
    }

    if (document.documentElement.classList.contains('bd-open')) {
      var gateWatcher = new MutationObserver(function () {
        if (document.documentElement.classList.contains('bd-open')) return;
        gateWatcher.disconnect();
        startInitialReveal();
      });
      gateWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } else {
      startInitialReveal();
    }

    /* 首次向上滑动（手指上划 / 滚轮向下）时，把已经露出但还没出现的补上 */
    var firstSwipeDone = false;
    function onFirstSwipe() {
      if (firstSwipeDone) return;
      firstSwipeDone = true;
      var vis = revealItems.filter(function (el) {
        if (el.classList.contains('in')) return false;
        var r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      });
      revealBatch(vis);
    }
    window.addEventListener('scroll', onFirstSwipe, { passive: true });
    window.addEventListener('touchmove', onFirstSwipe, { passive: true });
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

  /* ---------- 标签说明弹窗（从被点的小标签位置放大出来，关闭时缩回原处） ---------- */
  var dialog = document.getElementById('tagDialog');
  var dlgContent = document.getElementById('dlgContent');
  var dlgCard = dialog ? dialog.querySelector('.dialog-card') : null;
  var dlgBackdrop = dialog ? dialog.querySelector('.dialog-backdrop') : null;
  var lastTagTrigger = null;
  var dialogTimer = null;
  var DIALOG_DUR = 300;
  var DIALOG_EASE_OUT = 'cubic-bezier(.16, .84, .28, 1)';   // 打开：先快后慢（0.3s）
  var DIALOG_EASE_IN = 'cubic-bezier(.5, 0, .75, .2)';      // 关闭：先慢后快（0.3s）

  function resetDialogStyles() {
    if (!dlgCard) return;
    dlgCard.style.transition = '';
    dlgCard.style.transform = '';
    dlgCard.style.transformOrigin = '';
    dlgCard.style.opacity = '';
    dlgCard.style.willChange = '';
    if (dlgBackdrop) {
      dlgBackdrop.style.transition = '';
      dlgBackdrop.style.opacity = '';
    }
  }

  /* 算出让弹窗"从触发按钮那儿长出来"的初始变换（与求学卡片、生活照的 FLIP 同一套算法） */
  function tagFlipFrom(triggerRect, cardRect) {
    var scale = Math.max(0.05, Math.min(1, triggerRect.width / Math.max(1, cardRect.width)));
    var dx = (triggerRect.left + triggerRect.width / 2) - (cardRect.left + cardRect.width / 2);
    var dy = (triggerRect.top + triggerRect.height / 2) - (cardRect.top + cardRect.height / 2);
    return {
      transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')',
      scale: scale
    };
  }

  function openTagDialog(id, trigger) {
    if (!dialog || !dlgContent) return;
    var tpl = document.getElementById('tag-' + id);
    if (!tpl) return;

    window.clearTimeout(dialogTimer);
    dlgContent.innerHTML = '';
    dlgContent.appendChild(tpl.content.cloneNode(true));
    var title = dlgContent.querySelector('h3');
    if (title) title.id = 'dlgTitle';

    lastTagTrigger = trigger || null;
    resetDialogStyles();
    dialog.hidden = false;
    document.body.classList.add('dialog-open');

    var triggerRect = trigger ? trigger.getBoundingClientRect() : null;

    if (!reduceMotion && triggerRect && dlgCard && triggerRect.width > 0) {
      // 终态先以「无过渡」挂上，量出卡片最终位置和大小
      dialog.classList.add('is-open');
      dlgCard.style.transition = 'none';
      dlgCard.style.transform = 'none';
      dlgCard.style.opacity = '1';
      if (dlgBackdrop) { dlgBackdrop.style.transition = 'none'; dlgBackdrop.style.opacity = '0'; }
      var cardRect = dlgCard.getBoundingClientRect();
      var f = tagFlipFrom(triggerRect, cardRect);

      // 瞬移到按钮的位置和大小
      dlgCard.style.transformOrigin = 'center center';
      dlgCard.style.willChange = 'transform';
      dlgCard.style.transform = f.transform;
      dlgCard.style.opacity = '0';
      void dlgCard.offsetWidth;      // 强制回流，让起始态生效

      // 下一帧开始过渡：0.3s 先快后慢
      requestAnimationFrame(function () {
        dlgCard.style.transition =
          'transform ' + DIALOG_DUR + 'ms ' + DIALOG_EASE_OUT + ', opacity ' + DIALOG_DUR + 'ms ease';
        dlgCard.style.transform = 'none';
        dlgCard.style.opacity = '1';
        if (dlgBackdrop) {
          dlgBackdrop.style.transition = 'opacity ' + DIALOG_DUR + 'ms ease';
          dlgBackdrop.style.opacity = '1';
        }
        window.setTimeout(function () { dlgCard.style.willChange = ''; }, DIALOG_DUR + 60);
      });
    } else {
      requestAnimationFrame(function () { dialog.classList.add('is-open'); });
    }

    var closeBtn = dialog.querySelector('.dialog-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeTagDialog() {
    if (!dialog || dialog.hidden) return;
    window.clearTimeout(dialogTimer);

    var trigger = lastTagTrigger;
    var triggerRect = trigger ? trigger.getBoundingClientRect() : null;

    if (reduceMotion || !dlgCard || !triggerRect || triggerRect.width === 0) {
      dialog.classList.remove('is-open');
      document.body.classList.remove('dialog-open');
      dialogTimer = window.setTimeout(function () {
        dialog.hidden = true;
        if (dlgContent) dlgContent.innerHTML = '';
        resetDialogStyles();
      }, 260);
      if (trigger) trigger.focus();
      lastTagTrigger = null;
      return;
    }

    // 反向：从弹窗当前位置缩回按钮此刻的位置（按钮还在绕着头像转，所以关闭时重新量）
    var cardRect = dlgCard.getBoundingClientRect();
    var f = tagFlipFrom(triggerRect, cardRect);

    dialog.classList.remove('is-open');
    document.body.classList.remove('dialog-open');

    dlgCard.style.transition = 'none';
    dlgCard.style.transform = 'none';
    dlgCard.style.opacity = '1';
    void dlgCard.offsetWidth;

    dlgCard.style.transformOrigin = 'center center';
    dlgCard.style.willChange = 'transform';
    dlgCard.style.transition =
      'transform ' + DIALOG_DUR + 'ms ' + DIALOG_EASE_IN + ', opacity ' + DIALOG_DUR + 'ms ease';
    dlgCard.style.transform = f.transform;
    dlgCard.style.opacity = '0';
    if (dlgBackdrop) {
      dlgBackdrop.style.transition = 'opacity ' + DIALOG_DUR + 'ms ease';
      dlgBackdrop.style.opacity = '0';
    }

    dialogTimer = window.setTimeout(function () {
      dialog.hidden = true;
      if (dlgContent) dlgContent.innerHTML = '';
      resetDialogStyles();
    }, DIALOG_DUR + 20);

    if (trigger) trigger.focus();
    lastTagTrigger = null;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-tag]'), function (btn) {
    btn.addEventListener('click', function () {
      openTagDialog(btn.getAttribute('data-tag'), btn);
    });
  });

  /* ---------- 头像旁的四个标签绕着照片转（CSS 动画，JS 只算半径） ---------- */
  (function initTagOrbit() {
    var cloud = document.querySelector('.tag-cloud');
    if (!cloud || reduceMotion) return;

    var card = cloud.parentElement.querySelector('.portrait-card');
    if (!card) return;

    var desktop = window.matchMedia('(min-width: 781px)');

    function setRadius() {
      // 手机上标签是照片下方的一行按钮，不参与环绕
      if (!desktop.matches) {
        cloud.style.cssText = '';
        return;
      }

      var w = card.offsetWidth;
      var h = card.offsetHeight;

      // 让标签云的框正好等于卡片，坐标系就与卡片中心一致
      cloud.style.left = card.offsetLeft + 'px';
      cloud.style.top = card.offsetTop + 'px';
      cloud.style.width = w + 'px';
      cloud.style.height = h + 'px';
      cloud.style.right = 'auto';
      cloud.style.bottom = 'auto';

      var kr = card.getBoundingClientRect();
      var innerW = window.innerWidth;
      var fit = Math.min(kr.left, innerW - kr.right) + w / 2 - 30;
      var r = Math.min(w / 2 + 30, h / 2 + 26, fit);

      r = Math.max(120, r);
      cloud.style.setProperty('--r', r.toFixed(1) + 'px');
    }

    setRadius();
    window.addEventListener('resize', setRadius, { passive: true });
    if (desktop.addEventListener) desktop.addEventListener('change', setRadius);
    window.addEventListener('load', setRadius);
    window.setTimeout(setRadius, 400);
    window.setTimeout(setRadius, 1200);
  })();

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

  /* ---------- 彩蛋：长按左上角 logo → 旋转放大到屏幕中央 → 2 秒后进入世界 ---------- */
  (function initBrandRitual() {
    var mark = document.getElementById('brandMark');
    var ritual = document.getElementById('brandRitual');
    var holder = document.getElementById('brandRitualMark');
    if (!mark || !ritual || !holder) return;

    var source = mark.querySelector('svg');
    if (!source) return;

    var clone = source.cloneNode(true);
    // 复制出来的 svg 里有重复的 id（渐变），换成一组独立的
    clone.setAttribute('aria-hidden', 'true');
    var spinLayer = holder.querySelector('.brand-ritual__spin') || holder;
    spinLayer.appendChild(clone);

    var CHARGE_MS = 1900;   // 加速旋转 + 放大
    var HOLD_MS = 2000;     // 到中间后再转 2 秒
    var LONG_PRESS_MS = 460;

    var pressTimer = 0;
    var holdTimer = 0;
    var running = false;
    var justFinished = 0;

    function reset() {
      window.clearTimeout(holdTimer);
      ritual.classList.remove('is-on', 'is-charge', 'is-hold', 'is-out');
      document.body.classList.remove('ritual-on');
      running = false;
    }

    function finish() {
      document.dispatchEvent(new CustomEvent('lpc:open-world'));
      justFinished = Date.now();
      ritual.classList.add('is-out');
      window.setTimeout(reset, 520);
    }

    function start() {
      if (running) return;
      // 已经在「世界」里就不重复触发
      if (document.documentElement.classList.contains('world-open')) return;
      running = true;
      document.body.classList.add('ritual-on');
      ritual.classList.add('is-on');

      // 下一帧再加动画类，过渡才会真正开始
      window.requestAnimationFrame(function () {
        ritual.classList.add('is-charge');
      });

      holdTimer = window.setTimeout(function () {
        // 保留 is-charge：缩放动画停在终态，旋转交给 is-hold 接管
        ritual.classList.add('is-hold');
        holdTimer = window.setTimeout(finish, HOLD_MS);
      }, CHARGE_MS);
    }

    function cancelPress() {
      window.clearTimeout(pressTimer);
      pressTimer = 0;
    }

    mark.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      cancelPress();
      pressTimer = window.setTimeout(start, LONG_PRESS_MS);
    });

    ['pointerup', 'pointerleave', 'pointercancel', 'dragstart'].forEach(function (ev) {
      mark.addEventListener(ev, cancelPress);
    });

    mark.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // 长按结束后浏览器还会补一个 click，别让它触发「连点三次」的彩蛋
    mark.addEventListener('click', function (e) {
      if (Date.now() - justFinished < 1200 || running) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && running) reset();
    });
  })();

  /* ---------- 回到顶部 ---------- */
  var toTop = toTopEl;

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 镜头下的我：回忆加载 + 气泡照片 ---------- */
  (function initLifeBubbles() {
    var stage = document.getElementById('lifeStage');
    if (!stage) return;

    var loading = document.getElementById('lifeLoading');
    var bar = document.getElementById('lifeBar');
    var cubesWrap = document.getElementById('lifeCubes');
    var field = document.getElementById('lifeBubbles');
    if (!field) return;

    var bubbles = Array.prototype.slice.call(field.querySelectorAll('.bubble'));
    if (!bubbles.length) return;

    /* 每次打开都打乱顺序和大小：气泡不固定，像随手撒开的一堆 */
    (function randomizeLayout() {
      var order = bubbles.slice();
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }

      var small = window.innerWidth < 640;
      var min = small ? 84 : 104;
      var max = small ? 124 : 214;

      order.forEach(function (b, i) {
        field.appendChild(b);

        var capNum = b.querySelector('figcaption span');
        if (capNum) capNum.textContent = (i < 9 ? '0' : '') + (i + 1);

        // 每张的直径随机，大小分布更自然一点（偏向中间）
        var t = (Math.random() + Math.random()) / 2;
        b.style.setProperty('--size', Math.round(min + t * (max - min)) + 'px');
      });

      bubbles = order;
    })();

    var modal = null;

    function grabModal() {
      modal = document.getElementById('lifeModal');
      return modal;
    }

    /* 彩色透明小方块：从下方不断浮起 */
    var CUBE_COLORS = [
      'rgba(184, 242, 107, .9)',
      'rgba(120, 200, 255, .85)',
      'rgba(255, 209, 102, .9)',
      'rgba(255, 143, 163, .85)',
      'rgba(177, 149, 255, .85)',
      'rgba(126, 224, 208, .85)'
    ];

    if (cubesWrap && !reduceMotion) {
      for (var i = 0; i < 28; i++) {
        var cube = document.createElement('i');
        var size = 7 + Math.random() * 11;
        cube.style.left = (3 + Math.random() * 94).toFixed(2) + '%';
        cube.style.width = size.toFixed(1) + 'px';
        cube.style.height = size.toFixed(1) + 'px';
        cube.style.background = CUBE_COLORS[i % CUBE_COLORS.length];
        cube.style.animationDuration = (1.7 + Math.random() * 1.2).toFixed(2) + 's';
        cube.style.animationDelay = (Math.random() * 1.6).toFixed(2) + 's';
        cubesWrap.appendChild(cube);
      }
    }

    var played = false;

    function pad(n) {
      return n < 10 ? '0' + n : '' + n;
    }

    // 等照片都解码完再露面，避免气泡里先出现空白圆
    function whenImagesReady(done) {
      var imgs = Array.prototype.slice.call(field.querySelectorAll('img'));
      var pending = 0;
      var finished = false;

      function finish() {
        if (finished) return;
        finished = true;
        done();
      }

      imgs.forEach(function (img) {
        if (img.complete && img.naturalWidth) return;
        pending++;
        var doneOne = function () {
          pending--;
          if (pending <= 0) finish();
        };
        img.addEventListener('load', doneOne);
        img.addEventListener('error', doneOne);
      });

      if (pending === 0) { finish(); return; }
      window.setTimeout(finish, 1400);
    }

    function showBubbles() {
      whenImagesReady(revealBubbles);
    }

    function revealBubbles() {
      stage.classList.add('is-ready');
      bubbles.forEach(function (b, i) {
        b.style.setProperty('--d', (0.1 + i * 0.07).toFixed(2) + 's');
        b.style.setProperty('--dur', (5.5 + Math.random() * 3).toFixed(2) + 's');
        b.style.setProperty('--fd', (-Math.random() * 4).toFixed(2) + 's');
        b.style.setProperty('--mt', Math.round(-16 + Math.random() * 50) + 'px');
      });
      window.setTimeout(function () {
        if (loading) loading.setAttribute('hidden', '');
      }, 720);
      window.setTimeout(setupCollapse, 900);
    }

    /* ---------- 默认只露两行，点按钮展开全部 ---------- */
    var moreWrap = document.getElementById('lifeMore');
    var moreBtn = document.getElementById('lifeMoreBtn');
    var expanded = false;
    var collapseTimer = 0;
    var collapseTries = 0;

    /* 把气泡分成"行"：先把随机的上边距清零量一次，
       flex 的行是垂直居中的，所以同一行气泡的中心点完全一致 */
    function measureRows() {
      var prev = bubbles.map(function (b) { return b.style.marginTop; });
      var base = field.offsetTop;

      bubbles.forEach(function (b) { b.style.marginTop = '0px'; });
      var centers = bubbles.map(function (b) {
        return b.offsetTop - base + b.offsetHeight / 2;
      });
      bubbles.forEach(function (b, i) { b.style.marginTop = prev[i]; });

      var rows = [];
      centers.forEach(function (c, i) {
        for (var k = 0; k < rows.length; k++) {
          if (Math.abs(rows[k].c - c) < 14) { rows[k].idx.push(i); return; }
        }
        rows.push({ c: c, idx: [i] });
      });
      rows.sort(function (a, b) { return a.c - b.c; });
      return rows;
    }

    function rowTops() {
      return measureRows().map(function (r) { return Math.round(r.c); });
    }

    function setupCollapse() {
      if (expanded || !moreWrap || !moreBtn) return;
      window.clearTimeout(collapseTimer);

      // 先量出满高，再算两行的高度
      field.classList.remove('is-collapsed', 'is-animating');
      field.style.maxHeight = '';

      var rows = measureRows();
      var tops = rows;
      if (rows.length <= 2) {
        // 懒加载的图片还没撑开高度时行数不够，等一会儿再算（最多 8 次）
        if (collapseTries < 8) {
          collapseTries += 1;
          window.setTimeout(setupCollapse, 450);
        } else {
          moreWrap.classList.remove('is-visible');
        }
        return;
      }
      collapseTries = 0;

      // 两行的下边界 = 第 1、2 行里最低的那个气泡底边
      var base = field.offsetTop;
      var limit = 0;
      rows.slice(0, 2).forEach(function (r) {
        r.idx.forEach(function (i) {
          var b = bubbles[i];
          var bottom = b.offsetTop - base + b.offsetHeight;
          if (bottom > limit) limit = bottom;
        });
      });
      // 多留 34px，让第二行底部只被渐隐吃掉一点点
      field.style.maxHeight = (limit + 34) + 'px';
      field.classList.add('is-collapsed');

      var count = moreBtn.querySelector('.life-more-count');
      if (count) count.textContent = '还有 ' + (bubbles.length - 12) + ' 张';
      moreBtn.setAttribute('aria-expanded', 'false');
      moreWrap.classList.add('is-visible');
    }

    function expand() {
      if (expanded) return;
      expanded = true;

      var from = field.getBoundingClientRect().height;
      field.classList.add('is-animating');
      field.classList.remove('is-collapsed');

      field.style.maxHeight = 'none';
      var to = field.getBoundingClientRect().height;
      field.style.maxHeight = from + 'px';
      void field.offsetHeight;
      field.style.maxHeight = to + 'px';

      moreBtn.setAttribute('aria-expanded', 'true');

      window.clearTimeout(collapseTimer);
      collapseTimer = window.setTimeout(function () {
        field.style.maxHeight = 'none';
        field.classList.remove('is-animating');
        if (moreWrap) moreWrap.classList.remove('is-visible');
      }, 700);
    }

    if (moreBtn) {
      moreBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        expand();
      });
    }

    window.__lifeDebug = {
      setup: setupCollapse,
      rows: rowTops,
      state: function () {
        return {
          expanded: expanded,
          collapsed: field.classList.contains('is-collapsed'),
          maxHeight: field.style.maxHeight,
          moreVisible: moreWrap ? moreWrap.classList.contains('is-visible') : null
        };
      }
    };

    if ('IntersectionObserver' in window) {
      var lifeObserver = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        lifeObserver.disconnect();
        window.setTimeout(function () { collapseTries = 0; setupCollapse(); }, 500);
      }, { rootMargin: '240px' });
      lifeObserver.observe(stage);
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      if (expanded) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setupCollapse, 260);
    }, { passive: true });

    function play() {
      if (played) return;
      played = true;

      if (reduceMotion || !bar) {
        showBubbles();
        return;
      }

      var pct = 0;
      var timer = window.setInterval(function () {
        pct += 3 + Math.random() * 8;
        if (pct >= 100) {
          pct = 100;
          bar.style.width = '100%';
          window.clearInterval(timer);
          window.setTimeout(showBubbles, 430);
        } else {
          bar.style.width = pct.toFixed(1) + '%';
        }
      }, 95);
    }

    /* 页面空闲时先把缩略图缓存下来，滚到这儿就不用等 */
    function prefetchThumbs() {
      bubbles.forEach(function (b) {
        var img = b.querySelector('img');
        var src = img && img.getAttribute('src');
        if (!src) return;
        var pre = new Image();
        pre.decoding = 'async';
        pre.src = src;
      });
    }

    if (window.requestIdleCallback) {
      window.requestIdleCallback(prefetchThumbs, { timeout: 2600 });
    } else {
      window.setTimeout(prefetchThumbs, 1500);
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            io.disconnect();
            play();
            return;
          }
        }
      }, { threshold: 0.22 });
      io.observe(stage);
    } else {
      play();
    }

    /* ---------- 点击气泡看大图 ---------- */
    var lastFocus = null;

    var currentBubble = null;
    var busy = false;

    function rectOf(el) {
      var r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }

    function makeFlyer(src, rect, radius) {
      var el = document.createElement('div');
      el.className = 'life-flyer';
      el.style.backgroundImage = 'url("' + src + '")';
      el.style.left = rect.left + 'px';
      el.style.top = rect.top + 'px';
      el.style.width = rect.width + 'px';
      el.style.height = rect.height + 'px';
      el.style.borderRadius = radius + 'px';
      document.body.appendChild(el);
      return el;
    }

    function flyTo(el, from, to, duration, easing) {
      var a = el.animate([
        {
          left: from.left + 'px',
          top: from.top + 'px',
          width: from.width + 'px',
          height: from.height + 'px',
          borderRadius: from.radius + 'px',
          opacity: from.opacity
        },
        {
          left: to.left + 'px',
          top: to.top + 'px',
          width: to.width + 'px',
          height: to.height + 'px',
          borderRadius: to.radius + 'px',
          opacity: to.opacity
        }
      ], { duration: duration, easing: easing, fill: 'forwards' });
      return a.finished.then(function () { a.cancel(); });
    }

    /* 气泡被戳破 */
    function burstAt(rect) {
      if (reduceMotion) return;

      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;

      var ring = document.createElement('div');
      ring.className = 'life-burst';
      ring.style.left = cx + 'px';
      ring.style.top = cy + 'px';
      ring.style.width = rect.width + 'px';
      ring.style.height = rect.height + 'px';
      ring.style.marginLeft = (-rect.width / 2) + 'px';
      ring.style.marginTop = (-rect.height / 2) + 'px';
      document.body.appendChild(ring);
      window.setTimeout(function () { ring.remove(); }, 640);

      for (var k = 0; k < 10; k++) {
        var spark = document.createElement('i');
        spark.className = 'life-spark';
        var ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
        var dist = rect.width * (0.45 + Math.random() * 0.5);
        spark.style.left = cx + 'px';
        spark.style.top = cy + 'px';
        spark.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
        spark.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
        document.body.appendChild(spark);
        window.setTimeout((function (node) {
          return function () { node.remove(); };
        })(spark), 700);
      }
    }

    function fillModal(bubble) {
      var index = bubbles.indexOf(bubble);
      if (index < 0) index = 0;
      var modalImg = document.getElementById('lifeModalImg');
      var modalTitle = document.getElementById('lifeModalTitle');
      var modalIdx = document.getElementById('lifeModalIdx');
      var modalNote = document.getElementById('lifeModalNote');

      var img = bubble.querySelector('img');
      var cap = bubble.querySelector('figcaption');
      var title = cap ? cap.textContent.replace(/^\s*\d+\s*/, '').trim() : '';
      var alt = img ? (img.getAttribute('alt') || '') : '';

      if (modalImg) {
        // 气泡里是缩略图，弹窗用原图
        var full = img ? (img.getAttribute('data-full') || img.getAttribute('src')) : '';
        modalImg.src = full;
        modalImg.alt = alt;
      }
      if (modalTitle) modalTitle.textContent = title;
      if (modalIdx) modalIdx.textContent = pad(index + 1) + ' / ' + pad(bubbles.length);
      if (modalNote) modalNote.textContent = alt.replace(/刘鹏程/g, '').replace(/^[\s，,、]+/, '');

      return modalImg;
    }

    function openModal(bubble) {
      if (busy) return;
      if (!bubble) return;
      if (!modal && !grabModal()) return;

      busy = true;
      currentBubble = bubble;
      lastFocus = document.activeElement;

      var r0 = rectOf(bubble);
      burstAt(r0);
      bubble.classList.add('is-popping');

      var modalImg = fillModal(bubble);
      modal.hidden = false;
      modal.classList.remove('is-on', 'is-meta');
      modal.classList.add('is-loading');
      document.documentElement.classList.add('life-modal-open');
      window.requestAnimationFrame(function () { modal.classList.add('is-on'); });

      var src = modalImg ? modalImg.getAttribute('src') : '';
      var canFly = !reduceMotion && typeof document.body.animate === 'function';
      var flyer = canFly ? makeFlyer(src, r0, r0.width / 2) : null;

      var finishOpen = function () {
        var target = modalImg ? rectOf(modalImg) : null;

        if (!target || !canFly) {
          if (flyer) flyer.remove();
          modal.classList.remove('is-loading');
          modal.classList.add('is-meta');
          bubble.classList.remove('is-popping');
          busy = false;
          flushPendingClose();
          return;
        }

        flyTo(flyer,
          { left: r0.left, top: r0.top, width: r0.width, height: r0.height, radius: r0.width / 2, opacity: 0.65 },
          { left: target.left, top: target.top, width: target.width, height: target.height, radius: 18, opacity: 1 },
          620, 'cubic-bezier(.22, .8, .28, 1)'
        ).then(function () {
          flyer.remove();
          modal.classList.remove('is-loading');
          window.requestAnimationFrame(function () {
            modal.classList.add('is-meta');
            // 气泡保持隐藏，等关闭时由飞回来的那个接上
            busy = false;
            flushPendingClose();
          });
        });
      };

      if (modalImg && (!modalImg.complete || !modalImg.naturalWidth)) {
        var done = false;
        var once = function () {
          if (done) return;
          done = true;
          finishOpen();
        };
        modalImg.addEventListener('load', once, { once: true });
        modalImg.addEventListener('error', once, { once: true });
        window.setTimeout(once, 1200);
      } else {
        window.requestAnimationFrame(finishOpen);
      }

      var modalClose = document.getElementById('lifeModalClose');
      if (modalClose) modalClose.focus({ preventScroll: true });
    }

    var pendingClose = false;

    function flushPendingClose() {
      if (!pendingClose) return;
      pendingClose = false;
      window.setTimeout(closeModal, 60);
    }

    function closeModal() {
      if (!modal && !grabModal()) return;
      if (modal.hidden) return;
      if (busy) {
        pendingClose = true;
        return;
      }

      var bubble = currentBubble;
      var modalImg = document.getElementById('lifeModalImg');
      var vh = window.innerHeight;

      modal.classList.remove('is-meta');
      modal.classList.remove('is-on');
      document.documentElement.classList.remove('life-modal-open');

      var finish = function () {
        modal.hidden = true;
        modal.classList.remove('is-loading');
        if (modalImg) modalImg.removeAttribute('src');
        if (bubble) {
          bubble.classList.remove('is-popping');
          bubble.classList.add('is-landed');
          window.setTimeout(function () { bubble.classList.remove('is-landed'); }, 520);
        }
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
        busy = false;
      };

      if (!bubble || !modalImg || reduceMotion || typeof document.body.animate !== 'function') {
        window.setTimeout(finish, 260);
        return;
      }

      busy = true;
      var target = rectOf(modalImg);
      var dest = rectOf(bubble);
      var src = modalImg.getAttribute('src');

      // 从哪里来回哪里去：从大图位置一路缩回它原来那个气泡的位置
      var flyer = makeFlyer(src, target, 18);

      flyTo(flyer,
        { left: target.left, top: target.top, width: target.width, height: target.height, radius: 18, opacity: 1 },
        {
          left: dest.left,
          top: dest.top,
          width: dest.width,
          height: dest.height,
          radius: dest.width / 2,
          opacity: 1
        },
        560, 'cubic-bezier(.32, .9, .3, 1)'
      ).then(function () {
        flyer.remove();
        finish();
      });
    }

    bubbles.forEach(function (b) {
      b.addEventListener('click', function () { openModal(b); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(b);
        }
      });
    });

    if (grabModal()) {
      var bindClose = document.getElementById('lifeModalClose');
      modal.addEventListener('click', function (e) {
        if (e.target && e.target.hasAttribute('data-close')) closeModal();
      });
      if (bindClose) bindClose.addEventListener('click', closeModal);
      window.addEventListener('keydown', function (e) {
        if (modal && !modal.hidden && (e.key === 'Escape' || e.key === 'Esc')) closeModal();
      });
    }
  })();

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
    var eggTitle = document.getElementById('eggTitle');
    var eggChoose = document.getElementById('eggChoose');
    var videoWrap = document.getElementById('eggVideo');
    var videoEl = document.getElementById('eggVideoEl');
    var eggVideoSource = document.getElementById('eggVideoSource');
    var eggVideoTitle = document.getElementById('eggVideoTitle');
    var videoClose = document.getElementById('eggVideoClose');
    var canvas = document.getElementById('eggConfetti');
    var eggStage = 'code';        // 'code' 输入门牌号 → 'choose' 三个视频三选一
    var lastPickBtn = null;
    var lastVideoName = '';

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

    /* ---- 弹窗：打开 / 关闭都「从哪来回哪去」（0.3s，与站内照片 / 标签 / 悄悄话弹窗同一套缓动） ---- */
    var eggCard = egg ? egg.querySelector('.egg-card') : null;
    var eggFlipTimer = 0;
    var videoFlipTimer = 0;
    var EGG_FLIP_DURATION = 300;
    var EGG_EASE_OUT = 'cubic-bezier(.16, .84, .28, 1)';   // 打开：先快后慢
    var EGG_EASE_IN = 'cubic-bezier(.5, 0, .75, .2)';      // 收起：先慢后快

    function eggFlipTransform(from, to) {
      var scale = Math.max(0.05, Math.min(1, from.width / Math.max(1, to.width)));
      var dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      return 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
    }

    function resetEggFlip() {
      if (!eggCard) return;
      eggCard.style.transition = '';
      eggCard.style.transform = '';
      eggCard.style.transformOrigin = '';
      eggCard.style.opacity = '';
      eggCard.style.willChange = '';
    }

    function resetVideoFlip() {
      if (!videoEl) return;
      videoEl.style.transition = '';
      videoEl.style.transform = '';
      videoEl.style.transformOrigin = '';
      videoEl.style.willChange = '';
    }

    /* ---- 输入门牌号 ↔ 三选一：只切换卡片里的内容，卡片本身不动 ---- */
    function setEggStage(stage) {
      eggStage = stage === 'choose' ? 'choose' : 'code';
      var choose = eggStage === 'choose';
      if (eggChoose) eggChoose.hidden = !choose;
      if (eggForm) eggForm.hidden = choose;
      if (eggError) eggError.hidden = true;
      var hint = egg ? egg.querySelector('.egg-hint') : null;
      if (hint) hint.hidden = choose;
      // 小标题、说明文字已删掉；选择页只留标题 + 三个视频选项
      if (eggTitle) eggTitle.textContent = choose ? '想看哪一个？' : '你找到了一个彩蛋';
    }

    function openEgg() {
      if (!egg) return;
      if (eggFlipTimer) { window.clearTimeout(eggFlipTimer); eggFlipTimer = 0; }
      resetEggFlip();
      var originRect = btn.getBoundingClientRect();

      egg.hidden = false;
      document.body.classList.add('egg-open');
      setEggStage(eggStage);
      if (eggStage === 'choose') {
        var firstPick = egg.querySelector('.egg-video-pick');
        if (firstPick) window.setTimeout(function () { if (!egg.hidden) firstPick.focus(); }, 80);
      } else if (eggInput) {
        eggInput.value = '';
        window.setTimeout(function () { eggInput.focus(); }, 80);
      }
      startConfetti();

      if (reduceMotion || !eggCard || originRect.width <= 0) return;

      // 终态先以「无过渡」挂上，量出卡片最终位置和大小
      eggCard.style.transition = 'none';
      eggCard.style.transform = 'none';
      eggCard.style.opacity = '1';
      var target = eggCard.getBoundingClientRect();
      if (!target.width) return;

      // 瞬移到被点的点赞按钮的位置和大小
      eggCard.style.transformOrigin = 'center center';
      eggCard.style.willChange = 'transform';
      eggCard.style.transform = eggFlipTransform(originRect, target);
      eggCard.style.opacity = '0';
      void eggCard.offsetWidth;

      // 下一帧开始过渡：0.3s 先快后慢
      window.requestAnimationFrame(function () {
        eggCard.style.transition =
          'transform ' + EGG_FLIP_DURATION + 'ms ' + EGG_EASE_OUT + ', opacity ' + EGG_FLIP_DURATION + 'ms ease';
        eggCard.style.transform = 'none';
        eggCard.style.opacity = '1';
        window.setTimeout(function () { if (!egg.hidden) eggCard.style.willChange = ''; }, EGG_FLIP_DURATION + 60);
      });
    }

    function finishCloseEgg() {
      if (eggFlipTimer) { window.clearTimeout(eggFlipTimer); eggFlipTimer = 0; }
      if (!egg) return;
      egg.hidden = true;
      document.body.classList.remove('egg-open');
      stopConfetti();
      resetEggFlip();
    }

    /* immediate === true：立刻收起（答对门牌号后要马上接视频）；返回卡片收起的起始矩形给视频接力 */
    function closeEgg(immediate) {
      if (!egg || egg.hidden) return null;
      if (eggFlipTimer) { window.clearTimeout(eggFlipTimer); eggFlipTimer = 0; }

      var originRect = btn.getBoundingClientRect();
      var fromRect = eggCard ? eggCard.getBoundingClientRect() : null;

      if (immediate === true || reduceMotion || !eggCard || originRect.width <= 0 || !fromRect || fromRect.width <= 0) {
        finishCloseEgg();
        return fromRect;
      }

      // 反向：从卡片此刻的位置缩回点赞按钮此刻的位置（0.3s 先慢后快）
      eggCard.style.transition = 'none';
      eggCard.style.transform = 'none';
      eggCard.style.opacity = '1';
      void eggCard.offsetWidth;
      eggCard.style.transformOrigin = 'center center';
      eggCard.style.willChange = 'transform';
      eggCard.style.transition =
        'transform ' + EGG_FLIP_DURATION + 'ms ' + EGG_EASE_IN + ', opacity ' + EGG_FLIP_DURATION + 'ms ease';
      eggCard.style.transform = eggFlipTransform(originRect, fromRect);
      eggCard.style.opacity = '0';

      eggFlipTimer = window.setTimeout(finishCloseEgg, EGG_FLIP_DURATION + 20);
      return fromRect;
    }

    /* 播放选中的那个视频：fromRect = 被点的视频选项按钮此刻的位置（视频从这里放大出来） */
    function openVideo(fromRect, src, name) {
      if (!videoWrap) return;
      if (videoFlipTimer) { window.clearTimeout(videoFlipTimer); videoFlipTimer = 0; }
      resetVideoFlip();
      lastVideoName = name || lastVideoName || '623-001';

      // 换源：默认 623-001；选择页点了哪一个就播哪一个
      if (src && videoEl) {
        if (eggVideoSource && eggVideoSource.getAttribute('src') !== src) {
          eggVideoSource.setAttribute('src', src);
          videoEl.load();
        }
        if (eggVideoTitle) eggVideoTitle.textContent = lastVideoName;
        var note = document.getElementById('eggVideoNote');
        if (note) note.hidden = true;
      }

      videoWrap.hidden = false;
      document.body.classList.add('egg-open');

      // 遮罩淡入（0.3s）
      videoWrap.style.transition = 'none';
      videoWrap.style.opacity = '0';
      void videoWrap.offsetWidth;
      videoWrap.style.transition = 'opacity ' + EGG_FLIP_DURATION + 'ms ease';
      videoWrap.style.opacity = '1';

      // 视频从被点的选项按钮的位置放大出来（0.3s 先快后慢）
      if (!reduceMotion && videoEl && fromRect && fromRect.width > 0) {
        videoEl.style.transition = 'none';
        videoEl.style.transform = 'none';
        var target = videoEl.getBoundingClientRect();
        if (target.width > 0) {
          videoEl.style.transformOrigin = 'center center';
          videoEl.style.willChange = 'transform';
          videoEl.style.transform = eggFlipTransform(fromRect, target);
          void videoEl.offsetWidth;
          window.requestAnimationFrame(function () {
            videoEl.style.transition = 'transform ' + EGG_FLIP_DURATION + 'ms ' + EGG_EASE_OUT;
            videoEl.style.transform = 'none';
            window.setTimeout(function () { if (!videoWrap.hidden) videoEl.style.willChange = ''; }, EGG_FLIP_DURATION + 60);
          });
        }
      }

      var p = videoEl && videoEl.play();
      if (p && p.catch) p.catch(function () {});
      if (videoClose) videoClose.focus();
    }

    /* keepEgg=true：视频是「三选一」里点开的 → 收回到选择页，而不是回点赞按钮 */
    function finishCloseVideo(keepEgg) {
      if (videoFlipTimer) { window.clearTimeout(videoFlipTimer); videoFlipTimer = 0; }
      if (!videoWrap) return;
      if (videoEl) {
        videoEl.pause();
        videoEl.currentTime = 0;
      }
      videoWrap.hidden = true;
      videoWrap.style.transition = '';
      videoWrap.style.opacity = '';
      resetVideoFlip();
      if (keepEgg) {
        if (egg) egg.classList.remove('is-returning');
        startConfetti();
      } else {
        document.body.classList.remove('egg-open');
      }
    }

    /* 关闭视频：选择页点开的 → 反向缩回被点的那个选项按钮、露出选择页；否则缩回点赞按钮 */
    function closeVideo() {
      if (!videoWrap || videoWrap.hidden) return;
      if (videoFlipTimer) { window.clearTimeout(videoFlipTimer); videoFlipTimer = 0; }

      var backToChoose = eggStage === 'choose' && lastPickBtn && lastPickBtn.isConnected && egg;
      var originRect;

      if (backToChoose) {
        // 先把选择页显示出来，但暂时压在视频遮罩下面（.is-returning → z-index 405 < 视频的 410）
        egg.classList.add('is-returning');
        egg.hidden = false;
        setEggStage('choose');
        originRect = lastPickBtn.getBoundingClientRect();
      } else {
        originRect = btn.getBoundingClientRect();
      }

      var fromRect = videoEl ? videoEl.getBoundingClientRect() : null;

      if (reduceMotion || !videoEl || originRect.width <= 0 || !fromRect || fromRect.width <= 0) {
        finishCloseVideo(backToChoose);
        return;
      }

      videoEl.style.transition = 'none';
      videoEl.style.transform = 'none';
      void videoEl.offsetWidth;
      videoEl.style.transformOrigin = 'center center';
      videoEl.style.willChange = 'transform';
      videoEl.style.transition = 'transform ' + EGG_FLIP_DURATION + 'ms ' + EGG_EASE_IN;
      videoEl.style.transform = eggFlipTransform(originRect, fromRect);

      // 遮罩同步淡出，露出底下的选择页（0.3s）
      videoWrap.style.transition = 'none';
      videoWrap.style.opacity = '1';
      void videoWrap.offsetWidth;
      videoWrap.style.transition = 'opacity ' + EGG_FLIP_DURATION + 'ms ease';
      videoWrap.style.opacity = '0';

      videoFlipTimer = window.setTimeout(function () { finishCloseVideo(backToChoose); }, EGG_FLIP_DURATION + 20);
    }

    /* 选择页里的三个视频按钮：点到哪个就从哪个的位置放大播放 */
    Array.prototype.forEach.call(document.querySelectorAll('.egg-video-pick'), function (pickBtn) {
      pickBtn.addEventListener('click', function () {
        var rect = pickBtn.getBoundingClientRect();
        var src = pickBtn.getAttribute('data-src');
        var name = pickBtn.getAttribute('data-video');
        lastPickBtn = pickBtn;
        closeEgg(true);        // 选择页立刻让位（不播缩回动画）
        openVideo(rect, src, name);
      });
    });

    if (eggClose) eggClose.addEventListener('click', function () { closeEgg(); });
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
          setEggStage('choose');     // 门牌号对了 → 卡片里换成「三个视频三选一」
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

  /* ---------- 求学轨迹：点卡片看校园照片（从原位放大到屏幕中间） ---------- */
  (function initSchoolPhotos() {
    var modal = document.getElementById('schoolModal');
    if (!modal) return;

    var card = modal.querySelector('.school-modal-card');
    var backdrop = modal.querySelector('.school-modal-backdrop');
    var media = document.getElementById('schoolMedia');
    var kicker = document.getElementById('schoolKicker');
    var title = document.getElementById('schoolTitle');
    var lastTrigger = null;

    var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var EASE_OUT = 'cubic-bezier(.16, .84, .28, 1)';    // 先快后慢，0.3s
    var EASE_IN = 'cubic-bezier(.5, 0, .75, .2)';       // 收起时反过来
    var DURATION = 300;

    var DATA = {
      primary: { kicker: '小学 · 2013 — 2019', title: '吉庆镇中心小学', tpl: 'photos-primary' },
      junior: { kicker: '初中 · 2019 — 2022', title: '新化县安正学校', tpl: 'photos-junior' },
      senior: { kicker: '高中 · 2022 — 2025', title: '新化县第一中学', tpl: 'photos-senior' },
      university: { kicker: '大学 · 2025 — 至今', title: '湖南农业大学', tpl: 'photos-university' }
    };

    function resetCard() {
      if (!card) return;
      card.style.transition = '';
      card.style.transform = '';
      card.style.transformOrigin = '';
      card.style.opacity = '';
      card.style.willChange = '';
      if (backdrop) {
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }
    }

    /* 从小卡片的位置和大小，算出让弹窗"从那儿长出来"的初始变换 */
    function flipFrom(triggerRect, targetRect) {
      var scale = Math.max(0.08, Math.min(1, triggerRect.width / Math.max(1, targetRect.width)));
      var dx = (triggerRect.left + triggerRect.width / 2) - (targetRect.left + targetRect.width / 2);
      var dy = (triggerRect.top + triggerRect.height / 2) - (targetRect.top + targetRect.height / 2);
      return { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')', scale: scale };
    }

    function open(key, trigger) {
      var data = DATA[key];
      if (!data) return;
      var tpl = document.getElementById(data.tpl);
      if (!tpl) return;

      resetCard();
      media.innerHTML = '';
      media.appendChild(tpl.content.cloneNode(true));
      media.setAttribute('data-count', String(media.children.length));
      if (kicker) kicker.textContent = data.kicker;
      if (title) title.textContent = data.title;

      lastTrigger = trigger || null;
      modal.hidden = false;
      document.body.classList.add('school-open');

      if (!reduceMotion && trigger && card) {
        var from = trigger.getBoundingClientRect();
        var to = card.getBoundingClientRect();

        if (from.width > 0 && to.width > 0) {
          var f = flipFrom(from, to);

          // 先瞬移到小卡片的位置（还不能有过渡）
          card.style.willChange = 'transform';
          card.style.transition = 'none';
          card.style.transformOrigin = 'center center';
          card.style.transform = f.transform;
          if (backdrop) { backdrop.style.transition = 'none'; backdrop.style.opacity = '0'; }
          void card.offsetWidth;      // 强制回流，让上面的起始状态生效

          // 下一帧再开始过渡：0.3s，先快后慢
          window.requestAnimationFrame(function () {
            card.style.transition = 'transform ' + DURATION + 'ms ' + EASE_OUT;
            card.style.transform = 'none';
            if (backdrop) {
              backdrop.style.transition = 'opacity ' + DURATION + 'ms ease';
              backdrop.style.opacity = '';
            }
            window.setTimeout(function () {
              card.style.willChange = '';
            }, DURATION + 40);
          });
        }
      }

      var closeBtn = modal.querySelector('.school-close');
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      if (modal.hidden) return;

      var trigger = lastTrigger;

      function finish() {
        modal.hidden = true;
        document.body.classList.remove('school-open');
        resetCard();
        if (trigger) trigger.focus();
        lastTrigger = null;
      }

      if (!reduceMotion && trigger && card && trigger.isConnected) {
        var to = trigger.getBoundingClientRect();
        var from = card.getBoundingClientRect();

        if (to.width > 0 && from.width > 0) {
          var f = flipFrom(to, from);
          card.style.willChange = 'transform';
          card.style.transition = 'transform ' + (DURATION - 40) + 'ms ' + EASE_IN + ', opacity ' + (DURATION - 40) + 'ms ease';
          card.style.transform = f.transform;
          card.style.opacity = '0';
          if (backdrop) {
            backdrop.style.transition = 'opacity ' + (DURATION - 40) + 'ms ease';
            backdrop.style.opacity = '0';
          }

          var settled = false;
          var done = function () {
            if (settled) return;
            settled = true;
            card.removeEventListener('transitionend', onEnd);
            finish();
          };
          var onEnd = function (e) {
            if (e.target === card && e.propertyName === 'transform') done();
          };
          card.addEventListener('transitionend', onEnd);
          window.setTimeout(done, DURATION + 60);   // 兜底
          return;
        }
      }

      finish();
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
      root.classList.remove('is-dragging');
      cover.style.transition = '';
      cover.style.transform = '';
      cover.setAttribute('aria-hidden', 'true');
      cover.tabIndex = -1;
    }

    cover.addEventListener('pointerdown', function (e) {
      if (root.classList.contains('is-open') || e.button > 0) return;
      dragging = true;
      root.classList.add('is-dragging');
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
      if (dx > stageWidth() * 0.3) {
        open();
      } else {
        root.classList.remove('is-dragging');
        reset();
      }
    }

    cover.addEventListener('pointerup', release);
    cover.addEventListener('lostpointercapture', release);
    cover.addEventListener('pointercancel', function () {
      dragging = false;
      root.classList.remove('is-dragging');
      reset();
    });

    cover.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        open();
      }
    });
  });

  /* ---------- 主题色切换 ---------- */
  (function initTheme() {
    var KEY = 'lpc_theme';
    var dots = Array.prototype.slice.call(document.querySelectorAll('.theme-dot'));
    if (!dots.length) return;

    var META = {
      blue: '#F4F8FD',
      yellow: '#FDFBF2',
      green: '#F7F9F5',
      purple: '#F7F3FB',
      pink: '#FDF6F4'
    };
    var VALID = { blue: 1, yellow: 1, green: 1, purple: 1, pink: 1 };

    var fadeTimer = 0;

    function apply(theme, animate) {
      if (!VALID[theme]) theme = 'blue';

      if (animate) {
        document.documentElement.classList.add('theme-fade');
        window.clearTimeout(fadeTimer);
        fadeTimer = window.setTimeout(function () {
          document.documentElement.classList.remove('theme-fade');
        }, 620);
      }

      if (theme === 'blue') document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', theme);

      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', META[theme]);

      dots.forEach(function (d) {
        d.setAttribute('aria-pressed', d.getAttribute('data-theme') === theme ? 'true' : 'false');
      });

      try { window.localStorage.setItem(KEY, theme); } catch (e) {}
    }

    dots.forEach(function (d) {
      d.addEventListener('click', function () { apply(d.getAttribute('data-theme'), true); });
    });

    var saved = 'blue';
    try { saved = window.localStorage.getItem(KEY) || 'blue'; } catch (e) {}
    apply(saved);
  })();

  /* ---------- 背景音乐 ---------- */
  (function initBgm() {
    var audio = document.getElementById('bgm');
    var player = document.getElementById('bgmPlayer');
    if (!audio || !player) return;

    var toggle = document.getElementById('bgmToggle');
    var volume = document.getElementById('bgmVolume');
    var closeBtn = document.getElementById('bgmClose');
    var titleEl = player.querySelector('.bgm-title');
    var VOL_KEY = 'lpc_bgm_vol';
    var OFF_KEY = 'lpc_bgm_off';
    var TRACK_KEY = 'lpc_bgm_track';
    var started = false;

    /* 曲目列表：打开网站时随机挑一首 */
    var BGM_TRACKS = [
      { src: 'assets/audio/bgm.mp3', title: '主角 · 马里奥' },
      { src: 'assets/audio/bgm-landscapes.mp3', title: 'Landscapes · [.que]' }
    ];

    // 随机选，但尽量不和上一次重复
    var lastIndex = parseInt(window.localStorage.getItem(TRACK_KEY) || '', 10);
    var trackIndex = Math.floor(Math.random() * BGM_TRACKS.length);
    if (BGM_TRACKS.length > 1 && trackIndex === lastIndex) {
      trackIndex = (trackIndex + 1) % BGM_TRACKS.length;
    }
    var track = BGM_TRACKS[trackIndex];
    if (track) {
      audio.src = track.src;
      if (titleEl) titleEl.textContent = track.title;
      try { window.localStorage.setItem(TRACK_KEY, String(trackIndex)); } catch (e) {}
    }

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
    audio.addEventListener('loadstart', function () {
      if (track && titleEl) titleEl.textContent = track.title;
    });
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
      s.src = 'assets/js/whisper.js?v=20261272i';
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

    var KEY = 'lpc_glass_v2';   // v2：默认开启，旧版本遗留的 '0' 不再生效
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
    // 默认开：没存过偏好（或者存的是 '1'）都上玻璃；只有明确存过 '0' 才保持关闭
    var savedGlass = read(window.localStorage, KEY);
    if (savedGlass !== '0') apply(true, false);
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

    // 手势正在操作时，暂时停掉自动自转，避免和手势打架
    var gestureHoldUntil = 0;

    // 手势产生的目标速度：TTL 内没有新的手势指令就归零，再由指数平滑逐渐刹停
    var gestureTiltTarget = 0;    // 俯仰角速度目标（rad/s）
    var gestureTiltUntil = 0;
    var gestureSpinTarget = 0;    // 左右角速度目标（rad/s）
    var gestureSpinUntil = 0;
    var gestureZoomRate = 0;      // 缩放的对数速率（每秒）
    var gestureZoomUntil = 0;
    var tiltVel = 0;              // 平滑后的实际角速度
    var spinVel = 0;

    /* ---------- 材质：浮点 / 玻璃 / 地球仪 / 线框 ---------- */
    var MATERIALS = ['dots', 'glass', 'earth', 'wire'];
    var MATERIAL_LABEL = { dots: '浮点', glass: '玻璃', earth: '真实地球', wire: '线框' };
    var material = 'earth';   // 默认展示真实地球
    var materialBtn = document.getElementById('worldMatBtn');
    var materialText = materialBtn ? materialBtn.querySelector('.world-mat-text') : null;

    /* 玻璃材质里可以放的照片：在 index.html 里给 window.WORLD_GLASS_PHOTOS 赋值 */
    /* 玻璃球里的照片：按数组下标占位，谁先加载完不影响排布顺序。
       打开「世界」时才加载，避免一进主页就拉 800KB 图片。 */
    var glassPhotos = [];
    var glassPhotosLoading = false;
    var glassPhotosLoaded = false;
    var glassHits = [];          // 当前帧玻璃球上照片的屏幕位置，点击命中用
    var photoOpen = false;
    var photoOpenFrom = '';
    var photoCloseTimer = 0;

    function ensureGlassPhotos() {
      if (glassPhotosLoading || glassPhotosLoaded) return;
      var list = window.WORLD_GLASS_PHOTOS;
      if (!list || !list.length) { glassPhotosLoaded = true; return; }

      glassPhotosLoading = true;
      var pending = list.length;

      for (var i = 0; i < list.length; i++) {
        (function (idx, src) {
          var img = new Image();
          img.decoding = 'async';
          function done() {
            pending -= 1;
            if (pending <= 0) {
              glassPhotosLoading = false;
              glassPhotosLoaded = true;
            }
          }
          img.onload = done;
          img.onerror = done;
          img.src = src;
          glassPhotos[idx] = img;
        })(i, list[i]);
      }
    }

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

    /* 陆地掩膜：144 × 72 的等距圆柱投影位图（base64，1 = 陆地） */
    var LAND_W = 144;
    var LAND_H = 72;
    var LAND_MASK = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQA/gAAAAAAAAAAAAAAAAAAD/7///AAAA4AAYAAAAAAAAAE9f///8AB4AAAADAAAAAAAABbZMP//8AAAAA4A/8AYAAAAADxeuAf/8AAAAGAP//YIAAgOAA/G/wP/4AACAGO/////8Bh///7P9wH/gAA/5j+///////9/////w+P4PAB/z/////////Gf////UUHwCAH///////////A////8BwDgAAPv////////z4AMB//+B+AAACLn///////wCAAYAf//x/AAACHP///////gOAAAAP//7/wAAPP////////4MAAAAP////QAAD/////////wIAAAAD///84AAD/////////wAAAAAD////AAAB//X//////gAAAAAD///0AAAH6+D//////MAAAAAD///gAAAPl///////8IAAAAAB///AAAAPAP/////+IAAAAAAB///AAAAF8Af/////MwAAAAAA//8AAAAP+AP/////DAAAAAAAf/4AAAAP/v//////gAAAAAAAP8EAAAAf///v////gAAAAAAAD4EAAAA////7////AAAAAAAAB4AAAAB///3+H//+AAAAAEAAA4jAAAB///7/B+fgAAAAAAAAA/i8AAB///7+B8fQgAAAAAAAAHwAAAB///94BwXggAAAAAAAAA4AAAB////gAwHwQAAAAAAAAAY/AAA///+wAwFgQAAAAAAAAAP/AAAf///wAIEAYAAAAAAAAAB/4AAfv//wAACCQAAAAAAAAAB/8AAAD//gAAGGAAAAAAAAAAD/8AAAH//AAAGfwAAAAAAAAAH//AAAD/+AAADPjAAAAAAAAAH//4AAD/8AAABAo8gAAAAAAAD//8AAB/8AAAAgBeIAAAAAAAD//8AAB/8AAAACwLCAAAAAAAB//4AAB/8AAAAACgAAAAAAAAB//wAAB/8QAAAALIAAAAAAAAA//wAAD/9wAAAAfsABAAAAAAAP/wAAB/xwAAAA/+AAAAAAAAAP/wAAB/xgAAAH//AgAAAAAAAP/AAAA/xgAAAH//gAAAAAAAAf+AAAA/gAAAAH//gAAAAAAAAf8AAAAfgAAAAD//gAAAAAAAAf4AAAAfAAAAAD//gAAAAAAAAf4AAAAcAAAAADg/gAAAAAAAA/gAAAAAAAAAAAAPAEAAAAAAA/AAAAAAAAAAAAACAGAAAAAAA8AAAAAAAAAAAAACAMAAAAAAA8AAAAAAAAAAAAAAAYAAAAAAB4AAAAAAAAAAAAAAAQAAAAAAA4AAAAAAAAEAAAAAAAAAAAAAAxgAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA///////////////////////////////7///////x//+z///////////7//////sADgAAAAP////////5///6AAAAGAAAAAAP/////gBB///AAAAAAAAAAAAf//wAAAB///wAAAAAAAAAAAB///AAAAB//9AAAAAAAAAAAAD//9AAAAAP/4AAAAAAAAAAAAD///AAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

    var LAND_CELLS = [];
    (function () {
      var bin = atob(LAND_MASK);
      for (var i = 0; i < LAND_W * LAND_H; i++) {
        var byte = bin.charCodeAt(i >> 3);
        if (!((byte >> (7 - (i & 7))) & 1)) continue;
        var col = i % LAND_W;
        var row = (i - col) / LAND_W;
        var lon = -180 + (col + 0.5) * 360 / LAND_W;
        var lat = 90 - (row + 0.5) * 180 / LAND_H;
        LAND_CELLS.push(ll(lat, lon));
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
      // 屏幕 y 轴向下，所以这里取负，否则整个球会上下颠倒
      return { x: w / 2 + x1 * R * persp, y: h / 2 - y2 * R * persp, z: z2, s: persp };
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
      if (edgeReady) sizeEdgeCanvas();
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

    /* 把每张照片预渲染成一张"卡片贴图"（圆角 + 白边 + 投影），
       之后每帧只做一次 drawImage，不再重复裁剪和画阴影 -->
       首屏慢的手机上能省一半绘制开销 */
    var GLASS_CARD_S = 256;      // 卡片本体尺寸
    var GLASS_CARD_P = 34;       // 四周留给投影的边距
    var glassCardCache = [];

    function buildGlassCard(img) {
      var S = GLASS_CARD_S, P = GLASS_CARD_P, r = S * 0.14;
      var cv = document.createElement('canvas');
      cv.width = cv.height = S + P * 2;
      var g = cv.getContext('2d');

      function rr(x, y, w, h, rad) {
        g.beginPath();
        g.moveTo(x + rad, y);
        g.arcTo(x + w, y, x + w, y + h, rad);
        g.arcTo(x + w, y + h, x, y + h, rad);
        g.arcTo(x, y + h, x, y, rad);
        g.arcTo(x, y, x + w, y, rad);
        g.closePath();
      }

      // 白底 + 投影
      g.save();
      g.shadowColor = 'rgba(20, 60, 110, .5)';
      g.shadowBlur = S * 0.2;
      g.shadowOffsetY = S * 0.05;
      g.fillStyle = 'rgba(255,255,255,.92)';
      rr(P, P, S, S, r);
      g.fill();
      g.restore();

      // 照片（cover 裁切）；img 还没加载好就先画一张磨砂占位卡
      g.save();
      rr(P, P, S, S, r);
      g.clip();
      var iw = img ? (img.naturalWidth || img.width) : 0;
      var ih = img ? (img.naturalHeight || img.height) : 0;
      if (iw && ih) {
        var sc = Math.max(S / iw, S / ih);
        var sw = S / sc, sh = S / sc;
        g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, P, P, S, S);
      } else {
        var ph = g.createLinearGradient(P, P, P + S, P + S);
        ph.addColorStop(0, 'rgba(255,255,255,.92)');
        ph.addColorStop(0.55, 'rgba(226,240,255,.88)');
        ph.addColorStop(1, 'rgba(198,224,250,.9)');
        g.fillStyle = ph;
        g.fillRect(P, P, S, S);
      }
      g.restore();

      // 玻璃反光边
      g.strokeStyle = 'rgba(255,255,255,.85)';
      g.lineWidth = 2;
      rr(P, P, S, S, r);
      g.stroke();

      return cv;
    }

    function drawGlassPhotos(w, h, R) {
      glassHits = [];
      var total = glassPhotos.length;
      if (!total) return;

      // 先按深度排一遍：远处的先画，近处的压在上面，互相叠住时才有前后感
      var items = [];
      for (var i = 0; i < total; i++) {
        if (!glassPhotos[i]) continue;
        var pr = project(photoAnchor(i, total), w, h, R * 0.9);
        if (pr.z > -0.06) continue;                     // 只画朝向观众的
        var dxc = pr.x - w / 2, dyc = pr.y - h / 2;
        var distN = Math.sqrt(dxc * dxc + dyc * dyc) / R;
        if (distN > 1) continue;                        // 出了球就不画
        // 越靠近球缘越虚，免得被球体裁成硬边
        var edge = Math.max(0, Math.min(1, (0.98 - distN) / 0.26));
        edge = edge * edge * (3 - 2 * edge);
        items.push({ i: i, pr: pr, z: pr.z, edge: 0.38 + 0.62 * edge });
      }
      if (!items.length) return;
      items.sort(function (a, b) { return b.z - a.z; });

      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        var pr2 = it.pr;
        var depth = Math.min(1, -pr2.z);

        // 贴图分两种：占位（还没加载）和真照片。照片到了就重建一次，之后一直用缓存
        var im = glassPhotos[it.i];
        var ready = !!(im && im.complete && im.naturalWidth);
        var entry = glassCardCache[it.i];
        if (!entry || (ready && !entry.photo)) {
          entry = { canvas: buildGlassCard(ready ? im : null), photo: ready };
          glassCardCache[it.i] = entry;
        }
        var sprite = entry.canvas;

        // 照片多的时候卡片小一点，别糊成一片
        var size = R * 0.28 * pr2.s * (0.8 + depth * 0.42);
        var alpha = (0.34 + depth * 0.66) * it.edge;
        var draw = (GLASS_CARD_S + GLASS_CARD_P * 2) * (size / GLASS_CARD_S);

        var rot = (it.i % 5 - 2) * 0.05;
        glassHits.push({ i: it.i, x: pr2.x, y: pr2.y, half: size * 0.54, rot: rot, z: pr2.z });
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(pr2.x, pr2.y);
        ctx.rotate(rot);
        ctx.drawImage(sprite, -draw / 2, -draw / 2, draw, draw);
        ctx.restore();
      }
    }

    /* ---------- 玻璃照片：点击放大（从哪来，回哪去） ---------- */
    var photoModal = document.getElementById('worldPhoto');
    var photoStage = document.getElementById('worldPhotoStage');
    var photoImg = document.getElementById('worldPhotoImg');
    var photoBackdrop = document.getElementById('worldPhotoBackdrop');
    var photoIdxEl = document.getElementById('worldPhotoIdx');
    var photoCloseBtn = document.getElementById('worldPhotoClose');
    var PHOTO_DUR = 300;
    var PHOTO_EASE_OUT = 'cubic-bezier(.16, .84, .28, 1)';
    var PHOTO_EASE_IN = 'cubic-bezier(.5, 0, .75, .2)';

    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    function hitPhotoAt(x, y) {
      if (material !== 'glass') return null;
      for (var k = glassHits.length - 1; k >= 0; k--) {
        var h = glassHits[k];
        var dx = x - h.x, dy = y - h.y;
        var cs = Math.cos(-h.rot), sn = Math.sin(-h.rot);
        var rx = dx * cs - dy * sn;
        var ry = dx * sn + dy * cs;
        if (Math.abs(rx) <= h.half && Math.abs(ry) <= h.half) return h;
      }
      return null;
    }

    function openPhoto(hit) {
      if (!hit || photoOpen || !photoModal || !photoStage) return;
      var img = glassPhotos[hit.i];
      if (!img) return;
      var src = img.currentSrc || img.src || '';
      if (!src) return;
      var fullSrc = src.replace('/thumbs/', '/');
      photoImg.onerror = function () { photoImg.onerror = null; photoImg.src = src; };
      photoImg.src = fullSrc;
      photoImg.alt = '';
      if (photoIdxEl) photoIdxEl.textContent = pad2(hit.i + 1) + ' / ' + pad2(glassPhotos.length);

      var size = Math.max(160, Math.min(window.innerWidth * 0.86, window.innerHeight * 0.74, 620));
      var left = (window.innerWidth - size) / 2;
      var top = (window.innerHeight - size) / 2;
      photoStage.style.width = size + 'px';
      photoStage.style.height = size + 'px';
      photoStage.style.left = left + 'px';
      photoStage.style.top = top + 'px';

      var dx = hit.x - (left + size / 2);
      var dy = hit.y - (top + size / 2);
      var scale = Math.max(0.07, (hit.half * 2) / size);
      photoOpenFrom = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ') rotate(' + hit.rot.toFixed(3) + 'rad)';

      photoOpen = true;
      photoModal.hidden = false;
      if (photoCloseTimer) { window.clearTimeout(photoCloseTimer); photoCloseTimer = 0; }

      if (reduce) {
        photoStage.style.transition = 'none';
        photoStage.style.transform = 'none';
        photoStage.style.opacity = '1';
        if (photoBackdrop) { photoBackdrop.style.transition = 'none'; photoBackdrop.style.opacity = '1'; }
        return;
      }

      photoStage.style.transition = 'none';
      photoStage.style.transform = photoOpenFrom;
      photoStage.style.opacity = '0';
      if (photoBackdrop) { photoBackdrop.style.transition = 'none'; photoBackdrop.style.opacity = '0'; }
      void photoStage.offsetWidth;

      window.requestAnimationFrame(function () {
        photoStage.style.transition =
          'transform ' + PHOTO_DUR + 'ms ' + PHOTO_EASE_OUT + ', opacity ' + PHOTO_DUR + 'ms ease';
        photoStage.style.transform = 'none';
        photoStage.style.opacity = '1';
        if (photoBackdrop) {
          photoBackdrop.style.transition = 'opacity ' + PHOTO_DUR + 'ms ease';
          photoBackdrop.style.opacity = '1';
        }
      });
    }

    function resetPhotoStyles() {
      if (!photoStage) return;
      photoStage.style.transition = '';
      photoStage.style.transform = '';
      photoStage.style.opacity = '';
      photoStage.style.width = '';
      photoStage.style.height = '';
      photoStage.style.left = '';
      photoStage.style.top = '';
      if (photoBackdrop) { photoBackdrop.style.transition = ''; photoBackdrop.style.opacity = ''; }
    }

    function closePhoto(immediate) {
      if (!photoOpen || !photoModal) return;
      photoOpen = false;
      if (photoCloseTimer) { window.clearTimeout(photoCloseTimer); photoCloseTimer = 0; }

      function finish() {
        photoModal.hidden = true;
        resetPhotoStyles();
        photoOpenFrom = '';
      }

      if (immediate || reduce || !photoOpenFrom) { finish(); return; }

      var done = false;
      function onEnd(ev) {
        if (ev && ev.target !== photoStage) return;
        if (done) return;
        done = true;
        photoStage.removeEventListener('transitionend', onEnd);
        finish();
      }
      photoStage.style.transition =
        'transform ' + PHOTO_DUR + 'ms ' + PHOTO_EASE_IN + ', opacity ' + PHOTO_DUR + 'ms ease';
      photoStage.style.transform = photoOpenFrom;
      photoStage.style.opacity = '0';
      if (photoBackdrop) {
        photoBackdrop.style.transition = 'opacity ' + PHOTO_DUR + 'ms ease';
        photoBackdrop.style.opacity = '0';
      }
      photoStage.addEventListener('transitionend', onEnd);
      photoCloseTimer = window.setTimeout(function () {
        photoStage.removeEventListener('transitionend', onEnd);
        finish();
      }, PHOTO_DUR + 90);
    }

    /* 弹窗里的交互不要冒泡到 world 遮罩（否则会被当成点击空白关掉整个 world） */
    if (photoModal) {
      photoModal.addEventListener('click', function (e) { e.stopPropagation(); });
      photoModal.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      photoModal.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      photoModal.addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true });
      photoModal.addEventListener('touchend', function (e) { e.stopPropagation(); }, { passive: true });
      photoModal.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
      if (photoBackdrop) {
        photoBackdrop.addEventListener('click', function (e) { e.stopPropagation(); closePhoto(); });
      }
      if (photoStage) {
        photoStage.addEventListener('click', function (e) { e.stopPropagation(); closePhoto(); });
      }
      if (photoCloseBtn) {
        photoCloseBtn.addEventListener('click', function (e) { e.stopPropagation(); closePhoto(); });
      }
    }

    function openFrontPhoto() {
      if (!open || photoOpen || material !== 'glass' || !glassHits.length) return false;
      var best = null;
      for (var i = 0; i < glassHits.length; i++) {
        if (!best || glassHits[i].z < best.z) best = glassHits[i];
      }
      if (!best) return false;
      openPhoto(best);
      return true;
    }

    function drawGlass(w, h, R) {
      var cx = w / 2;
      var cy = h / 2;

      // 玻璃球有内部纹理：光源方向固定在球的局部坐标里，
      // 所以球一转，高光和亮边就跟着绕，像真实玻璃球在灯下转动
      var spin = rotY;
      // 光源在球的上半部来回扫（跟随自转/拖动），不会跑到球下面去
      var lightAngle = -1.9 + Math.sin(spin * 0.8) * 1.05 - rotX * 0.35;
      var pulse = 0.84 + 0.16 * Math.sin(spin * 1.6);

      ctx.save();

      // ---- 球体内部（裁剪在圆里） ----
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.clip();

      // 球体：极淡的青蓝色
      var body = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.05, cx, cy, R);
      body.addColorStop(0, 'rgba(210, 242, 255, .05)');
      body.addColorStop(0.55, 'rgba(120, 180, 245, .025)');
      body.addColorStop(0.86, 'rgba(120, 180, 245, .05)');
      body.addColorStop(1, 'rgba(190, 230, 255, .16)');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // 折射星空：随球一起转（放大 + 镜像）
      var ca = Math.cos(spin);
      var sa = Math.sin(spin);
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var ox = (st.x * w - cx) * 1.55;
        var oy = (st.y * h - cy) * 1.55;
        var px = cx + (ox * ca - oy * sa);
        var py = cy - (ox * sa + oy * ca);
        var dx = px - cx;
        var dy = py - cy;
        if (dx * dx + dy * dy > R * R * 0.92) continue;
        ctx.globalAlpha = Math.min(0.9, st.a * 2.0);
        ctx.fillStyle = '#e8f6ff';
        ctx.beginPath();
        ctx.arc(px, py, st.r * 1.25, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawGlassPhotos(w, h, R);

      // 菲涅尔：靠边一圈亮
      var fres = ctx.createRadialGradient(cx, cy, R * 0.68, cx, cy, R);
      fres.addColorStop(0, 'rgba(180, 225, 255, 0)');
      fres.addColorStop(0.72, 'rgba(190, 228, 255, .04)');
      fres.addColorStop(0.93, 'rgba(210, 238, 255, .24)');
      fres.addColorStop(1, 'rgba(235, 248, 255, .5)');
      ctx.fillStyle = fres;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // 底部反光：跟着光源方向轻微移动
      var bx = cx + Math.cos(lightAngle + 2.6) * R * 0.3;
      var by = cy + Math.abs(Math.sin(lightAngle + 2.6)) * R * 0.62;
      var bounce = ctx.createRadialGradient(bx, by, 0, bx, by, R * 0.55);
      bounce.addColorStop(0, 'rgba(255, 240, 220, .2)');
      bounce.addColorStop(0.6, 'rgba(255, 235, 210, .05)');
      bounce.addColorStop(1, 'rgba(255, 235, 210, 0)');
      ctx.fillStyle = bounce;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      ctx.restore();

      // ---- 边缘亮环：亮的一侧随自转移动 ----
      var seg = 64;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (var k = 0; k < seg; k++) {
        var a0 = (k / seg) * TAU;
        var a1 = ((k + 1) / seg) * TAU + 0.02;
        var mid = (a0 + a1) / 2;
        var lit = Math.max(0, Math.cos(mid - lightAngle));
        var alpha = 0.1 + Math.pow(lit, 1.4) * 0.85 * pulse;
        ctx.strokeStyle = 'rgba(225, 244, 255, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(cx, cy, R - 0.6, a0, a1);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';

      // 外圈淡光晕
      ctx.strokeStyle = 'rgba(180, 225, 255, .14)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 2.5, 0, TAU);
      ctx.stroke();

      // ---- 主高光：沿圆周缓慢绕动 ----
      var hx = cx + Math.cos(lightAngle) * R * 0.42;
      var hy = cy + Math.sin(lightAngle) * R * 0.42;

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(lightAngle + Math.PI / 2);
      ctx.scale(1, 0.5);
      var spec = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.44);
      spec.addColorStop(0, 'rgba(255, 255, 255, ' + (0.98 * pulse).toFixed(3) + ')');
      spec.addColorStop(0.18, 'rgba(255, 255, 255, ' + (0.6 * pulse).toFixed(3) + ')');
      spec.addColorStop(0.45, 'rgba(255, 255, 255, .16)');
      spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.44, 0, TAU);
      ctx.fill();
      ctx.restore();

      // 高光里的小锐点
      var dx2 = hx - R * 0.05;
      var dy2 = hy - R * 0.05;
      var dot = ctx.createRadialGradient(dx2, dy2, 0, dx2, dy2, R * 0.065);
      dot.addColorStop(0, 'rgba(255, 255, 255, ' + (0.95 * pulse).toFixed(3) + ')');
      dot.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(dx2, dy2, R * 0.065, 0, TAU);
      ctx.fill();

      // 对面的一道上弦反光弧（跟着光源绕）
      var arcStart = lightAngle + Math.PI - 0.75;
      ctx.strokeStyle = 'rgba(220, 240, 255, .3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.9, arcStart, arcStart + 0.8);
      ctx.stroke();

      ctx.restore();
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

    function drawGraticule(w, h, R, frontColor, backColor) {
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
      strokeSegs(front, frontColor || 'rgba(220,238,255,.45)');
      strokeSegs(back, backColor || 'rgba(220,238,255,.1)');
    }

    function drawStand(w, h, R, front) {
      var cx = w / 2;
      var cy = h / 2;
      var tilt = -0.38;

      if (!front) {
        // 倾斜的经线环（在球后面）
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);
        ctx.strokeStyle = 'rgba(188, 208, 234, .55)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 1.06, R * 0.62, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(240, 248, 255, .45)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        return;
      }

      // 立柱 + 底盘（在球前面）
      var baseY = cy + R * 1.32;

      ctx.strokeStyle = 'rgba(206, 222, 242, .6)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + R * 0.94);
      ctx.lineTo(cx, baseY - R * 0.03);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, .45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 1.6, cy + R * 0.96);
      ctx.lineTo(cx - 1.6, baseY - R * 0.05);
      ctx.stroke();
      ctx.lineCap = 'butt';

      var bg = ctx.createLinearGradient(cx, baseY - R * 0.12, cx, baseY + R * 0.12);
      bg.addColorStop(0, 'rgba(232, 241, 252, .95)');
      bg.addColorStop(1, 'rgba(120, 140, 172, .95)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, R * 0.36, R * 0.085, 0, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - R * 0.012, R * 0.33, R * 0.07, 0, 0, TAU);
      ctx.stroke();
    }

    function drawGlobe(w, h, R) {
      var cx = w / 2;
      var cy = h / 2;

      drawStand(w, h, R, false);

      // 海洋
      var g = ctx.createRadialGradient(cx - R * 0.34, cy - R * 0.38, R * 0.08, cx, cy, R * 1.02);
      g.addColorStop(0, '#3a83d6');
      g.addColorStop(0.55, '#2260ae');
      g.addColorStop(1, '#0e2f63');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // 陆地：按深度分 3 档批量绘制，一次 fill 一批
      var buckets = [[], [], []];
      for (var i = 0; i < LAND_CELLS.length; i++) {
        var pr = project(LAND_CELLS[i], w, h, R);
        if (pr.z > 0.12) continue;
        var t = Math.min(1, (-pr.z) / 1.0);
        var bucket = t > 0.72 ? 2 : t > 0.35 ? 1 : 0;
        buckets[bucket].push(pr);
      }

      var alphas = [0.42, 0.72, 1];
      for (var b = 0; b < 3; b++) {
        if (!buckets[b].length) continue;
        ctx.globalAlpha = alphas[b];
        ctx.fillStyle = '#7fd18f';
        ctx.beginPath();
        for (var k = 0; k < buckets[b].length; k++) {
          var p = buckets[b][k];
          ctx.moveTo(p.x + R * 0.0165 * p.s, p.y);
          ctx.arc(p.x, p.y, R * 0.0165 * p.s, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 经纬线（淡淡一层压在地图上）
      drawGraticule(w, h, R, 'rgba(255,255,255,.17)', 'rgba(255,255,255,.06)');

      // 高光
      var hg = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.85);
      hg.addColorStop(0, 'rgba(255,255,255,.3)');
      hg.addColorStop(0.55, 'rgba(255,255,255,.06)');
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // 边缘冷光
      ctx.strokeStyle = 'rgba(170, 210, 255, .5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();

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


    /* ---------- 真实地球（WebGL 贴图球体） ---------- */
    var glCanvas = document.getElementById('worldGl');
    var earthGL = null;

    (function initEarthGL() {
      if (!glCanvas) return;
      var gl = null;
      try {
        gl = glCanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }) ||
             glCanvas.getContext('experimental-webgl');
      } catch (e) {
        gl = null;
      }
      if (!gl) return;

      var VS = [
        'attribute vec3 aPos;',
        'attribute vec2 aUv;',
        'uniform mat3 uRot;',
        'uniform vec2 uScale;',
        'varying vec2 vUv;',
        'varying vec3 vN;',
        'void main() {',
        '  vec3 p = uRot * aPos;',
        '  vN = p;',
        '  vUv = aUv;',
        '  float k = 1.0 / (1.0 + p.z * 0.16);',
        '  gl_Position = vec4(p.xy * uScale * k, 0.0, 1.0);',
        '}'
      ].join('\n');

      var FS = [
        'precision mediump float;',
        'uniform sampler2D uTex;',
        'varying vec2 vUv;',
        'varying vec3 vN;',
        'void main() {',
        '  if (vN.z < 0.0) discard;',
        '  vec3 n = normalize(vN);',
        '  vec3 L = normalize(vec3(-0.45, 0.5, 0.72));',
        '  float diff = max(dot(n, L), 0.0);',
        '  vec3 tex = texture2D(uTex, vUv).rgb;',
        '  vec3 col = tex * (0.3 + 0.95 * diff);',
        '  float rim = pow(1.0 - n.z, 3.0);',
        '  col += vec3(0.32, 0.52, 0.95) * rim * 0.55;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n');

      function compile(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          return null;
        }
        return sh;
      }

      var vsh = compile(gl.VERTEX_SHADER, VS);
      var fsh = compile(gl.FRAGMENT_SHADER, FS);
      if (!vsh || !fsh) return;

      var prog = gl.createProgram();
      gl.attachShader(prog, vsh);
      gl.attachShader(prog, fsh);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

      var aPos = gl.getAttribLocation(prog, 'aPos');
      var aUv = gl.getAttribLocation(prog, 'aUv');
      var uRot = gl.getUniformLocation(prog, 'uRot');
      var uScale = gl.getUniformLocation(prog, 'uScale');
      var uTex = gl.getUniformLocation(prog, 'uTex');

      var SEG = 72;
      var RING = 36;
      var pos = [];
      var uvs = [];
      var idx = [];

      for (var i = 0; i <= RING; i++) {
        var v = i / RING;
        var phi = v * Math.PI;
        var y = Math.cos(phi);
        var r = Math.sin(phi);
        for (var j = 0; j <= SEG; j++) {
          var u = j / SEG;
          var theta = u * Math.PI * 2;
          pos.push(r * Math.sin(theta), y, r * Math.cos(theta));
          uvs.push(0.5 + theta / (Math.PI * 2), v);
        }
      }
      for (i = 0; i < RING; i++) {
        for (j = 0; j < SEG; j++) {
          var a = i * (SEG + 1) + j;
          var b = a + SEG + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }

      var bufPos = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

      var bufUv = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);

      var bufIdx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([10, 20, 40]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      var img = new Image();
      img.onload = function () {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindTexture(gl.TEXTURE_2D, null);
      };
      img.src = 'assets/img/earth.jpg';

      gl.useProgram(prog);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      function resizeGL() {
        var w = window.innerWidth;
        var h = window.innerHeight;
        var ww = Math.floor(w * dpr);
        var hh = Math.floor(h * dpr);
        if (glCanvas.width !== ww || glCanvas.height !== hh) {
          glCanvas.width = ww;
          glCanvas.height = hh;
        }
        gl.viewport(0, 0, ww, hh);
      }

      function rotMatrix(yaw, pitch) {
        var cy = Math.cos(yaw);
        var sy = Math.sin(yaw);
        var cp = Math.cos(pitch);
        var sp = Math.sin(pitch);
        return new Float32Array([
          cy, sp * sy, -cp * sy,
          0, cp, sp,
          sy, -sp * cy, cp * cy
        ]);
      }

      earthGL = {
        resize: resizeGL,
        draw: function (yaw, pitch, R, w, h) {
          resizeGL();
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(prog);

          gl.bindBuffer(gl.ARRAY_BUFFER, bufPos);
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, bufUv);
          gl.enableVertexAttribArray(aUv);
          gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufIdx);

          gl.uniformMatrix3fv(uRot, false, rotMatrix(yaw, pitch));
          gl.uniform2f(uScale, (R * 2) / w, (R * 2) / h);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.uniform1i(uTex, 0);

          gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
        }
      };
    })();

    /* ---------- 主循环 ---------- */
    var lastFrameAt = 0;
    var frameCount = 0;

    function frame() {
      frameCount += 1;
      var w = window.innerWidth;
      var h = window.innerHeight;

      var nowFrame = performance.now();
      var dt = lastFrameAt ? Math.min(0.05, (nowFrame - lastFrameAt) / 1000) : 0.016;
      lastFrameAt = nowFrame;

      ctx.clearRect(0, 0, w, h);
      if (material !== 'glass') glassHits.length = 0;
      drawStars(w, h);

      zoom += (zoomTarget - zoom) * (1 - Math.exp(-dt * 8.6));   // 与帧率无关的平滑缩放
      // 手机上球体放大一点，别太小
      var R = Math.min(w, h) * (w < 640 ? 0.38 : 0.31) * zoom;

      var useGL = material === 'earth' && earthGL;
      if (glCanvas) glCanvas.classList.toggle('is-on', !!useGL);

      if (material === 'glass') drawGlass(w, h, R);
      else if (material === 'earth') {
        if (useGL) earthGL.draw(rotY, rotX, R, w, h);
        else drawGlobe(w, h, R);           // 没有 WebGL 时退回贴图点阵地球
      }
      else if (material === 'wire') drawWire(w, h, R);
      else drawDots(w, h, R);

      /* ---- 手势速度：目标在 TTL 内有效，过期归零；实际速度用指数平滑追赶（先加速后滑停） ---- */
      var nowMs = Date.now();
      if (photoOpen) {
        gestureTiltTarget = 0;
        gestureSpinTarget = 0;
        gestureZoomRate = 0;
      }
      if (nowMs > gestureTiltUntil) gestureTiltTarget = 0;
      if (nowMs > gestureSpinUntil) gestureSpinTarget = 0;
      if (nowMs > gestureZoomUntil) gestureZoomRate = 0;

      var ease = 1 - Math.exp(-dt * 10);            // 约 100ms 追上目标的 63%
      tiltVel += (gestureTiltTarget - tiltVel) * ease;
      spinVel += (gestureSpinTarget - spinVel) * ease;
      if (Math.abs(tiltVel) < 0.002) tiltVel = 0;
      if (Math.abs(spinVel) < 0.002) spinVel = 0;

      if (!photoOpen) {
        if (tiltVel !== 0) {
          rotX = Math.max(-1.3, Math.min(1.3, rotX + tiltVel * dt));
          gestureHoldUntil = Math.max(gestureHoldUntil, nowMs + 260);
        }
        if (spinVel !== 0) {
          rotY += spinVel * dt;
          gestureHoldUntil = Math.max(gestureHoldUntil, nowMs + 260);
        }
        if (gestureZoomRate !== 0) {
          zoomTarget = Math.min(2.6, Math.max(0.55, zoomTarget * Math.exp(gestureZoomRate * dt)));
          gestureHoldUntil = Math.max(gestureHoldUntil, nowMs + 260);
        }
      }

      // 自动自转也按时间积分（60fps 下约 0.0042/帧，即 0.25 rad/s）
      if (!reduce && !dragging && !photoOpen && nowMs > gestureHoldUntil) rotY += 0.25 * dt;

      // 灯带（边缘光）跟着世界主循环一起画：只在亮着 / 淡出中才绘制
      if (edgeActive) drawEdgeGlow(nowFrame);

      raf = window.requestAnimationFrame(frame);
    }

    /* ---------- 开关 / 交互 ---------- */
    function setMaterial(name) {
      material = name;
      if (name === 'glass') ensureGlassPhotos();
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
      gestureTiltTarget = 0; gestureSpinTarget = 0; gestureZoomRate = 0;
      tiltVel = 0; spinVel = 0;
      resize();
      buildStars();
      ensureGlassPhotos();
      if (!raf) raf = window.requestAnimationFrame(frame);
      window.requestAnimationFrame(function () { overlay.classList.add('is-on'); });
    }

    // 长按顶栏 logo 的仪式结束后，由外部广播这个事件来开门
    document.addEventListener('lpc:open-world', function () {
      openWorld();
    });

    /* 手势控制用的接口：外部只能缩放 / 转动 / 换材质，不碰内部状态 */
    window.__worldGesture = {
      isOpen: function () { return open; },
      zoom: function (factor) {
        if (!open || photoOpen) return;
        zoomTarget = Math.min(2.6, Math.max(0.55, zoomTarget * factor));
        gestureHoldUntil = Date.now() + 600;
      },
      /* 缩放速度：每秒的对数速率（±0.5 以内），渲染循环按 dt 平滑应用 */
      zoomSpeed: function (v) {
        if (!open) return;
        gestureZoomRate = Math.max(-0.5, Math.min(0.5, +v || 0));
        gestureZoomUntil = Date.now() + 240;
        if (gestureZoomRate) gestureHoldUntil = Date.now() + 600;
      },
      spin: function (delta) {
        if (!open || photoOpen) return;
        rotY += delta;
        gestureHoldUntil = Date.now() + 600;
      },
      /* 左右转动角速度（rad/s），由渲染循环平滑积分 */
      spinSpeed: function (v) {
        if (!open) return;
        gestureSpinTarget = Math.max(-4, Math.min(4, +v || 0));
        gestureSpinUntil = Date.now() + 260;
        if (gestureSpinTarget) gestureHoldUntil = Date.now() + 600;
      },
      /* 上下滚动：给一个角速度，由渲染循环平滑积分 */
      tilt: function (delta) {
        if (!open || photoOpen) return;
        rotX = Math.max(-1.3, Math.min(1.3, rotX + delta));
        gestureHoldUntil = Date.now() + 600;
      },
      tiltSpeed: function (v) {
        if (!open) return;
        gestureTiltTarget = Math.max(-2.5, Math.min(2.5, +v || 0));
        gestureTiltUntil = Date.now() + 260;
        if (gestureTiltTarget) gestureHoldUntil = Date.now() + 600;
      },
      /* 手离开画面 / 换手势时立即收手：目标归零，实际速度平滑刹停 */
      stopMotion: function () {
        gestureTiltTarget = 0;
        gestureSpinTarget = 0;
        gestureZoomRate = 0;
      },
      setMaterial: function (name) {
        if (!open || !name) return;
        if (MATERIALS.indexOf(name) < 0) return;
        setMaterial(name);
      },
      nextMaterial: function () {
        if (!open) return;
        var i = MATERIALS.indexOf(material);
        setMaterial(MATERIALS[(i + 1) % MATERIALS.length]);
      },
      currentMaterial: function () { return material; },
      /* 玻璃照片：点开面前的图 / 关闭 / 返回上一步（摇头用） */
      photoIsOpen: function () { return photoOpen; },
      openFrontPhoto: openFrontPhoto,
      closePhoto: function () { if (!photoOpen) return false; closePhoto(); return true; },
      back: function () {
        if (!open) return false;
        if (photoOpen) { closePhoto(); return true; }
        closeWorld();
        return true;
      },
      photoRects: function () {
        return glassHits.map(function (h) { return { i: h.i, x: h.x, y: h.y, half: h.half, rot: h.rot, z: h.z }; });
      },
      /* 调试 / 测试用：读一下当前状态 */
      state: function () {
        return {
          zoom: zoomTarget, rotY: rotY, rotX: rotX, material: material,
          tiltSpeed: gestureTiltTarget, spinSpeed: gestureSpinTarget, zoomRate: gestureZoomRate,
          tiltVel: tiltVel, spinVel: spinVel, frameCount: frameCount
        };
      }
    };

    function closeWorld() {
      if (!open) return;
      if (photoOpen) closePhoto(true);
      open = false;
      // 灯带：世界关掉时停止绘制、隐藏画布（下次进来由 setGlow(false) 重置）
      if (edgeActive || edgeFadeStart || edgeAlpha) {
        edgeActive = false;
        edgeFadeStart = 0;
        edgeAlpha = 0;
        if (edgeCanvas) edgeCanvas.hidden = true;
        if (edgeGL) { try { edgeGL.clear(edgeGL.COLOR_BUFFER_BIT); } catch (e) {} }
      }
      overlay.classList.remove('is-on');
      document.documentElement.classList.remove('world-open');
      window.setTimeout(function () { overlay.hidden = true; }, 760);
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    var suppressClickUntil = 0;

    overlay.addEventListener('click', function (e) {
      if (Date.now() - openedAt < 320) return;
      if (Date.now() < suppressClickUntil) return;
      if (photoOpen) return;
      var hit = hitPhotoAt(e.clientX, e.clientY);
      if (hit) { openPhoto(hit); return; }          // 点在照片上：放大它
      closeWorld();
    });

    /* 鼠标悬停在照片上变成手型，提示可点 */
    overlay.addEventListener('mousemove', function (e) {
      if (!open || photoOpen || dragging) return;
      overlay.style.cursor = (material === 'glass' && hitPhotoAt(e.clientX, e.clientY)) ? 'pointer' : '';
    });

    /* =========================================================
       灯带：苹果智能跑马灯式「边缘光」（WebGL 片元着色器）
       ---------------------------------------------------------
       参考并改编自 ya-chang/interface-specimens · packs/p25
       「苹果跑马灯_边缘光实验台」（原作者：画心人 simot0etf）
       做法：圆角矩形 SDF 量出离边距离 e，用周长坐标 s 沿边铺 6 色
       pal(s/L - t·speed) 让颜色流动；细线 + 三层高斯光晕；点亮时
       波前从灯带按钮处沿边扩散（水波纹 + 前端白光），熄灭时 0.45s 淡出。
       ========================================================= */
    var edgeCanvas = document.getElementById('worldEdge');
    var edgeGL = null;
    var edgeProg = null;
    var edgeLoc = {};
    var edgeBuf = null;
    var edgeReady = false;
    var edgeDPR = 1;
    var edgeActive = false;
    var edgeOnAt = 0;
    var edgeFadeStart = 0;
    var edgeAlpha = 0;
    var EDGE_WAVE_SPEED = 1900;   // 波前每秒沿边走的 CSS px（参考项目默认 1900）
    var EDGE_FADE_MS = 450;       // 熄灭淡出时长（参考项目 0.45s）
    var EDGE_PALETTE = ['#FF6B8B', '#FFB36B', '#FFE08A', '#7FD6FF', '#8C8CFF', '#D27BFF'];   // 苹果彩虹
    var EDGE_NL = String.fromCharCode(10);

    var EDGE_VS = [
      'attribute vec2 a; varying vec2 vUv;',
      'void main(){ vUv = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }'
    ].join(EDGE_NL);

    var EDGE_FS = [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH',
      'precision highp float;',
      '#else',
      'precision mediump float;',
      '#endif',
      '#define PI 3.14159265',
      'uniform vec2 uRes; uniform vec4 uRect; uniform float uRad; uniform vec3 uPal[6];',
      'uniform vec4 uA; /* t, speed, rev, s0 */',
      'uniform vec4 uB; /* flash, lvl, sat, noise */',
      'uniform vec4 uC; /* unused, unused, ring, alpha */',
      'uniform vec4 uW; /* core, halo1, halo2, halo3 weights */',
      'uniform vec4 uSig; /* core, halo1, halo2, halo3 sigma (canvas px) */',
      'uniform vec2 uO; /* ripple origin (canvas px, relative to centre) */',
      'varying vec2 vUv;',
      'float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }',
      '/* arc-length coordinate of the nearest boundary point, clockwise from top centre */',
      'float perim(vec2 q, vec2 b, float r, out float L){',
      '  vec2 c = b - r; float qa = PI * .5 * r; L = 4. * c.x + 4. * c.y + 4. * qa;',
      '  vec2 k = clamp(q, -c, c); vec2 d = q - k;',
      '  if(length(d) < 1e-3){ vec2 m = c - abs(q); if(m.x < m.y) d = vec2(sign(q.x), 0.); else d = vec2(0., sign(q.y)); k = q; if(m.x < m.y) k.x = sign(q.x) * c.x; else k.y = sign(q.y) * c.y; }',
      '  float a = atan(d.y, d.x);',
      '  bool L_ = k.x <= -c.x + .01, R_ = k.x >= c.x - .01, T_ = k.y <= -c.y + .01, B_ = k.y >= c.y - .01;',
      '  if(T_ && R_ && d.x > 0. && d.y < 0.) return c.x + r * (a + PI * .5);',
      '  if(B_ && R_ && d.x > 0. && d.y > 0.) return c.x + qa + 2. * c.y + r * a;',
      '  if(B_ && L_ && d.x < 0. && d.y > 0.) return 3. * c.x + 2. * qa + 2. * c.y + r * (a - PI * .5);',
      '  if(T_ && L_ && d.x < 0. && d.y < 0.) return 3. * c.x + 3. * qa + 4. * c.y + r * (a + PI);',
      '  if(abs(d.y) >= abs(d.x)){ if(d.y < 0.) return k.x < 0. ? L + k.x : k.x; return c.x + 2. * qa + 2. * c.y + (c.x - k.x); }',
      '  if(d.x > 0.) return c.x + qa + (k.y + c.y);',
      '  return 3. * c.x + 3. * qa + 2. * c.y + (c.y - k.y);',
      '}',
      'vec3 pal(float u){ u = fract(u) * 6.; vec3 c = uPal[0];',
      '  for(int i = 0; i < 6; i++){ float fi = float(i); if(u >= fi && u < fi + 1.){ int j = i + 1; vec3 a = uPal[i]; vec3 b = uPal[0];',
      '    for(int k = 0; k < 6; k++){ if(k == j) b = uPal[k]; } float t = smoothstep(0., 1., u - fi); c = mix(a, b, t); } }',
      '  return c; }',
      'float waveMask(float s, float s0, float L, float R){ float ds = abs(s - s0); ds = min(ds, L - ds); return 1. - smoothstep(R - 90., R, ds); }',
      'float waveFront(float s, float s0, float L, float R){ float ds = abs(s - s0); ds = min(ds, L - ds); return exp(-pow((R - ds) / 70., 2.)) * step(ds, R + 30.) * step(R, L * .5 + 140.); }',
      'void main(){',
      '  vec2 p = vUv * uRes; vec2 q = p - uRect.xy; vec2 b = uRect.zw;',
      '  float d = sdRB(q, b, uRad); float e = -d;',
      '  float L; float sEdge = perim(q, b, uRad, L);',
      '  /* for the wavefront: the two nearest-edge candidates. Inside the inner rectangle the nearest boundary',
      '     point is ambiguous on the diagonals (medial axis), so mask/front are evaluated for BOTH candidates',
      '     and blended with a proximity logistic below (soft, no diagonal seam at the four corners). */',
      '  vec2 vc = b - uRad; float vqa = PI * .5 * uRad;',
      '  float mX = vc.x - abs(q.x); float mY = vc.y - abs(q.y);',
      '  float wH = 1.0 / (1.0 + exp(-(mX - mY) / 28.0));',
      '  /* colour + widest halo use a softer (bigger-radius) copy of the path: no diagonal seams in the interior */',
      '  float r2 = max(uRad, min(b.x, b.y) * .85);',
      '  float L2; float u = perim(q, b, r2, L2) / L2; float e2 = -sdRB(q, b, r2);',
      '  float t = uA.x;',
      '  float n = .5 * sin(2. * PI * (3. * u) + 1.7 * t) + .35 * sin(2. * PI * (5. * u) - 1.1 * t + 1.3) + .25 * sin(2. * PI * (8. * u) + 2.3 * t + 4.);',
      '  float lv = uB.y; float nz = 1. + uB.w * .45 * n;',
      '  float grow = (1. + .9 * lv) * (1. + uB.w * .25 * n);',
      '  float core = exp(-pow(max(e, 0.) / (uSig.x * grow), 2.)) * step(-1.5, e);',
      '  float h1 = exp(-pow(max(e, 0.) / (uSig.y * grow), 2.));',
      '  float h2 = exp(-pow(max(mix(e, e2, .6), 0.) / (uSig.z * grow), 2.));',
      '  float h3 = exp(-pow(max(e2, 0.) / (uSig.w * grow), 1.4));',
      '  float I = (uW.x * core + uW.y * h1 + uW.z * h2 + uW.w * h3) * nz * (1. + .6 * lv);',
      '  /* wavefront from s0: boundary arc distance within R is lit. Inside the inner rectangle blend both candidates */',
      '  float R = uA.z;',
      '  float mask = waveMask(sEdge, uA.w, L, R);',
      '  float front = waveFront(sEdge, uA.w, L, R);',
      '  if (mX > 0. && mY > 0.) {',
      '    float sV = q.x > 0. ? vc.x + vqa + (q.y + vc.y) : 3. * vc.x + 3. * vqa + 2. * vc.y + (vc.y - q.y);',
      '    float sH = q.y < 0. ? (q.x < 0. ? L + q.x : q.x) : vc.x + 2. * vqa + 2. * vc.y + (vc.x - q.x);',
      '    mask = mix(waveMask(sV, uA.w, L, R), waveMask(sH, uA.w, L, R), wH);',
      '    front = mix(waveFront(sV, uA.w, L, R), waveFront(sH, uA.w, L, R), wH);',
      '  }',
      '  vec3 col = mix(vec3(1.), pal(u - t * uA.y), uB.z);',
      '  vec3 C = col * I * mask + vec3(1., .98, .95) * uB.x * front * (core * 1.4 + h1 * .9 + h2 * .35);',
      '  float A = clamp(I * mask + uB.x * front * (core + h1 * .6), 0., 1.);',
      '  /* ripple ring expanding from the start point */',
      '  if(uC.z > .001){ float rr = length(q - uO); float ringR = R * 1.1; float rg = exp(-pow((rr - ringR) / 26., 2.)) * uC.z * (1. - smoothstep(0., 1.4 * max(b.x, b.y), ringR)); C += vec3(1., .96, .92) * rg * .55; A = clamp(A + rg * .45, 0., 1.); }',
      '  float inside = 1. - smoothstep(-1., 1., d);',
      '  A *= inside * uC.w; C *= inside * uC.w;',
      '  gl_FragColor = vec4(min(C, vec3(A)), A);',
      '}'
    ].join(EDGE_NL);

    function edgeHexRGB(h) {
      return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    }
    var edgePaletteFlat = new Float32Array(EDGE_PALETTE.reduce(function (arr, hx) { return arr.concat(edgeHexRGB(hx)); }, []));

    function initEdgeGL() {
      if (!edgeCanvas || !edgeCanvas.getContext) return false;
      var gl = null;
      try {
        var opts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
        gl = edgeCanvas.getContext('webgl', opts) || edgeCanvas.getContext('experimental-webgl', opts);
      } catch (e) { gl = null; }
      if (!gl) return false;
      function mkShader(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          if (window.console) console.warn('world edge glow shader:', gl.getShaderInfoLog(sh));
          return null;
        }
        return sh;
      }
      var vs = mkShader(gl.VERTEX_SHADER, EDGE_VS);
      var fs = mkShader(gl.FRAGMENT_SHADER, EDGE_FS);
      if (!vs || !fs) return false;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var al = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(al);
      gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
      function loc(n) { return gl.getUniformLocation(prog, n); }
      edgeLoc = {
        uRes: loc('uRes'), uRect: loc('uRect'), uRad: loc('uRad'),
        uPal: loc('uPal[0]') || loc('uPal'),
        uA: loc('uA'), uB: loc('uB'), uC: loc('uC'), uW: loc('uW'), uSig: loc('uSig'), uO: loc('uO')
      };
      edgeGL = gl;
      edgeProg = prog;
      edgeBuf = buf;
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      return true;
    }

    /* 灯是柔光：按像素预算降采样绘制再拉伸铺满，满屏片元着色器也不掉帧 */
    function sizeEdgeCanvas() {
      if (!edgeCanvas || !edgeReady) return;
      var w = window.innerWidth, h = window.innerHeight;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var budget = w < 720 ? 650000 : 1300000;
      var scale = Math.max(0.4, Math.min(dpr, Math.sqrt(budget / Math.max(1, w * h))));
      edgeDPR = scale;
      var cw = Math.max(2, Math.round(w * scale)), ch = Math.max(2, Math.round(h * scale));
      if (edgeCanvas.width !== cw) edgeCanvas.width = cw;
      if (edgeCanvas.height !== ch) edgeCanvas.height = ch;
      if (edgeGL) edgeGL.viewport(0, 0, cw, ch);
    }

    /* 周长坐标（和着色器里的 perim() 同一套算法，JS 版用来算灯带按钮在周长上的位置） */
    function edgePerimJS(qx, qy, bx, by, r) {
      var cX = bx - r, cY = by - r;
      var qa = Math.PI * 0.5 * r;
      var L = 4 * cX + 4 * cY + 4 * qa;
      var kx = Math.max(-cX, Math.min(cX, qx));
      var ky = Math.max(-cY, Math.min(cY, qy));
      var dx = qx - kx, dy = qy - ky;
      if (Math.sqrt(dx * dx + dy * dy) < 1e-3) {
        var mx = cX - Math.abs(qx), my = cY - Math.abs(qy);
        if (mx < my) { dx = qx >= 0 ? 1 : -1; dy = 0; kx = qx >= 0 ? cX : -cX; ky = qy; }
        else { dx = 0; dy = qy >= 0 ? 1 : -1; ky = qy >= 0 ? cY : -cY; kx = qx; }
      }
      var a = Math.atan2(dy, dx);
      var atL = kx <= -cX + .01, atR = kx >= cX - .01, atT = ky <= -cY + .01, atB = ky >= cY - .01;
      if (atT && atR && dx > 0 && dy < 0) return cX + r * (a + Math.PI * .5);
      if (atB && atR && dx > 0 && dy > 0) return cX + qa + 2 * cY + r * a;
      if (atB && atL && dx < 0 && dy > 0) return 3 * cX + 2 * qa + 2 * cY + r * (a - Math.PI * .5);
      if (atT && atL && dx < 0 && dy < 0) return 3 * cX + 3 * qa + 4 * cY + r * (a + Math.PI);
      if (Math.abs(dy) >= Math.abs(dx)) { if (dy < 0) return kx < 0 ? L + kx : kx; return cX + 2 * qa + 2 * cY + (cX - kx); }
      if (dx > 0) return cX + qa + (ky + cY);
      return 3 * cX + 3 * qa + 2 * cY + (cY - ky);
    }

    function drawEdgeGlow(nowFrame) {
      if (!edgeReady || !edgeActive || !edgeGL) return;
      var gl = edgeGL;
      if (edgeFadeStart) {
        edgeAlpha = Math.max(0, 1 - (nowFrame - edgeFadeStart) / EDGE_FADE_MS);
        if (edgeAlpha <= 0) {
          edgeActive = false;
          edgeFadeStart = 0;
          edgeAlpha = 0;
          edgeCanvas.hidden = true;
          gl.clear(gl.COLOR_BUFFER_BIT);
          return;
        }
      }
      var w = window.innerWidth, h = window.innerHeight;
      var hw = w / 2, hh = h / 2;
      var rad = Math.min(46, Math.max(16, Math.min(w, h) * 0.034));       // 圆角（CSS px），和屏幕同圆角
      var k = edgeDPR;
      var cw = edgeCanvas.width, ch = edgeCanvas.height;
      var elapsed = Math.max(0, (nowFrame - edgeOnAt) / 1000);
      var revCss = reduce ? 1e7 : elapsed * EDGE_WAVE_SPEED;            // 波前已经走的距离
      var Lcss = 2 * w + 2 * h - 8 * rad + 2 * Math.PI * rad;             // 圆角矩形周长
      var flash = reduce ? 0 : Math.max(0, 1 - Math.max(0, revCss - Lcss * 0.5) / 500);

      /* 起点 = 灯带按钮中心；波前与水波纹都从这里出发 */
      var startX = w * 0.07, startY = h - 44;
      if (glowBtn) {
        var br = glowBtn.getBoundingClientRect();
        if (br.width > 0) { startX = br.left + br.width / 2; startY = br.top + br.height / 2; }
      }
      var s0 = edgePerimJS(startX - hw, startY - hh, hw, hh, rad);

      // 大屏上把光晕适当放大一点（参考项目是手机屏，光晕 9/26/70）
      var hs = Math.max(1, Math.min(1.6, Math.min(w, h) / 700));

      gl.viewport(0, 0, cw, ch);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(edgeProg);
      gl.uniform2f(edgeLoc.uRes, cw, ch);
      gl.uniform4f(edgeLoc.uRect, cw / 2, ch / 2, cw / 2, ch / 2);
      gl.uniform1f(edgeLoc.uRad, rad * k);
      gl.uniform3fv(edgeLoc.uPal, edgePaletteFlat);
      gl.uniform4f(edgeLoc.uA, reduce ? 0 : elapsed, reduce ? 0 : 0.08, revCss * k, s0 * k);
      gl.uniform4f(edgeLoc.uB, flash, 0, 1, reduce ? 0 : 1);
      gl.uniform4f(edgeLoc.uC, 0, 0, reduce ? 0 : 0.6, edgeAlpha);
      gl.uniform4f(edgeLoc.uW, 1, 0.75, 0.5, 0.32);
      gl.uniform4f(edgeLoc.uSig, 2.2 * hs * k, 9 * hs * k, 26 * hs * k, 70 * hs * k);
      gl.uniform2f(edgeLoc.uO, (startX - hw) * k, (startY - hh) * k);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    /* 灯带开关 */
    var glowBtn = document.getElementById('worldGlowBtn');
    var glowText = glowBtn ? glowBtn.querySelector('.world-glow-text') : null;

    function setGlow(on) {
      glowOn = on;
      overlay.classList.toggle('is-glow', on);
      if (glowBtn) glowBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (glowText) glowText.textContent = on ? '灯带 开' : '灯带 关';

      if (!edgeReady) edgeReady = initEdgeGL();
      if (!edgeReady) return;          // 没有 WebGL：保留原来的 CSS 灯带兜底

      if (!overlay.classList.contains('has-edge')) {
        overlay.classList.add('has-edge');   // 隐藏旧的 conic-gradient 两层灯带
        edgeCanvas.hidden = true;
      }
      if (on) {
        // 呼出：波前从灯带按钮处出发，绕屏幕边缘扩散一圈，随后常亮流动
        edgeOnAt = performance.now();
        edgeFadeStart = 0;
        edgeAlpha = 1;
        edgeActive = true;
        edgeCanvas.hidden = false;
        sizeEdgeCanvas();
      } else if (edgeActive && !edgeFadeStart) {
        // 熄灭：波前继续走，整条光 0.45s 淡出（参考项目同款节奏）
        edgeFadeStart = performance.now();
      }
    }

    if (glowBtn) {
      glowBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        setGlow(!glowOn);
      });
    }

    window.__worldGlow = {
      on: function () { return glowOn; },
      state: function () {
        return {
          ready: edgeReady, active: edgeActive, alpha: edgeAlpha, dpr: edgeDPR,
          canvasW: edgeCanvas ? edgeCanvas.width : 0, canvasH: edgeCanvas ? edgeCanvas.height : 0,
          onAt: edgeOnAt, fadeStart: edgeFadeStart
        };
      },
      toggle: function (v) { setGlow(v === undefined ? !glowOn : !!v); }
    };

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

    /* ---------- 手机端手势：双指缩放 / 单指拖动旋转 / 双击放大 ---------- */
    var touchMode = null;
    var touchX = 0;
    var touchY = 0;
    var touchMoved = 0;
    var pinchStartDist = 0;
    var pinchStartZoom = 1;
    var lastTapAt = 0;

    function touchDist(e) {
      var a = e.touches[0];
      var b = e.touches[1];
      var dx = a.clientX - b.clientX;
      var dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    overlay.addEventListener('touchstart', function (e) {
      if (Date.now() - openedAt < 260) return;

      if (e.touches.length === 2) {
        touchMode = 'pinch';
        pinchStartDist = touchDist(e);
        pinchStartZoom = zoomTarget;
        return;
      }

      if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lastTapAt < 300) {
          // 双击：在 1 倍和 1.9 倍之间切换
          zoomTarget = zoomTarget > 1.35 ? 1 : 1.9;
          lastTapAt = 0;
          suppressClickUntil = now + 400;
          return;
        }
        lastTapAt = now;

        touchMode = 'drag';
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        touchMoved = 0;
      }
    }, { passive: true });

    overlay.addEventListener('touchmove', function (e) {
      if (touchMode === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        if (pinchStartDist > 0) {
          var d = touchDist(e);
          zoomTarget = Math.min(2.6, Math.max(0.55, pinchStartZoom * (d / pinchStartDist)));
        }
        return;
      }

      if (touchMode === 'drag' && e.touches.length === 1) {
        e.preventDefault();
        var t = e.touches[0];
        var dx = t.clientX - touchX;
        var dy = t.clientY - touchY;
        touchX = t.clientX;
        touchY = t.clientY;
        touchMoved += Math.abs(dx) + Math.abs(dy);
        rotY += dx * 0.008;
        rotX = Math.max(-1.3, Math.min(1.3, rotX + dy * 0.006));
      }
    }, { passive: false });

    overlay.addEventListener('touchend', function (e) {
      if (touchMoved > 12) suppressClickUntil = Date.now() + 400;

      if (e.touches.length === 1) {
        // 从双指退成单指，接着当拖动
        touchMode = 'drag';
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        touchMoved = 0;
        return;
      }
      if (e.touches.length === 0) {
        touchMode = null;
        pinchStartDist = 0;
      }
    }, { passive: true });

    var closeBtn = document.getElementById('worldClose');
    if (closeBtn) {
      closeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeWorld();
      });
    }

    window.addEventListener('keydown', function (e) {
      if (!open || !(e.key === 'Escape' || e.key === 'Esc')) return;
      if (photoOpen) { closePhoto(); return; }
      closeWorld();
    });

    window.addEventListener('resize', function () {
      if (open) {
        if (photoOpen) closePhoto(true);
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

/* ---------- 🌍 world · 摄像头手势控制 ---------- */
(function initWorldGestures() {
  var btn = document.getElementById('worldGestureBtn');
  var camBox = document.getElementById('gestureCam');
  var video = document.getElementById('gestureVideo');
  var label = document.getElementById('gestureLabel');
  var canvas = document.getElementById('gestureCanvas');
  if (!btn || !camBox || !video || !label) return;
  var g2d = canvas && canvas.getContext ? canvas.getContext('2d') : null;

  var CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  var FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

  /* ---- 像素风环形进度（充电动画感） ---- */
  var loader = document.getElementById('glLoading');
  var dial = document.getElementById('glDial');
  var pctEl = document.getElementById('glPct');
  var SEGMENTS = 28;
  var segs = [];
  var loaderMinUntil = 0;

  (function buildDial() {
    if (!dial) return;
    for (var i = 0; i < SEGMENTS; i++) {
      var seg = document.createElement('span');
      seg.className = 'gl-seg';
      seg.style.setProperty('--a', (i * 360 / SEGMENTS) + 'deg');
      seg.style.setProperty('--i', String(i));
      dial.appendChild(seg);
      segs.push(seg);
    }
  })();

  function setProgress(pct) {
    pct = Math.max(0, Math.min(100, Number(pct) || 0));
    if (pctEl) pctEl.textContent = Math.round(pct) + '%';
    var filled = Math.round(pct / 100 * SEGMENTS);
    for (var i = 0; i < segs.length; i++) {
      var on = i < filled;
      segs[i].classList.toggle('is-on', on);
      segs[i].classList.toggle('is-head', on && i === filled - 1 && pct < 100);
    }
  }

  function showLoader() {
    if (!loader) return;
    loader.hidden = false;
    setProgress(0);
    loaderMinUntil = Date.now() + 700;
    window.requestAnimationFrame(function () { loader.classList.add('is-on'); });
  }

  function hideLoader() {
    if (!loader) return;
    setProgress(100);
    var wait = Math.max(0, loaderMinUntil - Date.now());
    window.setTimeout(function () {
      loader.classList.remove('is-on');
      window.setTimeout(function () { if (loader) loader.hidden = true; }, 380);
    }, wait);
  }

  var stream = null;
  var landmarker = null;
  var rafId = 0;
  var active = false;
  var busy = false;
  var lastVideoTime = -1;
  var lastDetectAt = 0;
  var stableName = 'none';
  var stableCount = 0;
  var currentName = 'none';

  /* 连续手势的中间状态 */
  var twoAnglePrev = null;
  var circlePts = [];
  var circleCooldown = 0;
  var pointDir = '';
  var pointStable = 0;
  var pointSince = 0;
  var poseName = '';
  var poseCount = 0;
  var poseSince = 0;
  var twoPrevAt = 0;
  var hadHands = false;
  var detectMs = 0;
  var lastDrawAt = 0;
  var lastActAt = 0;

  /* 喂给检测器的画面缩到 320×240：关键点本来就是归一化坐标，精度不受影响，
     但像素少了 4 倍，CPU 上跑识别能快一大截 */
  var FEED_W = 320;
  var FEED_H = 240;
  var feedCanvas = null;
  var feedCtx = null;

  function ensureFeed() {
    if (feedCanvas) return feedCanvas;
    feedCanvas = document.createElement('canvas');
    feedCanvas.width = FEED_W;
    feedCanvas.height = FEED_H;
    feedCtx = feedCanvas.getContext('2d', { alpha: false });
    return feedCanvas;
  }

  var LABELS = {
    none: '把手放进画面 · 也可点头 / 摇头',
    nod: '点头 · 放大面前的图片',
    shake: '摇头 · 返回上一步',
    open: '手掌张开 · 放大',
    fist: '握拳 · 缩小',
    'point-left': '指向左 · 向左转',
    'point-right': '指向右 · 向右转',
    'point-up': '指尖朝上 · 向上滚',
    'point-down': '指尖朝下 · 向下滚',
    twohand: '双手旋转',
    circle: '画圈 · 换材质',
    other: '换个手势试试'
  };

  /* 本地小提示：主脚本里的 showToast 不在这个作用域 */
  var toastEl = document.getElementById('toast');
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  var lastLabelName = '';

  function setLabel(name) {
    if (name === lastLabelName) return;
    lastLabelName = name;
    label.textContent = LABELS[name] || LABELS.other;
    label.classList.toggle('is-active', name !== 'none' && name !== 'other');
  }

  function setPressed(on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var t = btn.querySelector('.world-gesture-text');
    if (t) t.textContent = on ? '手势 开' : '手势 关';
    camBox.hidden = false;
    camBox.classList.toggle('is-on', on);
  }

  /* ---------- 头部动作识别（点头 / 摇头） ---------- */
  var faceLandmarker = null;
  var lastFaceAt = 0;
  var headState = { hasFace: false, lastSeen: 0, yaw: 0, pitch: 0 };

  /* 纯逻辑的头部位移检测器：输入归一化的 yaw / pitch，返回 'nod' / 'shake' 或 null。
     抽出来是为了能用合成数据自测（见 __gestureDebug.headFeed）。 */
  function makeHeadDetector(onEvent) {
    var yBase = 0, pBase = 0, ySm = 0, pSm = 0, has = false, last = 0;
    var nodState = 0, nodAt = 0;
    var shakeSide = 0, shakeAt = 0;
    var coolUntil = 0;
    var NOD_DOWN = 0.12, NOD_UP = 0.05, YAW_SIDE = 0.14;
    var HOLD = 1200, COOL = 1400;
    return {
      reset: function () { has = false; nodState = 0; shakeSide = 0; },
      feed: function (yaw, pitch, now) {
        if (typeof yaw !== 'number' || typeof pitch !== 'number' || !isFinite(yaw) || !isFinite(pitch)) return null;
        now = now || performance.now();
        if (!has) { has = true; ySm = yBase = yaw; pSm = pBase = pitch; last = now; return null; }
        ySm += (yaw - ySm) * 0.45;
        pSm += (pitch - pSm) * 0.45;
        yBase += (ySm - yBase) * 0.022;
        pBase += (pSm - pBase) * 0.022;
        if (now - last > 900) { nodState = 0; shakeSide = 0; }
        last = now;
        if (now < coolUntil) return null;
        var dy = ySm - yBase;
        var dp = pSm - pBase;
        var evt = null;
        // 点头：pitch 先明显偏出去，再回去
        if (nodState === 0) {
          if (Math.abs(dp) > NOD_DOWN) { nodState = 1; nodAt = now; }
        } else if (now - nodAt <= HOLD) {
          if (Math.abs(dp) < NOD_UP) { evt = 'nod'; coolUntil = now + COOL; nodState = 0; }
        } else { nodState = 0; }
        // 摇头：yaw 先偏向一边，再摆到另一边
        if (!evt) {
          if (shakeSide === 0) {
            if (dy > YAW_SIDE) { shakeSide = 1; shakeAt = now; }
            else if (dy < -YAW_SIDE) { shakeSide = -1; shakeAt = now; }
          } else if (now - shakeAt <= HOLD) {
            if ((shakeSide > 0 && dy < -YAW_SIDE) || (shakeSide < 0 && dy > YAW_SIDE)) {
              evt = 'shake'; coolUntil = now + COOL; shakeSide = 0;
            }
          } else { shakeSide = 0; }
        }
        if (evt && onEvent) onEvent(evt);
        return evt;
      }
    };
  }

  var headDetector = makeHeadDetector(function (evt) {
    var api = window.__worldGesture;
    if (!api || !api.isOpen || !api.isOpen()) return;
    if (evt === 'nod') {
      if (api.openFrontPhoto) api.openFrontPhoto();
      gestureFlash('nod');
    } else if (evt === 'shake') {
      if (api.back) api.back();
      gestureFlash('shake');
    }
  });

  /* BlazeFace 6 个关键点：[右眼, 左眼, 鼻尖, 嘴中心, 右耳, 左耳]
     用归一化比例算头部的偏转，与脸的大小 / 距离无关 */
  function faceRatios(kp) {
    if (!kp || kp.length < 4) return null;
    var aspect = FEED_W / FEED_H;
    var re = kp[0], le = kp[1], nose = kp[2], mouth = kp[3];
    var eyeDx = (le.x - re.x) * aspect, eyeDy = le.y - re.y;
    var eyeDist = Math.sqrt(eyeDx * eyeDx + eyeDy * eyeDy);
    var eyeMidX = (re.x + le.x) / 2;
    var eyeMidY = (re.y + le.y) / 2;
    var mouthDy = mouth.y - eyeMidY;
    if (eyeDist < 0.05 || Math.abs(mouthDy) < 0.03) return null;
    return {
      yaw: ((nose.x - eyeMidX) * aspect) / (eyeDist * 2),   // 左右转头
      pitch: (nose.y - eyeMidY) / mouthDy,                  // 上下点头
      size: eyeDist * 2
    };
  }

  function processFace(res, now) {
    var det = res && res.detections && res.detections[0];
    var kp = det && det.keypoints;
    if (!kp) {
      if (headState.hasFace && now - headState.lastSeen > 600) {
        headState.hasFace = false;
        headDetector.reset();
      }
      return;
    }
    var r = faceRatios(kp);
    if (!r) return;
    headState.hasFace = true;
    headState.lastSeen = now;
    headState.yaw = r.yaw;
    headState.pitch = r.pitch;
    headDetector.feed(r.yaw, r.pitch, now);
  }

  /* ---------- 关键点几何 ---------- */
  function dist(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function angleAt(a, b, c) {
    var v1x = a.x - b.x, v1y = a.y - b.y;
    var v2x = c.x - b.x, v2y = c.y - b.y;
    var n1 = Math.sqrt(v1x * v1x + v1y * v1y);
    var n2 = Math.sqrt(v2x * v2x + v2y * v2y);
    if (!n1 || !n2) return 180;
    var dot = (v1x * v2x + v1y * v2y) / (n1 * n2);
    return Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI;
  }

  function extended(lm, tip, pip, mcp) {
    return angleAt(lm[mcp], lm[pip], lm[tip]) > 155;
  }

  function handScale(lm) {
    var s = dist(lm[0], lm[9]);
    return s > 0.01 ? s : 0.1;
  }

  function classify(lm) {
    var idx = extended(lm, 8, 6, 5);
    var mid = extended(lm, 12, 10, 9);
    var ring = extended(lm, 16, 14, 13);
    var pink = extended(lm, 20, 18, 17);
    var count = (idx ? 1 : 0) + (mid ? 1 : 0) + (ring ? 1 : 0) + (pink ? 1 : 0);

    if (idx && !mid && !ring && !pink) {
      var dx = lm[8].x - lm[5].x;
      var dy = lm[8].y - lm[5].y;
      // 竖直方向优先：画面 y 向下为正，dy<0 就是指尖朝上
      if (Math.abs(dy) >= Math.abs(dx) * 1.2) {
        return dy < 0 ? 'point-up' : 'point-down';
      }
      // 原始画面没有镜像，所以「用户自己的左边」= 画面 x 正方向
      return dx > 0 ? 'point-left' : 'point-right';
    }

    if (count === 0) return 'fist';
    if (count >= 3) return 'open';
    return 'other';
  }

  /* ---------- 画圈识别 ---------- */
  function trackCircle(tip, now) {
    circlePts.push({ x: tip.x, y: tip.y, t: now });
    while (circlePts.length && now - circlePts[0].t > 1600) circlePts.shift();
    if (circlePts.length < 10 || now < circleCooldown) return;

    var minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (var i = 0; i < circlePts.length; i++) {
      if (circlePts[i].x < minX) minX = circlePts[i].x;
      if (circlePts[i].x > maxX) maxX = circlePts[i].x;
      if (circlePts[i].y < minY) minY = circlePts[i].y;
      if (circlePts[i].y > maxY) maxY = circlePts[i].y;
    }
    // 圈太小说明只是手抖
    if (maxX - minX < 0.07 || maxY - minY < 0.07) return;

    var turn = 0;
    for (var k = 1; k < circlePts.length - 1; k++) {
      var a = circlePts[k - 1], b = circlePts[k], c = circlePts[k + 1];
      var v1x = b.x - a.x, v1y = b.y - a.y;
      var v2x = c.x - b.x, v2y = c.y - b.y;
      turn += Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y);
    }

    if (Math.abs(turn) > 4.8) {
      var api = window.__worldGesture;
      if (api && api.nextMaterial) api.nextMaterial();
      circleCooldown = now + 1800;
      circlePts.length = 0;
      gestureFlash('circle');
    }
  }

  var flashUntil = 0;
  function gestureFlash(name) {
    setLabel(name);
    flashUntil = Date.now() + 900;
  }

  /* ---------- 关键点标注 ---------- */
  var CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17]
  ];

  var canvasW = 0;
  var canvasH = 0;

  /* 只有窗口尺寸变化时才量一次，避免每帧强制布局 */
  function sizeCanvas() {
    if (!canvas) return;
    var host = canvas.parentElement || canvas;
    var rect = host.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));
    if (w === canvasW && h === canvasH && canvas.width === w) return;
    canvasW = w;
    canvasH = h;
    canvas.width = w;
    canvas.height = h;
  }

  function drawHands(hands) {
    if (!g2d || !canvas) return;
    if (!canvasW) sizeCanvas();
    var w = canvas.width, h = canvas.height;
    g2d.clearRect(0, 0, w, h);
    if (!hands || !hands.length) return;

    for (var n = 0; n < hands.length; n++) {
      var lm = hands[n];
      var main = n === 0 ? '123, 240, 196' : '120, 200, 255';

      g2d.lineWidth = Math.max(1.2, w / 150);
      g2d.strokeStyle = 'rgba(' + main + ',.55)';
      g2d.beginPath();
      for (var c = 0; c < CONNECTIONS.length; c++) {
        var a = lm[CONNECTIONS[c][0]];
        var b = lm[CONNECTIONS[c][1]];
        g2d.moveTo(a.x * w, a.y * h);
        g2d.lineTo(b.x * w, b.y * h);
      }
      g2d.stroke();

      for (var i = 0; i < lm.length; i++) {
        var p = lm[i];
        var r = i === 4 || i === 8 ? Math.max(3, w / 46) : Math.max(2, w / 70);
        g2d.beginPath();
        g2d.arc(p.x * w, p.y * h, r, 0, Math.PI * 2);
        g2d.fillStyle = (i === 4 || i === 8) ? 'rgba(255,255,255,.95)' : 'rgba(' + main + ',.95)';
        g2d.fill();
      }
    }
  }

  /* ---------- 手势执行 ---------- */
  function handleSingle(lm, now) {
    var api = window.__worldGesture;
    if (!api) return;

    var name = classify(lm);
    var isPoint = name === 'point-up' || name === 'point-down' ||
                  name === 'point-left' || name === 'point-right';

    /* 方向稳定性：时间 + 帧数双条件；画圈时方向一直转，攒不够时间也不会误触发 */
    if (isPoint) {
      if (name === pointDir) pointStable += 1;
      else { pointDir = name; pointStable = 1; pointSince = now; }
    } else {
      pointDir = '';
      pointStable = 0;
      pointSince = 0;
    }

    /* 张手 / 握拳也要稳定：连续 2 帧或 ≥ 90ms 才切换，避免左右手抖动导致缩放方向乱跳 */
    var poseStable = false;
    if (name === 'open' || name === 'fist') {
      if (poseName === name) poseCount += 1;
      else { poseName = name; poseCount = 1; poseSince = now; }
      poseStable = poseCount >= 2 || (now - poseSince) >= 90;
    }

    if (isPoint) trackCircle(lm[8], now);
    else circlePts.length = 0;

    if (Date.now() > flashUntil) setLabel(name);
    var busyFlash = Date.now() < flashUntil;

    /* 指向类：稳定（≥ 2 帧 且 ≥ 100ms）后才动 */
    if (isPoint) {
      var pointReady = pointStable >= 2 && (now - pointSince) >= 100;
      if (busyFlash || !pointReady) {
        api.tiltSpeed(0);
        api.spinSpeed(0);
        api.zoomSpeed(0);
        lastActAt = 0;
        return;
      }

      if (name === 'point-up') {
        api.tiltSpeed(-0.75);       // 向上指 → 地球向上滚
        api.spinSpeed(0);
        api.zoomSpeed(0);
      } else if (name === 'point-down') {
        api.tiltSpeed(0.75);        // 向下指 → 地球向下滚
        api.spinSpeed(0);
        api.zoomSpeed(0);
      } else {
        api.tiltSpeed(0);
        api.spinSpeed(name === 'point-left' ? -0.75 : 0.75);
        api.zoomSpeed(0);
      }
      return;
    }

    /* 不是指向类：停掉滚动 */
    api.tiltSpeed(0);
    api.spinSpeed(0);
    lastActAt = 0;
    pointDir = '';
    pointStable = 0;
    pointSince = 0;

    if (busyFlash) { api.zoomSpeed(0); return; }
    if (name === 'open' && poseStable) api.zoomSpeed(0.13);        // 张开 · 放大
    else if (name === 'fist' && poseStable) api.zoomSpeed(-0.13);  // 握拳 · 缩小
    else if (name !== 'open' && name !== 'fist') api.zoomSpeed(0);
    // open/fist 但还没稳定：不刷新，等上一帧的速度 TTL 自然过期
  }

  function handleTwo(a, b) {
    var api = window.__worldGesture;
    if (!api) return;

    circlePts.length = 0;
    pointDir = '';
    pointStable = 0;
    pointSince = 0;
    if (window.__worldGesture) {
      window.__worldGesture.tiltSpeed(0);
      window.__worldGesture.zoomSpeed(0);
    }

    // 两只手腕连线的角度变化 → 转动地球（预览是镜像的，所以取反）
    var ang = Math.atan2(b[0].y - a[0].y, b[0].x - a[0].x);
    var nowMs = Date.now();
    if (twoAnglePrev !== null) {
      var d = ang - twoAnglePrev;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      var dtSec = twoPrevAt ? Math.max(0.03, (nowMs - twoPrevAt) / 1000) : 0.1;
      if (Math.abs(d) < 0.7) {
        // 把「每帧转了多少角」换算成角速度，交给渲染循环平滑积分
        api.spinSpeed(-d / dtSec * 1.7);
      } else {
        api.spinSpeed(0);
      }
    }
    twoAnglePrev = ang;
    twoPrevAt = nowMs;

    if (Date.now() > flashUntil) setLabel('twohand');
  }

  /* ---------- 主循环 ---------- */
  function tick() {
    if (!active) return;
    rafId = window.requestAnimationFrame(tick);

    if (!document.documentElement.classList.contains('world-open')) {
      stop();
      return;
    }
    if (!landmarker || video.readyState < 2) return;

    var now = performance.now();
    // 自适应节流：保证识别占用的 CPU 时间不超过约 40%，检测器越慢帧率越低
    var interval = Math.min(160, Math.max(50, detectMs * 2.6));
    if (now - lastDetectAt < interval) return;
    lastDetectAt = now;
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;

    var detectStart = performance.now();
    var result = null;
    var source = video;
    if (video.videoWidth) {
      var fc = ensureFeed();
      feedCtx.drawImage(video, 0, 0, FEED_W, FEED_H);
      source = fc;
    }
    try {
      result = landmarker.detectForVideo(source, now);
    } catch (e) {
      return;
    }
    // 头部（脸）识别：和手部互不依赖，手不在画面里也能点头 / 摇头
    if (faceLandmarker && now - lastFaceAt >= 90) {
      lastFaceAt = now;
      try {
        var faceRes = faceLandmarker.detectForVideo(source, now);
        processFace(faceRes, now);
      } catch (e2) {}
    }
    detectMs = detectMs ? detectMs * 0.75 + (performance.now() - detectStart) * 0.25 : (performance.now() - detectStart);

    var hands = (result && result.landmarks) ? result.landmarks : [];
    if (now - lastDrawAt > 70) {
      lastDrawAt = now;
      drawHands(hands);
    }

    if (!hands.length) {
      twoAnglePrev = null;
      circlePts.length = 0;
      pointDir = '';
      pointStable = 0;
      // 只在「刚才还有手」时清零一次，别每帧都把惯性抹掉
      if (hadHands) {
        hadHands = false;
        if (window.__worldGesture) {
          window.__worldGesture.tiltSpeed(0);
          window.__worldGesture.spinSpeed(0);
          window.__worldGesture.zoomSpeed(0);
        }
      }
      if (Date.now() > flashUntil) setLabel('none');
      return;
    }

    hadHands = true;

    if (hands.length >= 2) {
      handleTwo(hands[0], hands[1]);
    } else {
      twoAnglePrev = null;
      handleSingle(hands[0], now);
    }
  }

  function stop() {
    active = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (stream) {
      stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      stream = null;
    }
    video.srcObject = null;
    if (g2d && canvas) g2d.clearRect(0, 0, canvas.width, canvas.height);
    lastVideoTime = -1;
    lastDetectAt = 0;
    stableCount = 0;
    currentName = 'none';
    twoAnglePrev = null;
    circlePts.length = 0;
    pointDir = '';
    pointStable = 0;
    if (window.__worldGesture) {
      window.__worldGesture.tiltSpeed(0);
      window.__worldGesture.spinSpeed(0);
      window.__worldGesture.zoomSpeed(0);
    }
    headDetector.reset();
    headState.hasFace = false;
    setPressed(false);
    camBox.classList.remove('is-on');
    window.setTimeout(function () { if (!active) camBox.hidden = true; }, 320);
    setLabel('none');
    label.textContent = '已关闭';
  }

  function withTimeout(promise, ms, tag) {
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        window.setTimeout(function () { reject(new Error('timeout:' + tag)); }, ms);
      })
    ]);
  }

  /* 先用 GPU 跑，初始化超时 / 失败就退回 CPU（有些机器 / 浏览器没有可用的 GPU 推理） */
  async function createWithFallback(tag, make) {
    try {
      return await withTimeout(make('GPU'), 20000, tag);
    } catch (e) {
      return await withTimeout(make('CPU'), 30000, tag + '-cpu');
    }
  }

  async function fetchModel(url, name) {
    var res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('model http ' + res.status);

    var total = +(res.headers.get('content-length') || 0);
    if (!res.body || !res.body.getReader) {
      return new Uint8Array(await res.arrayBuffer());
    }

    var reader = res.body.getReader();
    var chunks = [];
    var received = 0;
    var lastPct = -1;

    while (true) {
      var step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      received += step.value.length;
      if (total) {
        var pct = Math.floor(received / total * 100);
        if (pct !== lastPct && pct % 2 === 0) {
          lastPct = pct;
          label.textContent = (name || '正在加载模型') + ' ' + pct + '%';
          setProgress(pct);
        }
      }
    }

    var out = new Uint8Array(received);
    var offset = 0;
    for (var i = 0; i < chunks.length; i++) {
      out.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return out;
  }

  async function start() {
    if (busy) return;
    busy = true;
    setPressed(true);
    setLabel('none');
    label.textContent = '正在请求摄像头…';
    showLoader();

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
        audio: false
      });
    } catch (e) {
      busy = false;
      hideLoader();
      setPressed(false);
      camBox.hidden = true;
      toast(e && e.name === 'NotAllowedError' ? '摄像头权限被拒绝' : '无法打开摄像头');
      return;
    }

    video.srcObject = stream;
    try { await video.play(); } catch (e) {}
    sizeCanvas();
    window.setTimeout(sizeCanvas, 300);

    label.textContent = '正在加载手势模型 0%';

    try {
      var vision = await withTimeout(import(CDN + '/vision_bundle.mjs'), 25000, 'import');
      var fileset = await withTimeout(vision.FilesetResolver.forVisionTasks(CDN + '/wasm'), 25000, 'wasm');
      var modelBuffer = await withTimeout(fetchModel(MODEL, '正在加载手势模型'), 120000, 'download');
      label.textContent = '正在启动识别引擎…';

      landmarker = await createWithFallback('model', function (delegate) {
        return vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetBuffer: modelBuffer, delegate: delegate },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });
      });

      // 头部识别模型（点头 / 摇头）：失败也不影响手部手势
      if (!faceLandmarker) {
        try {
          label.textContent = '正在加载头部模型 0%';
          setProgress(0);
          var faceBuffer = await withTimeout(fetchModel(FACE_MODEL, '正在加载头部模型'), 120000, 'face-download');
          label.textContent = '正在启动识别引擎…';
          faceLandmarker = await createWithFallback('face-model', function (delegate) {
            return vision.FaceDetector.createFromOptions(fileset, {
              baseOptions: { modelAssetBuffer: faceBuffer, delegate: delegate },
              runningMode: 'VIDEO',
              minDetectionConfidence: 0.5
            });
          });
        } catch (e) {
          faceLandmarker = null;
        }
      }
    } catch (e) {
      busy = false;
      hideLoader();
      stop();
      toast(e && /timeout/.test(String(e.message)) ? '手势模型下载超时，请检查网络' : '手势模型加载失败，请检查网络');
      return;
    }

    // 预热一帧：首次推理最慢，趁加载环还在时先跑掉
    try {
      var warm = ensureFeed();
      var wctx = warm.getContext('2d');
      wctx.fillStyle = '#000';
      wctx.fillRect(0, 0, FEED_W, FEED_H);
      landmarker.detectForVideo(warm, performance.now());
      if (faceLandmarker) faceLandmarker.detectForVideo(warm, performance.now());
    } catch (e) {}

    busy = false;
    active = true;
    hideLoader();
    setLabel('none');
    label.textContent = LABELS.none;
    tick();
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (active) stop();
    else start();
  });

  camBox.addEventListener('click', function (e) { e.stopPropagation(); });
  window.addEventListener('resize', function () { if (active) sizeCanvas(); }, { passive: true });

  /* 便于调试：外部可以拿分类器喂合成关键点 */
  window.__gestureDebug = {
    classify: classify, angleAt: angleAt, dist: dist, draw: drawHands, canvas: canvas,
    track: trackCircle, two: handleTwo, single: handleSingle,
    makeHeadDetector: makeHeadDetector,
    faceRatios: faceRatios,
    headState: headState,
    /* 用合成数据喂头部检测器，会走真实的「点头→放大 / 摇头→返回」逻辑 */
    headFeed: function (yaw, pitch, now) { return headDetector.feed(yaw, pitch, now); },
    stats: function () {
      return {
        detectMs: Math.round(detectMs), active: active,
        faceReady: !!faceLandmarker, hasFace: headState.hasFace,
        yaw: headState.yaw, pitch: headState.pitch
      };
    }
  };

  /* world 打开时：如果之前已经授权过摄像头，就直接开始；
     否则让按钮闪一下引导用户点 */
  function highlight() {
    btn.classList.add('is-hint');
    window.setTimeout(function () { btn.classList.remove('is-hint'); }, 3200);
  }

  function maybeAutoStart() {
    if (active || busy) return;
    if (!navigator.mediaDevices || !navigator.permissions) { highlight(); return; }
    navigator.permissions.query({ name: 'camera' }).then(function (st) {
      if (st.state === 'granted') start();
      else highlight();
    }).catch(highlight);
  }

  /* world 关闭时收工；打开时尝试自动开始 */
  var wasOpen = false;
  var observer = new MutationObserver(function () {
    var open = document.documentElement.classList.contains('world-open');
    if (open === wasOpen) return;
    wasOpen = open;
    if (open) {
      window.setTimeout(maybeAutoStart, 900);
    } else if (active || stream || busy) {
      busy = false;
      stop();
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
})();
