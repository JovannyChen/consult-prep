/* ============================================================
   ocr.js —— 本地文字识别（tesseract.js + 中文语言包，全部在本机跑）
   不上传图片，不调用任何接口。

   实测结论：原图直接识别（默认版面分析）比任何预处理都准。
   放大、灰度、拉对比度在干净扫描件上反而会把行结构弄碎，
   所以这里刻意不做图像增强。
   ============================================================ */

(function(){
  'use strict';

  var BASE = 'vendor/tess/';
  var scriptLoaded = false;
  var scriptLoading = null;
  var worker = null;
  var curCb = null;

  function loadScript(){
    if(scriptLoaded) return Promise.resolve();
    if(scriptLoading) return scriptLoading;
    scriptLoading = new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = BASE + 'tesseract.min.js';
      s.onload = function(){ scriptLoaded = true; resolve(); };
      s.onerror = function(){
        scriptLoading = null;
        reject(new Error('识别模块加载失败。本地双击打开网页时，浏览器会拦下这类模块，换成 http 打开或在线上链接里用。'));
      };
      document.head.appendChild(s);
    });
    return scriptLoading;
  }

  function getWorker(){
    if(worker) return Promise.resolve(worker);
    return loadScript().then(function(){
      return Tesseract.createWorker('chi_sim', 1, {
        workerPath: BASE + 'worker.min.js',
        corePath: BASE,
        langPath: BASE,
        gzip: true,
        logger: function(m){ if(curCb) curCb(m); }
      });
    }).then(function(w){
      worker = w;
      return w;
    });
  }

  /* 中文识别会把字之间塞空格，还会把「项目 178」黏成「项目178」。
     这里只做清理，不改内容。 */
  function tidy(t){
    return String(t || '')
      .replace(/\r/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1')
      .replace(/([\u4e00-\u9fa5])\s+(?=[\d<>≤≥])/g, '$1')
      .replace(/\s+([:：,，.。])/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n')
      .map(function(l){ return l.trim(); })
      .join('\n')
      .trim();
  }

  window.ocrImage = function(file, onProgress){
    curCb = onProgress || null;
    return getWorker().then(function(w){
      if(curCb) curCb({status: '正在识别', progress: 0});
      return w.recognize(file);
    }).then(function(r){
      curCb = null;
      return tidy((r && r.data && r.data.text) || '');
    }).catch(function(e){
      curCb = null;
      throw e;
    });
  };

  window.ocrReady = function(){ return !!worker; };
})();
