/* المسار الضيق — لعبة أسئلة: اسحب الكرة في المسار إلى الإجابة الصحيحة دون لمس الأطراف. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     الأسئلة: q نص السؤال، a ثلاث إجابات، c رقم الإجابة الصحيحة (0 أو 1 أو 2).
     keep:true يُبقي ترتيب الإجابات كما كُتب (أعلى، وسط، أسفل) ولا يخلطه.
     ------------------------------------------------------------------ */
  var QUESTIONS = [
    { q: 'الركن الثاني من أركان الإسلام:', a: ['الحج', 'الصلاة', 'الزكاة'], c: 1, keep: true },
    { q: 'عدد أركان الإيمان:', a: ['خمسة', 'ستة', 'سبعة'], c: 1 },
    { q: 'عدد سور القرآن الكريم:', a: ['112', '114', '120'], c: 1 },
    { q: 'أطول سورة في القرآن الكريم:', a: ['البقرة', 'آل عمران', 'النساء'], c: 0 },
    { q: 'الشهر الذي فُرض صيامه:', a: ['شعبان', 'رجب', 'رمضان'], c: 2 },
    { q: 'عدد الصلوات المفروضة في اليوم والليلة:', a: ['ثلاث', 'أربع', 'خمس'], c: 2 },
    { q: 'عدد ركعات صلاة المغرب:', a: ['ركعتان', 'ثلاث', 'أربع'], c: 1 },
    { q: 'قبلة المسلمين في الصلاة:', a: ['الكعبة المشرفة', 'المسجد النبوي', 'المسجد الأقصى'], c: 0 },
    { q: 'السورة التي تسمى أم الكتاب:', a: ['الإخلاص', 'البقرة', 'الفاتحة'], c: 2 },
    { q: 'الركن الأول من أركان الإسلام:', a: ['الصلاة', 'الشهادتان', 'الصوم'], c: 1 }
  ];

  /* ------------------------------------------------------------------
     الأسئلة التي يحفظها المعلّم من «تعديل الأسئلة» (editor.js).
     تُحفظ في ذاكرة المتصفح على هذا الجهاز (localStorage)، وفي حفظ الجولة أيضًا إن لم تتوفر تلك الذاكرة.
     صيغتها في المحرر: { q: السؤال، a: [الإجابة الصحيحة، غير صحيحة، غير صحيحة] }.
     ------------------------------------------------------------------ */
  var DEFAULT_Q = QUESTIONS.slice(), QS_KEY = 'masar.questions.v1', customQs = null;
  function wrongsOf(x) { var w = []; for (var k = 0; k < 3; k++) if (k !== x.c) w.push(x.a[k]); return w; }
  function qsig(list) {
    var s = JSON.stringify(list.map(function (x) { return [x.q, x.a[x.c]].concat(wrongsOf(x)); })), h = 5381;
    for (var i = 0; i < s.length; i++) h = (((h << 5) + h) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + list.length;
  }
  var SIG_DEFAULT = qsig(DEFAULT_Q);
  function validList(v) {
    if (!v || !v.length || v.length > 500) return false;
    for (var i = 0; i < v.length; i++) {
      var x = v[i]; if (!x || typeof x.q !== 'string' || !x.q.trim() || !x.a || x.a.length !== 3) return false;
      for (var k = 0; k < 3; k++) if (typeof x.a[k] !== 'string' || !x.a[k].trim()) return false;
    }
    return true;
  }
  // من صيغة المحرر إلى صيغة اللعبة؛ السؤال المطابق لسؤال أصلي يعود كما كان (ومنه ترتيب السؤال الأول كما في الفيديو)
  function toGame(list) {
    return list.map(function (x) {
      var q = x.q.trim(), a = x.a.map(function (t) { return t.trim(); });
      for (var i = 0; i < DEFAULT_Q.length; i++) {
        var d = DEFAULT_Q[i], w = wrongsOf(d);
        if (d.q === q && d.a[d.c] === a[0] && ((w[0] === a[1] && w[1] === a[2]) || (w[0] === a[2] && w[1] === a[1]))) return d;
      }
      return { q: q, a: a, c: 0 };
    });
  }
  function editorList() { return QUESTIONS.map(function (x) { return { q: x.q, a: [x.a[x.c]].concat(wrongsOf(x)) }; }); }
  function setQuestions(list, persist) {
    var g = toGame(list), stored = false;
    QUESTIONS.length = 0; for (var i = 0; i < g.length; i++) QUESTIONS.push(g[i]);
    customQs = qsig(QUESTIONS) === SIG_DEFAULT ? null : editorList();
    if (persist) {
      try {
        if (customQs) window.localStorage.setItem(QS_KEY, JSON.stringify(customQs)); else window.localStorage.removeItem(QS_KEY);
        stored = true;
      } catch (e) { stored = false; }
    }
    return stored;
  }
  try {
    var rawQs = window.localStorage && window.localStorage.getItem(QS_KEY);
    if (rawQs) { var lsQs = JSON.parse(rawQs); if (validList(lsQs)) setQuestions(lsQs, false); }
  } catch (e) {}

  /* ------------------------------------------------------------------
     مقاسات اللوح (بوحدة 1280×720 كما في الفيديو)
     ------------------------------------------------------------------ */
  // هذه القيم للوح الأول، وتتبدّل مع كل مستوى (انظر setLevel)
  var LW = 1280, LH = 720;
  var BALL_R = 24;          // نصف قطر الكرة كما تُرسم
  var HIT_R = 19;           // المسافة التي تُحسب عندها الكرة ملامسة للطرف
  var START = { x: 1127, y: 388 };
  var MAX_HEARTS = 7;
  var FONT = '"MasarFont", "MasarFontLatin", "Vazirmatn", "Segoe UI", Tahoma, Arial, sans-serif';
  var RLM = '\u200F';

  // حدود مسارات اللوح الأول مستخرجة من إطارات الفيديو
  var GEO1 = {
    outer: [[324,186.1],[330,186.5],[347,189.9],[359,193.6],[367,195.5],[378,198.7],[386,200.5],[401,204.6],[411,206.4],[427,208.7],[447,209.1],[472,207.8],[490,205.1],[502,202.1],[519,197],[537,190.6],[547,186.9],[564,180.7],[585,173.5],[598,169.2],[615,164.7],[631,161.5],[651,159.3],[660,159],[676,159.5],[690,161.1],[707,164.5],[719,167.9],[732,172.4],[747,179.2],[761,187.3],[775,196.5],[788,206.6],[804,221],[821,239.3],[837,256.9],[851,271.9],[864,285],[878,297.2],[891,306.5],[905,314.9],[918,321.5],[934,327.8],[950,332.5],[966,335.4],[985,337.1],[1006,337.9],[1050,337.9],[1066,338.5],[1066,419],[1045.9,419.4],[1002.7,419.2],[985.4,420.5],[965.2,423.3],[946.3,428.2],[929,434.9],[910.9,444.6],[894.7,455.7],[879.5,469.4],[864.7,485.7],[851,502.6],[836.8,520.1],[821.7,537.6],[803.6,556.2],[789.4,568.6],[771.4,582.6],[755.8,593.1],[742.2,600.9],[728.2,607.9],[714.4,613.7],[702.6,617.8],[684.9,622.9],[666.4,626.5],[650.2,628.4],[634.5,629.2],[618.5,628.7],[607.6,627.7],[594.9,626],[579.9,622.8],[564.6,618.5],[551.1,613.4],[535.5,606.3],[524.5,600.8],[512.4,594.4],[502.6,588.9],[493.4,584],[484.9,579.7],[474.4,574.9],[463.7,570.4],[452.4,567],[441.4,564.9],[430.4,563.9],[420.4,564.4],[409.5,566.4],[396.6,570],[386.8,572.9],[377.1,576],[365.6,579.4],[354.9,581.7],[343.8,583.1],[324,583]],
    isl1: [[300,263],[322.2,263],[329.6,265],[341.8,268.4],[351.4,271.6],[362.3,275],[377.9,278.9],[388.9,281.6],[397.6,283.5],[408.1,285.4],[419.8,286.9],[431.1,287.9],[443.9,288.2],[457.5,287.9],[469.7,286.8],[481.4,285.2],[494.4,282.5],[507.4,279.2],[521.9,274.6],[535,269.9],[548.2,264.7],[561,259.4],[573.2,254.6],[585.1,250.2],[597.4,246.4],[609.2,243.6],[620.7,241.7],[633.4,240.6],[644.7,240.5],[655.9,241.2],[667.5,243],[678.5,245.6],[690.4,249.6],[700.6,254.1],[711.9,260.3],[722.5,267.4],[733.6,276.2],[744.5,286.2],[755.4,296.8],[766,308.2],[778.7,311.2],[787,319],[794,326],[798,332],[799.5,338],[797,343],[791,346],[786,345.6],[771,345.1],[750,345.1],[740,345.3],[730,346],[720,347.1],[708,349.1],[695,352.1],[684,355.2],[672,358.6],[660,361.3],[648,363.7],[636,365.6],[624,366.5],[611,366.9],[598,366.5],[585,365.4],[572,363.5],[560,361.4],[547,358.3],[535,355],[523,351.6],[511,348.4],[499,345.3],[487,342.7],[474,340.5],[461,338.8],[448,338.1],[436,338.2],[424,338.8],[412,340],[399,341.7],[386,343.7],[373,345.9],[360,348.1],[348,349.9],[336,351],[324,351.2],[300,351.2]],
    isl2: [[300,421],[322.1,421.1],[340.6,420.8],[352.4,420.8],[364.4,419.9],[376.7,418.5],[389.8,416.6],[402.3,415],[414.9,414.2],[427.8,413.9],[439.5,414.2],[450.1,415.2],[460.5,417],[470.8,419.5],[481.7,422.7],[492.6,426.2],[503.6,429.8],[514.7,433.3],[526.1,436.7],[537.6,439.8],[549.1,442.5],[560.6,444.7],[572.4,446.3],[584,447.3],[596.5,447.8],[608.6,447.7],[620.6,447.1],[632.7,445.9],[644.2,444.2],[656.2,441.9],[668.1,439.1],[679.7,435.8],[691.8,432],[703.5,428.1],[715.4,424.5],[727.2,421.4],[739.4,419.2],[751.3,417.9],[763.9,417.5],[777.3,417.8],[788.2,418.3],[797,418.5],[802,420.5],[806,424],[808,428],[806,431.2],[800,439.9],[793,449.4],[786,458.7],[779,467.9],[771,478.1],[763,487.8],[755,497.1],[747,505.8],[738,514.6],[729,522.4],[720,529.3],[711,535.2],[701,540.4],[691,544.3],[680,547.2],[669,548.7],[658,549.1],[647,548.5],[636,547.1],[625,544.9],[614,541.9],[603,538.1],[592,533.7],[581,528.7],[570,523.2],[559,517.4],[548,511.7],[537,506.1],[526,500.8],[515,496],[504,491.9],[493,488.7],[482,486.5],[471,485.5],[460,485.6],[449,486.8],[438,488.9],[427,491.8],[416,495.3],[405,499.1],[394,503],[383,506.7],[372,509.9],[361,512.4],[350,514],[339,514.7],[324,514.4],[300,514.4]],
    bowl: { cx: 1132.3, cy: 383.5, rx: 83.3, ry: 85.5 },
    pockets: [
      { cx: 277, cy: 225, r: 45, y0: 188, y1: 263, box: [35, 152, 283, 140], label: [142, 220] },
      { cx: 280, cy: 390, r: 46, y0: 350, y1: 425, box: [35, 317, 285, 139], label: [141, 385] },
      { cx: 279, cy: 552, r: 45, y0: 514, y1: 586, box: [35, 480, 283, 138], label: [140, 548] }
    ],
    hearts: [
      { x: 36, y: 660, w: 56, h: 52, sx: 0, sw: 112, sh: 104 },
      { x: 87, y: 660, w: 57, h: 52, sx: 112, sw: 114, sh: 104 },
      { x: 139, y: 660, w: 57, h: 52, sx: 226, sw: 114, sh: 104 }
    ],
    pauseBtn: { x: 1150, y: 52, w: 78, h: 78 },
    question: { x: 640, y: 71, maxW: 486 }
  };

  /* القلوب تُصفّ في سطر واحد داخل المكان المرسوم لها على اللوح (يسار كلمة «الفرص»).
     zone: مواضع القلوب الثلاثة الأصلية في الصورة، ومنها يُعرف المكان والارتفاع.
     كلما زاد MAX_HEARTS صغر القلب ليسع السطر. أول قلب في الناتج هو الأيسر، وهو أول ما يُفقد. */
  var HEART_SPR = [{ sx: 0, sw: 112, sh: 104 }, { sx: 112, sw: 114, sh: 104 }, { sx: 226, sw: 114, sh: 104 }];
  function heartSlots(zone, dy) {
    var x0 = zone[0].x, span = zone[2].x + zone[2].w - x0, asp = zone[0].h / zone[0].w, cy = zone[0].y + zone[0].h / 2 + (dy || 0);
    var n = MAX_HEARTS, w = Math.min(zone[0].w, span / (1 + 0.86 * (n - 1))), p = n > 1 ? (span - w) / (n - 1) : 0, out = [], i, sp;
    for (i = 0; i < n; i++) { sp = HEART_SPR[i % 3]; out.push({ x: x0 + p * i, y: cy - w * asp / 2, w: w, h: w * asp, sx: sp.sx, sw: sp.sw, sh: sp.sh }); }
    return out;
  }
  GEO1.hearts = heartSlots(GEO1.hearts, 0);
  var GEO = GEO1;           // هندسة اللوح الحالي

  /* ------------------------------------------------------------------
     المستويات: لكل سؤال لوح. الأول من الفيديو، والبقية من ملف levels.js.
     السؤال رقم n يأخذ اللوح رقم n، وإذا زادت الأسئلة على الألواح عادت الألواح من أولها.
     qs: مقاسات خط السؤال (الأكبر، الأصغر، سطران). as: عرض الإجابة ومقاسات خطها.
     ------------------------------------------------------------------ */
  var LEVELS = [{ first: true, img: 'assets/board.jpg', w: 1280, ball: 24, hit: 19, start: [1127, 388], geo: GEO1, qs: [43, 28, 27], as: [150, 48, 27, 29], dark: false }];
  (function () {
    var extra = window.MASAR_LEVELS, i, k;
    if (!extra || !extra.length) return;
    for (i = 0; i < extra.length; i++) {
      var d = extra[i];
      if (!d || !d.polys || !d.polys.length || !d.pockets || d.pockets.length !== 3 || !d.hearts || d.hearts.length !== 3) continue;
      var pk = [], hs = [];
      for (k = 0; k < 3; k++) {
        var p = d.pockets[k], h = d.hearts[k], sp = HEART_SPR[k];
        pk.push({ cx: p.cx, cy: p.cy, r: p.r, box: p.box, label: p.label, path: p.path });
        hs.push({ x: h[0], y: h[1], w: h[2], h: h[3], sx: sp.sx, sw: sp.sw, sh: sp.sh });
      }
      LEVELS.push({
        first: false, img: d.img, w: d.w, ball: d.ball, hit: d.hit, start: d.start, polys: d.polys, dark: !!d.dark,
        geo: { pockets: pk, hearts: heartSlots(hs, 4), pauseBtn: { x: d.pause[0], y: d.pause[1], w: d.pause[2], h: d.pause[3] }, question: { x: d.q[0], y: d.q[1], maxW: d.q[2] } },
        qs: [d.q[3], Math.round(d.q[3] * 0.65), Math.round(d.q[3] * 0.63)], as: [d.lw, d.as, Math.round(d.as * 0.56), Math.round(d.as * 0.6)]
      });
    }
  })();
  var cur = LEVELS[0], curIndex = -1;

  /* موضع عبارة «ضع إصبعك في أي مكان على الشاشة» المرسومة في صورة كل لوح (بوحدات اللوح: يسار، أعلى، يمين، أسفل).
     قيست من الصور نفسها. العبارة تتوهج أول ثلاث ثوانٍ من كل لعبة.
     أربعة أرقام زائدة تعني مستطيلًا يُستثنى (ظل جيب قريب من العبارة في اللوح السابع). */
  var PHRASE = {
    'assets/board.jpg': [911, 646, 1215, 676], 'assets/board2.jpg': [795, 642, 1061, 674], 'assets/board3.jpg': [790, 640, 1056, 672],
    'assets/board4.jpg': [723, 637, 1048, 674], 'assets/board5.jpg': [726, 636, 1053, 673], 'assets/board6.jpg': [783, 642, 1047, 678],
    'assets/board7.jpg': [910, 644, 1214, 676, 900, 630, 1016, 649], 'assets/board8.jpg': [725, 638, 1053, 677]
  };
  var HINT_SECS = 3;
  // لوح السؤال رقم qi. اللوح الذي تعذّر تحميل صورته يُستبدل باللوح الأول.
  /* مستويات السهولة والصعوبة. يختارها اللاعب في أول اللعبة، والكرة تتبع الإصبع بالسرعة نفسها فيها كلها.
     boards: الألواح التي تُلعب (السهل على الألواح الأربعة ذات المسارات الأوسع).
     touch: متى يُحسب الاحتكاك، نسبةً إلى نصف قطر الكرة المرسومة (null = كما في القياس، نحو 0.79).
     في السهل لا يُحسب الاحتكاك حتى تدخل الكرة في الحافة قليلًا، وفي الصعب يُحسب قبل المتوسط. */
  var DIFFS = [
    { id: 'easy', name: 'سهل', note: 'مسارات واسعة، والحافة تسامح', boards: [0, 1, 2, 3], touch: 0.55 },
    { id: 'mid', name: 'متوسط', note: 'الألواح الثمانية', boards: null, touch: null },
    { id: 'hard', name: 'صعب', note: 'الألواح الثمانية، والحافة أشد', boards: null, touch: 'mid' }
  ];
  function diffBoards() {
    var d = DIFFS[G.diff] || DIFFS[1], out = [], i;
    if (!d.boards) { for (i = 0; i < LEVELS.length; i++) out.push(i); return out; }
    for (i = 0; i < d.boards.length; i++) if (d.boards[i] < LEVELS.length) out.push(d.boards[i]);
    return out.length ? out : [0];
  }
  function levelOf(qi) { var b = diffBoards(), i = b[qi % b.length]; return LEVELS[i].broken ? 0 : i; }

  /* ------------------------------------------------------------------
     أدوات صغيرة
     ------------------------------------------------------------------ */
  var doc = document;
  function makeCanvas(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function polyPath(g, pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
  }

  /* ------------------------------------------------------------------
     خريطة الأرضية: لكل نقطة داخل المسار بُعدها عن أقرب طرف
     ------------------------------------------------------------------ */
  var field = null;         // Float32Array LW*LH

  function buildField(lv) {
    var cv = makeCanvas(LW, LH), g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, LW, LH);
    g.fillStyle = '#fff';
    if (lv.first) {
      polyPath(g, GEO1.outer); g.fill();
      g.fillStyle = '#000';
      polyPath(g, GEO1.isl1); g.fill();
      polyPath(g, GEO1.isl2); g.fill();
      g.fillStyle = '#fff';
      var b = GEO1.bowl;
      g.beginPath(); g.ellipse(b.cx, b.cy, b.rx, b.ry, 0, 0, Math.PI * 2); g.fill();
      for (var i = 0; i < GEO1.pockets.length; i++) {
        var p = GEO1.pockets[i];
        g.fillStyle = '#fff';
        g.fillRect(285, p.y0, 41, p.y1 - p.y0);
        g.beginPath(); g.arc(p.cx, p.cy, p.r, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#000';
        g.beginPath(); g.arc(308, p.y0 - 10, 10, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(308, p.y1 + 10, 10, 0, Math.PI * 2); g.fill();
      }
    } else {
      // حدود الأرضية مضلّعات: الخارجي ثم الجزر التي بداخله
      g.beginPath();
      for (var pi = 0; pi < lv.polys.length; pi++) {
        var pts = lv.polys[pi];
        g.moveTo(pts[0], pts[1]);
        for (var j = 2; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
        g.closePath();
      }
      g.fill('evenodd');
    }
    var data = g.getImageData(0, 0, LW, LH).data;
    var n = LW * LH, INF = 1e20;
    var sq = new Float64Array(n);
    for (var k = 0; k < n; k++) sq[k] = data[k * 4] > 127 ? INF : 0;
    var maxd = Math.max(LW, LH);
    var f = new Float64Array(maxd), d = new Float64Array(maxd), v = new Int32Array(maxd), z = new Float64Array(maxd + 1);
    function pass(len) {
      var kk = 0, q, s, pp;
      v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < len; q++) {
        for (;;) {
          pp = v[kk];
          s = ((f[q] + q * q) - (f[pp] + pp * pp)) / (2 * q - 2 * pp);
          if (s <= z[kk] && kk > 0) kk--; else break;
        }
        kk++; v[kk] = q; z[kk] = s; z[kk + 1] = INF;
      }
      kk = 0;
      for (q = 0; q < len; q++) {
        while (z[kk + 1] < q) kk++;
        pp = v[kk];
        d[q] = (q - pp) * (q - pp) + f[pp];
      }
    }
    var x, y;
    for (x = 0; x < LW; x++) {
      for (y = 0; y < LH; y++) f[y] = sq[y * LW + x];
      pass(LH);
      for (y = 0; y < LH; y++) sq[y * LW + x] = d[y];
    }
    for (y = 0; y < LH; y++) {
      for (x = 0; x < LW; x++) f[x] = sq[y * LW + x];
      pass(LW);
      for (x = 0; x < LW; x++) sq[y * LW + x] = d[x];
    }
    field = new Float32Array(n);
    for (k = 0; k < n; k++) field[k] = sq[k] > 0 ? Math.max(0, Math.sqrt(sq[k]) - 0.5) : 0;
  }

  // بُعد النقطة عن أقرب طرف (صفر خارج المسار)
  function wallDist(x, y) {
    var fx = x - 0.5, fy = y - 0.5;
    var x0 = Math.floor(fx), y0 = Math.floor(fy);
    if (x0 < 0 || y0 < 0 || x0 >= LW - 1 || y0 >= LH - 1) return 0;
    var tx = fx - x0, ty = fy - y0, i = y0 * LW + x0;
    var a = field[i], b = field[i + 1], c = field[i + LW], e = field[i + LW + 1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + e * tx) * ty;
  }

  /* ------------------------------------------------------------------
     الكرة: رخام فيروزي بعروق ذهبية يدور مع الحركة
     ------------------------------------------------------------------ */
  var TEX_W = 512, TEX_H = 256, tex = null;

  function buildMarbleTexture() {
    // ضجيج ثلاثي الأبعاد ثابت البذرة حتى تبدو الكرة نفسها في كل مرة
    var perm = new Uint8Array(512), seed = 20261221, i, j, t;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (i = 0; i < 256; i++) perm[i] = i;
    for (i = 255; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (i = 0; i < 256; i++) perm[i + 256] = perm[i];
    function h3(x, y, z) { return perm[perm[perm[x & 255] + (y & 255)] + (z & 255)] / 255; }
    function noise(x, y, z) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var xf = x - xi, yf = y - yi, zf = z - zi;
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
      var a = lerp(lerp(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), lerp(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v);
      var b = lerp(lerp(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), lerp(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v);
      return lerp(a, b, w);
    }
    function fbm(x, y, z) { return 0.55 * noise(x, y, z) + 0.3 * noise(x * 2.1 + 7, y * 2.1 + 3, z * 2.1 + 11) + 0.15 * noise(x * 4.3 + 17, y * 4.3 + 29, z * 4.3 + 5); }
    tex = new Uint8Array(TEX_W * TEX_H * 3);
    for (var ty = 0; ty < TEX_H; ty++) {
      var lat = (ty + 0.5) / TEX_H * Math.PI - Math.PI / 2, cl = Math.cos(lat), sl = Math.sin(lat);
      for (var tx = 0; tx < TEX_W; tx++) {
        var lon = (tx + 0.5) / TEX_W * Math.PI * 2;
        var dx = cl * Math.cos(lon), dy = cl * Math.sin(lon), dz = sl;
        var n1 = fbm(dx * 1.7 + 4.2, dy * 1.7 + 9.1, dz * 1.7 + 2.4);
        var n2 = fbm(dx * 1.3 + 31.7, dy * 1.3 + 12.9, dz * 1.3 + 44.1);
        var n3 = fbm(dx * 2.6 + 61.3, dy * 2.6 + 70.2, dz * 2.6 + 85.9);
        // لون فيروزي متدرّج
        var k = smooth((n1 - 0.22) / 0.56);
        var r = lerp(12, 44, k), g = lerp(160, 200, k), b = lerp(194, 218, k);
        // خطوط فاتحة وأخرى داكنة تتلوّى
        var sw = Math.sin((dx * 0.9 + dy * 1.6 - dz * 0.7) * 2.6 + n2 * 6.0);
        var light = smooth((sw - 0.4) / 0.6) * 0.62;
        r = lerp(r, 128, light); g = lerp(g, 230, light); b = lerp(b, 234, light);
        var dark = smooth((-sw - 0.6) / 0.4) * 0.4;
        r = lerp(r, 6, dark); g = lerp(g, 118, dark); b = lerp(b, 158, dark);
        // عروق ذهبية تلتف حول الكرة
        var gv = Math.sin((dx * 1.3 - dy * 0.75 + dz * 1.7) * 2.0 + n2 * 4.6 + n1 * 1.4);
        var ag = Math.abs(gv);
        var gold = (1 - smooth((ag - 0.13) / 0.2)) * (0.4 + 0.6 * smooth((n3 - 0.2) / 0.3));
        var gedge = smooth((ag - 0.1) / 0.2);
        r = lerp(r, lerp(240, 190, gedge), gold * 0.95); g = lerp(g, lerp(200, 140, gedge), gold * 0.95); b = lerp(b, lerp(90, 36, gedge), gold * 0.95);
        var o = (ty * TEX_W + tx) * 3;
        tex[o] = r; tex[o + 1] = g; tex[o + 2] = b;
      }
    }
  }

  var ballCv = null, ballCtx = null, ballImg = null, ballSize = 0, ballDirty = true;
  // مصفوفة دوران الكرة (صفوف)
  var rot = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  function rollBall(dx, dy) {
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) return;
    // الدحرجة بلا انزلاق: المحور عمودي على اتجاه الحركة، والزاوية = المسافة ÷ نصف القطر
    var ax = -dy / d, ay = dx / d, ang = d / BALL_R;
    var c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    var m = [t * ax * ax + c, t * ax * ay, s * ay,
             t * ax * ay, t * ay * ay + c, -s * ax,
             -s * ay, s * ax, c];
    var r = rot, n = new Array(9);
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++)
      n[i * 3 + j] = m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j];
    rot = n; ballDirty = true;
  }

  function renderBall(size) {
    if (!ballCv || ballSize !== size) {
      ballCv = makeCanvas(size, size); ballCtx = ballCv.getContext('2d');
      ballImg = ballCtx.createImageData(size, size); ballSize = size;
    }
    var data = ballImg.data, R = size / 2, r = rot;
    var Lx = -0.47, Ly = -0.56, Lz = 0.68;            // الضوء من أعلى اليسار
    var Hx = -0.26, Hy = -0.31, Hz = 0.915;           // منتصف الضوء والناظر
    for (var py = 0; py < size; py++) {
      var v = (py + 0.5 - R) / R;
      for (var px = 0; px < size; px++) {
        var u = (px + 0.5 - R) / R, o = (py * size + px) * 4;
        var rr = u * u + v * v;
        if (rr >= 1) { data[o + 3] = 0; continue; }
        var w = Math.sqrt(1 - rr);
        // النقطة على سطح الكرة قبل الدوران (المصفوفة المعكوسة = المنقولة)
        var qx = r[0] * u + r[3] * v + r[6] * w;
        var qy = r[1] * u + r[4] * v + r[7] * w;
        var qz = r[2] * u + r[5] * v + r[8] * w;
        var lon = Math.atan2(qy, qx); if (lon < 0) lon += Math.PI * 2;
        var lat = Math.asin(qz < -1 ? -1 : (qz > 1 ? 1 : qz));
        var tx = Math.floor(lon / (Math.PI * 2) * TEX_W) % TEX_W;
        var ty = Math.floor((lat + Math.PI / 2) / Math.PI * TEX_H); if (ty >= TEX_H) ty = TEX_H - 1;
        var ti = (ty * TEX_W + tx) * 3;
        var diff = u * Lx + v * Ly + w * Lz; if (diff < 0) diff = 0;
        var sh = 0.6 + 0.58 * diff;
        sh *= 0.8 + 0.2 * w;                         // تعتيم خفيف عند الحافة
        var nh = u * Hx + v * Hy + w * Hz; if (nh < 0) nh = 0;
        var nh2 = nh * nh, nh8 = nh2 * nh2 * nh2 * nh2, nh32 = nh8 * nh8 * nh8 * nh8;
        var spec = nh32 * nh32 * 0.95 + nh8 * nh8 * 0.28;
        var bounce = u * 0.5 + v * 0.62 - w * 0.2; bounce = bounce > 0 ? bounce * bounce * 0.3 : 0;
        var cr = tex[ti] * sh + 255 * spec + 120 * bounce;
        var cg = tex[ti + 1] * sh + 255 * spec + 80 * bounce;
        var cb = tex[ti + 2] * sh + 250 * spec + 30 * bounce;
        var edge = (1 - Math.sqrt(rr)) * R;             // تنعيم الحافة
        data[o] = cr > 255 ? 255 : cr; data[o + 1] = cg > 255 ? 255 : cg; data[o + 2] = cb > 255 ? 255 : cb;
        data[o + 3] = edge >= 1 ? 255 : edge * 255;
      }
    }
    ballCtx.putImageData(ballImg, 0, 0);
    ballDirty = false;
  }

  /* ------------------------------------------------------------------
     الصوت (يُصنع في المتصفح، ويبدأ بعد أول لمسة)
     ------------------------------------------------------------------ */
  var Sound = (function () {
    var ac = null, master = null, rollGain = null, rollFilter = null, muted = false, noiseBuf = null;
    function ensure() {
      if (ac) return true;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ac = new AC();
        master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
        var len = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        var ch = noiseBuf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) { var wn = Math.random() * 2 - 1; last = (last + 0.02 * wn) / 1.02; ch[i] = last * 3.5; }
        var src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        rollFilter = ac.createBiquadFilter(); rollFilter.type = 'lowpass'; rollFilter.frequency.value = 320;
        rollGain = ac.createGain(); rollGain.gain.value = 0;
        src.connect(rollFilter); rollFilter.connect(rollGain); rollGain.connect(master); src.start();
        return true;
      } catch (e) { ac = null; return false; }
    }
    function unlock() {
      if (!ensure()) return;
      try { if (ac.state !== 'running') { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
    }
    function roll(speed) {            // speed: بكسل في الثانية
      if (!ac || !rollGain || ac.state !== 'running') return;
      try {
        var g = clamp(speed / 420, 0, 1) * 0.5, now = ac.currentTime;
        rollGain.gain.setTargetAtTime(g, now, 0.05);
        rollFilter.frequency.setTargetAtTime(260 + clamp(speed, 0, 900) * 0.5, now, 0.08);
      } catch (e) {}
    }
    function tone(freq, t0, dur, vol, type, freqEnd) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    }
    function burst(t0, dur, vol, freq, q) {
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
    }
    function play(fn) { if (!ac || muted || ac.state !== 'running') return; try { fn(ac.currentTime + 0.005); } catch (e) {} }
    return {
      unlock: unlock, roll: roll,
      knock: function () { play(function (t) { tone(210, t, 0.11, 0.5, 'sine', 80); burst(t, 0.05, 0.9, 1300, 0.8); }); },
      bump: function () { play(function (t) { tone(150, t, 0.16, 0.55, 'triangle', 60); burst(t, 0.07, 1.0, 700, 0.7); }); },
      heart: function () { play(function (t) { tone(540, t + 0.05, 0.28, 0.22, 'sine', 190); }); },
      chime: function () {
        play(function (t) {
          var fs = [1568, 2093, 2637, 3136, 2349, 3520, 4186, 3136, 4699, 5274, 4186, 6272, 5274, 7040];
          for (var i = 0; i < fs.length; i++) tone(fs[i], t + 0.55 + i * 0.075, 0.9, 0.07, 'sine');
          tone(1047, t + 0.5, 1.2, 0.08, 'sine'); tone(1319, t + 0.62, 1.2, 0.07, 'sine'); tone(1568, t + 0.74, 1.4, 0.07, 'sine');
        });
      },
      buzz: function () { play(function (t) { tone(150, t + 0.05, 0.3, 0.22, 'sawtooth', 110); tone(157, t + 0.05, 0.3, 0.2, 'sawtooth', 112); }); },
      fanfare: function () { play(function (t) { var fs = [784, 988, 1175, 1568]; for (var i = 0; i < fs.length; i++) tone(fs[i], t + i * 0.13, 0.5, 0.14, 'triangle'); }); },
      setMuted: function (m) { muted = m; if (master) { try { master.gain.value = m ? 0 : 0.9; } catch (e) {} } },
      isMuted: function () { return muted; }
    };
  })();

  /* ------------------------------------------------------------------
     حالة اللعبة
     ------------------------------------------------------------------ */
  // اللوح يُرسم بالعرض دائمًا. blocked: شاشة لمس ممسوكة بالطول، فلا تُفتح اللعبة حتى تُدار.
  var canvas, ctx, view = { s: 1, ox: 0, oy: 0, rot: false, dpr: 1, w: LW, h: LH, blocked: false, lockFailed: false, u: 1, bx: 0, by: 0 };
  var boardImg = null, heartsImg = null, sparkCv = null;
  var G = {
    mode: 'play',            // play | hit | arrive | correct | wrong | leave | enter | over | done
    diff: 1,                 // 0 سهل، 1 متوسط، 2 صعب
    choosing: false,         // شاشة اختيار المستوى ظاهرة
    editing: false,          // نافذة «تعديل الأسئلة» مفتوحة فوق اللعبة
    t: 0,                    // زمن الحالة الحالية بالثواني
    qi: 0,                   // رقم السؤال
    slots: [0, 1, 2],        // أي إجابة في كل جيب (أعلى، وسط، أسفل)
    hearts: MAX_HEARTS,
    firstTry: 0,             // أسئلة أُجيبت صحيحة من أول محاولة
    wrongNow: false,         // هل أخطأ في السؤال الحالي
    ball: { x: START.x, y: START.y, alpha: 1, scale: 1 },
    locked: false,           // بعد الاحتكاك: يرفع إصبعه ثم يضعه
    pocket: -1,
    paused: false,
    from: null, to: null,    // انزلاق الكرة
    textAlpha: 1,
    heartFx: null,           // {i, t}
    hint: 0,                 // ما بقي من توهج عبارة «ضع إصبعك…» بالثواني
    flash: 0,
    sparks: [],
    spawnAcc: 0,
    moved: 0,                // مسافة الحركة في هذا الإطار (لصوت الدحرجة)
    speed: 0,
    lockHint: 0,
    fade: 0,                 // تعتيم اللوح عند الانتقال إلى لوح آخر
    fadeIn: false,
    time: 0
  };
  var pointer = { id: null, x: 0, y: 0, downBtn: null, startX: 0, startY: 0 };

  function shuffleSlots(q) {
    var s = [0, 1, 2];
    if (q.keep) return s;
    for (var i = 2; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = s[i]; s[i] = s[j]; s[j] = t; }
    return s;
  }
  function setMode(m) { G.mode = m; G.t = 0; }
  // يجعل اللوح رقم i هو الحالي: مقاساته وحجم كرته وخريطة أرضيته
  function setLevel(i) {
    if (i === curIndex) return;
    var lv = LEVELS[i]; cur = lv; curIndex = i;
    var tk = (DIFFS[G.diff] || DIFFS[1]).touch;
    // الصعب: في منتصف المسافة بين حد المتوسط وحافة الكرة المرسومة، حتى تبقى المضايق الأضيق ممكنة العبور
    LW = lv.w; BALL_R = lv.ball; HIT_R = tk === 'mid' ? (lv.hit + lv.ball) / 2 : tk ? tk * lv.ball : lv.hit; START = { x: lv.start[0], y: lv.start[1] }; GEO = lv.geo;
    boardImg = lv.image || null;
    buildField(lv); ballDirty = true;
    if (canvas) resize();
  }
  function loadQuestion(i) {
    G.qi = i; setLevel(levelOf(i)); G.slots = shuffleSlots(QUESTIONS[i]); G.wrongNow = false; G.pocket = -1;
  }
  function resetBall() { G.ball.x = START.x; G.ball.y = START.y; ballDirty = true; }
  function chooseDiff() { G.choosing = true; G.paused = true; }
  function startDiff(d) { G.diff = d; curIndex = -1; G.choosing = false; newGame(); }
  function newGame() {
    G.hint = HINT_SECS;
    G.hearts = MAX_HEARTS; G.firstTry = 0; G.heartFx = null; G.flash = 0; G.sparks = [];
    G.locked = false; G.paused = false; G.textAlpha = 1; G.fade = 0; G.fadeIn = false;
    loadQuestion(0); resetBall(); G.ball.alpha = 1; G.ball.scale = 1;
    rot = [1, 0, 0, 0, 1, 0, 0, 0, 1]; rollBall(7, 3);
    setMode('play');
  }

  /* ------------------------------------------------------------------
     الحركة والاحتكاك
     ------------------------------------------------------------------ */
  function pocketAt(x, y) {
    var i;
    if (cur.first) {
      if (x > 300) return -1;
      for (i = 0; i < GEO.pockets.length; i++) if (Math.abs(y - GEO.pockets[i].cy) < 46) return i;
      return -1;
    }
    // في بقية الألواح: تدخل الكرة الجيب حين يصير معظمها داخل تجويفه الدائري
    for (i = 0; i < GEO.pockets.length; i++) {
      var p = GEO.pockets[i], dx = x - p.cx, dy = y - p.cy, rr = p.r - BALL_R * 0.6;
      if (dx * dx + dy * dy <= rr * rr) return i;
    }
    return -1;
  }

  function moveBall(dx, dy) {
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1e-6) return;
    var n = Math.ceil(dist / Math.min(1.5, HIT_R / 5)), sx = dx / n, sy = dy / n, b = G.ball;
    for (var i = 0; i < n; i++) {
      var nx = b.x + sx, ny = b.y + sy;
      if (wallDist(nx, ny) < HIT_R) { hitWall(); return; }
      rollBall(sx, sy);
      b.x = nx; b.y = ny; G.moved += Math.sqrt(sx * sx + sy * sy);
      var p = pocketAt(b.x, b.y);
      if (p >= 0) { enterPocket(p); return; }
    }
  }

  function hitWall() {
    var b = G.ball;
    // اتجاه الابتعاد عن الطرف
    var gx = wallDist(b.x + 3, b.y) - wallDist(b.x - 3, b.y), gy = wallDist(b.x, b.y + 3) - wallDist(b.x, b.y - 3);
    var gl = Math.sqrt(gx * gx + gy * gy), tx = b.x, ty = b.y;
    if (gl > 1e-4) {
      for (var push = 6; push >= 1; push--) {
        var cx = b.x + gx / gl * push, cy = b.y + gy / gl * push;
        if (wallDist(cx, cy) >= HIT_R + 1) { tx = cx; ty = cy; break; }
      }
    }
    G.from = { x: b.x, y: b.y }; G.to = { x: tx, y: ty };
    G.hearts = Math.max(0, G.hearts - 1);
    G.heartFx = { i: MAX_HEARTS - G.hearts - 1, t: 0 };
    G.flash = 1; G.locked = true; G.lockHint = 0;
    Sound.bump(); Sound.heart();
    setMode('hit');
  }

  function enterPocket(i) {
    var p = GEO.pockets[i], b = G.ball;
    G.pocket = i; G.from = { x: b.x, y: b.y }; G.to = cur.first ? { x: p.cx - 10, y: p.cy - 1 } : { x: p.cx - p.r * 0.2, y: p.cy };
    setMode('arrive');
  }

  function glide(t) {
    var b = G.ball, e = easeOut(t);
    var nx = lerp(G.from.x, G.to.x, e), ny = lerp(G.from.y, G.to.y, e);
    rollBall(nx - b.x, ny - b.y); G.moved += Math.sqrt((nx - b.x) * (nx - b.x) + (ny - b.y) * (ny - b.y));
    b.x = nx; b.y = ny;
  }

  function spawnSpark(i) {
    var p = GEO.pockets[i], bx = p.box;
    var x, y;
    if (Math.random() < 0.22) {       // حول الكرة والتجويف
      var a = Math.random() * Math.PI * 2, rr = 26 + Math.random() * 80;
      x = p.cx + Math.cos(a) * rr; y = p.cy + Math.sin(a) * rr * 0.9;
    } else {
      x = bx[0] - 28 + Math.random() * (bx[2] + 110); y = bx[1] - 52 + Math.random() * (bx[3] + 104);
    }
    G.sparks.push({ x: x, y: y, vx: (Math.random() - 0.5) * 14, vy: -4 - Math.random() * 18, life: 0, max: 0.45 + Math.random() * 0.85, size: 1.5 + Math.random() * Math.random() * 3.9, ph: Math.random() * 6.3 });
  }

  /* ------------------------------------------------------------------
     تحديث الحالة كل إطار
     ------------------------------------------------------------------ */
  function update(dt) {
    G.time += dt;
    if (G.paused || view.blocked || (!boardImg && !cur.failed)) { Sound.roll(0); return; }   // لا يمضي الوقت قبل ظهور صورة اللوح
    G.t += dt;
    var b = G.ball, i;
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.6);
    if (G.heartFx) { G.heartFx.t += dt; if (G.heartFx.t > 0.55) G.heartFx = null; }
    if (G.hint > 0) G.hint = Math.max(0, G.hint - dt);
    if (G.locked && pointer.id !== null) G.lockHint += dt; else G.lockHint = 0;
    for (i = G.sparks.length - 1; i >= 0; i--) {
      var s = G.sparks[i]; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life >= s.max) G.sparks.splice(i, 1);
    }

    switch (G.mode) {
      case 'hit':
        glide(G.t / 0.16);
        if (G.t >= 0.16) {
          if (G.hearts <= 0) { if (G.t >= 0.95) { setMode('over'); } }
          else setMode('play');
        }
        break;
      case 'arrive':
        glide(G.t / 0.3);
        if (G.t >= 0.3) {
          Sound.knock();
          if (G.slots[G.pocket] === QUESTIONS[G.qi].c) {
            if (!G.wrongNow) G.firstTry++;
            Sound.chime(); G.spawnAcc = 0; setMode('correct');
          } else {
            G.wrongNow = true; Sound.buzz(); setMode('wrong');
          }
        }
        break;
      case 'correct':
        if (G.t > 0.4 && G.t < 2.35) {
          G.spawnAcc += dt * 130 * smooth((G.t - 0.4) / 0.6);
          while (G.spawnAcc >= 1) { G.spawnAcc -= 1; spawnSpark(G.pocket); }
        }
        if (G.t >= 3.0) setMode('leave');
        break;
      case 'wrong':
        if (G.t >= 1.15) setMode('leave');
        break;
      case 'leave': {             // الكرة تختفي من الجيب، والسؤال يتبدّل إن كانت الإجابة صحيحة
        var wasCorrect = G.slots[G.pocket] === QUESTIONS[G.qi].c;
        var k = clamp(G.t / 0.28, 0, 1);
        var last = G.qi + 1 >= QUESTIONS.length;
        var nextLv = (wasCorrect && !last) ? levelOf(G.qi + 1) : curIndex;
        var change = nextLv !== curIndex;          // السؤال التالي على لوح آخر: يُعتَّم اللوح ثم يظهر الجديد
        b.alpha = 1 - k; b.scale = 1 - 0.25 * k;
        if (wasCorrect) G.textAlpha = 1 - k;
        if (change) G.fade = k;
        if (G.t >= 0.28) {
          if (wasCorrect) {
            if (last) { b.alpha = 0; Sound.fanfare(); setMode('done'); break; }
            if (change && !LEVELS[nextLv].image && !LEVELS[nextLv].failed) { loadLevelImage(nextLv); break; }    // ينتظر صورة اللوح التالي
            loadQuestion(G.qi + 1);
          }
          G.pocket = -1; resetBall(); G.fadeIn = change; setMode('enter');
        }
        break;
      }
      case 'enter': {
        var e = clamp(G.t / 0.32, 0, 1);
        b.alpha = e; b.scale = 0.7 + 0.3 * easeOut(e);
        G.textAlpha = Math.max(G.textAlpha, e);
        if (G.fadeIn) G.fade = 1 - e;
        if (G.t >= 0.32) { b.alpha = 1; b.scale = 1; G.textAlpha = 1; G.fade = 0; G.fadeIn = false; setMode('play'); }
        break;
      }
    }
    // صوت الدحرجة يتبع سرعة الكرة
    var sp = dt > 0 ? G.moved / dt : 0; G.moved = 0;
    G.speed = lerp(G.speed, sp, 0.35);
    Sound.roll(G.mode === 'play' || G.mode === 'arrive' ? G.speed : 0);
  }

  /* ------------------------------------------------------------------
     الرسم
     ------------------------------------------------------------------ */
  function fitFont(g, text, maxW, size) { g.font = '800 ' + size + 'px ' + FONT; return g.measureText(text).width; }

  // نص كريمي بحدّ بنّي بارز كما في الفيديو. يصغّر الخط أو يقسمه سطرين إن طال النص.
  function drawText(g, text, cx, cy, maxW, maxSize, minSize, alpha, twoLineSize, dark) {
    if (alpha <= 0) return;
    var lines = [text], size = maxSize, w = fitFont(g, text, maxW, size);
    if (w > maxW) {
      size = Math.max(minSize, Math.floor(size * maxW / w));
      w = fitFont(g, text, maxW, size);
      if (w > maxW && text.indexOf(' ') > 0) {
        // أقرب فراغ إلى المنتصف
        var mid = text.length / 2, best = -1, bd = 1e9;
        for (var i = 0; i < text.length; i++) if (text[i] === ' ' && Math.abs(i - mid) < bd) { bd = Math.abs(i - mid); best = i; }
        lines = [text.slice(0, best), text.slice(best + 1)];
        size = twoLineSize;
        var w2 = Math.max(fitFont(g, lines[0], maxW, size), fitFont(g, lines[1], maxW, size));
        if (w2 > maxW) size = Math.max(12, Math.floor(size * maxW / w2));
      } else if (w > maxW) {
        size = Math.max(12, Math.floor(size * maxW / w));
      }
    }
    g.save();
    g.globalAlpha *= alpha;
    g.font = '800 ' + size + 'px ' + FONT;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = 'rtl';
    g.lineJoin = 'round'; g.lineCap = 'round';
    var lh = size * 1.12, y0 = cy - (lines.length - 1) * lh / 2 + size * 0.3;
    for (var li = 0; li < lines.length; li++) {
      var s = lines[li] + RLM, y = y0 + li * lh, ex = size * 0.03, ey = size * 0.07;
      if (dark) {                                             // لوحة فاتحة: كتابة بنّية داكنة كالمحفورة
        g.strokeStyle = 'rgba(255,242,210,0.75)'; g.lineWidth = size * 0.06;
        g.strokeText(s, cx + ex * 0.6, y + ey * 0.6);
        var gd = g.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.25);
        gd.addColorStop(0, '#3a1a06'); gd.addColorStop(1, '#5a2c0e');
        g.fillStyle = gd; g.fillText(s, cx, y);
        continue;
      }
      g.strokeStyle = '#43200c'; g.lineWidth = size * 0.075;
      g.strokeText(s, cx + ex, y + ey);                       // سماكة الحرف من أسفل
      g.strokeText(s, cx, y);
      var gr = g.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.25);
      gr.addColorStop(0, '#fff7e0'); gr.addColorStop(1, '#f1d7a4');
      g.fillStyle = gr; g.fillText(s, cx, y);
    }
    g.restore();
  }

  function pocketPath(g, i) {
    var p = GEO.pockets[i], bx = p.box, left = bx[0], top = bx[1], bot = bx[1] + bx[3], r = 15;
    if (p.path) {                 // حدّ الجيب كما في صورة اللوح
      g.beginPath(); g.moveTo(p.path[0], p.path[1]);
      for (var j = 2; j < p.path.length; j += 2) g.lineTo(p.path[j], p.path[j + 1]);
      g.closePath(); return;
    }
    var phi0 = Math.acos(clamp((300 - p.cx) / p.r, -1, 1));
    g.beginPath();
    g.moveTo(left + r, top);
    g.lineTo(p.cx + 6, top);
    g.bezierCurveTo(p.cx + 30, top, 319, top + 8, 319, p.y0 - 12);
    g.arc(307, p.y0 - 12, 12, 0, Math.PI * 0.62, false);
    g.arc(p.cx, p.cy, p.r, -phi0, phi0, true);
    g.arc(307, p.y1 + 12, 12, -Math.PI * 0.62, 0, false);
    g.bezierCurveTo(319, bot - 8, p.cx + 30, bot, p.cx + 6, bot);
    g.lineTo(left + r, bot);
    g.arc(left + r, bot - r, r, Math.PI / 2, Math.PI, false);
    g.lineTo(left, top + r);
    g.arc(left + r, top + r, r, Math.PI, Math.PI * 1.5, false);
    g.closePath();
  }
  function cavityPath(g, i) {
    var p = GEO.pockets[i], phi0 = p.path ? 1.0 : Math.acos(clamp((300 - p.cx) / p.r, -1, 1));
    g.beginPath(); g.arc(p.cx, p.cy, p.r - 1, -phi0, phi0, true);
  }

  function glowStroke(g, a, wide) {
    var ws = wide ? [24, 15, 9, 4.5, 2] : [32, 22, 13, 6.5, 2.5];
    var as = wide ? [0.06, 0.1, 0.16, 0.27, 0.44] : [0.045, 0.07, 0.1, 0.16, 0.3];
    var cs = ['255,190,56', '255,198,66', '255,206,80', '255,216,104', '255,232,150'];
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (var k = 0; k < ws.length; k++) { g.strokeStyle = 'rgba(' + cs[k] + ',' + (as[k] * a).toFixed(4) + ')'; g.lineWidth = ws[k]; g.stroke(); }
  }

  function buildSpark() {
    sparkCv = makeCanvas(64, 64);
    var g = sparkCv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,248,1)'); gr.addColorStop(0.14, 'rgba(255,250,214,1)');
    gr.addColorStop(0.3, 'rgba(255,222,128,0.42)'); gr.addColorStop(0.62, 'rgba(255,200,80,0.12)'); gr.addColorStop(1, 'rgba(255,190,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    g.lineTo(x + w, y + h - r); g.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    g.lineTo(x + r, y + h); g.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); g.closePath();
  }

  /* ----- اللوحات (إيقاف مؤقت، انتهاء الفرص، نهاية الأسئلة) ----- */
  var buttons = [];          // أزرار اللوحة الظاهرة الآن: {x,y,w,h,id}
  function panel(g, title, lines, btns) {
    var n = btns.length, pw = 560, ph = 150 + lines.length * 46 + n * 78, px = (LW - pw) / 2, py = (LH - ph) / 2;
    g.save();
    g.fillStyle = 'rgba(28,12,2,0.62)'; g.fillRect(-LW, -LH, LW * 3, LH * 3);
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 30 * view.s * view.dpr;
    g.shadowOffsetY = 10 * view.s * view.dpr;
    roundRect(g, px, py, pw, ph, 34); g.fillStyle = '#8a4b1d'; g.fill();
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
    var gr = g.createLinearGradient(0, py, 0, py + ph);
    gr.addColorStop(0, '#d79a5c'); gr.addColorStop(0.5, '#c5854a'); gr.addColorStop(1, '#b06f38');
    roundRect(g, px + 7, py + 7, pw - 14, ph - 14, 28); g.fillStyle = gr; g.fill();
    // عروق خشب خفيفة
    g.save(); roundRect(g, px + 7, py + 7, pw - 14, ph - 14, 28); g.clip();
    g.globalAlpha = 0.09; g.strokeStyle = '#5a2c0c'; g.lineWidth = 2;
    for (var k = 0; k < 16; k++) { var yy = py + 18 + k * (ph / 16); g.beginPath(); g.moveTo(px, yy); g.bezierCurveTo(px + pw * 0.3, yy - 7 + (k % 3) * 5, px + pw * 0.7, yy + 8 - (k % 4) * 4, px + pw, yy); g.stroke(); }
    g.restore();
    roundRect(g, px + 18, py + 18, pw - 36, ph - 36, 20); g.strokeStyle = '#f3d490'; g.lineWidth = 3; g.stroke();
    roundRect(g, px + 18, py + 19.5, pw - 36, ph - 36, 20); g.strokeStyle = 'rgba(110,60,20,0.45)'; g.lineWidth = 1.2; g.stroke();
    drawText(g, title, LW / 2, py + 78, pw - 90, 52, 30, 1, 30);
    var y = py + 138;
    for (var i = 0; i < lines.length; i++) { drawText(g, lines[i], LW / 2, y + 8, pw - 90, 31, 18, 1, 20); y += 46; }
    buttons = [];
    y += 6;
    for (i = 0; i < n; i++) {
      var bw = 380, bh = 62, bx = (LW - bw) / 2, by = y + i * 78, primary = i === 0;
      g.save();
      roundRect(g, bx, by + 5, bw, bh, 22); g.fillStyle = primary ? '#17662b' : '#7a4318'; g.fill();
      var bg = g.createLinearGradient(0, by, 0, by + bh);
      if (primary) { bg.addColorStop(0, '#4ccb62'); bg.addColorStop(1, '#27a047'); } else { bg.addColorStop(0, '#f2cf93'); bg.addColorStop(1, '#dcae6b'); }
      roundRect(g, bx, by, bw, bh, 22); g.fillStyle = bg; g.fill();
      g.restore();
      drawText(g, btns[i].label, LW / 2, by + bh / 2 + 1, bw - 40, 33, 18, 1, 20);
      buttons.push({ x: bx, y: by, w: bw, h: bh + 5, id: btns[i].id });
    }
    g.restore();
  }

  // شاشة «أدر الجهاز»: تظهر بدل اللعبة ما دام الجهاز ممسوكًا بالطول
  function drawRotateScreen(g) {
    var d = view.dpr, u = view.u, c = '#f1d7a4';
    g.setTransform(u * d, 0, 0, u * d, view.bx * d, view.by * d);
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    // هاتف بالطول باهت، وسهم، وهاتف بالعرض واضح
    g.globalAlpha = 0.35; g.strokeStyle = c; g.lineWidth = 5;
    roundRect(g, 66, 96, 62, 108, 11); g.stroke();
    g.globalAlpha = 1;
    g.beginPath(); g.arc(150, 150, 62, -Math.PI * 0.42, -Math.PI * 0.08, false); g.stroke();
    var ax = 150 + 62 * Math.cos(-Math.PI * 0.08), ay = 150 + 62 * Math.sin(-Math.PI * 0.08);
    g.beginPath(); g.moveTo(ax - 13, ay - 9); g.lineTo(ax, ay + 3); g.lineTo(ax + 11, ay - 11); g.stroke();
    roundRect(g, 186, 150, 112, 64, 11); g.fillStyle = 'rgba(241,215,164,0.16)'; g.fill(); g.stroke();
    g.restore();
    drawText(g, 'أدر الجهاز بالعرض', 180, 290, 330, 36, 18, 1, 24);
    drawText(g, 'اللعبة تُفتح بالوضع الأفقي فقط', 180, 340, 330, 21, 13, 1, 16);
    buttons = [];
    if (canFullscreen()) {
      var bx = 50, by = 384, bw = 260, bh = 56;
      roundRect(g, bx, by + 5, bw, bh, 20); g.fillStyle = '#17662b'; g.fill();
      var bg = g.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, '#4ccb62'); bg.addColorStop(1, '#27a047');
      roundRect(g, bx, by, bw, bh, 20); g.fillStyle = bg; g.fill();
      drawText(g, 'فتح بالعرض', 180, by + bh / 2 + 1, bw - 30, 27, 15, 1, 18);
      buttons.push({ x: bx, y: by, w: bw, h: bh + 5, id: 'landscape' });
    }
    if (view.lockFailed || !canFullscreen()) drawText(g, 'إن لم تدر الشاشة فأوقف قفل التدوير في جهازك', 180, 478, 336, 16, 10, 1, 14);
  }

  function drawLoading(g) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#f1d7a4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.font = '700 ' + Math.round(22 * view.dpr) + 'px Tahoma, Arial, sans-serif'; g.fillText('جارٍ التحميل…', canvas.width / 2, canvas.height / 2);
  }

  /* توهج عبارة «ضع إصبعك في أي مكان على الشاشة»: تُؤخذ حروفها المرسومة من صورة اللوح نفسها،
     فتضيء الحروف بلون ذهبي ويحيط بها وهج ناعم، كأن ضوءًا يقع عليها. يشتد سريعًا، ينبض مرتين، ثم يخبو. */
  function hintArt(lv) {
    if (lv.hintArt !== undefined) return lv.hintArt;
    lv.hintArt = null;
    var box = PHRASE[lv.img], img = lv.image;
    if (!box || !img) return null;
    try {
      var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = ih / LH;
      var pad = 4, x0 = Math.max(0, Math.floor((box[0] - pad) * k)), y0 = Math.max(0, Math.floor((box[1] - pad) * k));
      var x1 = Math.min(iw, Math.ceil((box[2] + pad) * k)), y1 = Math.min(ih, Math.ceil((box[3] + pad) * k)), w = x1 - x0, h = y1 - y0;
      function mk(cw, ch) { var c = doc.createElement('canvas'); c.width = cw; c.height = ch; return c; }
      var ink = mk(w, h), ix = ink.getContext('2d'); ix.drawImage(img, x0, y0, w, h, 0, 0, w, h);
      var d = ix.getImageData(0, 0, w, h), px = d.data, gd = ix.createImageData(w, h), gp = gd.data, i;
      for (i = 0; i < px.length; i += 4) {
        var lum = (px[i] + px[i + 1] + px[i + 2]) / 3, a = clamp((118 - lum) / 58, 0, 1);   // الحروف الداكنة فقط
        gp[i] = 255; gp[i + 1] = 200; gp[i + 2] = 80; gp[i + 3] = Math.round(255 * a);       // نسخة ذهبية منها للضوء
        px[i + 3] = Math.round(255 * clamp((172 - lum) / 40, 0, 1));                         // والحروف بلونها المرسوم وحوافها الناعمة
      }
      ix.putImageData(d, 0, 0);
      var gold = mk(w, h), gx = gold.getContext('2d'); gx.putImageData(gd, 0, 0);
      if (box.length >= 8) {
        var ex = box[4] * k - x0, ey = box[5] * k - y0, ew = (box[6] - box[4]) * k, eh = (box[7] - box[5]) * k;
        ix.clearRect(ex, ey, ew, eh); gx.clearRect(ex, ey, ew, eh);
      }
      // وهج ناعم: الحروف الذهبية مصغّرة ثم مكبّرة تتمدد ضوءًا حولها
      function soft(f, gain, r, gg, b) {
        var sw = Math.max(2, Math.round(w / f)), sh = Math.max(2, Math.round(h / f)), sm = mk(sw + 8, sh + 8), sx = sm.getContext('2d');
        sx.imageSmoothingEnabled = true; sx.drawImage(gold, 4, 4, sw, sh);
        var sd = sx.getImageData(0, 0, sm.width, sm.height), sp = sd.data;       // الخطوط الرفيعة تخفت حين تُصغَّر، فيُقوّى ضوؤها
        for (var j = 0; j < sp.length; j += 4) { sp[j] = r; sp[j + 1] = gg; sp[j + 2] = b; sp[j + 3] = Math.min(255, sp[j + 3] * gain); }
        sx.putImageData(sd, 0, 0); return sm;
      }
      lv.hintArt = { ink: ink, gold: gold, near: soft(4, 5, 255, 226, 120), far: soft(9, 8, 255, 150, 30), x: x0 / k, y: y0 / k, w: w / k, h: h / k };
    } catch (e) { lv.hintArt = null; }
    return lv.hintArt;
  }
  function drawHint(g) {
    var t = HINT_SECS - G.hint, env = smooth(t / 0.25) * (1 - smooth((t - (HINT_SECS - 0.7)) / 0.7));
    if (env <= 0) return;
    var a = env * (0.8 + 0.2 * Math.cos(t * Math.PI * 2 / 1.1)), art = hintArt(cur), k, ang;
    g.save();
    if (art) {
      var cxp = art.x + art.w / 2, cyp = art.y + art.h / 2;
      // ضوء دافئ يحيط بالعبارة ويلوّن الخشب حولها
      g.globalAlpha = 0.95 * a; g.drawImage(art.far, cxp - art.w * 0.6, cyp - art.h * 1.35, art.w * 1.2, art.h * 2.7);
      g.globalAlpha = 0.6 * a; g.drawImage(art.far, cxp - art.w * 0.64, cyp - art.h * 1.7, art.w * 1.28, art.h * 3.4);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.8 * a; g.drawImage(art.near, cxp - art.w * 0.54, cyp - art.h * 0.95, art.w * 1.08, art.h * 1.9);
      g.globalAlpha = 0.8 * a; g.drawImage(art.near, cxp - art.w * 0.53, cyp - art.h * 0.8, art.w * 1.06, art.h * 1.6);
      // حافة ذهبية مضيئة حول كل حرف
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
      for (k = 0; k < 8; k++) { ang = k * Math.PI / 4; g.drawImage(art.gold, art.x + Math.cos(ang) * 1.6, art.y + Math.sin(ang) * 1.6, art.w, art.h); }
      // ثم الحروف بلونها المرسوم فوق الضوء، فتبقى مقروءة
      g.globalAlpha = 1; g.drawImage(art.ink, art.x, art.y, art.w, art.h);
    } else {
      // إن تعذّرت قراءة الصورة: ضوء دافئ على موضع العبارة
      var bx = PHRASE[cur.img]; if (bx) {
        var mx = (bx[0] + bx[2]) / 2, my = (bx[1] + bx[3]) / 2, r = (bx[2] - bx[0]) * 0.6;
        var gr = g.createRadialGradient(mx, my, 0, mx, my, r); gr.addColorStop(0, 'rgba(255,190,70,0.7)'); gr.addColorStop(1, 'rgba(255,190,70,0)');
        g.globalAlpha = a; g.translate(mx, my); g.scale(1, 0.22); g.translate(-mx, -my);
        g.fillStyle = gr; g.fillRect(mx - r, my - r, 2 * r, 2 * r);
      }
    }
    g.restore();
  }

  function draw() {
    var g = ctx, d = view.dpr, s = view.s, b = G.ball, i, p;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#1d0f06'; g.fillRect(0, 0, canvas.width, canvas.height);
    if (view.blocked) { drawRotateScreen(g); return; }
    if (!boardImg && !cur.failed) { drawLoading(g); return; }
    g.setTransform(s * d, 0, 0, s * d, view.ox * d, view.oy * d);
    g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
    if (boardImg) g.drawImage(boardImg, 0, 0, LW, LH);
    if (G.hint > 0) drawHint(g);
    var bk = BALL_R / 24;        // نسبة حجم الكرة إلى كرة اللوح الأول

    // السؤال والإجابات
    var q = QUESTIONS[G.qi];
    drawText(g, q.q, GEO.question.x, GEO.question.y, GEO.question.maxW, cur.qs[0], cur.qs[1], G.textAlpha, cur.qs[2], cur.dark);
    for (i = 0; i < 3; i++) {
      p = GEO.pockets[i];
      var shake = (G.mode === 'wrong' && G.pocket === i && G.t < 0.55) ? Math.sin(G.t * 46) * 7 * (1 - G.t / 0.55) : 0;
      drawText(g, q.a[G.slots[i]], p.label[0] + shake, p.label[1], cur.as[0], cur.as[1], cur.as[2], G.textAlpha, cur.as[3]);
    }

    // القلوب
    if (heartsImg) {
      for (i = 0; i < MAX_HEARTS; i++) {
        var h = GEO.hearts[i], lostCount = MAX_HEARTS - G.hearts;
        if (i >= lostCount) g.drawImage(heartsImg, h.sx, 0, h.sw, h.sh, h.x, h.y, h.w, h.h);
        else if (G.heartFx && G.heartFx.i === i) {
          var k = G.heartFx.t / 0.55, sc = 1 + 0.7 * easeOut(k);
          g.save(); g.globalAlpha = 1 - smooth(k);
          g.translate(h.x + h.w / 2, h.y + h.h / 2 - 14 * easeOut(k)); g.scale(sc, sc);
          g.drawImage(heartsImg, h.sx, 0, h.sw, h.sh, -h.w / 2, -h.h / 2, h.w, h.h); g.restore();
        }
      }
    }

    // توهّج الإجابة الصحيحة أو تنبيه الخاطئة (تحت الكرة)
    if (G.pocket >= 0 && G.mode === 'correct') {
      var a = smooth((G.t - 0.4) / 0.7) * (1 - smooth((G.t - 2.0) / 0.95));
      if (a > 0) {
        g.save(); g.globalCompositeOperation = 'lighter';
        pocketPath(g, G.pocket); glowStroke(g, a, false);
        cavityPath(g, G.pocket); glowStroke(g, a, true);
        var pc = GEO.pockets[G.pocket];
        var rg = g.createRadialGradient(pc.cx, pc.cy, 8, pc.cx, pc.cy, pc.r + 14);
        rg.addColorStop(0, 'rgba(255,214,90,0)'); rg.addColorStop(0.72, 'rgba(255,206,80,' + (0.16 * a).toFixed(4) + ')'); rg.addColorStop(1, 'rgba(255,190,60,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(pc.cx, pc.cy, pc.r + 14, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
    if (G.pocket >= 0 && G.mode === 'wrong') {
      var wa = smooth(G.t / 0.15) * (1 - smooth((G.t - 0.7) / 0.4));
      g.save(); pocketPath(g, G.pocket); g.fillStyle = 'rgba(60,0,0,' + (0.32 * wa).toFixed(4) + ')'; g.fill(); g.restore();
    }

    // ظل الكرة ثم الكرة
    if (b.alpha > 0) {
      g.save(); g.globalAlpha = b.alpha;
      var shx = b.x + 5 * bk, shy = b.y + 9 * bk, shr = BALL_R * 1.18 * b.scale;
      var sg = g.createRadialGradient(shx, shy, shr * 0.15, shx, shy, shr);
      sg.addColorStop(0, 'rgba(60,28,6,0.5)'); sg.addColorStop(0.6, 'rgba(60,28,6,0.26)'); sg.addColorStop(1, 'rgba(60,28,6,0)');
      g.fillStyle = sg; g.beginPath(); g.arc(shx, shy, shr, 0, Math.PI * 2); g.fill();
      var size = clamp(Math.ceil(BALL_R * 2 * s * d), 24, 240);
      if (ballDirty || ballSize !== size) renderBall(size);
      var br = BALL_R * b.scale;
      if (G.locked && G.mode !== 'over') g.globalAlpha = b.alpha * (0.62 + 0.38 * Math.abs(Math.cos(G.time * 9)));
      g.drawImage(ballCv, b.x - br, b.y - br, br * 2, br * 2);
      g.restore();
    }

    // علامة الخطأ فوق الكرة
    if (G.pocket >= 0 && G.mode === 'wrong') {
      var xk = Math.max(bk, 0.6), xa = smooth(G.t / 0.12) * (1 - smooth((G.t - 0.75) / 0.35)), xs = 17 * xk * (0.7 + 0.3 * easeOut(G.t / 0.2));
      g.save(); g.globalAlpha = xa; g.lineCap = 'round'; g.translate(b.x, b.y);
      g.strokeStyle = '#fff3e0'; g.lineWidth = 13 * xk;
      g.beginPath(); g.moveTo(-xs, -xs); g.lineTo(xs, xs); g.moveTo(xs, -xs); g.lineTo(-xs, xs); g.stroke();
      g.strokeStyle = '#c8201c'; g.lineWidth = 8 * xk;
      g.beginPath(); g.moveTo(-xs, -xs); g.lineTo(xs, xs); g.moveTo(xs, -xs); g.lineTo(-xs, xs); g.stroke();
      g.restore();
    }

    // الشرر الذهبي
    if (G.sparks.length && sparkCv) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (i = 0; i < G.sparks.length; i++) {
        var sp = G.sparks[i], lt = sp.life / sp.max;
        var al = Math.sin(Math.PI * clamp(lt, 0, 1)) * (0.7 + 0.3 * Math.sin(sp.ph + sp.life * 17));
        var sz = sp.size * (0.85 + 0.3 * Math.sin(sp.ph * 2 + sp.life * 11)) * 3.1;
        g.globalAlpha = clamp(al, 0, 1);
        g.drawImage(sparkCv, sp.x - sz, sp.y - sz, sz * 2, sz * 2);
      }
      g.restore();
    }

    // وميض أحمر خفيف عند الاحتكاك
    if (G.flash > 0) {
      var fg = g.createRadialGradient(LW / 2, LH / 2, LH * 0.3, LW / 2, LH / 2, LW * 0.62);
      fg.addColorStop(0, 'rgba(200,20,10,0)'); fg.addColorStop(1, 'rgba(200,20,10,' + (0.42 * G.flash).toFixed(4) + ')');
      g.fillStyle = fg; g.fillRect(0, 0, LW, LH);
    }

    // تلميح بعد الاحتكاك إن بقي الإصبع على الشاشة
    if (G.locked && G.lockHint > 0.45 && G.mode === 'play' && !G.paused) {
      var ha = smooth((G.lockHint - 0.45) / 0.25);
      g.save(); g.globalAlpha = ha;
      roundRect(g, LW / 2 - 215, 610, 430, 54, 27); g.fillStyle = 'rgba(58,28,10,0.82)'; g.fill();
      drawText(g, 'ارفع إصبعك ثم ضعه لتكمل', LW / 2, 637, 390, 27, 16, 1, 18);
      g.restore();
    }

    // تعتيم الانتقال بين لوحين، ورسالة الانتظار إن تأخرت صورة اللوح التالي
    if (G.fade > 0) {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = 'rgba(29,15,6,' + clamp(G.fade, 0, 1).toFixed(4) + ')'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.restore();
      if (G.mode === 'leave' && G.t > 0.7) drawText(g, 'جارٍ التحميل…', LW / 2, LH / 2, 400, 30, 16, 1, 18);
    }

    // اللوحات
    buttons = [];
    if (G.choosing) {
      var chBtns = [{ id: 'd0', label: DIFFS[0].name }, { id: 'd1', label: DIFFS[1].name }, { id: 'd2', label: DIFFS[2].name }];
      if (window.MasarEditor) chBtns.push({ id: 'edit', label: 'تعديل الأسئلة' });
      panel(g, 'اختر المستوى', ['السهل للصغار، والصعب للكبار', 'عدد الأسئلة: ' + QUESTIONS.length], chBtns);
    } else if (G.paused) {
      var bs = [{ id: 'resume', label: 'متابعة اللعب' }, { id: 'restart', label: 'إعادة من البداية' }, { id: 'choose', label: 'تغيير المستوى' }, { id: 'sound', label: Sound.isMuted() ? 'الصوت: متوقف' : 'الصوت: يعمل' }];
      if (canFullscreen()) bs.push({ id: 'full', label: isFullscreen() ? 'الخروج من ملء الشاشة' : 'ملء الشاشة' });
      panel(g, 'إيقاف مؤقت', ['المستوى ' + DIFFS[G.diff].name + '، السؤال ' + (G.qi + 1) + ' من ' + QUESTIONS.length], bs);
    } else if (G.mode === 'over') {
      panel(g, 'انتهت الفرص', ['وصلت إلى السؤال ' + (G.qi + 1) + ' من ' + QUESTIONS.length], [{ id: 'restart', label: 'حاول من جديد' }, { id: 'choose', label: 'تغيير المستوى' }]);
    } else if (G.mode === 'done') {
      panel(g, 'أحسنت!', ['أنهيت الأسئلة كلها', 'صحيحة من أول محاولة: ' + G.firstTry + ' من ' + QUESTIONS.length], [{ id: 'restart', label: 'العب مرة أخرى' }, { id: 'choose', label: 'تغيير المستوى' }]);
    }
  }

  /* ------------------------------------------------------------------
     المقاس والإدخال
     ------------------------------------------------------------------ */
  function canFullscreen() { var e = doc.documentElement; return !!(doc.fullscreenEnabled && e && e.requestFullscreen); }
  function isFullscreen() { return !!doc.fullscreenElement; }

  // هل هذا جهاز لمس ممسوك بالطول؟ يُعرف من اتجاه شاشة الجهاز نفسها لا من شكل النافذة،
  // فنافذة ضيقة على حاسوب أو لوحة جانبية لا تمنع اللعبة.
  var touchKnown = null;      // يُحسب مرة واحدة: هل للجهاز شاشة لمس؟
  function isTouch() {
    if (touchKnown === null) {
      var t = false, nav = window.navigator;
      try { t = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) {}
      if (!t && nav && nav.maxTouchPoints > 0) t = true;
      touchKnown = t;
    }
    return touchKnown;
  }
  function shouldBlock() {
    if (!isTouch()) return false;
    var so = window.screen && window.screen.orientation;
    if (so && typeof so.type === 'string') return so.type.indexOf('portrait') === 0;
    if (typeof window.orientation === 'number') return Math.abs(window.orientation) !== 90;
    return (window.innerHeight || LH) > (window.innerWidth || LW) * 1.05;
  }

  function resize() {
    var w = Math.max(1, window.innerWidth || LW), h = Math.max(1, window.innerHeight || LH);
    var d = clamp(window.devicePixelRatio || 1, 1, 2);
    view.w = w; view.h = h; view.dpr = d;
    var bl = shouldBlock();
    if (bl !== view.blocked) {              // تغيّر اتجاه الجهاز: يُلغى أي سحب جارٍ
      view.blocked = bl; pointer.id = null; pointer.downBtn = null; G.locked = false;
      if (!bl) view.lockFailed = false;
    }
    view.rot = false;                        // اللوح بالعرض دائمًا
    view.s = Math.min(w / LW, h / LH); view.ox = (w - view.s * LW) / 2; view.oy = (h - view.s * LH) / 2;
    view.u = Math.min(w / 360, h / 560); view.bx = (w - view.u * 360) / 2; view.by = (h - view.u * 560) / 2;
    var cw = Math.round(w * d), ch = Math.round(h * d);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (canvas.style) { canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; }
    ballDirty = true;
  }
  function toBoard(cx, cy) {
    var r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
    var X = cx - r.left, Y = cy - r.top;
    if (view.blocked) return { x: (X - view.bx) / view.u, y: (Y - view.by) / view.u };
    return { x: (X - view.ox) / view.s, y: (Y - view.oy) / view.s };
  }
  function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function buttonAt(p) { for (var i = 0; i < buttons.length; i++) if (inRect(p, buttons[i])) return buttons[i].id; return null; }

  function press(id) {
    if (id === 'resume') G.paused = false;
    else if (id === 'restart') newGame();
    else if (id === 'choose') chooseDiff();
    else if (id === 'edit') { if (window.MasarEditor && G.choosing) { G.editing = true; pointer.id = null; window.MasarEditor.open(); } }
    else if (id === 'd0' || id === 'd1' || id === 'd2') startDiff(+id.charAt(1));
    else if (id === 'sound') Sound.setMuted(!Sound.isMuted());
    else if (id === 'pause') { if (G.mode !== 'over' && G.mode !== 'done') G.paused = true; }
    else if (id === 'full') {
      try {
        if (isFullscreen()) { var x = doc.exitFullscreen(); if (x && x.catch) x.catch(function () {}); }
        else goFullscreen(true);
      } catch (e) {}
    }
    else if (id === 'landscape') { if (isFullscreen()) lockLandscape(false); else goFullscreen(false); }
  }
  // قفل الشاشة على الوضع الأفقي حيث يسمح المتصفح (يلزمه ملء الشاشة). quiet: لا يُسجَّل الفشل.
  function lockLandscape(quiet) {
    try {
      var so = window.screen && window.screen.orientation;
      if (so && so.lock) { var q = so.lock('landscape'); if (q && q.catch) q.catch(function () { if (!quiet) view.lockFailed = true; }); }
      else if (!quiet) view.lockFailed = true;
    } catch (e) { if (!quiet) view.lockFailed = true; }
  }
  function goFullscreen(quiet) {
    try {
      var pr = doc.documentElement.requestFullscreen();
      if (pr && pr.then) pr.then(function () { lockLandscape(quiet); }, function () { if (!quiet) view.lockFailed = true; });
      else lockLandscape(quiet);
    } catch (e) { if (!quiet) view.lockFailed = true; }
  }

  function onDown(id, cx, cy) {
    Sound.unlock();
    if (pointer.id !== null) return;
    var p = toBoard(cx, cy);
    pointer.id = id; pointer.x = cx; pointer.y = cy; pointer.startX = cx; pointer.startY = cy;
    pointer.downBtn = buttonAt(p);
    if (!pointer.downBtn && !view.blocked && !G.paused && G.mode !== 'over' && G.mode !== 'done' && inRect(p, GEO.pauseBtn)) pointer.downBtn = 'pause';
  }
  function onMove(id, cx, cy) {
    if (id !== pointer.id) return;
    var dx = cx - pointer.x, dy = cy - pointer.y;
    pointer.x = cx; pointer.y = cy;
    if (pointer.downBtn || view.blocked || G.paused || G.mode !== 'play' || G.locked) return;
    // الكرة تقطع على الشاشة المسافة نفسها التي يقطعها الإصبع، في كل الألواح
    moveBall(dx / view.s, dy / view.s);
  }
  function onUp(id, cx, cy, cancelled) {
    if (id !== pointer.id) return;
    Sound.unlock();
    var btn = pointer.downBtn;
    pointer.id = null; pointer.downBtn = null;
    G.locked = false;
    if (btn && !cancelled) {
      var p = toBoard(cx, cy);
      var same = btn === 'pause' ? (!view.blocked && inRect(p, GEO.pauseBtn)) : buttonAt(p) === btn;
      if (same) press(btn);
    }
  }

  function bindInput() {
    var opts = { passive: false };
    function stop(e) { if (e.cancelable) e.preventDefault(); }
    if (window.PointerEvent) {
      canvas.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        stop(e); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        // إن ضاع حدث رفع الإصبع السابق فلا تبقى اللعبة معلّقة
        if (pointer.id !== null && e.isPrimary !== false) onUp(pointer.id, pointer.x, pointer.y, true);
        onDown(e.pointerId, e.clientX, e.clientY);
      }, opts);
      canvas.addEventListener('pointermove', function (e) {
        stop(e);
        if (e.pointerType === 'mouse' && e.buttons === 0 && e.pointerId === pointer.id) { onUp(e.pointerId, e.clientX, e.clientY, true); return; }
        onMove(e.pointerId, e.clientX, e.clientY);
      }, opts);
      canvas.addEventListener('pointerup', function (e) { stop(e); onUp(e.pointerId, e.clientX, e.clientY, false); }, opts);
      canvas.addEventListener('pointercancel', function (e) { onUp(e.pointerId, e.clientX, e.clientY, true); }, opts);
      canvas.addEventListener('lostpointercapture', function (e) { onUp(e.pointerId, pointer.x, pointer.y, true); }, opts);
      canvas.addEventListener('touchstart', stop, opts); canvas.addEventListener('touchmove', stop, opts);
    } else {
      canvas.addEventListener('touchstart', function (e) { stop(e); var t = e.changedTouches[0]; onDown('t' + t.identifier, t.clientX, t.clientY); }, opts);
      canvas.addEventListener('touchmove', function (e) { stop(e); for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; onMove('t' + t.identifier, t.clientX, t.clientY); } }, opts);
      var end = function (c) { return function (e) { stop(e); for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; onUp('t' + t.identifier, t.clientX, t.clientY, c); } }; };
      canvas.addEventListener('touchend', end(false), opts); canvas.addEventListener('touchcancel', end(true), opts);
      canvas.addEventListener('mousedown', function (e) { if (e.button === 0) onDown('m', e.clientX, e.clientY); });
      window.addEventListener('mousemove', function (e) { onMove('m', e.clientX, e.clientY); });
      window.addEventListener('mouseup', function (e) { onUp('m', e.clientX, e.clientY, false); });
    }
    canvas.addEventListener('contextmenu', stop);
    window.addEventListener('resize', resize);
    window.addEventListener('blur', function () { if (pointer.id !== null) onUp(pointer.id, pointer.x, pointer.y, true); });
    window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });
    try { var so = window.screen && window.screen.orientation; if (so && so.addEventListener) so.addEventListener('change', function () { resize(); }); } catch (e) {}
    window.addEventListener('keydown', function (e) {
      if (G.choosing || G.editing) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (G.paused) G.paused = false; else press('pause'); }
    });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden && G.mode !== 'over' && G.mode !== 'done') { G.paused = true; } });
  }

  /* ------------------------------------------------------------------
     التشغيل
     ------------------------------------------------------------------ */
  var lastT = 0;
  function frame(now) {
    var dt = lastT ? (now - lastT) / 1000 : 0; lastT = now;
    if (dt > 0.05) dt = 0.05; if (dt < 0) dt = 0;
    if ((window.innerWidth || LW) !== view.w || (window.innerHeight || LH) !== view.h || shouldBlock() !== view.blocked) resize();
    window.requestAnimationFrame(frame);
    try { update(dt); draw(); } catch (e) { if (window.console && console.error) console.error(e); }
  }

  function loadImage(src) {
    return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
  }
  // صورة اللوح رقم i. تُحمَّل مرة واحدة، وإن تعذّرت صورة لوح غير الأول لُعب سؤاله على اللوح الأول.
  function loadLevelImage(i) {
    var lv = LEVELS[i];
    if (lv.promise) return lv.promise;
    var assets = window.MASAR_ASSETS || {};
    var src = i === 0 ? (assets.board || lv.img) : ((assets.levels && assets.levels[i - 1]) || lv.img);
    lv.promise = loadImage(src).then(function (im) {
      if (im) { lv.image = im; if (cur === lv) boardImg = im; }
      else if (i === 0) lv.failed = true;
      else {
        lv.broken = true;
        if (cur === lv) { curIndex = -1; setLevel(0); if (G.mode === 'play' || G.mode === 'enter') resetBall(); }
      }
      return im;
    });
    return lv.promise;
  }
  function preloadLevels(i) { if (i < LEVELS.length) loadLevelImage(i).then(function () { preloadLevels(i + 1); }); }

  function snapshot() {
    return { v: 2, qs: customQs, qsig: qsig(QUESTIONS), diff: G.diff, choosing: G.choosing, qi: G.qi, slots: G.slots, hearts: G.hearts, firstTry: G.firstTry, wrongNow: G.wrongNow, over: G.mode === 'over', done: G.mode === 'done', muted: Sound.isMuted() };
  }

  function start(saved) {
    canvas = doc.getElementById('game'); ctx = canvas.getContext('2d');
    buildMarbleTexture(); buildSpark();
    newGame();
    // بعد تحديث الصفحة: يعود اللاعب إلى السؤال نفسه وبالقلوب نفسها
    // لعبة محفوظة من النسخة ذات الفرص الثلاث (v: 1): يبقى ما فُقد من القلوب كما هو وتُحسب البقية من سبع.
    // أسئلة المعلّم المحفوظة مع الجولة، إن لم تكن في ذاكرة المتصفح
    if (saved && !customQs && validList(saved.qs)) { setQuestions(saved.qs, false); newGame(); }
    // تقدّم الجولة يعود فقط إن كانت الأسئلة هي نفسها التي لُعبت بها
    var sameQs = saved && (saved.qsig || SIG_DEFAULT) === qsig(QUESTIONS);
    if (saved && !sameQs && (saved.diff === 0 || saved.diff === 2)) { G.diff = saved.diff; curIndex = -1; newGame(); }
    if (saved && sameQs && (saved.v === 1 || saved.v === 2) && saved.qi >= 0 && saved.qi < QUESTIONS.length && saved.slots && saved.slots.length === 3) {
      var old = saved.v === 1;
      // لعبة محفوظة قبل مستويات السهولة والصعوبة تكمل على المتوسط، وهو اللعبة كما كانت
      G.diff = (saved.diff === 0 || saved.diff === 2) ? saved.diff : 1; curIndex = -1;
      loadQuestion(saved.qi); resetBall(); G.slots = saved.slots.slice(0, 3);
      G.hearts = clamp((saved.hearts | 0) + (old ? MAX_HEARTS - 3 : 0), 0, MAX_HEARTS);
      G.firstTry = saved.firstTry | 0; G.wrongNow = !!saved.wrongNow;
      if (saved.muted) Sound.setMuted(true);
      if (saved.done) { G.ball.alpha = 0; setMode('done'); } else if ((saved.over && !old) || G.hearts <= 0) { G.hearts = 0; setMode('over'); }
      if (saved.choosing) chooseDiff();
    } else chooseDiff();             // أول دخول: يختار اللاعب المستوى قبل أن يبدأ
    resize(); bindInput();
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d0f06'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f1d7a4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
      ctx.font = '700 ' + Math.round(22 * view.dpr) + 'px Tahoma, Arial, sans-serif'; ctx.fillText('جارٍ التحميل…', canvas.width / 2, canvas.height / 2);
    } catch (e) {}
    var assets = window.MASAR_ASSETS || {};
    var fontReady = (doc.fonts && doc.fonts.load) ? Promise.all([doc.fonts.load('800 40px "MasarFont"', 'السؤال'), doc.fonts.load('800 40px "MasarFontLatin"', '123')]).catch(function () {}) : Promise.resolve();
    var timeout = new Promise(function (r) { setTimeout(r, 2500); });
    Promise.all([loadLevelImage(0), loadImage(assets.hearts || 'assets/hearts.png'), Promise.race([fontReady, timeout]), loadLevelImage(curIndex)]).then(function (r) {
      heartsImg = r[1];
      window.requestAnimationFrame(frame);
      preloadLevels(1);
    });
    try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(snapshot); } catch (e) {}
  }

  // منفذ للاختبار
  window.__masar = {
    G: G, GEO: GEO1, QUESTIONS: QUESTIONS, view: view, pointer: pointer, HIT_R: HIT_R, BALL_R: BALL_R, START: START,
    wallDist: function (x, y) { return wallDist(x, y); }, update: update, draw: draw, newGame: newGame, resize: resize,
    down: onDown, move: onMove, up: onUp, buttons: function () { return buttons; }, rot: function () { return rot; },
    rollBall: rollBall, snapshot: snapshot, moveBall: moveBall, shouldBlock: shouldBlock,
    LEVELS: LEVELS, level: function () { return curIndex; }, LW: function () { return LW; }, hitR: function () { return HIT_R; }, ballR: function () { return BALL_R; },
    maxHearts: MAX_HEARTS, gain: function () { return 1; }, startPos: function () { return START; }, geo: function () { return GEO; }, levelOf: levelOf,
    editorList: editorList, setQuestions: setQuestions, qsig: function () { return qsig(QUESTIONS); }, SIG_DEFAULT: SIG_DEFAULT, custom: function () { return customQs; },
    DIFFS: DIFFS, setDiff: function (d) { startDiff(d); }, chooseDiff: chooseDiff, boardsOf: diffBoards,
    PHRASE: PHRASE, hintArt: function () { return hintArt(cur); },
    goTo: function (qi) { G.choosing = false; G.paused = false;  loadQuestion(qi); resetBall(); G.ball.alpha = 1; G.ball.scale = 1; G.textAlpha = 1; G.fade = 0; G.fadeIn = false; G.locked = false; setMode('play'); }
  };

  // ما يحتاجه محرر الأسئلة من اللعبة
  window.MASAR_Q = {
    list: editorList,
    defaults: function () { return DEFAULT_Q.map(function (x) { return { q: x.q, a: [x.a[x.c]].concat(wrongsOf(x)) }; }); },
    valid: validList,
    // يحفظ القائمة، ثم تبدأ لعبة جديدة بها بعد اختيار المستوى. يعيد true إن حُفظت في ذاكرة المتصفح
    save: function (list) {
      if (!validList(list)) return false;
      var ok = setQuestions(list, true);
      curIndex = -1; newGame(); chooseDiff();
      return ok;
    },
    closed: function () { G.editing = false; pointer.id = null; }
  };

  // عنوان اللعبة منتهيًا بـ ‎#edit‎ (أو ‎#تعديل‎) يفتح «تعديل الأسئلة» مباشرة
  function openEditorFromLink() {
    var h = '';
    try { h = decodeURIComponent(location.hash || ''); } catch (e) {}
    if (h !== '#edit' && h !== '#تعديل') return;
    setTimeout(function () { if (!window.MasarEditor || G.editing) return; chooseDiff(); press('edit'); }, 0);
  }
  function boot() {
    var hot = window.claude && window.claude.hot;
    if (hot && hot.ready) hot.ready(function (d) { start(d || {}); openEditorFromLink(); }); else { start((hot && hot.data) || {}); openEditorFromLink(); }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
