/* ============================================================
   docs.js —— 资料类型、拍摄指引、图片体检
   核心想法：多数人不是不肯整理，是不知道「该拍哪一版」。
   报告和片子是两样东西，医生要的往往是你没拍的那样。
   ============================================================ */

window.DOC_TYPES = [
  {
    k:'note', n:'门诊病历 / 病历本', short:'打印版能识别，手写只能存档',
    ver:'首选医院系统打印出来的电子病历（自助机打的那张，或者公众号、APP 里下载的）。手写病历本只能拍照存档，字认不出来。',
    count:'通常 1–3 页',
    ocr:'打印的电子病历能识别，而且认得不错。手写的那几行认不出来，别指望它，自己敲进去更快。',
    tips:[
      '先找电子版。公众号、APP、自助机都能打出或导出电子病历，那上面的字是打印体，识别和粘贴都行。',
      '只有手写本的话，正反面、封面、粘贴页都拍全，一页别少。',
      '封面也要拍。上面有条形码和就诊卡号，医院系统靠它调档。',
      '手写那几行最要紧。打印的部分谁都能打字，手写的是当时医生的判断。',
      '有粘贴化验单的页面，一起拍进来，别漏。'
    ],
    traps:[
      '只拍了打印的诊断，把下面的手写医嘱裁掉了。',
      '拿手写那页去识别，出来一堆错字。手写的连人都不一定认得出，别为难机器。'
    ]
  },
  {
    k:'discharge', n:'出院小结 / 住院记录', short:'最后一页最容易漏',
    ver:'每一页都拍，包括出院医嘱那一页。',
    count:'通常 2–4 页',
    ocr:'打印版能识别，扫描件一般也行。医生手写补充的那几行认不出来。',
    tips:[
      '首页的病案号拍清楚，复查时医院能直接调出全部记录。',
      '出院带药的清单单独拍一张。',
      '手术记录如果单独有一页，也要。'
    ],
    traps:['只拍了第一页的入院诊断，没拍出院诊断和随访建议。']
  },
  {
    k:'lab', n:'化验单（血 / 尿 / 便）', short:'参考范围必须在画面里',
    ver:'原件拍照，或者医院公众号里下载的 PDF。两者都行，PDF 更好。',
    count:'一张 A4 分两张拍',
    ocr:'打印版识别效果最好，尤其是自助机打的那种。PDF 是电子文本，里面的字复制出来直接能用，比拍照强。',
    tips:[
      '拍全，别裁边。医院名、日期、参考范围那一列，缺一样医生就得猜。',
      '一张纸分两张拍，比一张糊的强。字看得清比整页进画面重要。',
      '关掉美颜和扫描滤镜。淡色的打印字会被滤镜吃掉。',
      '多页的按顺序连着拍，中间别漏页。'
    ],
    traps:[
      '只拍数值，没拍参考范围。各家医院的参考区间不一样，医生没法判断你这张到底算不算异常。',
      '用了微信里的「拍摄」，图被压缩过，数值后面的小数点糊成一个点。'
    ]
  },
  {
    k:'report', n:'检查报告（CT / 超声 / 内镜）', short:'这是文字结论，不是片子',
    ver:'报告单原件。这是医生写的那张纸，不是影像本身。',
    count:'1–2 页',
    ocr:'报告上的打印文字能识别。报告里嵌的图（超声图、内镜照片）识别不出，那部分只能看图。',
    tips:[
      '报告上的「影像号」或「检查号」拍清楚，凭这个号能调出原始图像。',
      '超声报告上的图虽然小，也别裁，医生会看探头位置。',
      '内镜报告如果有彩色照片，一定要拍，那几张比文字有用。'
    ],
    traps:['以为有了报告单就等于有了片子。这是两回事，下一类才是片子。']
  },
  {
    k:'film', n:'影像片子（CT / MRI 的胶片或光盘）', short:'最常被漏掉、也最讲拍法',
    ver:'片子或光盘。医院给的胶片、或者刻的光盘，都带上；能要到电子版最好。',
    count:'一格一张，CT 可能十几张',
    ocr:'片子上全是图，没有可识别的文字。这一类别点识别，省点时间。',
    tips:[
      '挑个白天，把片子贴在窗玻璃上，让光从背后透过来。阴天也行，太阳直射反而不行，会有亮斑。',
      '关掉闪光灯。开着必反光，一张白花花。',
      '手机正对片子，别斜着举。斜着拍四角会变形，医生看着别扭。',
      '一格一张。整版拍下来，放大也看不清，等于没拍。',
      '先把片袋上的信息条拍一张：姓名、日期、医院、序列号。医生第一件事是核对这是不是本人、哪一次。',
      '拍完在手机上放到最大，能看清片角那行小字，才算过关。',
      '药膜面朝你。片子有正反面，反了整张发灰，看什么都没细节。'
    ],
    traps:[
      '玻璃反光：挪半步，让手机和玻璃之间没有灯或窗的倒影。',
      '用微信「拍摄」拍片子，压缩以后全是马赛克。用系统相机。',
      '拍了几张就上传，没检验过清不清楚。到诊室才发现看不清，来不及了。',
      '光盘直接揣兜里带来。多数门诊电脑读不了你的光盘，最好在家导出成图片或 PDF。'
    ]
  },
  {
    k:'path', n:'病理报告', short:'确诊那一步靠它',
    ver:'报告原件。如果做过手术或活检，这份最值钱。',
    count:'1–2 页',
    ocr:'打印版能识别，免疫组化那几页表格要拍正，歪了会串行。',
    tips:[
      '免疫组化的那一页也要，别只拍结论。',
      '如果有蜡块或切片在医院，提前问清借阅流程，通常要押金。'
    ],
    traps:['只拍了「符合 XX」那句结论，没拍下面的免疫组化结果。']
  },
  {
    k:'rx', n:'处方 / 处置单 / 缴费单', short:'证明你用过什么药',
    ver:'原件拍照。药名、剂量、用法三样要能看清。',
    count:'1 页',
    ocr:'打印处方能识别。手写处方基本认不出。',
    tips:[
      '药盒也可以拍一张，剂量和厂家比处方更准。',
      '输过液、做过处置的，处置单留着。'
    ],
    traps:['只记了药名，没记剂量。同一种药 5 mg 和 20 mg 是两回事。']
  },
  {
    k:'other', n:'其他', short:'拿不准就先拍下来',
    ver:'先拍，后面再归类。',
    count:'不限',
    ocr:'打印体一般能认，手写不行。',
    tips:['拿不准属于哪一类的时候，先拍下来。宁可多拍，别漏。'],
    traps:[]
  }
];

