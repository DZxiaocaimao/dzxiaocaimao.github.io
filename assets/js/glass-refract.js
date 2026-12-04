/* =========================================================
   液态玻璃 · 真实折射层（参考 shuding/liquid-glass 的 SVG 位移贴图思路）
   ---------------------------------------------------------
   原理：
   1. 按元素尺寸 + 圆角，用「圆角矩形 SDF」算出一张位移贴图；
      R 通道存 x 位移、G 通道存 y 位移（以 127.5 为中点）
   2. 写进 <feImage>，交给 <feDisplacementMap>（xChannelSelector=R, yChannelSelector=G）
   3. 元素的 backdrop-filter = url(#filter) blur() saturate() …
      → 玻璃边缘会把背后的画面「折」一下，而不是单纯的模糊

   只在 body.glass 下启用；不支持、低配、窄屏时自动不启用。
   ========================================================= */
(function () {
  'use strict';

  var SUPPORTED = (function () {
    try {
      return window.CSS && CSS.supports && (
        CSS.supports('backdrop-filter', 'url(#a) blur(1px)') ||
        CSS.supports('-webkit-backdrop-filter', 'url(#a) blur(1px)')
      );
    } catch (e) { return false; }
  })();

  /* 每类元素：圆角用计算值的；band = 折射带宽度(px)，strength = 最大位移(px)
     chroma = 色散强度（边缘 RGB 分离，0 表示不做） */
  var TARGETS = [
    { sel: '.site-header',            band: 14, strength: 13, chroma: 0.12, extra: 'blur(7px) saturate(190%) brightness(1.03)' },
    { sel: '.nav a.nav-cta',          band: 8,  strength: 6,  extra: 'blur(10px) saturate(190%) brightness(1.04)' },
    { sel: '.resume-btn',             band: 8,  strength: 6,  extra: 'blur(12px) saturate(180%) brightness(1.04)' },
    { sel: '.float-tag',              band: 9,  strength: 7,  extra: 'blur(10px) saturate(200%) brightness(1.06)' },
    { sel: '.portrait-card',          band: 16, strength: 12, extra: 'blur(18px) saturate(200%) brightness(1.05)' },
    { sel: '.like-btn',               band: 8,  strength: 6,  extra: 'blur(10px) saturate(200%) brightness(1.06)' },
    { sel: '.btn-ghost',              band: 8,  strength: 6,  extra: 'blur(12px) saturate(190%) brightness(1.04)' },
    { sel: '.project',                band: 14, strength: 11, extra: 'blur(16px) saturate(190%) brightness(1.05)' },
    { sel: '.project-card',           band: 14, strength: 11, extra: 'blur(16px) saturate(190%) brightness(1.05)' },
    { sel: '.skill-card',             band: 12, strength: 9,  extra: 'blur(14px) saturate(190%) brightness(1.05)' },
    { sel: '.info-card',              band: 14, strength: 10, extra: 'blur(16px) saturate(190%) brightness(1.05)' },
    { sel: '.quote',                  band: 14, strength: 10, extra: 'blur(16px) saturate(190%) brightness(1.05)' },
    { sel: '.specs > div',            band: 10, strength: 8,  extra: 'blur(12px) saturate(190%) brightness(1.05)' },
    { sel: '.shot',                   band: 10, strength: 8,  extra: 'blur(12px) saturate(190%) brightness(1.05)' },
    { sel: '.role',                   band: 10, strength: 8,  extra: 'blur(12px) saturate(190%) brightness(1.05)' },
    { sel: '.glass-switch-btn',       band: 12, strength: 9,  extra: 'blur(14px) saturate(200%) brightness(1.06)' },
    { sel: '.life-more-btn',          band: 8,  strength: 6,  extra: 'blur(12px) saturate(200%) brightness(1.06)' },
    { sel: '.world-glow-btn',         band: 6,  strength: 5,  extra: 'blur(10px) saturate(180%) brightness(1.04)' },
    { sel: '.world-mat-btn',          band: 6,  strength: 5,  extra: 'blur(10px) saturate(180%) brightness(1.04)' },
    { sel: '.world-gesture-btn',      band: 6,  strength: 5,  extra: 'blur(10px) saturate(180%) brightness(1.04)' },
    { sel: '.contact-card',           band: 18, strength: 12, extra: 'blur(20px) saturate(170%) brightness(1.02)' },
    { sel: '.gb-item',                band: 10, strength: 8,  extra: 'blur(14px) saturate(180%) brightness(1.04)' }
  ];

  var MAX_ELEMENTS = 30;
  var MAX_MAP_PIXELS = 46000;    /* 位移贴图像素上限：按面积控制，长条元素也能保住纵向精度 */
  var MAX_MAP_SIDE = 520;
  var MAX_ACTIVE = 16;           /* 同时激活（已建滤镜）的元素上限 */

  /* 手机 / 低配：贴图更小、元素更少、关掉色散 */
  var LITE = (window.matchMedia && window.matchMedia('(max-width: 719px)').matches) ||
             (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  if (LITE) {
    MAX_MAP_PIXELS = 13000;
    MAX_MAP_SIDE = 260;
    MAX_ACTIVE = 7;
    MAX_ELEMENTS = 16;
  }

  /* ?refract=0 可以直接关掉折射，方便在同一个页面里做 A/B 对比 */
  var FORCED_OFF = /[?&]refract=0\b/.test(location.search);

  var defsHost = null;
  var uid = 0;
  var entries = [];              /* { el, cfg, filterId, sig, observer } */
  var activeCount = 0;
  var started = false;
  var io = null;
  var resizeTimer = 0;
  var stats = { built: 0, skipped: 0, ms: 0 };

  /* ---------- 数学工具 ---------- */
  function smoothStep(a, b, t) {
    t = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  function hypot(x, y) { return Math.sqrt(x * x + y * y); }

  function sdRoundRect(px, py, hw, hh, r) {
    var qx = Math.abs(px) - hw + r;
    var qy = Math.abs(py) - hh + r;
    return Math.min(Math.max(qx, qy), 0) + hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
  }

  /* SDF 的数值梯度 = 指向外侧的单位法线 */
  function sdNormal(px, py, hw, hh, r) {
    var e = 0.75;
    var gx = sdRoundRect(px + e, py, hw, hh, r) - sdRoundRect(px - e, py, hw, hh, r);
    var gy = sdRoundRect(px, py + e, hw, hh, r) - sdRoundRect(px, py - e, hw, hh, r);
    var l = hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  }

  /* ---------- 生成位移贴图 ---------- */
  function buildMap(elW, elH, radiusPx, bandPx, strengthPx) {
    var t0 = performance.now();

    var shrink = Math.min(
      1,
      Math.sqrt(MAX_MAP_PIXELS / Math.max(1, elW * elH)),
      MAX_MAP_SIDE / Math.max(elW, elH)
    );
    var w = Math.max(6, Math.round(elW * shrink));
    var h = Math.max(6, Math.round(elH * shrink));
    var stretch = elW / w;                       /* 贴图像素 → CSS px */

    var px2 = new Float32Array(w * h);           /* x 位移（贴图像素） */
    var py2 = new Float32Array(w * h);
    var maxD = 0;

    var hw = elW / 2;
    var hh = elH / 2;
    var r = Math.max(0, Math.min(radiusPx, hw, hh));
    var band = Math.max(1, bandPx);

    for (var y = 0; y < h; y++) {
      var cy = (y + 0.5) * stretch - hh;
      for (var x = 0; x < w; x++) {
        var cx = (x + 0.5) * stretch - hw;
        var d = sdRoundRect(cx, cy, hw, hh, r);      /* 内部为负 */

        /* 越靠近边缘越大，且往内收得更紧：平方让折射集中在边缘一圈 */
        var t = smoothStep(-band, 0, d);
        t = t * t;

        var i = y * w + x;
        if (t <= 0.0005) { px2[i] = 0; py2[i] = 0; continue; }

        var n = sdNormal(cx, cy, hw, hh, r);
        /* 负号：沿法线向内取样 → 边缘把外侧画面「拉进来」，形成镜片厚边 */
        var mx = -n[0] * t * strengthPx;
        var my = -n[1] * t * strengthPx;

        px2[i] = mx / stretch;
        py2[i] = my / stretch;
        if (Math.abs(px2[i]) > maxD) maxD = Math.abs(px2[i]);
        if (Math.abs(py2[i]) > maxD) maxD = Math.abs(py2[i]);
      }
    }

    maxD = Math.max(maxD, 0.001);

    var cvs = document.createElement('canvas');
    cvs.width = w;
    cvs.height = h;
    var ctx = cvs.getContext('2d');
    var img = ctx.createImageData(w, h);
    var data = img.data;
    for (var k = 0; k < w * h; k++) {
      data[k * 4] = px2[k] / maxD * 127.5 + 127.5;
      data[k * 4 + 1] = py2[k] / maxD * 127.5 + 127.5;
      data[k * 4 + 2] = 0;
      data[k * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    stats.ms += performance.now() - t0;

    return {
      href: cvs.toDataURL(),
      /* feDisplacementMap 的 scale 以 CSS px 计：贴图位移 × 拉伸倍数 × 2（因为编码除以了 2*maxD） */
      scale: maxD * 2 * stretch
    };
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, String(attrs[k]));
    }
    return el;
  }

  /* 单通道分离矩阵 */
  var CH_R = '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0';
  var CH_G = '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0';
  var CH_B = '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0';

  /* ---------- 建滤镜 ---------- */
  function makeFilter(elW, elH, radiusPx, cfg) {
    var map = buildMap(elW, elH, radiusPx, cfg.band, cfg.strength);
    var id = 'lq-' + (++uid);

    var filter = svgEl('filter', {
      id: id,
      filterUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB',
      x: 0, y: 0, width: elW, height: elH
    });

    filter.appendChild(svgEl('feImage', {
      href: map.href, x: 0, y: 0, width: elW, height: elH, result: 'map'
    }));

    var disp = function (input, scale, result) {
      return svgEl('feDisplacementMap', {
        in: input, in2: 'map',
        xChannelSelector: 'R', yChannelSelector: 'G',
        scale: scale.toFixed(2), result: result
      });
    };

    if (cfg.chroma && !LITE) {
      /* 三个通道用略有差异的位移量，边缘就会出现彩虹色散 */
      var c = cfg.chroma;
      filter.appendChild(svgEl('feColorMatrix', { in: 'SourceGraphic', type: 'matrix', values: CH_R, result: 'chR' }));
      filter.appendChild(disp('chR', map.scale * (1 + c), 'dR'));
      filter.appendChild(svgEl('feColorMatrix', { in: 'SourceGraphic', type: 'matrix', values: CH_G, result: 'chG' }));
      filter.appendChild(disp('chG', map.scale, 'dG'));
      filter.appendChild(svgEl('feColorMatrix', { in: 'SourceGraphic', type: 'matrix', values: CH_B, result: 'chB' }));
      filter.appendChild(disp('chB', map.scale * (1 - c), 'dB'));

      filter.appendChild(svgEl('feBlend', { in: 'dR', in2: 'dG', mode: 'screen', result: 'rg' }));
      filter.appendChild(svgEl('feBlend', { in: 'rg', in2: 'dB', mode: 'screen', result: 'rgb' }));
      /* 补回不透明度 */
      filter.appendChild(svgEl('feComposite', { in: 'rgb', in2: 'SourceGraphic', operator: 'in', result: 'out' }));
    } else {
      filter.appendChild(disp('SourceGraphic', map.scale, 'out'));
    }

    defsHost.appendChild(filter);
    stats.built += 1;
    return id;
  }

  function removeFilter(id) {
    var f = defsHost && defsHost.querySelector('#' + id);
    if (f) f.parentNode.removeChild(f);
  }

  /* ---------- 给元素上滤镜 ---------- */
  function applyTo(entry) {
    var el = entry.el;
    if (entry.filterId) return;

    var rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;
    if (activeCount >= MAX_ACTIVE) { stats.skipped += 1; return; }

    var cs = getComputedStyle(el);
    var radius = parseFloat(cs.borderTopLeftRadius) || 0;

    var id = makeFilter(rect.width, rect.height, radius, entry.cfg);
    var chain = 'url(#' + id + ') ' + entry.cfg.extra;

    entry.filterId = id;
    entry.sig = Math.round(rect.width) + 'x' + Math.round(rect.height) + '@' + Math.round(radius);
    entry.el.style.setProperty('-webkit-backdrop-filter', chain);
    entry.el.style.setProperty('backdrop-filter', chain);
    entry.el.classList.add('rg-on');
    activeCount += 1;
  }

  function clearEntry(entry) {
    if (!entry.filterId) return;
    entry.el.style.removeProperty('-webkit-backdrop-filter');
    entry.el.style.removeProperty('backdrop-filter');
    entry.el.classList.remove('rg-on');
    removeFilter(entry.filterId);
    entry.filterId = null;
    entry.sig = '';
    activeCount = Math.max(0, activeCount - 1);
  }

  function resetAll() {
    entries.forEach(clearEntry);
    activeCount = 0;
  }

  function rebuildIfResized() {
    entries.forEach(function (entry) {
      if (!entry.filterId) return;
      var rect = entry.el.getBoundingClientRect();
      var cs = getComputedStyle(entry.el);
      var radius = parseFloat(cs.borderTopLeftRadius) || 0;
      var sig = Math.round(rect.width) + 'x' + Math.round(rect.height) + '@' + Math.round(radius);
      if (sig !== entry.sig) {
        clearEntry(entry);
        applyTo(entry);
      }
    });
  }

  /* ---------- 生命周期 ---------- */
  function collect() {
    entries = [];
    var seen = {};
    TARGETS.forEach(function (cfg) {
      var list = document.querySelectorAll(cfg.sel);
      for (var i = 0; i < list.length && entries.length < MAX_ELEMENTS; i++) {
        var el = list[i];
        if (seen[el]) continue;
        seen[el] = 1;
        entries.push({ el: el, cfg: cfg, filterId: null, sig: '' });
      }
    });
  }

  function observe() {
    if (!('IntersectionObserver' in window)) {
      entries.forEach(applyTo);
      return;
    }
    io = new IntersectionObserver(function (records) {
      records.forEach(function (r) {
        if (!r.isIntersecting) return;
        var entry = entries.filter(function (e) { return e.el === r.target; })[0];
        if (entry) applyTo(entry);
      });
    }, { rootMargin: '240px 0px' });

    entries.forEach(function (e) { io.observe(e.el); });
  }

  function isGlassOn() {
    if (FORCED_OFF) return false;
    return document.body && document.body.classList.contains('glass') &&
           !document.body.classList.contains('glass-lite');
  }

  function enable() {
    if (started || !SUPPORTED) return !started;
    if (!isGlassOn()) return false;

    if (!defsHost) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('id', 'lq-defs');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:-1';
      var defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      svg.appendChild(defs);
      document.body.appendChild(svg);
      defsHost = defs;
    }

    started = true;
    stats = { built: 0, skipped: 0, ms: 0 };
    collect();
    observe();
    return true;
  }

  function disable() {
    if (!started) return;
    started = false;
    if (io) { io.disconnect(); io = null; }
    resetAll();
    entries = [];
    if (defsHost) {
      defsHost.innerHTML = '';
    }
  }

  function sync() {
    if (isGlassOn()) enable();
    else disable();
  }

  /* 玻璃开关是给 body 换 class，这里监听 */
  function watch() {
    if (!document.body) return;
    var mo = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        if (records[i].attributeName === 'class') { sync(); return; }
      }
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (started) rebuildIfResized();
      }, 240);
    }, { passive: true });
  }

  /* 等页面稳定后再说，别抢首屏 */
  function boot() {
    if (!SUPPORTED) {
      document.documentElement.classList.add('no-refract');
      return;
    }
    document.documentElement.classList.add('has-refract');
    watch();
    sync();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.__glassRefract = {
    supported: SUPPORTED,
    enable: enable,
    disable: disable,
    sync: sync,
    stats: function () {
      return {
        supported: SUPPORTED,
        started: started,
        active: activeCount,
        targets: entries.length,
        built: stats.built,
        skipped: stats.skipped,
        buildMs: Math.round(stats.ms)
      };
    }
  };
})();
