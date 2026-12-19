  /* ---------- 悄悄话模块（按需加载） ----------
     源码里没有任何名字/回复明文，数据编码存放、匹配走哈希。
     修改内容：编辑 _build_whisper.py 里的 SCREENS 后重新构建。
  ------------------------------------------------------------- */
  var PAYLOAD_KEY = 'lpc-secret-2026';
  var PAYLOAD = 'F1IQD0keQUZRRxwBCQYBTkpByM7JhOjiVgEQUQRVWhFaGkBHWVCN24Lbp53TyNmGg8VHT1ABRBoKAQIHVFJZD5vKzJvy28iWmdeY2lJPD0IGUkpdRx9TEggUhN/MxOTKhtbMkYOEEh4UXBMCS0sHAUFHTg/an53f+9+GidqAzcRHWA8GUgEGDRVSTlFfQZfoww8eEgBUXUJXGkFWQUhHkbuu1p6UivjyxfnUiuDUkJSC16iyHAkXRRwLhuLyVgEQVlEOCkFVTEdHWVA6K19dXVNYDxU8clFJQRRVFRRWBgdUTkpBciwXDB8EGk5Xb20UEVxBWVFfGFAREVVGEggUivjyyOX5hd7HkJCSEh4UBBkNWVFfQZrYz8WVltaN15bnopbB55fgx8SlnRBLEQ==';

  (function initWhisper() {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function unpackPayload(str) {
      try {
        var bin = atob(str);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i) ^ PAYLOAD_KEY.charCodeAt(i % PAYLOAD_KEY.length);
        }
        return JSON.parse(new TextDecoder('utf-8').decode(bytes));
      } catch (e) { return {}; }
    }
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

    /* 打开 / 关闭：从悄悄话入口放大出来，关闭时缩回入口（0.3s，和照片、标签弹窗同一套缓动） */
    var flipCard = modal.querySelector('.whisper-card');
    var FLIP_DURATION = 300;
    var FLIP_EASE_OUT = 'cubic-bezier(.16, .84, .28, 1)';
    var FLIP_EASE_IN = 'cubic-bezier(.5, 0, .75, .2)';
    var flipOriginEl = null;
    var closeFlipTimer = 0;

    var THRESHOLD = 240;
    var acc = 0;
    var isOpen = false;
    var lastTouchY = null;
    var particles = [];
    var raf = null;
    var ctx = canvas ? canvas.getContext('2d') : null;
    var COLORS = ['#7FF3C0', '#B8F26B', '#FFFFFF', '#F5B740', '#FF8B96'];

    var CONFIG = unpackPayload(PAYLOAD);
    var SCREENS = (CONFIG && CONFIG.s) || {};
    var ROMANCE_TEXT = (CONFIG && CONFIG.t && CONFIG.t.text) || '';
    var ROMANCE_HINT = (CONFIG && CONFIG.t && CONFIG.t.hint) || '';;

    function normalize(text) {
      return String(text || '')
        .replace(/\s+/g, '')
        .replace(/[，。！？、,.!?~～:：;；"'“”‘’()（）]/g, '')
        .toLowerCase();
    }

    function findScreen(text) {
      var key = normalize(text);
      if (!key) return null;
      var hash = hashKey(key);
      return Object.prototype.hasOwnProperty.call(SCREENS, hash) ? SCREENS[hash] : null;
    }

    function hashKey(str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
      }
      return ('00000000' + h.toString(16)).slice(-8);
    }

    function api() {
      return { close: closeWhisper, reset: resetWhisper, open: openWhisper };
    }

    function renderScreen(screen) {
      // 先记下「说给我听」按钮的位置，回复要从这里弹出来
      var submitBtn = form ? form.querySelector('.whisper-submit') : null;
      var origin = submitBtn ? submitBtn.getBoundingClientRect() : null;

      if (screen === '__romance__') {
        if (form) form.hidden = true;
        if (questionEl) questionEl.hidden = true;
        if (hintEl) hintEl.hidden = true;
        if (errorEl) errorEl.hidden = true;
        startRomance(api());
        return;
      }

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
          '<span class="romance-hint"></span>' +
        '</div>';
      document.body.appendChild(layer);
      var hintEl2 = layer.querySelector('.romance-hint');
      if (hintEl2) hintEl2.textContent = ROMANCE_HINT;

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
      var text = ROMANCE_TEXT;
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

    function flipTransform(from, to) {
      /* 悄悄话入口是一条很宽的横条（比卡片还宽），所以取宽、高两个比例里更小的那个当起始缩放，
         这样卡片是从横条中间“长”出来的，而不是原尺寸平移 */
      var scale = Math.max(0.05, Math.min(1, from.width / Math.max(1, to.width), from.height / Math.max(1, to.height)));
      var dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      return 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
    }

    function resetFlipStyle() {
      if (!flipCard) return;
      flipCard.style.transition = '';
      flipCard.style.transform = '';
      flipCard.style.transformOrigin = '';
      flipCard.style.opacity = '';
      flipCard.style.willChange = '';
    }

    function openWhisper() {
      if (isOpen) return;
      var origin = openBtn || document.getElementById('whisperEntry');
      var originRect = origin ? origin.getBoundingClientRect() : null;
      if (closeFlipTimer) { window.clearTimeout(closeFlipTimer); closeFlipTimer = 0; }
      resetFlipStyle();

      isOpen = true;
      modal.hidden = false;
      document.body.classList.add('is-whisper-open');
      document.documentElement.classList.add('whisper-lock');
      resetWhisper();
      startConfetti();
      fitViewport();

      flipOriginEl = origin || null;
      if (reduceMotion || !flipCard || !originRect || originRect.width <= 0) return;

      // 终态先以「无过渡」挂上，量出卡片最终位置和大小
      flipCard.style.transition = 'none';
      flipCard.style.transform = 'none';
      flipCard.style.opacity = '1';
      var target = flipCard.getBoundingClientRect();
      if (!target.width) return;

      // 瞬移到入口按钮的位置和大小
      flipCard.style.transformOrigin = 'center center';
      flipCard.style.willChange = 'transform';
      flipCard.style.transform = flipTransform(originRect, target);
      flipCard.style.opacity = '0';
      void flipCard.offsetWidth;

      // 下一帧开始过渡：0.3s 先快后慢
      window.requestAnimationFrame(function () {
        flipCard.style.transition =
          'transform ' + FLIP_DURATION + 'ms ' + FLIP_EASE_OUT + ', opacity ' + FLIP_DURATION + 'ms ease';
        flipCard.style.transform = 'none';
        flipCard.style.opacity = '1';
        window.setTimeout(function () { if (isOpen) flipCard.style.willChange = ''; }, FLIP_DURATION + 60);
      });
    }

    function closeWhisper() {
      if (!isOpen) return;
      isOpen = false;
      cancelFly();
      endRomance();
      if (closeFlipTimer) { window.clearTimeout(closeFlipTimer); closeFlipTimer = 0; }

      function finish() {
        modal.hidden = true;
        document.body.classList.remove('is-whisper-open');
        document.documentElement.classList.remove('whisper-lock');
        modal.style.height = '';
        modal.style.top = '';
        stopConfetti();
        acc = 0;
        setProgress(0);
        resetFlipStyle();
        flipOriginEl = null;
        closeFlipTimer = 0;
      }

      var origin = flipOriginEl || openBtn || document.getElementById('whisperEntry');
      var originRect = origin ? origin.getBoundingClientRect() : null;
      var cardRect = flipCard ? flipCard.getBoundingClientRect() : null;

      if (reduceMotion || !flipCard || !originRect || !cardRect || originRect.width <= 0 || cardRect.width <= 0) {
        finish();
        return;
      }

      // 反向：从卡片此刻的位置缩回入口按钮此刻的位置（0.3s 先慢后快）
      flipCard.style.transition = 'none';
      flipCard.style.transform = 'none';
      flipCard.style.opacity = '1';
      void flipCard.offsetWidth;
      flipCard.style.transformOrigin = 'center center';
      flipCard.style.willChange = 'transform';
      flipCard.style.transition =
        'transform ' + FLIP_DURATION + 'ms ' + FLIP_EASE_IN + ', opacity ' + FLIP_DURATION + 'ms ease';
      flipCard.style.transform = flipTransform(originRect, cardRect);
      flipCard.style.opacity = '0';

      closeFlipTimer = window.setTimeout(finish, FLIP_DURATION + 20);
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
      return window.innerHeight + window.scrollY >= doc.scrollHeight - 24;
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
    window.Whisper = { open: openWhisper, close: closeWhisper };
  })();