/* 通用拍摄守则，放在手册顶部 */
window.SHOOT_RULES = [
  '用系统相机，不用微信里的「拍摄」。微信会压缩，字会糊。',
  '不加滤镜，不开美颜。医疗单据要的是清楚，不是好看。',
  '一张纸分两张拍，比一张全塞进去清楚。',
  '拍完在手机上放大到最大看一眼。看不清就重拍，别等到诊室才发现。',
  '光线用窗边的自然光，关掉顶灯，避开直射太阳。'
];

/* 从文件名里猜日期和内容，猜不到就留空 */
window.guessFromName = function(name){
  var out = {date:'', title:''};
  var base = String(name || '').replace(/\.[a-zA-Z0-9]+$/,'');
  var m = base.match(/(20\d{2})[-_.年]?(\d{1,2})[-_.月]?(\d{1,2})/);
  if(m){
    out.date = m[1] + '-' + ('0'+m[2]).slice(-2) + '-' + ('0'+m[3]).slice(-2);
    base = base.replace(m[0], ' ');
  }
  var t = base.replace(/[_\-\s]+/g,' ').trim();
  if(t && !/^img|^dsc|^mmexport|^wx.?cam/i.test(t)) out.title = t.slice(0, 24);
  return out;
};

/* 图片体检：亮度、过曝、死黑、分辨率 */
window.inspectImage = function(file){
  return new Promise(function(resolve){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){
      var W = img.naturalWidth || 0, H = img.naturalHeight || 0;
      var s = 48;
      var c = document.createElement('canvas');
      c.width = s; c.height = s;
      var ctx = c.getContext('2d');
      var res = {W:W, H:H, avg:0, over:0, dark:0, thumb:'', warn:[]};
      try{
        ctx.drawImage(img, 0, 0, s, s);
        var d = ctx.getImageData(0, 0, s, s).data;
        var sum = 0, sum2 = 0, dark = 0, n = s * s;
        var hist = new Array(256); for(var q = 0; q < 256; q++) hist[q] = 0;
        for(var i = 0; i < d.length; i += 4){
          var l = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
          sum += l; sum2 += l * l;
          hist[Math.min(255, Math.round(l))]++;
          if(l < 24) dark++;
        }
        res.avg = sum / n;
        res.std = Math.sqrt(Math.max(0, sum2 / n - res.avg * res.avg));
        res.dark = dark / n;
        /* 动态范围：一张看得清的单据，纸白和字黑之间应该拉得很开 */
        var acc = 0, p5 = 0, p95 = 255;
        for(var a = 0; a < 256; a++){ acc += hist[a]; if(acc >= n * 0.05){ p5 = a; break; } }
        acc = 0;
        for(var b2 = 255; b2 >= 0; b2--){ acc += hist[b2]; if(acc >= n * 0.05){ p95 = b2; break; } }
        res.range = p95 - p5;
      }catch(e){}

      /* 缩略图：长边 520，够核对 */
      try{
        var maxSide = 520;
        var sc = Math.min(1, maxSide / Math.max(W, H));
        var tc = document.createElement('canvas');
        tc.width = Math.max(1, Math.round(W * sc));
        tc.height = Math.max(1, Math.round(H * sc));
        tc.getContext('2d').drawImage(img, 0, 0, tc.width, tc.height);
        res.thumb = tc.toDataURL('image/jpeg', 0.6);
      }catch(e){}

      /* 只报能确诊的问题。白纸本身很亮，不能用「过曝」判断反光，误报太多 */
      if(res.avg > 0){
        /* 只用能确诊的三条。试过用「明暗差」判断字糊不糊，
           但整页文字缩到几十像素后会被平均成一片浅灰，满页清楚的单据也会被误判，所以不做了。 */
        if(res.avg < 60) res.warn.push('整体偏暗，可能是背光不够，或者灯离纸太近挡了光');
        if(res.std < 10) res.warn.push('画面几乎是纯色，可能拍空了、被手指挡住，或者整张都是反光');
        if(res.dark > 0.35) res.warn.push('大片死黑，可能只拍到半张');
      }
      if(W && Math.max(W, H) < 1000) res.warn.push('分辨率偏低，放大后看不清参考范围那种小字');
      if(W && H){
        var ar = W / H;
        if(ar > 2.4) res.warn.push('特别长条，像是只截了一部分，看看有没有整页拍进去');
      }

      URL.revokeObjectURL(url);
      resolve(res);
    };
    img.onerror = function(){
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
};

/* 资料缺项：按已经有的推断还该有什么 */
window.docGaps = function(docs, ctx){
  var out = [];
  var has = function(k){ return docs.some(function(d){ return d.type === k; }); };
  var txt = function(k){ return docs.filter(function(d){ return d.type === k; })
    .map(function(d){ return (d.title||'') + ' ' + (d.note||''); }).join(' '); };
  if(!docs.length) return out;

  var reportTxt = txt('report') + ' ' + txt('path');
  var filmTxt = txt('film');
  var imgWord = /CT|磁共振|MRI|核磁|X线|DR|造影|PET/i;

  if(imgWord.test(reportTxt) && !has('film')){
    out.push({
      k:'film',
      text:'影像报告有了，片子没见着。<b>报告是结论，片子是证据</b>，医生判断手术或下一步方案时要看片子。怎么拍片子，见下面的手册。'
    });
  }
  if(has('film') && !has('report')){
    out.push({k:'report', text:'片子上传了，文字报告没有。报告上有影像号，凭它能调出原始图像，值得补一张。'});
  }
  if(ctx && /住院|手术|入院|出院/.test(ctx) && !has('discharge')){
    out.push({k:'discharge', text:'病程里出现过住院或手术，但出院小结没上传。出院医嘱和手术记录往往藏在最后一页。'});
  }
  if(has('lab') && !has('report') && !has('film') && !has('note')){
    out.push({k:'note', text:'只有化验单，没有病历本或检查报告。化验单说明「数是多少」，病历说明「医生怎么想」，后者更值钱。'});
  }
  if(!has('lab')){
    out.push({k:'lab', text:'还没上传化验单。血、尿、便常规是最基础的一层，没有它前面几栏都是空的。'});
  }
  return out;
};
