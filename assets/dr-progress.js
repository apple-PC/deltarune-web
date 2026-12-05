/* DELTARUNE WebPort - 加载进度显示
 * 解析 Emscripten 的进度（#status 文本 / #progress 的 value/max），
 * 显示「已载入 / 剩余」数量与百分比，并把进度条切换为确定性宽度。
 */
(function () {
  'use strict';

  var statusEl = document.getElementById('status');
  var remainEl = document.getElementById('drRemain');
  var barEl = document.getElementById('drBar');
  var progressEl = document.getElementById('progress');
  if (!remainEl) return;

  function fmtMB(b) { return (b / 1048576).toFixed(1); }

  function parseBytes(raw) {
    if (!raw) return null;
    var m = raw.match(/(\d+)\s+of\s+(\d+)\s*\)?\s*bytes/i);
    if (m && +m[2] > 0) {
      return { cur: +m[1], tot: +m[2], pct: Math.min(100, +m[1] / +m[2] * 100), unit: 'bytes' };
    }
    // 斜杠计数格式（如 Preparing... (1/5)），非 bytes
    m = raw.match(/\((\d+(?:\.\d+)?)\s*\/\s*(\d+)\)/);
    if (m && +m[2] > 0) {
      return { cur: +m[1], tot: +m[2], pct: Math.min(100, +m[1] / +m[2] * 100), unit: 'items' };
    }
    return null;
  }

  function render(p) {
    if (p) {
      var txt;
      if (p.unit === 'bytes') {
        txt = '已载入 ' + fmtMB(p.cur) + ' / ' + fmtMB(p.tot) + ' MB · 剩余 ' +
              fmtMB(Math.max(0, p.tot - p.cur)) + ' MB (' + Math.round(p.pct) + '%)';
      } else {
        txt = '已载入 ' + p.cur + ' / ' + p.tot + ' 项 · 剩余 ' +
              Math.max(0, p.tot - p.cur) + ' 项 (' + Math.round(p.pct) + '%)';
      }
      remainEl.textContent = txt;
      if (barEl) { barEl.classList.remove('indeterminate'); barEl.style.width = p.pct + '%'; }
    } else {
      remainEl.textContent = '正在建立连接…';
      if (barEl) { barEl.classList.add('indeterminate'); barEl.style.width = ''; }
    }
  }

  function fromProgress() {
    if (!progressEl) return null;
    var max = Number(progressEl.max);
    var val = Number(progressEl.value);
    if (max > 0 && !isNaN(val) && progressEl.hidden === false) {
      // Emscripten 模板把 value/max 都乘了 100，取比例即可
      var pct = Math.min(100, val / max * 100);
      var tot = Math.round(max / 100);
      var cur = Math.round(val / 100);
      if (tot > 0) return { cur: cur, tot: tot, pct: pct, unit: 'items' };
    }
    return null;
  }

  function update() {
    var raw = statusEl ? (statusEl.getAttribute('data-raw') || statusEl.textContent || '') : '';
    var p = parseBytes(raw) || fromProgress();
    render(p);
  }

  window.drSetProgress = function (p) { render(p); };
  window.drUpdateProgress = update;

  if (statusEl) {
    var obs = new MutationObserver(update);
    obs.observe(statusEl, {
      childList: true, characterData: true, subtree: true,
      attributes: true, attributeFilter: ['data-raw']
    });
  }
  if (progressEl) {
    var obs2 = new MutationObserver(update);
    obs2.observe(progressEl, { attributes: true, attributeFilter: ['value', 'max', 'hidden'] });
  }
  update();
})();
