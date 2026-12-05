/* DELTARUNE WebPort - 音频本地化兜底
 * 全部 .ogg / .mp3 已随站点本地化到各章目录，运行时直接按相对路径加载。
 * 本脚本仅作兜底：拦截对旧 CDN 的残留请求，改写到同源本地路径，避免外网依赖。
 */
(function () {
  'use strict';

  var LOCAL_ROOT = '/deltarune-web/';
  var baseEl = document.querySelector('base');
  var mCh = (baseEl && baseEl.href || '').match(/ch(\d)\//);
  var CHAPTER = mCh ? mCh[1] : '1';
  var LOCAL_BASE = LOCAL_ROOT + 'assets/ch' + CHAPTER + '/';

  function toLocal(url) {
    var s = String(url);
    // 旧 CDN 绝对地址 -> 本章本地目录
    var m = s.match(/jsdelivr\.net\/gh\/ByAlvaro19\/deltarune@main\/chapter(\d)\/(.+)$/i);
    if (m) return LOCAL_ROOT + 'assets/ch' + m[1] + '/' + m[2];
    // 任何指向外部 CDN 的音频请求，取文件名映射到本章本地
    if (/^https?:\/\//i.test(s) && /\.ogg($|\?)/i.test(s) && !s.includes(location.host)) {
      var name = s.split('?')[0].split('/').pop();
      return LOCAL_BASE + 'mus/' + name;
    }
    return null;
  }

  var nativeFetch = window.fetch;
  if (nativeFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var local = toLocal(url);
      if (!local) return nativeFetch.apply(this, arguments);
      if (typeof input === 'string') return nativeFetch.call(this, local, init);
      return nativeFetch.call(this, new Request(local, input), init);
    };
  }

  var nativeOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    var local = toLocal(url);
    if (local) arguments[1] = local;
    return nativeOpen.apply(this, arguments);
  };
})();
