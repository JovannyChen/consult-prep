/* ============================================================
   dict.js —— 指标词典
   目的只有一个：让「Hb」「HGB」「血红蛋白」「血红蛋白浓度」
   在程序里是同一个东西。不同医院的报告缩写不一样，
   不统一就没法拉趋势。
   ============================================================ */

window.LAB_DICT = [
  /* 血常规 */
  {k:'血红蛋白',a:['hb','hgb','血红蛋白浓度','hemoglobin','血色素'],g:'血常规',u:'g/L',lo:115,hi:150,key:1,alias:'Hb'},
  {k:'红细胞计数',a:['rbc','红细胞','red blood cell'],g:'血常规',u:'10^12/L',lo:3.8,hi:5.1,alias:'RBC'},
  {k:'白细胞计数',a:['wbc','白细胞','white blood cell'],g:'血常规',u:'10^9/L',lo:3.5,hi:9.5,alias:'WBC'},
  {k:'中性粒细胞百分比',a:['neut%','neut','中性粒细胞比率','中性粒细胞'],g:'血常规',u:'%',lo:40,hi:75},
  {k:'淋巴细胞百分比',a:['lymph%','lym%','淋巴细胞比率','淋巴细胞'],g:'血常规',u:'%',lo:20,hi:50},
  {k:'嗜酸性粒细胞百分比',a:['eo%','eos%','嗜酸性粒细胞'],g:'血常规',u:'%',lo:0.4,hi:8},
  {k:'血小板计数',a:['plt','血小板'],g:'血常规',u:'10^9/L',lo:125,hi:350,key:1,alias:'PLT'},
  {k:'红细胞压积',a:['hct','血细胞比容','红细胞比容'],g:'血常规',u:'%',lo:35,hi:45,alias:'HCT'},
  {k:'平均红细胞体积',a:['mcv'],g:'血常规',u:'fL',lo:82,hi:100,alias:'MCV'},
  {k:'平均血红蛋白量',a:['mch'],g:'血常规',u:'pg',lo:27,hi:34,alias:'MCH'},
  {k:'平均血红蛋白浓度',a:['mchc'],g:'血常规',u:'g/L',lo:316,hi:354,alias:'MCHC'},
  {k:'红细胞分布宽度',a:['rdw-sd','rdw-cv','rdw','红细胞分布宽度sd'],g:'血常规',u:'fL',lo:37,hi:50,alias:'RDW'},
  {k:'网织红细胞百分比',a:['ret%','ret','网织红细胞'],g:'血常规',u:'%',lo:0.5,hi:1.5},

  /* 炎症 */
  {k:'C反应蛋白',a:['crp','c-反应蛋白','超敏c反应蛋白','hs-crp','hscrp'],g:'炎症',u:'mg/L',lo:0,hi:10,key:1,alias:'CRP'},
  {k:'血清淀粉样蛋白A',a:['saa','血清淀粉样蛋白'],g:'炎症',u:'mg/L',lo:0,hi:10,key:1,alias:'SAA'},
  {k:'血沉',a:['esr','红细胞沉降率'],g:'炎症',u:'mm/h',lo:0,hi:20,alias:'ESR'},
  {k:'降钙素原',a:['pct','降钙素原'],g:'炎症',u:'ng/mL',lo:0,hi:0.05,alias:'PCT'},
  {k:'白介素6',a:['il-6','il6','白介素-6'],g:'炎症',u:'pg/mL',lo:0,hi:7},

  /* 肝肾功能 */
  {k:'谷丙转氨酶',a:['alt','丙氨酸氨基转移酶','谷丙'],g:'肝功能',u:'U/L',lo:7,hi:40,alias:'ALT'},
  {k:'谷草转氨酶',a:['ast','天门冬氨酸氨基转移酶','谷草'],g:'肝功能',u:'U/L',lo:13,hi:35,alias:'AST'},
  {k:'碱性磷酸酶',a:['alp','碱性磷酸酶'],g:'肝功能',u:'U/L',lo:35,hi:100,alias:'ALP'},
  {k:'γ-谷氨酰转肽酶',a:['ggt','γ-gt','谷氨酰转肽酶'],g:'肝功能',u:'U/L',lo:7,hi:45,alias:'GGT'},
  {k:'总胆红素',a:['tbil','总胆红素'],g:'肝功能',u:'μmol/L',lo:5,hi:21,alias:'TBIL'},
  {k:'直接胆红素',a:['dbil','直接胆红素'],g:'肝功能',u:'μmol/L',lo:0,hi:7,alias:'DBIL'},
  {k:'白蛋白',a:['alb','albumin','血清白蛋白'],g:'肝功能',u:'g/L',lo:40,hi:55,key:1,alias:'Alb'},
  {k:'球蛋白',a:['glb','球蛋白'],g:'肝功能',u:'g/L',lo:20,hi:35},
  {k:'肌酐',a:['cr','scr','crea','肌酐','血肌酐'],g:'肾功能',u:'μmol/L',lo:41,hi:81,key:1,alias:'Cr'},
  {k:'尿素',a:['bun','urea','尿素氮','尿素'],g:'肾功能',u:'mmol/L',lo:2.6,hi:7.5,alias:'BUN'},
  {k:'尿酸',a:['ua','尿酸'],g:'肾功能',u:'μmol/L',lo:155,hi:357,alias:'UA'},
  {k:'eGFR',a:['egfr','肾小球滤过率','估算肾小球滤过率','gfr'],g:'肾功能',u:'mL/min',lo:90,hi:120,key:1},

  /* 电解质 */
  {k:'血钾',a:['k','钾','血钾'],g:'电解质',u:'mmol/L',lo:3.5,hi:5.3,alias:'K'},
  {k:'血钠',a:['na','钠','血钠'],g:'电解质',u:'mmol/L',lo:137,hi:147,alias:'Na'},
  {k:'血氯',a:['cl','氯'],g:'电解质',u:'mmol/L',lo:99,hi:110,alias:'Cl'},
  {k:'血钙',a:['ca','钙','总钙'],g:'电解质',u:'mmol/L',lo:2.11,hi:2.52,alias:'Ca'},

  /* 凝血 */
  {k:'凝血酶原时间',a:['pt','凝血酶原时间'],g:'凝血',u:'s',lo:11,hi:14.5,alias:'PT'},
  {k:'INR',a:['inr','国际标准化比值'],g:'凝血',u:'',lo:0.8,hi:1.2,alias:'INR'},
  {k:'活化部分凝血活酶时间',a:['aptt','部分凝血活酶时间'],g:'凝血',u:'s',lo:26,hi:40,alias:'APTT'},
  {k:'纤维蛋白原',a:['fib','纤维蛋白原'],g:'凝血',u:'g/L',lo:2,hi:4,alias:'FIB'},
  {k:'D-二聚体',a:['d-dimer','ddimer','d二聚体'],g:'凝血',u:'mg/L',lo:0,hi:0.55},

  /* 铁代谢与营养 */
  {k:'血清铁',a:['si','血清铁','铁'],g:'铁代谢',u:'μmol/L',lo:9,hi:27},
  {k:'铁蛋白',a:['fer','铁蛋白','血清铁蛋白'],g:'铁代谢',u:'ng/mL',lo:13,hi:150,key:1,alias:'Fer'},
  {k:'总铁结合力',a:['tibc','总铁结合力'],g:'铁代谢',u:'μmol/L',lo:45,hi:75,alias:'TIBC'},
  {k:'转铁蛋白饱和度',a:['tsat','ts','转铁蛋白饱和度'],g:'铁代谢',u:'%',lo:20,hi:50,key:1,alias:'TSAT'},
  {k:'可溶性转铁蛋白受体',a:['stfr','可溶性转铁蛋白受体'],g:'铁代谢',u:'mg/L',lo:0.76,hi:1.76,alias:'sTfR'},
  {k:'叶酸',a:['folate','叶酸'],g:'营养',u:'ng/mL',lo:3.9,hi:26.8},
  {k:'维生素B12',a:['vitb12','b12','维生素b12'],g:'营养',u:'pg/mL',lo:197,hi:771},
  {k:'25羟维生素D',a:['25-oh-vd','25(oh)d','维生素d'],g:'营养',u:'ng/mL',lo:30,hi:100},

  /* 免疫 */
  {k:'类风湿因子',a:['rf','类风湿因子'],g:'免疫',u:'IU/mL',lo:0,hi:20,key:1,alias:'RF'},
  {k:'抗CCP抗体',a:['ccp','抗ccp抗体','抗环瓜氨酸肽抗体'],g:'免疫',u:'RU/mL',lo:0,hi:5,key:1},
  {k:'抗核抗体',a:['ana','抗核抗体'],g:'免疫',u:'',lo:0,hi:100,alias:'ANA'},
  {k:'IgG',a:['igg','免疫球蛋白g'],g:'免疫',u:'g/L',lo:7,hi:16},
  {k:'IgA',a:['iga','免疫球蛋白a'],g:'免疫',u:'g/L',lo:0.7,hi:4},
  {k:'IgM',a:['igm','免疫球蛋白m'],g:'免疫',u:'g/L',lo:0.4,hi:2.3},
  {k:'IgE',a:['ige','免疫球蛋白e'],g:'免疫',u:'ng/mL',lo:0,hi:240,key:1},
  {k:'IgG4',a:['igg4','免疫球蛋白g4'],g:'免疫',u:'g/L',lo:0.03,hi:2.01,key:1},
  {k:'补体C3',a:['c3','补体c3'],g:'免疫',u:'g/L',lo:0.9,hi:1.8},
  {k:'补体C4',a:['c4','补体c4'],g:'免疫',u:'g/L',lo:0.1,hi:0.4},

  /* 尿液 / 肾小管 */
  {k:'尿蛋白',a:['尿蛋白','pro','尿蛋白定性'],g:'尿液',u:'',lo:0,hi:0},
  {k:'尿微量白蛋白/肌酐比',a:['uacr','尿微量白蛋白肌酐比','微量白蛋白/肌酐'],g:'尿液',u:'mg/g',lo:0,hi:30,key:1,alias:'UACR'},
  {k:'尿蛋白/肌酐比',a:['upcr','尿蛋白肌酐比'],g:'尿液',u:'mg/g',lo:0,hi:200,key:1,alias:'UPCR'},
  {k:'24小时尿蛋白',a:['24h尿蛋白','24小时尿蛋白定量','尿蛋白定量'],g:'尿液',u:'g/24h',lo:0,hi:0.15,key:1},
  {k:'尿β2微球蛋白',a:['β2-mg','b2-mg','尿β2微球蛋白','β2微球蛋白'],g:'尿液',u:'mg/L',lo:0,hi:0.3},
  {k:'尿α1微球蛋白',a:['α1-mg','a1-mg','尿α1微球蛋白'],g:'尿液',u:'mg/L',lo:0,hi:12},
  {k:'视黄醇结合蛋白',a:['rbp','视黄醇结合蛋白'],g:'尿液',u:'mg/L',lo:0,hi:0.7},

  /* 粪便 */
  {k:'粪隐血',a:['隐血','ob','粪便隐血','大便隐血','潜血'],g:'粪便',u:'',lo:0,hi:0,key:1},
  {k:'粪转铁蛋白',a:['转铁蛋白','粪便转铁蛋白','便转铁蛋白'],g:'粪便',u:'',lo:0,hi:0,key:1},
  {k:'粪钙卫蛋白',a:['钙卫蛋白','粪便钙卫蛋白','fc'],g:'粪便',u:'μg/g',lo:0,hi:50,key:1},
  {k:'粪白细胞',a:['粪白细胞','大便白细胞','白细胞（粪）'],g:'粪便',u:'/HP',lo:0,hi:0},

  /* 肿瘤标志物 */
  {k:'甲胎蛋白',a:['afp','甲胎蛋白'],g:'肿瘤标志物',u:'ng/mL',lo:0,hi:7,alias:'AFP'},
  {k:'癌胚抗原',a:['cea','癌胚抗原'],g:'肿瘤标志物',u:'ng/mL',lo:0,hi:5,alias:'CEA'},
  {k:'糖类抗原19-9',a:['ca19-9','ca199','糖类抗原199'],g:'肿瘤标志物',u:'U/mL',lo:0,hi:37,alias:'CA19-9'},
  {k:'糖类抗原125',a:['ca125','糖类抗原125'],g:'肿瘤标志物',u:'U/mL',lo:0,hi:35,alias:'CA125'},
  {k:'前列腺特异抗原',a:['psa','前列腺特异性抗原'],g:'肿瘤标志物',u:'ng/mL',lo:0,hi:4,alias:'PSA'},

  /* 内分泌 / 代谢 */
  {k:'空腹血糖',a:['glu','空腹血糖','血糖'],g:'代谢',u:'mmol/L',lo:3.9,hi:6.1,key:1,alias:'Glu'},
  {k:'糖化血红蛋白',a:['hba1c','糖化血红蛋白'],g:'代谢',u:'%',lo:4,hi:6,key:1,alias:'HbA1c'},
  {k:'促甲状腺激素',a:['tsh','促甲状腺激素'],g:'内分泌',u:'mIU/L',lo:0.27,hi:4.2,alias:'TSH'},
  {k:'游离T4',a:['ft4','游离t4'],g:'内分泌',u:'pmol/L',lo:12,hi:22},
  {k:'同型半胱氨酸',a:['hcy','同型半胱氨酸'],g:'代谢',u:'μmol/L',lo:0,hi:15},

  /* 心肌 */
  {k:'肌钙蛋白I',a:['ctni','tni','肌钙蛋白i','肌钙蛋白'],g:'心肌',u:'ng/mL',lo:0,hi:0.04,key:1,alias:'cTnI'},
  {k:'B型利钠肽',a:['bnp','nt-probnp','脑钠肽','b型利钠肽'],g:'心肌',u:'pg/mL',lo:0,hi:100},
  {k:'肌酸激酶同工酶',a:['ck-mb','ckmb'],g:'心肌',u:'ng/mL',lo:0,hi:5},

  /* 血气 */
  {k:'碱剩余',a:['be','碱剩余','剩余碱'],g:'血气',u:'mmol/L',lo:-3,hi:3},
  {k:'乳酸',a:['lac','乳酸'],g:'血气',u:'mmol/L',lo:0.5,hi:1.6},
  {k:'pH',a:['ph','酸碱度'],g:'血气',u:'',lo:7.35,hi:7.45}
];

