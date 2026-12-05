/* DELTARUNE WebPort - 音频资源本地优先 / CDN 兜底
 * 本地已缓存的音频直接走本地；缺失的音频（404）自动回退到 jsDelivr 镜像。
 * 核心运行文件（runner/data/wasm/unx）不做处理，它们始终走本地。
 */
(function () {
  'use strict';

  // 与章节页 base href 中 CDN 源保持一致
  var CDN_ROOT = 'https://gcore.jsdelivr.net/gh/ByAlvaro19/deltarune@main/';
  var CHAPTER = (location.pathname.match(/chapter(\d)/) || [, '1'])[1];
  var CDN_BASE = CDN_ROOT + 'chapter' + CHAPTER + '/';

  function isAudio(url) {
    return /\.ogg(\?|$)/i.test(String(url));
  }

  // --- 拦截 fetch：本地 404 时回退 CDN ---
  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!isAudio(url)) return nativeFetch.apply(this, arguments);
      var req = typeof input === 'string' ? new Request(input, init) : input;
      return nativeFetch.call(this, req).then(function (res) {
        if (res && res.status === 404) {
          var fallback = url.replace(/^.*\/assets\/ch\d+\//, CDN_BASE);
          return nativeFetch.call(window, fallback, init).then(function (r2) {
            return r2.ok ? r2 : res;
          }).catch(function () { return res; });
        }
        return res;
      });
    };
  }

  // --- 拦截 XHR：本地 404 时回退 CDN（GameMaker 的 GLM_async_wget2_data 走这里）---
  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var args = arguments;
    if (isAudio(url)) {
      var self = this;
      var fallback = String(url).replace(/^.*\/assets\/ch\d+\//, CDN_BASE);
      var added = false;
      this.addEventListener('load', function () {
        if (self.status === 404 && !added) {
          added = true;
          nativeOpen.call(self, method, fallback,
            args[2] === undefined ? true : args[2],
            args[3], args[4], args[5]);
          self.send();
        }
      });
    }
    return nativeOpen.apply(this, arguments);
  };
})();
