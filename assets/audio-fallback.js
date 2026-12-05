/* DELTARUNE WebPort - 音频资源 CDN 重定向
 * 原版 CDN 仓库的音频位于各章节根目录，但 GameMaker 运行时按 mus/xxx.ogg 请求，
 * 本站未内置全部音频，因此把音频请求直接重定向到稳定的 jsDelivr 镜像。
 * 核心运行文件（runner/data/wasm/unx）保持本地，不受影响。
 */
(function () {
  'use strict';

  var CDN_ROOT = 'https://gcore.jsdelivr.net/gh/ByAlvaro19/deltarune@main/';
  // 章节号：从 base href（绝对地址，blob 下也可靠）提取
  var baseEl = document.querySelector('base');
  var mCh = (baseEl && baseEl.href || '').match(/ch(\d)\//);
  var CHAPTER = mCh ? mCh[1] : '1';
  var CDN_BASE = CDN_ROOT + 'chapter' + CHAPTER + '/';

  function audioName(url) {
    var s = String(url).split('?')[0];
    if (!/\.ogg$/i.test(s)) return null;
    // 保留 mus/ 子目录：原版 CDN 仓库中音频位于章节根目录的 mus/ 下
    var m = s.match(/((?:mus\/)?[^/]+\.ogg)$/i);
    return m ? m[1] : s.split('/').pop();
  }

  // --- fetch：音频请求改写到 CDN ---
  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var name = audioName(url);
      if (!name) return nativeFetch.apply(this, arguments);
      var target = CDN_BASE + name;
      if (typeof input === 'string') return nativeFetch.call(this, target, init);
      return nativeFetch.call(this, new Request(target, input), init);
    };
  }

  // --- XHR：音频请求改写到 CDN（GameMaker 的 GLM_async_wget2_data 走这里）---
  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var name = audioName(url);
    if (name) {
      arguments[1] = CDN_BASE + name;
    }
    return nativeOpen.apply(this, arguments);
  };
})();
