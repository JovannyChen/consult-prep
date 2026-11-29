/* ============================================================
   parse.js —— 化验单文字识别
   不接大模型，纯规则。理由是：这个环节错一个数就是错的，
   规则至少可以被检查、被复现、被你自己核对。
   ============================================================ */

(function(){
  'use strict';

  /* 单位按长度降序，否则「mg/L」会被「g/L」抢先匹配掉 */
  var UNITS = ['10^9/L','10^12/L','×10^9/L','×10^12/L','g/L','mg/L','mg/dL','mg/g',
    'μg/g','ug/g','ng/mL','pg/mL','IU/mL','U/mL','RU/mL','μmol/L','umol/L','mmol/L',
    'mL/min','mL/min/1.73m²','mm/h','g/24h','mg/24h','/HP','ng/L','fL','pg','%','s']
    .sort(function(a,b){ return b.length - a.length; });

  function norm(s){
    return String(s)
      .replace(/[０-９]/g, function(c){return String.fromCharCode(c.charCodeAt(0)-65248);})
      .replace(/[：]/g, ':')
      .replace(/[，、]/g, ',')
      .replace(/[（]/g, '(').replace(/[）]/g, ')')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function pickDate(line){
    var m = line.match(/(20\d{2})\s*[-\/年.]\s*(\d{1,2})\s*[-\/月.]\s*(\d{1,2})/);
    if(!m) return null;
    var mo = ('0'+m[2]).slice(-2), da = ('0'+m[3]).slice(-2);
    return m[1]+'-'+mo+'-'+da;
  }

  function matchValue(s){
    var t = s.replace(/^[\s:=\-—]+/, '');
    var out = {val:null, qual:null, rest:''};

    // 定性结果
    var qm = t.match(/^(弱阳性|阳性|强阳性|阴性|未见异常|未见|正常|negative|positive|±)/i);
    if(qm){
      out.qual = /弱阳性|阳性|positive|±/i.test(qm[1]) ? (/弱/.test(qm[1]) ? 'pos-weak' : 'pos') : 'neg';
      out.val = qm[1].replace(/^(negative|positive)$/i, function(x){return /neg/i.test(x)?'阴性':'阳性';});
      out.rest = t.slice(qm[1].length);
      return out;
    }

    // 数值
    var nm = t.match(/^(<|>|≤|≥)?\s*(-?\d+(?:\.\d+)?)/);
    if(!nm) return out;

    // 范围型结果，如「13-22/HP」
    var rm = t.match(/^(\d+\s*[~\-—–]\s*\d+\s*\/\s*HP)/i);
    if(rm){
      out.val = rm[1].replace(/\s/g,'').replace(/\/hp$/i,'/HP');
      out.qual = 'pos';
      out.rest = t.slice(rm[1].length);
      return out;
    }

    // 如果数字后面紧跟 -数字，说明这是参考范围，不是结果值
    var tail = t.slice(nm[0].length);
    if(/^\s*[~\-—–至]\s*\d/.test(tail)) return {val:null,qual:null,rest:''};

    // 「1+」「2+」这类半定量结果
    var plus = t.slice(nm[0].length).match(/^\s*(\+{1,4})/);
    if(plus){
      out.val = nm[2] + plus[1];
      out.qual = 'pos';
      out.rest = t.slice(nm[0].length + plus[0].length);
      return out;
    }

    var raw = (nm[1]||'') + nm[2];
    out.val = /^[<>≤≥]/.test(raw) ? raw : parseFloat(nm[2]);
    out.rest = tail;
    return out;
  }

  function pickUnit(s, dict){
    var u = norm(s).toLowerCase();
    for(var i=0;i<UNITS.length;i++){
      if(u.indexOf(UNITS[i].toLowerCase()) >= 0){
        return UNITS[i].replace('ug/g','μg/g').replace('umol/L','μmol/L').replace(/\/([A-Z])/g, function(m,c){ return '/'+c; });
      }
    }
    return dict.unit || '';
  }

  function pickRef(s){
    var m = norm(s).match(/(\d+(?:\.\d+)?)\s*[~\-—–至]\s*(\d+(?:\.\d+)?)/);
    if(m) return {lo:parseFloat(m[1]), hi:parseFloat(m[2]), fromText:true};
    var m2 = norm(s).match(/(?:≤|<)\s*(\d+(?:\.\d+)?)/);
    if(m2) return {lo:0, hi:parseFloat(m2[1]), fromText:true};
    return {lo:null, hi:null, fromText:false};
  }

  /* 关键：判断这条化验是偏高、偏低还是正常 */
  window.labStatus = function(l){
    if(l.qual){
      if(l.qual==='neg') return 'ok';
      return 'hi';
    }
    var v = l.val;
    if(typeof v !== 'number' || isNaN(v)) return '';
    if(typeof l.hi === 'number' && l.hi !== null && v > l.hi) return 'hi';
    if(typeof l.lo === 'number' && l.lo !== null && v < l.lo) return 'lo';
    return 'ok';
  };

  /* 单行解析 */
  function parseLine(line){
    var s = norm(line).toLowerCase();
    var best = null;

    for(var t=0;t<LAB_TOKENS.length;t++){
      var tok = LAB_TOKENS[t];
      var from = 0;
      while(true){
        var i = s.indexOf(tok, from);
        if(i < 0) break;
        from = i + 1;

        var before = i === 0 ? '' : s.charAt(i-1);
        var after = s.charAt(i + tok.length);
        var okB = i === 0 || /[\s:,(;]/.test(before);
        /* OCR 会把「尿素 11.2」黏成「尿素11.2」。中文指标名后面直接跟数字，算合法 */
        var okA = after === '' || /[\s:=,(;]/.test(after)
          || (/[0-9<>\u2264\u2265]/.test(after) && /[\u4e00-\u9fa5]$/.test(tok));
        if(!okB || !okA) continue;

        var rest = s.slice(i + tok.length);
        var mv = matchValue(rest);
        if(mv.val === null) continue;

        var dict = LAB_INDEX[tok];
        var score = tok.length * 10 - i;
        if(!best || score > best.score){
          best = {score:score, tok:tok, rest:rest, mv:mv, dict:dict};
        }
      }
    }

    if(!best) return null;
    var d = best.dict;
    var ref = pickRef(best.mv.rest || '');
    var lo = ref.fromText ? ref.lo : d.lo;
    var hi = ref.fromText ? ref.hi : d.hi;

    return {
      item: d.k,
      group: d.g,
      val: best.mv.val,
      qual: best.mv.qual,
      unit: pickUnit(best.rest, d) || d.u || '',
      lo: lo, hi: hi,
      key: !!d.key,
      raw: line
    };
  }

  /* 主入口：整段文字 */
  window.parseLabs = function(text){
    var lines = String(text).split(/\r?\n/);
    var curDate = '';
    var items = [], missed = [];

    lines.forEach(function(raw){
      var line = raw.trim();
      if(!line) return;

      var d = pickDate(line);
      var stripped = line;
      if(d){
        curDate = d;
        stripped = line.replace(/(20\d{2})\s*[-\/年.]\s*(\d{1,2})\s*[-\/月.]\s*(\d{1,2})\s*日?/, '').trim();
        if(!stripped || /^[\s:：]*$/.test(stripped)) return;
        // 日期后面可能还有医院名，去掉开头的分隔符
        stripped = stripped.replace(/^[\s:：,、\-—]+/, '');
        if(!stripped) return;
      }

      var r = parseLine(stripped);
      if(r){
        r.date = curDate;
        items.push(r);
      } else if(line.length > 3){
        missed.push(line);
      }
    });

    return {items: items, missed: missed, date: curDate};
  };

  /* 把单个指标的多条记录变成趋势描述 */
  window.trendOf = function(list){
    if(!list.length) return {dir:'flat', text:''};
    var nums = list.filter(function(l){return typeof l.val === 'number';});
    if(nums.length < 2){
      return {dir:'flat', text: nums.length ? (labStatus(nums[0])==='ok' ? '单次正常' : '单次异常') : ''};
    }
    var a = nums[0].val, b = nums[nums.length-1].val;
    var delta = b - a;
    var pct = a === 0 ? 0 : delta / Math.abs(a) * 100;
    var peak = nums.reduce(function(p,x){return Math.abs(x.val-a) > Math.abs(p.val-a) ? x : p;}, nums[0]);

    var dir = 'flat';
    if(Math.abs(pct) < 8) dir = 'flat';
    else if(pct > 0) dir = 'up';
    else dir = 'down';

    // 是否有波动折返
    var turned = false;
    for(var i=1;i<nums.length;i++){
      var d1 = nums[i].val - nums[i-1].val;
      if(i>1){
        var d0 = nums[i-1].val - nums[i-2].val;
        if(d0 * d1 < 0) turned = true;
      }
    }

    var last = nums[nums.length-1];
    var st = labStatus(last);
    var word = dir==='up' ? '上升' : dir==='down' ? '下降' : '相对稳定';
    var txt = word;
    if(turned) txt += '，中途有折返';
    if(typeof peak.val === 'number' && peak !== last){
      txt += '，最' + (peak.val > a ? '高' : '低') + ' ' + peak.val;
    }
    return {dir:dir, pct:pct, turned:turned, text:txt, status:st};
  };

})();