/* 别名索引：小写去空格 → 词条 */
window.LAB_INDEX = (function(){
  const idx = {};
  LAB_DICT.forEach(function(d){
    idx[d.k.toLowerCase().replace(/\s/g,'')] = d;
    (d.a||[]).forEach(function(x){
      idx[String(x).toLowerCase().replace(/\s/g,'')] = d;
    });
  });
  return idx;
})();

/* 最长匹配用：所有别名按长度降序 */
window.LAB_TOKENS = Object.keys(LAB_INDEX).sort(function(a,b){return b.length-a.length});

/* ---------------- 用药 × 检查 规则 ----------------
   只做提示，不下结论。措辞刻意留有余地——
   工具不该替医生拍板，只该提醒他去想。 */
window.RULES = [
  {
    id:'antithrombotic-gi',
    test:function(ctx){
      var hasMed = ctx.meds.some(function(m){return /阿司匹林|氯吡格雷|替格瑞洛|华法林|利伐沙班|达比加群|吲哚布芬/.test(m)});
      var bleed = ctx.abnormal.some(function(l){return /粪隐血|粪转铁蛋白/.test(l.item)});
      return hasMed && bleed;
    },
    tag:'用药 × 检查',
    text:'正在服用抗栓/抗血小板药物，同时粪便隐血或转铁蛋白阳性。这两个信息放在一起，出血的归因就不只是消化道本身——抗栓药要不要调、由谁调（心内还是消化），需要一并讨论。单看消化科会漏掉这层。'
  },
  {
    id:'leflunomide-diarrhea',
    test:function(ctx){
      var hasMed = ctx.meds.some(function(m){return /来氟米特|甲氨蝶呤|柳氮磺吡啶|沙利度胺/.test(m)});
      var hasGI = /腹泻|大便次数|稀便|水样便/.test(ctx.hpi);
      return hasMed && hasGI;
    },
    tag:'用药 × 症状',
    text:'免疫抑制剂（如来氟米特、甲氨蝶呤）本身可引起腹泻和药物性肠炎。如果腹泻是换药或加量后出现的，这个时间关系很值得在会诊时说明——它可能让「查不出的肠炎」有一个更简单的解释。'
  },
  {
    id:'ra-anemia',
    test:function(ctx){
      var ra = /类风湿|干燥综合征|红斑狼疮|强直性脊柱炎/.test(ctx.pmh);
      var ane = ctx.abnormal.some(function(l){return /血红蛋白/.test(l.item)});
      return ra && ane;
    },
    tag:'基础病 × 贫血',
    text:'有长期的风湿免疫病，同时存在贫血。风湿病相关贫血有两套机制：慢性炎症导致的铁利用障碍，和治疗药物（NSAIDs、免疫抑制剂）引起的消化道失血。两者的处理方向相反——一个补铁无效，一个要止血。这一点值得请血液科或风湿科明确。'
  },
  {
    id:'ra-proteinuria',
    test:function(ctx){
      var ra = /类风湿|干燥综合征|红斑狼疮/.test(ctx.pmh);
      var pro = ctx.abnormal.some(function(l){return /尿蛋白|白蛋白\/肌酐|尿蛋白\/肌酐/.test(l.item)});
      return ra && pro;
    },
    tag:'基础病 × 肾',
    text:'风湿免疫病合并蛋白尿，除了高血压和药物因素，还要想到继发性肾损害（如淀粉样变、狼疮性肾炎）。这类问题靠常规尿检定不了性，通常需要肾内科介入。'
  },
  {
    id:'metformin-egfr',
    test:function(ctx){
      var hasMed = ctx.meds.some(function(m){return /二甲双胍/.test(m)});
      var low = ctx.abnormal.some(function(l){return /eGFR/.test(l.item) && l.lo && l.val < 45});
      return hasMed && low;
    },
    tag:'用药 × 肾功能',
    text:'eGFR 已经低于 45，同时在用二甲双胍。这个区间需要减量并密切随访，低于 30 就要停。剂量谁来定、怎么减，最好在会诊时说清楚，别自己停。'
  },
  {
    id:'nsaid-renal',
    test:function(ctx){
      var nsaid = ctx.meds.some(function(m){return /布洛芬|双氯芬酸|塞来昔布|依托考昔|美洛昔康|洛索洛芬|萘普生|吲哚美辛|双氯芬酸钠/.test(m)});
      var bad = ctx.abnormal.some(function(l){return /eGFR|肌酐/.test(l.item) && l.lo});
      return nsaid && bad;
    },
    tag:'用药 × 肾',
    text:'长期吃止痛药（非甾体类），同时肾功能已经在往下走。这类药在肾功能下降时会加速恶化，而且往往是患者自己买的、没写进病历。这一条如果没被说出来，医生会一直在别处找原因。'
  },
  {
    id:'ckd-anemia',
    test:function(ctx){
      var renal = ctx.abnormal.some(function(l){return /eGFR|肌酐/.test(l.item) && l.lo});
      var ane = ctx.abnormal.some(function(l){return l.item === '血红蛋白'});
      return renal && ane;
    },
    tag:'肾功能 × 贫血',
    text:'肾功能下降同时有贫血。多数是肾性贫血（促红素不够），但在下这个结论之前，要先排掉缺铁和消化道失血——这两种的处理方向和补促红素完全不同，而且是能治好的原因。'
  },
  {
    id:'steroid-glucose',
    test:function(ctx){
      var hasMed = ctx.meds.some(function(m){return /泼尼松|甲泼尼龙|地塞米松|强的松/.test(m)});
      var high = ctx.abnormal.some(function(l){return /空腹血糖|糖化/.test(l.item)});
      return hasMed && high;
    },
    tag:'用药 × 代谢',
    text:'正在使用糖皮质激素，同时血糖升高。激素性高血糖需要单独处理思路，不宜简单按普通糖尿病管理。'
  },
  {
    id:'aspirin-iron',
    test:function(ctx){
      var hasMed = ctx.meds.some(function(m){return /阿司匹林/.test(m)});
      var lowFe = ctx.abnormal.some(function(l){return /转铁蛋白饱和度/.test(l.item) && l.lo});
      return hasMed && lowFe;
    },
    tag:'用药 × 铁代谢',
    text:'长期阿司匹林，转铁蛋白饱和度偏低而铁蛋白不低。这种「铁蛋白正常 + 饱和度低」的组合常见于慢性炎症干扰，不能简单当成缺铁补铁，也不能简单排除缺铁——需要加做可溶性转铁蛋白受体来区分。'
  }
];

/* 常见诊断词（用于识别不同医院结论的分歧） */
window.DX_TERMS = [
  '克罗恩','克罗恩病','溃疡性结肠炎','炎症性肠病','IBD','感染性肠炎','细菌性肠炎','缺血性肠病',
  '显微镜下结肠炎','胶原性结肠炎','淋巴细胞性结肠炎','肠结核','肠道淋巴瘤','淋巴瘤','腺癌',
  '血管畸形','血管发育不良','药物性肠炎','憩室炎','肠易激','功能性胃肠病','淀粉样变','淀粉样变性',
  '慢性胃炎','萎缩性胃炎','消化性溃疡','NSAIDs相关肠病','非甾体相关肠病','小肠出血','缺铁性贫血',
  '慢性病性贫血','骨髓增生异常','MDS','多发性骨髓瘤','IgG4相关疾病','狼疮性肾炎','高血压肾损害',
  '糖尿病肾病','慢性肾脏病','肾功能不全','肾病综合征'
];
