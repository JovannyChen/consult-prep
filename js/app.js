/* ============================================================
   app.js —— 会诊前
   状态 → 渲染 → 交互。没有框架，一个文件能跑完。
   ============================================================ */

(function(){
  'use strict';

  var LS_KEY = 'consult-prep-v1';
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  };
  var today = function(){
    var d = new Date();
    return d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2);
  };
  var uniq = function(a){ return a.filter(function(x,i){ return a.indexOf(x)===i; }); };
  /* 临床权重：不是「偏离多少」，是「这个数偏离多少要紧」 */
  var LAB_W = {
    '血红蛋白':3,'血小板计数':1.5,'白细胞计数':1.5,'C反应蛋白':2,'血清淀粉样蛋白A':1.2,
    '粪隐血':2.5,'粪转铁蛋白':2.5,'粪钙卫蛋白':2.5,'粪白细胞':1.5,
    '肌酐':2,'eGFR':2,'白蛋白':1.5,'尿蛋白':1.5,'尿微量白蛋白/肌酐比':1.8,
    '尿蛋白/肌酐比':1.5,'24小时尿蛋白':1.8,'铁蛋白':1.5,'转铁蛋白饱和度':1.5,
    '可溶性转铁蛋白受体':1.2,'IgG4':1.8,'肌钙蛋白I':2,'糖化血红蛋白':1.5,
    '血钾':1.5,'血钠':1.5,'空腹血糖':1.2,'纤维蛋白原':1
  };
  /* 截到句号，不要半句话截断 */
  function briefHpi(t, max){
    t = t || '';
    if(t.length <= max) return t;
    var cut = t.slice(0, max);
    var i = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
    return i > max * 0.3 ? cut.slice(0, i + 1) : cut + '……';
  }
  /* 「血红蛋白」不能匹配到「糖化血红蛋白」，「肌酐」不能匹配到「尿蛋白/肌酐比」。
     判据：这个位置上有没有一个更长的指标名把它整个盖住。 */
  var LONGER = (function(){
    var m = {};
    LAB_DICT.forEach(function(d){
      LAB_DICT.forEach(function(longer){
        if(longer.k !== d.k && longer.k.indexOf(d.k) >= 0){
          (m[d.k] = m[d.k] || []).push(longer.k);
        }
      });
    });
    return m;
  })();

  function mentions(text, term){
    text = String(text || '');
    if(!term) return false;
    var longer = LONGER[term] || [];
    var from = 0;
    while(true){
      var i = text.indexOf(term, from);
      if(i < 0) return false;
      var covered = longer.some(function(L){
        var j = text.indexOf(L, Math.max(0, i - L.length + 1));
        return j >= 0 && j <= i && j + L.length >= i + term.length;
      });
      if(!covered) return true;
      from = i + 1;
    }
  }

  function isKeyItem(item){
    var d = LAB_INDEX[String(item||'').toLowerCase().replace(/\s/g,'')];
    return !!(d && d.key);
  }

  /* ---------------- state ---------------- */
  var S = {
    profile:{ name:'', sex:'', age:'', question:'', hpi:'', pmh:'', allergy:'', family:'' },
    meds:[], labs:[], opinions:[], events:[], docs:[], questions:[], docType:'',
    negative:[], keyFacts:[], customFacts:[], splitNote:'', view:'doctor', step:1, keyInit:false
  };

  function save(){
    try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
  }
  function load(){
    try{
      var raw = localStorage.getItem(LS_KEY);
      if(!raw) return false;
      var o = JSON.parse(raw);
      /* 老版本只登记文件名，迁到新结构 */
      if(Array.isArray(o.files) && !Array.isArray(o.docs)){
        o.docs = o.files.map(function(f){
          return {type:'other', date:'', hospital:'', title:(f&&f.name)||'', pages:1, thumbs:[], warn:[], note:''};
        });
      }
      Object.keys(S).forEach(function(k){ if(o[k] !== undefined) S[k] = o[k]; });
      return true;
    }catch(e){ return false; }
  }
  /* OCR：原图只留在内存里，刷新后需要重新选这张图。缩略图太小，认不出小字 */
  var fileMemo = {};
  var ocrBusy = {};
  var openOcr = {};

  var saveT;
  function touch(){ clearTimeout(saveT); saveT = setTimeout(save, 260); }

  function toast(msg){
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._t);
    t._t = setTimeout(function(){ t.classList.remove('on'); }, 2200);
  }

  function copyText(t, okMsg){
    var done = function(){ toast(okMsg || '已复制'); };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(done).catch(function(){ fallback(t); });
    } else fallback(t);
    function fallback(txt){
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try{ document.execCommand('copy'); done(); }catch(e){ toast('复制失败，请手动选中'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- 统计 ---------------- */
  function stats(){
    var byItem = {};
    S.labs.forEach(function(l){
      if(!l.item) return;
      (byItem[l.item] = byItem[l.item] || []).push(l);
    });
    Object.keys(byItem).forEach(function(k){
      byItem[k].sort(function(a,b){ return (a.date||'').localeCompare(b.date||''); });
    });
    var abnormal = S.labs.filter(function(l){ return l.item && labStatus(l) && labStatus(l) !== 'ok'; });
    var hospitals = uniq(S.opinions.map(function(o){ return o.hospital; }).filter(Boolean));
    var dates = S.labs.map(function(l){ return l.date; }).filter(Boolean).sort();
    return {
      byItem: byItem,
      abnormal: abnormal,
      hospitals: hospitals,
      first: dates[0] || '',
      last: dates[dates.length-1] || ''
    };
  }

  /* ============================================================
     第一步：表单
     ============================================================ */

  var PF = ['name','sex','age','question','hpi','pmh','allergy','family'];
  function bindProfile(){
    PF.forEach(function(k){
      var el = $('p-'+k);
      if(!el) return;
      el.value = S.profile[k] || '';
      el.addEventListener('input', function(){
        S.profile[k] = el.value;
        touch();
      });
      el.addEventListener('change', function(){
        S.profile[k] = el.value;
        touch();
      });
    });
  }
  function fillProfile(){
    PF.forEach(function(k){
      var el = $('p-'+k);
      if(el) el.value = S.profile[k] || '';
    });
  }

  /* ---------- 可重复行 ---------- */
  function renderMeds(){
    var box = $('medList');
    if(!S.meds.length){
      box.innerHTML = '<div class="empty">还没有药物。支架术后、长期慢病的药，一种都别漏。</div>';
      return;
    }
    box.innerHTML = S.meds.map(function(m,i){
      return '<div class="rrow med" data-i="'+i+'" data-k="med">'
        + '<input data-f="name" value="'+esc(m.name)+'" placeholder="药名，如 阿司匹林肠溶片">'
        + '<input data-f="dose" value="'+esc(m.dose)+'" placeholder="剂量">'
        + '<input data-f="freq" value="'+esc(m.freq)+'" placeholder="频次">'
        + '<button class="del" data-del="med" data-i="'+i+'" aria-label="删除">×</button>'
        + '</div>';
    }).join('');
  }

  function renderOps(){
    var box = $('opList');
    if(!S.opinions.length){
      box.innerHTML = '<div class="empty">去过几家医院，就填几行。结论写医生说的那句话，别自己总结。</div>';
      return;
    }
    box.innerHTML = S.opinions.map(function(o,i){
      return '<div class="rrow op" data-i="'+i+'" data-k="op">'
        + '<input data-f="date" value="'+esc(o.date)+'" placeholder="日期 2026-06-24">'
        + '<input data-f="hospital" value="'+esc(o.hospital)+'" placeholder="医院 + 科室">'
        + '<textarea class="full" data-f="conclusion" placeholder="医生的结论，原话怎么写就怎么填">'+esc(o.conclusion)+'</textarea>'
        + '<textarea class="full" data-f="plan" placeholder="给的处理方案：开了什么药、让做什么检查、多久复查">'+esc(o.plan)+'</textarea>'
        + '<input class="full" data-f="basis" value="'+esc(o.basis)+'" placeholder="依据：做了哪些检查（胃镜、CT、化验）">'
        + '<button class="del" data-del="op" data-i="'+i+'">×</button>'
        + '</div>';
    }).join('');
  }

  function renderEvents(){
    var box = $('evList');
    if(!S.events.length){
      box.innerHTML = '<div class="empty">手术、住院、急诊、突然加重、自行停药——这些节点医生一定会问。</div>';
      return;
    }
    box.innerHTML = S.events.map(function(e,i){
      return '<div class="rrow ev" data-i="'+i+'" data-k="ev">'
        + '<input data-f="date" value="'+esc(e.date)+'" placeholder="日期">'
        + '<input data-f="label" value="'+esc(e.label)+'" placeholder="发生了什么">'
        + '<button class="del" data-del="ev" data-i="'+i+'">×</button>'
        + '</div>';
    }).join('');
  }

  function renderQuestions(){
    var box = $('qList');
    if(!S.questions.length){
      box.innerHTML = '<div class="empty">还没有问题。下面有几个现成的引子，点一下就能改成你自己的。</div>';
      return;
    }
    box.innerHTML = S.questions.map(function(q,i){
      var txt = typeof q === 'string' ? q : q.text;
      return '<div class="rrow q" data-i="'+i+'" data-k="q">'
        + '<input data-f="text" value="'+esc(txt)+'" placeholder="想问的问题">'
        + '<button class="del" data-del="q" data-i="'+i+'">×</button>'
        + '</div>';
    }).join('');
  }

  /* ---------- 资料：按类型归档 ---------- */
  function typeOf(k){
    for(var i=0;i<DOC_TYPES.length;i++) if(DOC_TYPES[i].k === k) return DOC_TYPES[i];
    return DOC_TYPES[DOC_TYPES.length-1];
  }

  function renderShootRules(){
    $('shootRules').innerHTML = SHOOT_RULES.map(function(t){
      return '<li>' + esc(t) + '</li>';
    }).join('');
  }

  function renderDocTypes(){
    $('dtypes').innerHTML = DOC_TYPES.map(function(t){
      var on = S.docType === t.k;
      return '<button class="dtype ' + (on?'on':'') + '" data-dtype="' + t.k + '">'
        + '<span class="dn">' + esc(t.n) + '</span>'
        + '<span class="ds">' + esc(t.short) + '</span></button>';
    }).join('');
    $('dtypes').querySelectorAll('[data-dtype]').forEach(function(b){
      b.addEventListener('click', function(){
        var k = b.getAttribute('data-dtype');
        S.docType = (S.docType === k) ? '' : k;
        renderDocTypes(); renderDocHint();
      });
    });
  }

  function renderDocHint(){
    var box = $('dhint');
    if(!S.docType){ box.hidden = true; box.innerHTML = ''; return; }
    var t = typeOf(S.docType);
    box.hidden = false;
    var h = '<h4>' + esc(t.n) + '</h4>'
      + '<div class="ver">'
      +   '<div class="vrow"><b>要这一版</b><span>' + esc(t.ver) + '</span></div>'
      +   '<div class="vrow"><b>大概几张</b><span>' + esc(t.count) + '</span></div>'
      + '</div>'
      + '<ol>' + t.tips.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if(t.traps && t.traps.length){
      h += '<div class="traps"><b>最常见的拍错</b><ul>'
        + t.traps.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    if(t.ocr){
      h += '<div class="ocrhint"><b>能不能识别　</b>' + esc(t.ocr) + '</div>';
    }
    h += '<div class="add-row">'
      + '<button class="btn primary sm" id="btnPick">拍照或选文件</button>'
      + '<span class="mini">选完会自动压成小图存本机，用来核对和给医生看</span>'
      + '</div>'
      + '<input type="file" id="docInput" multiple accept="image/*,.pdf" hidden>';
    box.innerHTML = h;

    $('btnPick').addEventListener('click', function(){ $('docInput').click(); });
    $('docInput').addEventListener('change', function(e){
      addDocs(e.target.files, S.docType);
      e.target.value = '';
    });
  }

  function renderDocs(){
    var box = $('docList');
    if(!S.docs.length){
      box.innerHTML = '<div class="empty">还没有资料。先选上面的类型，它会告诉你这一类怎么拍。</div>';
      return;
    }
    var gaps = docGaps(S.docs, (S.profile.hpi||'') + ' ' + (S.profile.pmh||''));

    var totPg = S.docs.reduce(function(n,d){ return n + ((d.thumbs&&d.thumbs.length)||d.pages||1); }, 0);
    var head = '<div class="doclist-head"><b>已收进 ' + S.docs.length + ' 份，' + totPg + ' 页</b>'
      + '<span>日期和医院能填就填，附页的资料清单靠它们排序</span></div>';

    box.innerHTML = head + S.docs.map(function(d,i){
      var t = typeOf(d.type);
      var th = (d.thumbs||[]).slice(0,3).map(function(src){
        return '<img src="' + src + '" alt="">';
      }).join('');
      var more = (d.thumbs||[]).length > 3 ? '<span class="more">+' + ((d.thumbs||[]).length-3) + '</span>' : '';
      var warn = (d.warn && d.warn.length)
        ? '<div class="docwarn"><b>这张可能不合格　</b>' + esc(d.warn.join('；')) + '。重拍一张比到诊室发现看不清强。</div>' : '';
      var hasThumb = (d.thumbs && d.thumbs.length);
      var acts = '';
      if(ocrBusy[d.id]){
        acts = '<div class="docacts"><span class="drun">正在识别 <b>' + (ocrBusy[d.id] || 0) + '%</b>　第一次会慢几秒，模型在本机加载</span></div>';
      } else if(d.ocr){
        acts = '<div class="docacts"><button class="dact" data-ocr-view="' + i + '">'
          + (openOcr[d.id] ? '收起识别结果' : '看识别结果') + '</button>'
          + '<span class="dok">已认出 ' + d.ocr.length + ' 个字</span></div>';
      } else if(fileMemo[d.id] && d.type === 'film'){
        acts = '<div class="docacts"><span class="dmut">片子上没有文字，识别不了。这一页留给医生看片子。</span></div>';
      } else if(fileMemo[d.id]){
        acts = '<div class="docacts"><button class="dact" data-ocr-run="' + i + '">识别这张图的文字</button>'
          + '<span class="dok">在本机跑，不上传</span></div>';
      } else if(hasThumb){
        acts = '<div class="docacts"><span class="dmut">原图没保留，要识别得重新加一次这张</span></div>';
      }
      if(openOcr[d.id] && d.ocr){
        acts += '<div class="ocrpanel">'
          + '<textarea class="ocrtext" data-ocr-text="' + i + '" rows="6">' + esc(d.ocr) + '</textarea>'
          + '<div class="row-acts">'
          + '<button class="btn primary sm" data-ocr-parse="' + i + '">解析成化验项</button>'
          + '<button class="btn line sm" data-ocr-copy="' + i + '">复制文字</button>'
          + '<button class="btn ghost sm" data-ocr-drop="' + i + '">不要这段</button>'
          + '</div>'
          + (d.ocrMiss && d.ocrMiss.length
              ? '<div class="ocrMiss"><b>这几行没认出来，改一下上面的字再解析</b><ul>'
                + d.ocrMiss.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'
              : '')
          + '<p class="hint">识别会认错形近字（肌酐会认成肌醋），改对了再解析。</p>'
          + '</div>';
      }
      return '<div class="docitem' + (hasThumb ? '' : ' nothumb') + '" data-i="' + i + '">'
        + (hasThumb ? '<div class="thumbs">' + th + more + '</div>' : '')
        + '<div class="meta">'
        +   '<div class="row1"><span class="tagx">' + esc(t.n.split('（')[0]) + '</span>'
        +     '<input data-f="title" value="' + esc(d.title||'') + '" placeholder="这份是什么，例如 2024 年胃镜报告">'
        +   '</div>'
        +   '<div class="row2">'
        +     '<input data-f="date" value="' + esc(d.date||'') + '" placeholder="日期" style="width:96px">'
        +     '<input data-f="hospital" value="' + esc(d.hospital||'') + '" placeholder="哪家医院" style="flex:1;min-width:80px">'
        +     '<span class="pages">' + ((d.thumbs||[]).length || d.pages || 1) + ' 页</span>'
        +     '<button class="rm" data-del="doc" data-i="' + i + '">×</button>'
        +   '</div>'
        +   warn + acts
        + '</div></div>';
    }).join('');

    if(gaps.length){
      box.innerHTML += '<div class="gaps"><b>还缺什么</b>'
        + gaps.map(function(g){ return '<div class="gaprow"><span class="gk">' + esc(typeOf(g.k).n.split('（')[0]) + '</span><span>' + g.text + '</span></div>'; }).join('')
        + '</div>';
    }

    box.querySelectorAll('[data-f]').forEach(function(inp){
      inp.addEventListener('change', function(){
        var it = inp.closest('.docitem');
        var i = +it.getAttribute('data-i');
        if(S.docs[i]) S.docs[i][inp.getAttribute('data-f')] = inp.value;
        touch(); renderDocs();
      });
    });
    box.querySelectorAll('[data-del="doc"]').forEach(function(b){
      b.addEventListener('click', function(){
        S.docs.splice(+b.getAttribute('data-i'), 1);
        touch(); renderDocs();
      });
    });
    box.querySelectorAll('[data-ocr-run]').forEach(function(b){
      b.addEventListener('click', function(){ runOcr(+b.getAttribute('data-ocr-run')); });
    });
    box.querySelectorAll('[data-ocr-view]').forEach(function(b){
      b.addEventListener('click', function(){
        var d = S.docs[+b.getAttribute('data-ocr-view')];
        if(!d) return;
        openOcr[d.id] = !openOcr[d.id];
        renderDocs();
      });
    });
    box.querySelectorAll('[data-ocr-parse]').forEach(function(b){
      b.addEventListener('click', function(){ parseOcr(+b.getAttribute('data-ocr-parse')); });
    });
    box.querySelectorAll('[data-ocr-copy]').forEach(function(b){
      b.addEventListener('click', function(){
        var ta = box.querySelector('[data-ocr-text="' + b.getAttribute('data-ocr-copy') + '"]');
        if(!ta) return;
        copyText(ta.value);
      });
    });
    box.querySelectorAll('[data-ocr-drop]').forEach(function(b){
      b.addEventListener('click', function(){
        var d = S.docs[+b.getAttribute('data-ocr-drop')];
        if(!d) return;
        delete d.ocr; openOcr[d.id] = false;
        touch(); renderDocs();
      });
    });
    box.querySelectorAll('[data-ocr-text]').forEach(function(ta){
      ta.addEventListener('input', function(){
        var d = S.docs[+ta.getAttribute('data-ocr-text')];
        if(d) d.ocr = ta.value;
        touch();
      });
    });
  }

  /* ---------- OCR ---------- */
  function runOcr(i){
    if(location.protocol === 'file:'){
      toast('双击打开的网页，浏览器不让识别模块运行。用上面的预览链接打开，或者把文字直接粘贴到第一步的化验单框');
      return;
    }
    var d = S.docs[i];
    var f = d && fileMemo[d.id];
    if(!f){ toast('原图已经不在本次会话里了，重新加一次这张才能识别'); return; }
    ocrBusy[d.id] = 1;
    renderDocs();

    ocrImage(f, function(m){
      var pct = Math.round((m.progress || 0) * 100);
      ocrBusy[d.id] = pct;
      var it = document.querySelector('.docitem[data-i="' + i + '"] .drun b');
      if(it) it.textContent = pct + '%';
    }).then(function(text){
      delete ocrBusy[d.id];
      d.ocr = String(text || '').slice(0, 6000);
      openOcr[d.id] = true;
      touch(); renderDocs();
      toast(d.ocr ? '识别完了。对照原图看一遍，改对了再解析' : '这张没认出字，换一张清楚点的，或者直接粘贴文字');
    }).catch(function(e){
      delete ocrBusy[d.id];
      renderDocs();
      var msg = (e && (e.message || e.toString())) || '';
      if(/importScripts|NetworkError|Failed to fetch/i.test(msg)){
        msg = '识别模块没加载起来，检查网络或文件是否完整；也可以直接把文字粘贴到第一步';
      }
      if(window.console && console.warn) console.warn('[ocr]', e);
      toast(msg ? msg.slice(0, 80) : '识别失败，换一张图或者直接粘贴文字');
    });
  }

  function parseOcr(i){
    var d = S.docs[i];
    if(!d) return;
    var ta = document.querySelector('[data-ocr-text="' + i + '"]');
    if(ta) d.ocr = ta.value;
    var res = parseLabs(d.ocr || '');
    d.ocrMiss = res.missed.slice(0, 6);
    if(!res.items.length){
      touch(); renderDocs();
      toast('这段里没认出化验项。改改上面的字，或者复制文字贴到第一步的框里');
      return;
    }
    var fallback = d.date || today();
    var added = 0, dup = 0;
    res.items.forEach(function(it){
      it.date = it.date || fallback;
      var same = S.labs.some(function(l){
        return l.date === it.date && l.item === it.item && String(l.val) === String(it.val);
      });
      if(same){ dup++; return; }
      S.labs.push(it); added++;
    });
    touch(); renderDocs();
    toast(added
      ? '加了 ' + added + ' 条化验' + (dup ? '，' + dup + ' 条重复跳过' : '') + '，去第二步核对'
      : '这 ' + dup + ' 条之前已经有了，没有重复添加');
  }

  function renderManual(){
    $('manualBody').innerHTML = DOC_TYPES.map(function(t){
      var h = '<div class="mblock"><h5>' + esc(t.n) + '</h5>'
        + '<div class="mver">' + esc(t.ver) + '　大概 ' + esc(t.count) + '。</div>'
        + '<ul>' + t.tips.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if(t.traps && t.traps.length){
        h += '<div class="mtrap"><b>常见拍错</b><ul>'
          + t.traps.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
      }
      return h + '</div>';
    }).join('');
  }

  /* 通用：输入 / 删除 委托 */
  function bindRows(){
    ['medList','opList','evList','qList','fileList'].forEach(function(id){
      var box = $(id);
      if(!box) return;
      box.addEventListener('input', function(e){
        var inp = e.target.closest('[data-f]');
        if(!inp) return;
        var row = inp.closest('.rrow');
        if(!row) return;
        var k = row.getAttribute('data-k');
        var i = +row.getAttribute('data-i');
        var f = inp.getAttribute('data-f');
        var arr = k==='med'?S.meds : k==='op'?S.opinions : k==='ev'?S.events : k==='q'?S.questions : null;
        if(!arr || !arr[i]) return;
        if(k==='q'){ arr[i] = inp.value; }
        else { arr[i][f] = inp.value; }
        touch();
      });
      box.addEventListener('click', function(e){
        var b = e.target.closest('[data-del]');
        if(!b) return;
        var kind = b.getAttribute('data-del');
        var i = +b.getAttribute('data-i');
        if(kind==='med'){ S.meds.splice(i,1); renderMeds(); }
        if(kind==='op'){ S.opinions.splice(i,1); renderOps(); }
        if(kind==='ev'){ S.events.splice(i,1); renderEvents(); }
        if(kind==='q'){ S.questions.splice(i,1); renderQuestions(); }
        touch();
      });
    });

    document.querySelectorAll('[data-add]').forEach(function(b){
      b.addEventListener('click', function(){
        var k = b.getAttribute('data-add');
        if(k==='med'){ S.meds.push({name:'',dose:'',freq:''}); renderMeds(); }
        if(k==='op'){ S.opinions.push({date:'',hospital:'',dept:'',conclusion:'',plan:'',basis:''}); renderOps(); }
        if(k==='ev'){ S.events.push({date:'',label:''}); renderEvents(); }
        if(k==='q'){ S.questions.push(''); renderQuestions(); }
        touch();
        var box = $(k==='med'?'medList':k==='op'?'opList':k==='ev'?'evList':'qList');
        var last = box.querySelector('.rrow:last-child input');
        if(last) last.focus();
      });
    });

    document.querySelectorAll('[data-q]').forEach(function(b){
      b.addEventListener('click', function(){
        S.questions.push(b.getAttribute('data-q'));
        renderQuestions(); touch();
        toast('已加入问题清单，可以改成你自己的说法');
      });
    });
  }

  /* ---------- 资料入库 ---------- */
  function addDocs(list, type){
    var files = Array.prototype.slice.call(list || []);
    if(!files.length) return;
    var pending = files.length, made = [];

    files.forEach(function(f){
      var guess = guessFromName(f.name);
      var isImg = /^image\//.test(f.type);
      var entry = {
        id: 'd' + Date.now() + Math.floor(Math.random()*1000),
        type: type || 'other',
        title: guess.title || '',
        date: guess.date || '',
        hospital: '',
        pages: 1,
        thumbs: [],
        warn: [],
        note: ''
      };
      made.push(entry);
      S.docs.push(entry);
      if(isImg) fileMemo[entry.id] = f;

      if(!isImg){
        pending--;
        if(!pending) finish();
        return;
      }
      inspectImage(f).then(function(res){
        if(res){
          if(res.thumb) entry.thumbs.push(res.thumb);
          entry.warn = res.warn || [];
          entry.pages = (entry.thumbs || []).length || 1;
        }
        pending--;
        if(!pending) finish();
      });
    });

    function finish(){
      trimThumbs();
      touch(); renderDocs();
      var bad = made.filter(function(d){ return d.warn && d.warn.length; }).length;
      toast(bad
        ? '加好了。其中 ' + bad + ' 张可能不合格，看一眼红色提示'
        : '加好了。记得在手机上放大看一眼，能看清小字才算过关');
    }
  }

  /* 缩略图总量控制：超过约 2MB 就从最早的那些开始丢掉缩略图，只留登记信息 */
  function trimThumbs(){
    var total = 0;
    S.docs.forEach(function(d){
      (d.thumbs||[]).forEach(function(t){ total += t.length; });
    });
    if(total < 2200000) return;
    for(var i = 0; i < S.docs.length && total >= 2200000; i++){
      var d = S.docs[i];
      if(!d.thumbs || !d.thumbs.length) continue;
      if(i === S.docs.length-1) break;           /* 保留最新的那张 */
      d.thumbs.forEach(function(t){ total -= t.length; });
      d.thumbs = [];
      d.warn = [];
    }
  }

  /* ============================================================
     化验识别
     ============================================================ */
  function bindParse(){
    $('btnParse').addEventListener('click', function(){
      var txt = $('labPaste').value.trim();
      if(!txt){ toast('先把化验单上的字粘进来'); return; }
      var res = parseLabs(txt);
      if(!res.items.length){
        toast('一条也没认出来，试试只粘「项目 数值 单位」这一行');
        return;
      }
      // 没有日期的话，用上一个日期或今天
      var lastDate = '';
      S.labs.forEach(function(l){ if(l.date && l.date > lastDate) lastDate = l.date; });
      res.items.forEach(function(it){
        it.date = it.date || lastDate || today();
        S.labs.push(it);
      });
      touch();
      renderLabPreview(res);
      $('parseMsg').textContent = '认出 ' + res.items.length + ' 条' + (res.missed.length ? '，' + res.missed.length + ' 行没认出来' : '');
      $('labPaste').value = '';
    });

    $('btnManualLab').addEventListener('click', function(){
      S.labs.push({date: today(), item:'', val:'', unit:'', lo:null, hi:null, group:'其他'});
      touch();
      go(2);
      toast('到第二步，把项目名和数值补上');
    });
  }

  function renderLabPreview(res){
    var box = $('labPreview');
    box.hidden = false;
    var html = '<div class="lp-head"><span>刚加进去的内容</span><span>' + esc(res.date || '未标日期') + '</span></div><div class="lp-list">';
    html += res.items.map(function(it){
      var st = labStatus(it);
      var cls = st === 'hi' ? 'hi' : st === 'lo' ? 'lo' : '';
      var v = typeof it.val === 'number' ? it.val : it.val;
      return '<div class="lp-item '+cls+'">'
        + '<span class="nm">'+esc(it.item)+'</span>'
        + '<span class="vl">'+esc(v)+(st==='hi'?' ↑':st==='lo'?' ↓':'')+'</span>'
        + '<span class="un">'+esc(it.unit||'')+'</span></div>';
    }).join('');
    if(res.missed.length){
      html += res.missed.map(function(m){
        return '<div class="lp-item bad"><span class="nm" style="grid-column:1/-1">没认出来：'+esc(m.slice(0,40))+'</span></div>';
      }).join('');
    }
    html += '</div>';
    html += '<p class="hint">这些只是草稿。到第二步逐条对着原单核对，改错的值比没有值更危险。</p>';
    box.innerHTML = html;
  }

  /* ============================================================
     第二步：校对
     ============================================================ */

  function renderLabTable(){
    var box = $('labTable');
    $('labCount').textContent = S.labs.length;
    if(!S.labs.length){
      box.innerHTML = '<div class="empty">还没有化验结果。回第一步粘贴，或手动加一行。</div>';
      return;
    }
    var rows = S.labs.map(function(l,i){
      var st = labStatus(l);
      var vcls = st === 'hi' ? 'v-hi' : st === 'lo' ? 'v-lo' : '';
      var refv = (l.lo === null || l.lo === undefined || l.lo === '') && (l.hi === null || l.hi === undefined || l.hi === '')
        ? '' : (l.lo === null || l.lo === undefined || l.lo === '') ? ('≤'+l.hi) : (l.hi === null || l.hi === undefined || l.hi === '' ? ('≥'+l.lo) : (l.lo+'-'+l.hi));
      return '<tr data-i="'+i+'">'
        + '<td style="width:106px"><input data-f="date" value="'+esc(l.date)+'" placeholder="日期"></td>'
        + '<td style="min-width:110px"><input data-f="item" value="'+esc(l.item)+'" placeholder="项目"></td>'
        + '<td style="width:76px"><input class="'+vcls+'" data-f="val" value="'+esc(l.val)+'"></td>'
        + '<td style="width:80px"><input data-f="unit" value="'+esc(l.unit)+'"></td>'
        + '<td style="width:82px"><input data-f="ref" value="'+esc(refv)+'"></td>'
        + '<td style="width:24px"><button class="rm" data-del="lab" data-i="'+i+'">×</button></td>'
        + '</tr>';
    }).join('');

    box.innerHTML = '<div class="tbl-wrap"><table class="labtbl">'
      + '<thead><tr><th>日期</th><th>项目</th><th>结果</th><th>单位</th><th>参考范围</th><th></th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table></div>'
      + '<p class="hint">参考范围填「低-高」，或者只填上限（≤50）。空着就用词典里的默认值。</p>';

    box.querySelectorAll('input').forEach(function(inp){
      inp.addEventListener('change', function(){
        var tr = inp.closest('tr');
        var i = +tr.getAttribute('data-i');
        var f = inp.getAttribute('data-f');
        var l = S.labs[i];
        if(!l) return;
        if(f === 'ref'){
          var m = inp.value.match(/(\d+(?:\.\d+)?)\s*[-~—]\s*(\d+(?:\.\d+)?)/);
          var m2 = inp.value.match(/(?:≤|<)\s*(\d+(?:\.\d+)?)/);
          if(m){ l.lo = parseFloat(m[1]); l.hi = parseFloat(m[2]); }
          else if(m2){ l.lo = 0; l.hi = parseFloat(m2[1]); }
          else { l.lo = null; l.hi = null; }
        } else if(f === 'val'){
          var num = inp.value.replace(/[↑↓]/g,'').trim();
          if(/^-?\d+(\.\d+)?$/.test(num)){ l.val = parseFloat(num); l.qual = null; }
          else { l.val = num; l.qual = /阳性|positive|±/i.test(num) ? (/弱/.test(num)?'pos-weak':'pos') : /阴性|正常|negative/i.test(num) ? 'neg' : null; }
        } else if(f === 'item'){
          l.item = inp.value.trim();
          var d = LAB_INDEX[l.item.toLowerCase().replace(/\s/g,'')];
          if(d && (l.lo == null && l.hi == null)){ l.lo = d.lo; l.hi = d.hi; if(!l.unit) l.unit = d.u; l.group = d.g; l.key = !!d.key; }
          renderLabTable();
        } else {
          l[f] = inp.value;
        }
        touch();
        renderLabTable();
      });
    });

    box.querySelectorAll('[data-del="lab"]').forEach(function(b){
      b.addEventListener('click', function(){
        S.labs.splice(+b.getAttribute('data-i'), 1);
        touch(); renderLabTable(); renderFlags();
      });
    });
  }

  /* ---------------- 疑点 ---------------- */
  function buildFlags(){
    var st = stats();
    var ctx = {
      meds: S.meds.map(function(m){ return (m.name||'') + ' ' + (m.dose||''); }),
      hpi: (S.profile.hpi||'') + ' ' + (S.profile.question||''),
      pmh: S.profile.pmh || '',
      abnormal: st.abnormal.map(function(l){
        return { item:l.item, val: typeof l.val==='number'?l.val:NaN, lo: labStatus(l)==='lo', hi: labStatus(l)==='hi' };
      })
    };
    var out = [];

    RULES.forEach(function(r){
      try{ if(r.test(ctx)) out.push({lv:'warn', tag:r.tag, text:r.text}); }catch(e){}
    });

    /* 意见分歧：把「暂无 X 证据」「排除 X」这类否定写法剔掉，否则会误报 */
    var dxMap = {};
    S.opinions.forEach(function(o){
      dxHits(o).forEach(function(t){
        dxMap[t] = dxMap[t] || [];
        if(o.hospital && dxMap[t].indexOf(o.hospital) < 0) dxMap[t].push(o.hospital);
      });
    });
    var oneSided = Object.keys(dxMap).filter(function(k){ return dxMap[k].length === 1; });
    var hs = uniq(S.opinions.map(function(o){return o.hospital;})).filter(Boolean);
    if(hs.length > 1){
      if(oneSided.length){
        out.push({
          lv:'warn', tag:'意见分歧',
          text:'<b>同一个病，不同医院给了不同的诊断倾向。</b>' + oneSided.slice(0,3).map(function(t){
            return '「' + t + '」只在 ' + dxMap[t][0] + ' 出现过';
          }).join('；') + '。这些词没有同时出现在其他医院的记录里——不一定是谁错了，但值得请上级医生把两份结论放在一起裁一下。'
        });
      }
    }

    /* 检查时效 */
    var scope = S.opinions.filter(function(o){ return /胃镜|肠镜|结肠镜|CT|磁共振|MRI|超声|造影/.test((o.basis||'')+(o.conclusion||'')); });
    if(scope.length){
      var latest = scope.map(function(o){return o.date;}).filter(Boolean).sort().pop();
      if(latest){
        var months = Math.round((new Date(today()) - new Date(latest)) / 2592000000);
        if(months >= 15){
          out.push({lv:'info', tag:'时间窗',
            text:'<b>关键影像和内镜是 ' + latest + ' 做的，距今约 ' + months + ' 个月。</b>按这个间隔，当时的阴性结果已经不能直接拿来解释现在的症状了——这本身就是一个值得在会诊时说明的点。'});
        }
      }
    }

    /* 资料缺口：按主问题推断该有的检查 */
    var items = Object.keys(st.byItem);
    var has = function(re){ return items.some(function(i){ return re.test(i); }); };
    var gaps = [];

    var renalLow = S.labs.some(function(l){ return /eGFR/.test(l.item) && labStatus(l) === 'lo'; });
    if(S.labs.some(function(l){ return l.item === '血红蛋白' && labStatus(l) !== 'ok'; })){
      if(renalLow){
        if(!has(/铁蛋白/)) gaps.push('铁蛋白 + 转铁蛋白饱和度（肾性贫血下结论前，必须先排掉缺铁）');
        if(!has(/网织红细胞/)) gaps.push('网织红细胞绝对值（看骨髓还有没有在代偿）');
        if(!has(/甲状旁腺激素/)) gaps.push('甲状旁腺激素、血钙、血磷（肾功能下降后这几项会一起乱）');
      } else {
        if(!has(/可溶性转铁蛋白受体/)) gaps.push('可溶性转铁蛋白受体 sTfR（区分真性缺铁和慢性病性贫血的关键，光看铁蛋白分不开）');
        if(!has(/网织红细胞/)) gaps.push('网织红细胞绝对值（判断骨髓有没有在代偿）');
        if(!has(/维生素B12/) && !has(/叶酸/)) gaps.push('维生素 B12 与叶酸');
      }
    }
    if(S.labs.some(function(l){ return (l.item === '尿蛋白' || l.item.indexOf('尿蛋白/肌酐') === 0 || l.item === '尿微量白蛋白/肌酐比') && labStatus(l) !== 'ok'; })){
      if(!has(/24小时尿蛋白/)) gaps.push('24 小时尿蛋白定量（一次尿检定不了轻重）');
    }
    if(gaps.length){
      out.push({lv:'note', tag:'资料缺口',
        text:'<b>按你目前的主问题，还差这几项。</b>' + gaps.map(function(g){return '· ' + g;}).join('<br>') + '<br>补齐之后，会诊的价值会高很多——因为很多专家第一句话就是「这个查了吗」。'});
    }

    /* 数值剧烈波动 */
    Object.keys(st.byItem).forEach(function(k){
      var list = st.byItem[k].filter(function(l){return typeof l.val === 'number';});
      if(list.length < 2) return;
      for(var i=1;i<list.length;i++){
        var a = list[i-1].val, b = list[i].val;
        if(a === 0) continue;
        var pct = Math.abs(b-a)/Math.abs(a)*100;
        var gap = Math.abs(new Date(list[i].date) - new Date(list[i-1].date)) / 86400000;
        if(pct > 60 && gap <= 3){
          out.push({lv:'info', tag:'需核对',
            text:'<b>' + k + ' 在 ' + list[i-1].date + ' 与 ' + list[i].date + ' 之间从 ' + a + ' 变到 ' + b + '，' + Math.round(pct) + '% 的波动集中在两天内。</b>这种幅度要么是真实病情变化，要么是两家医院仪器或单位不同。请先核对原单是不是同一个单位。'});
          break;
        }
      }
    });

    return out;
  }

  function renderFlags(){
    var box = $('flags');
    var list = buildFlags();
    if(!list.length){
      box.innerHTML = '<div class="empty">暂时没挑出疑点。资料填得越多，这一步越有用。</div>';
      return;
    }
    box.innerHTML = list.map(function(f){
      return '<div class="flag '+f.lv+'"><span class="badge">'+esc(f.tag)+'</span><div class="bd">'+f.text+'</div></div>';
    }).join('');

    /* 分歧说明：至少两家医院才需要 */
    var hospN = uniq(S.opinions.map(function(o){ return o.hospital; }).filter(Boolean)).length;
    if(hospN < 2) return;

    var wrap = document.createElement('div');
    wrap.className = 'mt';
    var auto = autoSplitText();
    wrap.innerHTML = '<div class="sub-h" style="margin-top:20px">各院意见的分歧，一句话说清</div>'
      + '<textarea id="splitNote" rows="3" style="width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:9px;font-size:14px;line-height:1.7" '
      + 'placeholder="'+esc(auto || '例：市第一医院认为是糖尿病肾病、按流程管理；省人民医院认为眼底没有视网膜病变、蛋白尿进展过快，建议活检。分歧在「要不要取病理」。')+'">'
      + esc(S.splitNote) + '</textarea>'
      + '<p class="hint">留空的话，摘要里会用自动识别的那句。'+(auto ? '现在自动识别到：'+esc(auto) : '')+'</p>';
    box.appendChild(wrap);
    var ta = $('splitNote');
    ta.addEventListener('input', function(){ S.splitNote = ta.value; touch(); });
  }

  var NEG = /暂无|暂不|未见|未发现|未提示|排除|不考虑|不支持|否认|阴性|无[^\u4e00-\u9fa5]{0,2}$|非$/;

  function dxHits(o){
    var blob = (o.conclusion || '') + ' ' + (o.plan || '');
    var out = [];
    DX_TERMS.forEach(function(t){
      var from = 0;
      while(true){
        var i = blob.indexOf(t, from);
        if(i < 0) break;
        var pre = blob.slice(Math.max(0, i - 8), i);
        if(!NEG.test(pre) && out.indexOf(t) < 0) out.push(t);
        from = i + 1;
      }
    });
    return out;
  }

  function autoSplitText(){
    var hs = uniq(S.opinions.map(function(o){return o.hospital;}).filter(Boolean));
    if(hs.length < 2) return '';
    var parts = [];
    S.opinions.forEach(function(o){
      if(!o.conclusion) return;
      var hits = dxHits(o);
      if(hits.length) parts.push(o.hospital + ' 指向「' + hits.slice(0,2).join('、') + '」');
    });
    if(parts.length < 2) return '';
    return uniq(parts).join('；') + '。两者不一定冲突，但主导方向不同，需要上级医生明确。';
  }

  /* ---------------- 关键事实 ---------------- */
  function candidateFacts(){
    var st = stats();
    var out = [];
    var P = S.profile;

    if(P.question){
      out.push({id:'q', text:'本人这次的核心诉求：' + P.question, on:false});
    }

    /* 病程长度 */
    if(st.first){
      var hn = uniq(S.opinions.map(function(o){return o.hospital;}).filter(Boolean)).length;
      out.push({id:'span', text:'现有资料最早可追溯到 ' + st.first + '，共 ' + S.labs.length + ' 项检查结果' + (hn ? '、' + hn + ' 家医院' : '') + '。', on:true});
    }

    /* 关键异常：每个重点指标一条 */
    var keys = S.labs.filter(function(l){ return isKeyItem(l.item) && labStatus(l) !== 'ok'; });
    var seen = {};
    keys.sort(function(a,b){ return (a.date||'').localeCompare(b.date||''); });
    keys.forEach(function(l){
      if(seen[l.item]) return;
      seen[l.item] = 1;
      var list = st.byItem[l.item];
      var nums = list.filter(function(x){ return typeof x.val === 'number'; });
      var txt;
      if(!nums.length){
        txt = list.length > 1
          ? l.item + ' 反复阳性，共查 ' + list.length + ' 次（最近 ' + l.date + '）。'
          : l.item + ' 阳性（' + l.date + '）。';
      } else {
        var upward = labStatus(l) === 'hi';
        var extreme = upward
          ? nums.reduce(function(p,x){ return x.val > p.val ? x : p; })
          : nums.reduce(function(p,x){ return x.val < p.val ? x : p; });
        txt = l.item + (upward ? ' 最高 ' : ' 最低 ') + extreme.val + ' ' + (l.unit||'')
          + '（' + extreme.date + '），共查 ' + list.length + ' 次。';
      }
      out.push({id:'lab-'+l.item, text:txt, on: out.filter(function(x){return x.id.indexOf('lab-')===0;}).length < 3});
    });

    /* 用药风险 */
    var risky = RULES.filter(function(r){
      try{ return r.test({
        meds: S.meds.map(function(m){return (m.name||'')+' '+(m.dose||'');}),
        hpi: (P.hpi||'')+' '+(P.question||''),
        pmh: P.pmh||'',
        abnormal: st.abnormal.map(function(l){ return {item:l.item, val:typeof l.val==='number'?l.val:NaN, lo:labStatus(l)==='lo', hi:labStatus(l)==='hi'}; })
      }); }catch(e){ return false; }
    });
    var namedMeds = S.meds.filter(function(m){ return (m.name||'').trim(); });
    if(namedMeds.length){
      out.push({id:'med', text:'长期用药 ' + namedMeds.length + ' 种' + (risky.length ? '，其中 ' + risky.length + ' 组与现有异常存在潜在关联（详见疑点）' : '') + '。', on:true});
    }

    /* 阴性 */
    if(S.negative.length){
      out.push({id:'neg', text:'已排除的方向：' + S.negative.map(function(n){return n.g;}).join('、') + '（具体项目附后）。', on:true});
    }

    /* 自填 */
    S.customFacts.forEach(function(t,i){
      out.push({id:'custom-'+i, text:t, on:true});
    });

    return out;
  }

  function ensureKeyFacts(){
    if((S.keyFacts || []).length || S.keyInit) return;
    var cands = candidateFacts();
    S.keyFacts = cands.filter(function(c){ return c.on; }).slice(0,5).map(function(c){ return c.id; });
    S.keyInit = true;
    touch();
  }

  function renderKeyPick(){
    ensureKeyFacts();
    var cands = candidateFacts();
    var box = $('keyPick');
    if(!cands.length){
      box.innerHTML = '<div class="empty">先回第一步把资料填进去，这里会自动生成候选。</div>';
      return;
    }
    var chosen = S.keyFacts || [];
    box.innerHTML = cands.map(function(c){
      var on = chosen.indexOf(c.id) >= 0;
      var over = chosen.length >= 5 && !on;
      return '<div class="kpick '+(on?'on':'')+'" data-kid="'+esc(c.id)+'" style="'+(over?'opacity:.45':'')+'">'
        + '<span class="bx">'+(on?'✓':'')+'</span>'
        + '<span class="tx">'+esc(c.text)+'<em>'+(c.id==='neg'?'省时间':'')+'</em></span></div>';
    }).join('');
    box.querySelectorAll('.kpick').forEach(function(el){
      el.addEventListener('click', function(){
        var id = el.getAttribute('data-kid');
        var idx = S.keyFacts.indexOf(id);
        if(idx >= 0) S.keyFacts.splice(idx,1);
        else {
          if(S.keyFacts.length >= 5){ toast('最多五条。医生真的只看得进五条。'); return; }
          S.keyFacts.push(id);
        }
        touch(); renderKeyPick();
      });
    });
  }

  function chosenFacts(){
    ensureKeyFacts();
    var cands = candidateFacts();
    var map = {};
    cands.forEach(function(c){ map[c.id] = c.text; });
    return (S.keyFacts||[]).map(function(id){ return map[id]; }).filter(Boolean);
  }

  /* ============================================================
     第三步：摘要
     ============================================================ */

  function spark(list, lo, hi){
    var nums = list.filter(function(l){ return typeof l.val === 'number'; });
    var H = 34, W = 480, pad = 6;

    /* 定性结果（阳性/阴性）没有数值，用色块序列表示 */
    if(!nums.length){
      var quals = list.filter(function(l){ return l.qual || typeof l.val === 'string'; });
      if(!quals.length) return '';
      return '<div class="speck">' + quals.map(function(l){
        var st = labStatus(l);
        var cls = st === 'hi' ? 'h' : st === 'lo' ? 'l' : 'o';
        var tip = (l.date||'') + ' ' + (l.val||'');
        return '<i class="'+cls+'" title="'+esc(tip)+'"></i>';
      }).join('') + '</div>';
    }

    if(nums.length < 2){
      /* 只有一次，画位置，不画趋势 */
      var v = nums[0].val;
      var mn = v, mx = v;
      if(typeof lo === 'number' && lo !== null) { mn = Math.min(mn, lo); mx = Math.max(mx, hi); }
      if(mx === mn){ mx = mn + 1; }
      var yy = H - pad - (v - mn) / (mx - mn) * (H - pad*2);
      var yl = (typeof hi === 'number') ? H - pad - (hi - mn)/(mx-mn)*(H-pad*2) : 0;
      var yh = (typeof lo === 'number') ? H - pad - (lo - mn)/(mx-mn)*(H-pad*2) : H;
      var st1 = labStatus(nums[0]);
      var c1 = st1 === 'hi' ? '#a34e28' : st1 === 'lo' ? '#2b5b8f' : '#1d6b62';
      var s = '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">';
      if(typeof lo === 'number' && typeof hi === 'number'){
        s += '<rect x="0" y="'+Math.min(yl,yh).toFixed(1)+'" width="'+W+'" height="'+Math.abs(yh-yl).toFixed(1)+'" fill="#1d6b62" opacity="0.07"/>';
      }
      s += '<line x1="0" y1="'+yy.toFixed(1)+'" x2="'+(W-14)+'" y2="'+yy.toFixed(1)+'" stroke="'+c1+'" stroke-width="1" stroke-dasharray="3 4" opacity="0.5" vector-effect="non-scaling-stroke"/>';
      s += '<circle cx="'+(W-8)+'" cy="'+yy.toFixed(1)+'" r="2.8" fill="'+c1+'"/>';
      s += '</svg>';
      return s;
    }

    var W2 = 480;
    var vs = nums.map(function(l){ return l.val; });
    var min = Math.min.apply(null, vs), max = Math.max.apply(null, vs);
    if(typeof lo === 'number' && lo !== null) min = Math.min(min, lo);
    if(typeof hi === 'number' && hi !== null) max = Math.max(max, hi);
    if(max === min){ max = min + 1; }
    var range = max - min;
    var x = function(i){ return pad + i * (W2 - pad*2) / (nums.length - 1); };
    var y = function(val){ return H - pad - (val - min) / range * (H - pad*2); };

    var g = '<svg viewBox="0 0 '+W2+' '+H+'" preserveAspectRatio="none">';
    if(typeof lo === 'number' && typeof hi === 'number' && lo !== null && hi !== null){
      var y1 = y(hi), y2 = y(lo);
      g += '<rect x="0" y="'+Math.min(y1,y2).toFixed(1)+'" width="'+W2+'" height="'+Math.abs(y2-y1).toFixed(1)+'" fill="#1d6b62" opacity="0.07"/>';
      g += '<line x1="0" y1="'+y1.toFixed(1)+'" x2="'+W2+'" y2="'+y1.toFixed(1)+'" stroke="#1d6b62" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.4"/>';
      g += '<line x1="0" y1="'+y2.toFixed(1)+'" x2="'+W2+'" y2="'+y2.toFixed(1)+'" stroke="#1d6b62" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.4"/>';
    }
    var d = nums.map(function(l,i){ return (i?'L':'M') + x(i).toFixed(1) + ' ' + y(l.val).toFixed(1); }).join(' ');
    g += '<path d="'+d+'" fill="none" stroke="#8c8577" stroke-width="1.3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
    nums.forEach(function(l,i){
      var st = labStatus(l);
      var c = st === 'hi' ? '#a34e28' : st === 'lo' ? '#2b5b8f' : '#1d6b62';
      g += '<circle cx="'+x(i).toFixed(1)+'" cy="'+y(l.val).toFixed(1)+'" r="'+(i===nums.length-1?2.5:1.8)+'" fill="'+c+'"/>';
    });
    g += '</svg>';
    return g;
  }

  function trendRows(facts){
    facts = facts || [];
    var st = stats();
    var rows = [];
    Object.keys(st.byItem).forEach(function(k){
      var list = st.byItem[k];
      var abn = list.some(function(l){ return labStatus(l) !== 'ok'; });
      if(!abn) return;
      var nums = list.filter(function(l){ return typeof l.val === 'number'; });
      if(!nums.length && !list[0].qual) return;
      var dev = 0;
      var last = list[list.length-1];
      var isKey = list.some(function(l){ return isKeyItem(l.item); });
      if(typeof last.val === 'number'){
        if(typeof last.hi === 'number' && last.val > last.hi) dev = (last.val - last.hi) / Math.max(1,Math.abs(last.hi));
        else if(typeof last.lo === 'number' && last.val < last.lo) dev = (last.lo - last.val) / Math.max(1,Math.abs(last.lo));
      } else if (last.qual && last.qual !== 'neg') dev = 1;
      var mentioned = facts.some(function(f){ return mentions(f, k); })
        || mentions(S.profile.question, k);
      var w = LAB_W[k] || (isKey ? 1.3 : 1);
      rows.push({item:k, list:list, nums:nums, isKey:isKey, dev:dev, last:last,
        score:(mentioned ? 50 : 0) + w * 10 + Math.min(dev, 5)});
    });
    rows.sort(function(a,b){ return b.score - a.score; });
    return rows.slice(0,9);
  }

  function renderDoc(){
    var P = S.profile, st = stats();
    var doc = $('doc');
    var nm = P.name || '（未填姓名）';
    var who = [nm];
    if(P.sex) who.push(P.sex);
    if(P.age) who.push(P.age + ' 岁');

    $('docMeta').textContent = '整理于 ' + today();

    /* 什么都没填时，不要生成一张空文书 */
    var hasLab = S.labs.some(function(l){ return (l.item||'').trim(); });
    var hasOp = S.opinions.some(function(o){ return (o.conclusion||o.hospital||o.date||'').trim(); });
    var hasEv = S.events.some(function(e){ return (e.label||'').trim(); });
    var hasQ = S.questions.some(function(q){ return (typeof q === 'string' ? q : (q.text||'')).trim(); });
    var blank = !hasLab && !hasOp && !hasEv && !hasQ
      && !(P.question || '').trim() && !(P.hpi || '').trim() && !(P.name || '').trim();
    var onlyDocs = blank && S.docs.length > 0;
    if(blank && !onlyDocs){
      doc.innerHTML = '<div class="doc-empty">'
        + '<div class="de-h">这里还什么都没有</div>'
        + '<p>摘要是从你填的资料里长出来的，填得越具体，专家能省的时间越多。</p>'
        + '<div class="de-acts">'
        + '<button class="btn primary" data-go="1">去填资料</button>'
        + '<button class="btn ghost" id="deDemo">先看看示例长什么样</button>'
        + '</div>'
        + '<p class="de-note">如果只是想知道这东西有什么用，点右边的示例最快。</p>'
        + '</div>';
      doc.querySelector('[data-go="1"]').addEventListener('click', function(){ go(1); });
      var dd = $('deDemo');
      if(dd) dd.addEventListener('click', demo);
      return;
    }
    if(onlyDocs){
      doc.innerHTML = '<div class="doc-empty">'
        + '<div class="de-h">资料收进来 ' + S.docs.length + ' 份了</div>'
        + '<p>但摘要的主体是病史、用药和化验结果，这几栏还空着。资料清单会排在附页，医生翻到才有用。</p>'
        + '<div class="de-acts">'
        + '<button class="btn primary" data-go="1">接着填病史</button>'
        + '</div>'
        + '<p class="de-note">至少要一句话说清「这次想让医生定什么」，第一页才立得住。</p>'
        + '</div>';
      doc.querySelector('[data-go="1"]').addEventListener('click', function(){ go(1); });
      return;
    }

    /* ---------- 给自己看 ---------- */
    if(S.view === 'self'){
      var qs = S.questions.map(function(q){ return typeof q==='string'?q:(q.text||''); }).filter(Boolean);
      doc.innerHTML = ''
        + '<div class="doc-head"><div class="kicker">就诊前 · 自己这份</div>'
        + '<h1>' + esc(nm) + '，进诊室先说这一段</h1>'
        + '<div class="who"><span>' + esc(who.slice(1).join(' · ')) + '</span><span>' + today() + '</span></div></div>'

        + '<div class="dsec"><div class="dsec-h">照着念</div>'
        + '<div class="chief">医生您好，我这次来主要是想请您帮我定一件事：'
        + esc(P.question || '（第一步里那句「最想让医生定的事」还没填）')
        + '。相关的情况是：' + esc(briefHpi(P.hpi, 170)) + '</div>'
        + '<div class="dnote">念完停一下，把后面那张一页纸递过去。别从「我四年前……」开始讲，医生会打断你。</div></div>'

        + (qs.length ? '<div class="dsec hot"><div class="dsec-h">你准备问的 ' + qs.length + ' 个问题</div>'
          + '<ol class="qq">' + qs.map(function(q){return '<li>'+esc(q)+'</li>';}).join('') + '</ol>'
          + '<div class="dnote">医生回答时记下关键词就行，别逐字记。没听懂的当场问一句「这句我没懂，能再说一遍吗」，不丢人。</div></div>' : '')

        + '<div class="dsec"><div class="dsec-h">出门前检查</div>'
        + '<ul class="neg">'
        + '<li>纸质资料按时间顺序排好' + (S.docs.length ? '，共 ' + S.docs.length + ' 份' : '，别忘了带') + '</li>'
        + '<li>正在吃的药，拍照或者把药盒带上（不要只报药名，剂量和厂家很重要）</li>'
        + '<li>最近一次化验单原件</li>'
        + '<li>不要自己停药。阿司匹林、激素这类药，停之前必须问过医生</li>'
        + '</ul></div>'

        + '<div class="doc-foot">这份是给你自己看的。切到「给医生看」，打印出来带进诊室。</div>';
      return;
    }

    /* ---------- 给医生看 ---------- */
    var facts = chosenFacts();
    var trs = trendRows(facts);
    var ops = S.opinions.filter(function(o){ return o.conclusion || o.hospital; })
      .sort(function(a,b){ return (a.date||'').localeCompare(b.date||''); });

    var tl = [];
    S.events.forEach(function(e){ if(e.label) tl.push({date:e.date, label:e.label, key:/手术|支架|住院|急诊|停药|加重/.test(e.label)}); });
    ops.forEach(function(o){ tl.push({date:o.date, label:'就诊 ' + (o.hospital||'') + (o.dept?'·'+o.dept:''), key:false}); });
    tl = tl.filter(function(x){ return x.date; }).sort(function(a,b){ return a.date.localeCompare(b.date); });
    var tlCut = tl.length > 10;
    if(tlCut) tl = tl.slice(tl.length - 10);

    var qs2 = S.questions.map(function(q){ return typeof q==='string'?q:(q.text||''); }).filter(Boolean);

    var h = '';

    /* ============ 第一页：结论 ============ */
    h += '<div class="dpage">';
    h += '<div class="dpage-tag">第一页 · 结论</div>';

    h += '<div class="doc-head">'
      + '<div class="kicker">会诊摘要 · CONSULT SUMMARY</div>'
      + '<h1>' + esc(nm) + '　' + esc(who.slice(1).join(' · ')) + '</h1>'
      + '<div class="who">'
      + '<span>整理于 ' + today() + '</span>'
      + '<span>' + S.labs.length + ' 项检查</span>'
      + (st.hospitals.length ? '<span>' + st.hospitals.length + ' 家医院</span>' : '')
      + (st.first ? '<span>资料跨度 ' + st.first + ' 起</span>' : '')
      + '</div></div>';

    /* 核心问题 */
    h += '<div class="dsec hot"><div class="dsec-h">这次想请您定的事</div>';
    h += P.question
      ? '<div class="chief">' + esc(P.question) + '</div>'
      : '<div class="chief empty">患者未填写核心问题。以下为资料整理，供参考。</div>';
    h += '</div>';

    /* 关键事实 */
    if(facts.length){
      h += '<div class="dsec"><div class="dsec-h">需要先知道的几件事</div><ol class="kf">'
        + facts.map(function(f){ return '<li>' + esc(f) + '</li>'; }).join('')
        + '</ol></div>';
    }

    /* 异常指标 —— 第一页只放最要紧的六条 */
    if(trs.length){
      var shown = trs.slice(0, 6);
      h += '<div class="dsec"><div class="dsec-h">异常指标与变化方向</div>';
      shown.forEach(function(r){
        var stt = labStatus(r.last);
        var tagCls = stt === 'hi' ? 'hi' : stt === 'lo' ? 'lo' : 'ok';
        var arrow = stt === 'hi' ? '↑' : stt === 'lo' ? '↓' : '';
        var valTxt = typeof r.last.val === 'number' ? r.last.val : (r.last.val || '');
        var sub = r.list.length + ' 次 · ' + r.list[0].date + (r.list.length > 1 ? ' 起' : '');
        h += '<div class="tr-row">'
          + '<div class="tr-name">' + esc(r.item) + '<small>' + esc(sub) + '</small></div>'
          + '<div class="tr-spark">' + spark(r.list, r.last.lo, r.last.hi) + '</div>'
          + '<div class="tr-tag ' + tagCls + '">' + esc(valTxt) + ' ' + arrow
          + '<br><span style="font-weight:400;font-size:9.5px;color:#908a7d">' + esc(r.last.unit||'') + '</span></div>'
          + '</div>';
      });
      h += '<div class="dnote">横向间距是相邻两次检查的间隔，不等距。箭头只表示数值相对参考范围的位置，不代表病情轻重。';
      if(trs.length > 6) h += '另有 ' + (trs.length - 6) + ' 项异常在附页指标表。';
      h += '</div></div>';
    }

    /* 问题 */
    if(qs2.length){
      h += '<div class="dsec hot"><div class="dsec-h">患者想请教的问题</div><ol class="qq">'
        + qs2.map(function(q){ return '<li>' + esc(q) + '</li>'; }).join('')
        + '</ol></div>';
    }

    h += '</div>';

    /* ============ 附页：依据 ============ */
    h += '<div class="pbreak"><span>附页 · 依据（默认不打印；取消勾选「只打第一页」即可一并打印）</span></div>';

    h += '<div class="dpage">';

    /* 时间轴 */
    var docOn = {};
    S.docs.forEach(function(d){
      if(d.date){ docOn[d.date] = (docOn[d.date] || 0) + 1; }
    });
    if(tl.length){
      h += '<div class="dsec"><div class="dsec-h">病程时间轴</div><div class="tl">';
      if(tlCut) h += '<div class="dnote" style="margin:0 0 10px">更早的 ' + (S.events.length + ops.length - 10) + ' 个节点已省略，原始资料可随时调阅。</div>';
      tl.forEach(function(t){
        var dn = docOn[t.date];
        h += '<div class="tl-item ' + (t.key?'key':'') + '"><span class="tl-date">' + esc(t.date) + '</span>'
          + '<div class="tl-tx">' + esc(t.label)
          + (dn ? '<small>当日资料 ' + dn + ' 份</small>' : '')
          + '</div></div>';
      });
      h += '</div></div>';
    }

    /* 其余异常（附页只列数值） */
    if(trs.length > 6){
      h += '<div class="dsec"><div class="dsec-h">其余异常指标</div><p class="medline">'
        + trs.slice(6).map(function(r){
            var v = typeof r.last.val === 'number' ? r.last.val : (r.last.val || '');
            var s2 = labStatus(r.last);
            return esc(r.item) + ' ' + esc(v) + (s2 === 'hi' ? '↑' : s2 === 'lo' ? '↓' : '') + (r.last.unit ? '（' + esc(r.last.unit) + '）' : '');
          }).join('　·　')
        + '</p></div>';
    }

    /* 各院意见 */
    if(ops.length){
      h += '<div class="dsec"><div class="dsec-h">各院意见</div>';
      h += '<table class="opm"><thead><tr><th style="width:25%">时间 / 医院</th><th style="width:42%">结论与依据</th><th>处置</th></tr></thead><tbody>';
      ops.forEach(function(o){
        h += '<tr><td class="hosp">' + esc(o.date||'') + '<small>' + esc((o.hospital||'') + (o.dept?' · '+o.dept:'')) + '</small></td>'
          + '<td>' + esc(o.conclusion||'—') + (o.basis ? '<br><span style="color:#908a7d;font-size:10.5px">依据：'+esc(o.basis)+'</span>' : '') + '</td>'
          + '<td>' + esc(o.plan||'—') + '</td></tr>';
      });
      h += '</tbody></table>';

      var split = S.splitNote || autoSplitText();
      if(split){
        h += '<div class="split"><b>分歧点　</b>' + esc(split) + '</div>';
      }
      h += '</div>';
    }

    /* 阴性 */
    if(S.negative.length){
      h += '<div class="dsec"><div class="dsec-h">已经排除的（不必重复查）</div><ul class="neg">'
        + S.negative.map(function(n){ return '<li><b>' + esc(n.g) + '：</b>' + esc(n.t) + '</li>'; }).join('')
        + '</ul></div>';
    }

    /* 用药 */
    if(S.meds.length){
      h += '<div class="dsec"><div class="dsec-h">目前用药</div><p class="medline">'
        + S.meds.map(function(m){
            return esc(m.name||'') + (m.dose?' ' + esc(m.dose):'') + (m.freq?' ' + esc(m.freq):'');
          }).join('　|　')
        + '</p>';
      if(S.profile.allergy) h += '<div class="dnote">过敏史：' + esc(S.profile.allergy) + '</div>';
      h += '</div>';
    }

    /* 随身资料清单 */
    if(S.docs.length){
      var list = S.docs.slice().sort(function(a,b){
        return (a.date||'9999').localeCompare(b.date||'9999');
      });
      var pg = list.reduce(function(n,d){ return n + ((d.thumbs&&d.thumbs.length) || d.pages || 1); }, 0);
      h += '<div class="dsec"><div class="dsec-h">随身资料清单</div>';
      h += '<table class="doctable"><thead><tr><th style="width:23%">类型</th><th style="width:15%">日期</th><th>内容</th><th style="width:9%">页</th></tr></thead><tbody>';
      list.forEach(function(d){
        var t = typeOf(d.type);
        h += '<tr><td class="dt-type">' + esc(t.n.split('（')[0]) + '</td>'
          + '<td>' + esc(d.date||'—') + '</td>'
          + '<td>' + esc((d.hospital ? d.hospital + '　' : '') + (d.title||'')) + '</td>'
          + '<td class="dt-pg">' + (((d.thumbs&&d.thumbs.length) || d.pages || 1)) + '</td></tr>';
      });
      h += '</tbody></table>';
      h += '<div class="docsum">共 ' + list.length + ' 份，' + pg + ' 页。原始资料随身带，需要核对时按上面的日期顺序取。</div>';
      h += '</div>';
    }

    /* 页脚 */
    h += '<div class="doc-foot">';
    if(S.profile.pmh) h += '<div style="margin-bottom:5px">既往史：' + esc(S.profile.pmh) + '</div>';
    if(S.profile.family) h += '<div style="margin-bottom:5px">家族史：' + esc(S.profile.family) + '</div>';
    h += '<div>本摘要由患者或家属自行整理，用于缩短问诊中的信息采集时间，不构成诊断意见。</div>';
    h += '</div>';

    h += '</div>';

    doc.innerHTML = h;
  }

  /* ---------------- 文字版 ---------------- */
  function plainText(){
    var P = S.profile, st = stats();
    var L = [];
    L.push('【会诊摘要】' + (P.name||'') + ' ' + (P.sex||'') + ' ' + (P.age?P.age+'岁':'') + '　整理于 ' + today());
    L.push('');
    L.push('一、这次想请您定的事');
    L.push(P.question || '（未填写）');
    L.push('');
    var facts = chosenFacts();
    if(facts.length){
      L.push('二、需要先知道的几件事');
      facts.forEach(function(f,i){ L.push((i+1)+'. '+f); });
      L.push('');
    }
    var trs = trendRows();
    if(trs.length){
      L.push('三、异常指标');
      trs.forEach(function(r){
        var vals = r.list.map(function(l){ return (l.date||'').slice(5)+' '+l.val; }).join(' → ');
        var stt = labStatus(r.last);
        L.push('· ' + r.item + '：' + vals + '（' + (r.last.unit||'') + '，参考 ' + (r.last.lo??'') + '-' + (r.last.hi??'') + '）' + (stt==='hi'?'↑':stt==='lo'?'↓':''));
      });
      L.push('');
    }
    if(S.opinions.length){
      L.push('四、各院意见');
      S.opinions.forEach(function(o){
        L.push('· ' + (o.date||'') + ' ' + (o.hospital||'') + ' ' + (o.dept||''));
        L.push('  结论：' + (o.conclusion||'—'));
        L.push('  处置：' + (o.plan||'—'));
      });
      var sp = S.splitNote || autoSplitText();
      if(sp){ L.push('分歧点：' + sp); }
      L.push('');
    }
    if(S.negative.length){
      L.push('五、已排除');
      S.negative.forEach(function(n){ L.push('· ' + n.g + '：' + n.t); });
      L.push('');
    }
    if(S.meds.length){
      L.push('六、目前用药');
      S.meds.forEach(function(m){ L.push('· ' + m.name + ' ' + (m.dose||'') + ' ' + (m.freq||'')); });
      L.push('');
    }
    var qs = S.questions.map(function(q){ return typeof q==='string'?q:(q.text||''); }).filter(Boolean);
    if(qs.length){
      L.push('七、想请教的问题');
      qs.forEach(function(q,i){ L.push((i+1)+'. '+q); });
    }
    return L.join('\n');
  }

  /* ============================================================
     导航
     ============================================================ */
  function go(n){
    S.step = n;
    [1,2,3].forEach(function(i){
      $('page'+i).hidden = (i !== n);
    });
    document.querySelectorAll('.step').forEach(function(b){
      var v = +b.getAttribute('data-go');
      b.classList.toggle('is-active', v === n);
      b.classList.toggle('done', v < n);
    });
    $('btnPrint').hidden = (n !== 3);
    window.scrollTo({top:0, behavior:'smooth'});

    if(n === 2){ renderLabTable(); renderFlags(); renderKeyPick(); }
    if(n === 3){ renderDoc(); var of2 = $('onlyFirst'); if(of2) $('doc').classList.toggle('only-first', of2.checked); }
  }

  function demo(){
    if(S.labs.length > 1 && !confirm('载入示例会覆盖当前已经填好的内容，继续吗？')) return;
    var d = DEMO;
    S.profile = JSON.parse(JSON.stringify(d.profile));
    S.meds = JSON.parse(JSON.stringify(d.meds));
    S.labs = JSON.parse(JSON.stringify(d.labs));
    S.opinions = JSON.parse(JSON.stringify(d.opinions));
    S.events = JSON.parse(JSON.stringify(d.events));
    S.docs = JSON.parse(JSON.stringify(d.docs || []));
    S.docType = '';
    fileMemo = {}; ocrBusy = {}; openOcr = {};
    S.questions = JSON.parse(JSON.stringify(d.questions));
    S.negative = JSON.parse(JSON.stringify(d.negative));
    S.keyFacts = []; S.customFacts = []; S.splitNote = d.splitNote || ''; S.keyInit = false;
    S.view = 'doctor';
    touch();
    fillProfile(); renderMeds(); renderOps(); renderEvents(); renderQuestions(); renderDocs();
    go(3);
    toast('示例已载入。这是一份脱敏改编的虚构病例。');
  }

  function reset(){
    S = {
      profile:{ name:'', sex:'', age:'', question:'', hpi:'', pmh:'', allergy:'', family:'' },
      meds:[], labs:[], opinions:[], events:[], docs:[], questions:[], docType:'',
      negative:[], keyFacts:[], customFacts:[], splitNote:'', view:'doctor', step:1, keyInit:false
    };
    save();
    fillProfile(); renderMeds(); renderOps(); renderEvents(); renderQuestions(); renderDocs();
    $('labPreview').hidden = true;
    $('parseMsg').textContent = '';
    go(1);
    toast('已清空');
  }

  /* ============================================================
     初始化
     ============================================================ */
  function init(){
    var had = load();

    bindProfile();
    bindRows();
    bindParse();

    renderShootRules();
    renderDocTypes();
    renderDocHint();
    renderManual();
    renderMeds(); renderOps(); renderEvents(); renderQuestions(); renderDocs();

    /* 空状态：先给一行，让人知道怎么填 */
    if(!had){
      if(!S.meds.length) S.meds.push({name:'',dose:'',freq:''});
      if(!S.opinions.length) S.opinions.push({date:'',hospital:'',dept:'',conclusion:'',plan:'',basis:''});
      if(!S.questions.length) S.questions.push('');
      renderMeds(); renderOps(); renderQuestions();
    }

    document.querySelectorAll('[data-go]').forEach(function(b){
      b.addEventListener('click', function(){ go(+b.getAttribute('data-go')); });
    });

    $('btnDemo').addEventListener('click', demo);
    $('btnPrint').addEventListener('click', function(){ window.print(); });
    $('btnPrint2').addEventListener('click', function(){ window.print(); });
    var of = $('onlyFirst');
    var syncOnly = function(){ $('doc').classList.toggle('only-first', of.checked); };
    of.addEventListener('change', syncOnly);
    setTimeout(syncOnly, 0);

    $('btnCopy').addEventListener('click', function(){
      copyText(plainText(), '已复制，可以直接粘到在线问诊或微信里');
    });

    $('btnExport').addEventListener('click', function(){
      var blob = new Blob([plainText()], {type:'text/plain;charset=utf-8'});
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '会诊摘要_' + (S.profile.name||'患者') + '_' + today() + '.txt';
      a.click();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
      toast('已下载');
    });

    $('btnReset').addEventListener('click', function(){
      if(confirm('清空所有内容？这一步不能撤销。')){
        localStorage.removeItem(LS_KEY);
        reset();
      }
    });

    document.querySelectorAll('.seg').forEach(function(b){
      b.addEventListener('click', function(){
        document.querySelectorAll('.seg').forEach(function(x){ x.classList.remove('is-on'); });
        b.classList.add('is-on');
        S.view = b.getAttribute('data-view');
        touch(); renderDoc();
      });
    });

    $('btnKeyAdd').addEventListener('click', function(){
      var v = $('keyCustom').value.trim();
      if(!v) return;
      S.customFacts.push(v);
      S.keyFacts.push('custom-' + (S.customFacts.length-1));
      $('keyCustom').value = '';
      touch(); renderKeyPick();
    });
    $('keyCustom').addEventListener('keydown', function(e){
      if(e.key === 'Enter') $('btnKeyAdd').click();
    });

    go(had && S.step ? S.step : 1);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
