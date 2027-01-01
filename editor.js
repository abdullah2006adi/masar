/* المسار الضيق — «تعديل الأسئلة»: قائمة يحرّرها المعلّم، وزر (+) لسؤال جديد، واستيراد من إكسل.
   لكل سؤال: خانة السؤال وبجانبها خانة الإجابة الصحيحة، وتحتها خانتا الإجابتين غير الصحيحتين.
   من إكسل: العمود A السؤال، B الإجابة الصحيحة، C و D الإجابتان غير الصحيحتين (كما في لعبة «القوة الرمي»). */
(function () {
  'use strict';
  var doc = document;
  function $(id) { return doc.getElementById(id); }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

/*XL-START*/
/* قراءة ملفات إكسل (xlsx) و CSV والخلايا الملصوقة، دون أي مكتبة خارجية */
const XL={
 ent(s){return s.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):({lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"})[e.toLowerCase()])},
 async unzip(buf){const d=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-65600);i--)if(d.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('zip');const n=d.getUint16(e+10,true);let p=d.getUint32(e+16,true);const files={};const td=new TextDecoder();
  for(let k=0;k<n;k++){if(d.getUint32(p,true)!==0x02014b50)break;const m=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),lo=d.getUint32(p+42,true);
   const name=td.decode(u8.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;files[name]={m,cs,lo}}
  const get=async name=>{const f=files[name];if(!f)return null;const l=f.lo,st=l+30+d.getUint16(l+26,true)+d.getUint16(l+28,true),raw=u8.slice(st,st+f.cs);
   if(f.m===0)return td.decode(raw);if(f.m!==8)throw new Error('zipmethod');const ds=new DecompressionStream('deflate-raw');const out=await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer();return td.decode(out)};
  return{names:Object.keys(files),get}},
 num(v){const x=Number(v);if(v===''||!Number.isFinite(x))return v;return String(parseFloat(x.toPrecision(12)))},
 async xlsx(buf){const z=await XL.unzip(buf);const ss=[];const sx=await z.get('xl/sharedStrings.xml');
  if(sx)for(const m of sx.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)){const body=m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g,'');let t='';for(const q of body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g))t+=q[1]||'';ss.push(XL.ent(t))}
  let path=null;const wb=await z.get('xl/workbook.xml'),rels=await z.get('xl/_rels/workbook.xml.rels');
  if(wb&&rels){const s1=wb.match(/<sheet\b[^>]*?r:id="([^"]+)"/);if(s1){const r=rels.match(new RegExp('<Relationship\\b[^>]*Id="'+s1[1]+'"[^>]*>'));const tg=r&&r[0].match(/Target="([^"]+)"/);if(tg){let t=tg[1];path=t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.\//,'')}}}
  if(!path||!z.names.includes(path))path=z.names.filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)))[0];
  const sh=path&&await z.get(path);if(!sh)throw new Error('sheet');const rows=[];
  const col=r=>{let c=0;for(const ch of r.match(/^[A-Z]+/i)[0].toUpperCase())c=c*26+ch.charCodeAt(0)-64;return c-1};
  for(const rm of sh.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)){const rn=(rm[1].match(/\br="(\d+)"/)||[])[1];const ri=rn?+rn-1:rows.length;const row=[];let ci=0;
   for(const cm of (rm[2]||'').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const a=cm[1],body=cm[2]||'';const ref=(a.match(/\br="([A-Z]+)\d+"/i)||[])[1];if(ref)ci=col(ref);const t=(a.match(/\bt="([^"]+)"/)||[])[1]||'n';
    const v=(body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)||[])[1];let val='';
    if(t==='s')val=v!=null?(ss[+v]??''):'';else if(t==='inlineStr'){for(const q of body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g))val+=XL.ent(q[1])}
    else if(t==='b')val=v==='1'?'صح':'خطأ';else if(t==='e')val='';else if(t==='str')val=v!=null?XL.ent(v):'';else val=v!=null?XL.num(XL.ent(v)):'';
    row[ci]=val;ci++}
   rows[ri]=Array.from(row,x=>x??'')}
  return Array.from(rows,r=>r||[])},
 decode(buf){const u=new Uint8Array(buf);if(u[0]===0xFF&&u[1]===0xFE)return new TextDecoder('utf-16le').decode(u.subarray(2));if(u[0]===0xFE&&u[1]===0xFF)return new TextDecoder('utf-16be').decode(u.subarray(2));
  if(u[0]===0xEF&&u[1]===0xBB&&u[2]===0xBF)return new TextDecoder().decode(u.subarray(3));try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){try{return new TextDecoder('windows-1256').decode(u)}catch(e2){return new TextDecoder().decode(u)}}},
 delimited(text,delim){text=text.replace(/^\uFEFF/,'');if(!delim){const first=text.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,'');const c={'\t':0,';':0,',':0};for(const ch of first)if(ch in c)c[ch]++;delim=c['\t']?'\t':c[';']>c[',']?';':','}
  const rows=[];let row=[],f='',q=false,i=0;while(i<text.length){const ch=text[i];
   if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i+=2;continue}q=false;i++;continue}f+=ch;i++;continue}
   if(ch==='"'&&f===''){q=true;i++;continue}if(ch===delim){row.push(f);f='';i++;continue}
   if(ch==='\r'||ch==='\n'){row.push(f);rows.push(row);row=[];f='';i+=(ch==='\r'&&text[i+1]==='\n')?2:1;continue}f+=ch;i++}
  if(f!==''||row.length){row.push(f);rows.push(row)}return rows},
 toQs(rows){const clean=rows.map(r=>(r||[]).map(c=>String(c??'').replace(/\s+/g,' ').trim()));let start=0;
  const HW=/^(ال)?(سؤال|أسئلة)|الإجاب|إجابة|اجابة|جواب|خاطئ|صحيح|^questions?$|answer|correct|wrong/i;const isHead=r=>r.every(c=>c.length<40)&&(r.filter(c=>HW.test(c)).length>=2||/^(ال)?سؤال\s*\d*$|^questions?$/i.test(r[0]||''));
  const firstIdx=clean.findIndex(r=>r.some(Boolean));let header=false;if(firstIdx>=0&&isHead(clean[firstIdx])){header=true;start=firstIdx+1}
  const qs=[],bad=[],extra=[];let empty=0;
  for(let i=start;i<clean.length;i++){const r=clean[i];if(!r.some(Boolean)){empty++;continue}const w=r.slice(2).filter(Boolean);
   const x={q:r[0]||'',a:[r[1]||'',w[0]||'',w[1]||''],src:i+1};if(w.length>2)extra.push(i+1);if(!x.q||x.a.some(s=>!s))bad.push(i+1);qs.push(x)}
  return{qs,bad,extra,header,empty}}
};
/*XL-END*/

  var CSS = '\
#qed{position:fixed;inset:0;z-index:50;display:none;background:rgba(20,9,2,.72);touch-action:pan-y;overscroll-behavior:contain;direction:rtl;font-family:Tahoma,"Segoe UI",Arial,sans-serif}\
#qed.on{display:block}\
#qed *{box-sizing:border-box;-webkit-user-select:text;user-select:text}\
#qed .pn{position:absolute;inset:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));max-width:1040px;margin:0 auto;display:flex;flex-direction:column;border-radius:26px;background:#8a4b1d;padding:6px;box-shadow:0 12px 40px rgba(0,0,0,.55)}\
#qed .in{flex:1;min-height:0;display:flex;flex-direction:column;border-radius:21px;background:linear-gradient(#d79a5c,#c5854a 50%,#b06f38);border:3px solid #f3d490;overflow:hidden}\
#qed .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;border-bottom:2px solid rgba(110,60,20,.35)}\
#qed h2{margin:0 0 0 auto;font:800 26px "MasarFont","MasarFontLatin",Tahoma,sans-serif;color:#3b1d08}\
#qed .btn{font:800 17px "MasarFont","MasarFontLatin",Tahoma,sans-serif;border:0;border-radius:14px;padding:9px 16px;color:#3b1d08;background:linear-gradient(#f2cf93,#dcae6b);box-shadow:0 4px 0 #7a4318;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}\
#qed .btn.ok{color:#fff;background:linear-gradient(#4ccb62,#27a047);box-shadow:0 4px 0 #17662b}\
#qed .btn:active{transform:translateY(3px);box-shadow:0 1px 0 #7a4318}\
#qed .help{margin:0;padding:6px 14px 0;font-size:14px;color:#4a250b}\
#qed .msg{margin:8px 14px 0;padding:10px 12px;border-radius:12px;background:#fff3d6;color:#3b1d08;font-size:15px;line-height:1.6}\
#qed .msg .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}\
#qed .list{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 14px 16px}\
#qed .card{position:relative;display:grid;grid-template-columns:34px 2fr 1fr;grid-template-rows:auto auto;gap:6px 8px;align-items:center;padding:10px 10px 10px 44px;margin-bottom:10px;border-radius:16px;background:rgba(255,236,200,.55);border:2px solid rgba(110,60,20,.25)}\
#qed .card.bad{border-color:#c0392b;background:rgba(255,205,195,.7)}\
#qed .card.new{animation:qednew 1.4s ease-out}\
@keyframes qednew{from{background:#fff7a8}}\
#qed .num{grid-row:1/3;font:800 20px "MasarFont","MasarFontLatin",Tahoma,sans-serif;color:#6b3410;text-align:center}\
#qed .wr{grid-column:2/4;display:grid;grid-template-columns:1fr 1fr;gap:8px}\
#qed input[type=text]{width:100%;min-width:0;font-size:16px;padding:9px 10px;border-radius:10px;border:2px solid #b98a55;background:#fffaf0;color:#2a1405;touch-action:manipulation;direction:rtl}\
#qed input.ok{border-color:#27a047;background:#f1fff2}\
#qed input.no{border-color:#c46a3c;background:#fff5ef}\
#qed input:focus{outline:3px solid #f3d490;outline-offset:0}\
#qed .del{position:absolute;left:8px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;border:0;background:#a0451c;color:#fff;font:700 20px/30px Tahoma,sans-serif;padding:0;cursor:pointer;touch-action:manipulation}\
#qed .add{display:block;margin:4px auto 0;width:64px;height:64px;border-radius:50%;border:0;font:800 40px/64px Tahoma,sans-serif;color:#fff;background:linear-gradient(#4ccb62,#27a047);box-shadow:0 5px 0 #17662b;cursor:pointer;touch-action:manipulation}\
#qed .addl{text-align:center;font-size:14px;color:#4a250b;margin:6px 0 0}\
#qedToast{position:fixed;z-index:60;direction:rtl;font-family:Tahoma,"Segoe UI",Arial,sans-serif;left:50%;bottom:22px;transform:translateX(-50%);background:#2a1405;color:#fbe3b0;padding:10px 18px;border-radius:14px;font-size:15px;opacity:0;transition:opacity .25s;pointer-events:none}\
#qedToast.on{opacity:1}\
@media (max-height:480px){#qed h2{font-size:20px}#qed .btn{font-size:15px;padding:7px 12px}#qed .top{padding:6px 10px}#qed .help{font-size:12px;padding-top:2px}#qed .card{padding:6px 6px 6px 40px;margin-bottom:6px}#qed input[type=text]{padding:6px 8px}}';

  var HTML = '\
<div class="pn"><div class="in">\
 <div class="top"><h2>تعديل الأسئلة</h2>\
  <button class="btn" id="qedImp" type="button">استيراد من إكسل</button>\
  <button class="btn" id="qedReset" type="button">الأسئلة الأولى</button>\
  <button class="btn" id="qedCancel" type="button">إلغاء</button>\
  <button class="btn ok" id="qedSave" type="button">حفظ والعودة</button>\
  <input type="file" id="qedFile" accept=".xlsx,.csv,.txt,text/csv" hidden></div>\
 <p class="help">من إكسل: العمود A السؤال، B الإجابة الصحيحة، C و D الإجابتان غير الصحيحتين. ويمكنك أيضًا نسخ الخلايا من إكسل ولصقها في أي خانة هنا.</p>\
 <div class="msg" id="qedImpMsg" hidden></div><div class="msg" id="qedMsg" hidden></div>\
 <div class="list" id="qedList"></div>\
</div></div>';

  var root = null, draft = [], pendingImp = null, saveWarned = false, toastT = 0;
  var PH = ['السؤال', 'الإجابة الصحيحة', 'إجابة غير صحيحة', 'إجابة غير صحيحة'];
  function nQ(n) { return n === 1 ? 'سؤالًا واحدًا' : n === 2 ? 'سؤالين' : n <= 10 ? n + ' أسئلة' : n + ' سؤالًا'; }
  function nQn(n) { return n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? n + ' أسئلة' : n + ' سؤالًا'; }
  function nL(a) { return (a.length === 1 ? 'السطر ' : 'الأسطر ') + a.join('، '); }
  function incomplete(x) { return !String(x.q).trim() || x.a.some(function (v) { return !String(v).trim(); }); }
  function inp(id, f, val, cls, ph, n) { return '<input type="text" id="' + id + '" data-f="' + f + '"' + (cls ? ' class="' + cls + '"' : '') + ' value="' + esc(val) + '" placeholder="' + ph + '" aria-label="' + ph + ' ' + n + '" autocomplete="off" enterkeyhint="next">'; }
  function cardHTML(x, i, fresh) {
    var n = i + 1;
    return '<div class="card' + (x.chk && incomplete(x) ? ' bad' : '') + (fresh ? ' new' : '') + '" data-i="' + i + '"><div class="num">' + n + '</div>' +
      inp('qedq' + i, 'q', x.q, '', PH[0], n) + inp('qeda' + i + '_0', '0', x.a[0], 'ok', PH[1], n) +
      '<div class="wr">' + inp('qeda' + i + '_1', '1', x.a[1], 'no', PH[2], n) + inp('qeda' + i + '_2', '2', x.a[2], 'no', PH[3], n) + '</div>' +
      '<button class="del" type="button" data-del="' + i + '" title="حذف السؤال ' + n + '" aria-label="حذف السؤال ' + n + '">×</button></div>';
  }
  function render(fresh) {
    $('qedList').innerHTML = draft.map(function (x, i) { return cardHTML(x, i, fresh && fresh[i]); }).join('') +
      '<button class="add" id="qedAdd" type="button" aria-label="سؤال جديد">+</button><p class="addl">سؤال جديد</p>';
  }
  function msg(id, html) { var m = $(id); if (!html) { m.hidden = true; m.innerHTML = ''; return; } m.hidden = false; m.innerHTML = html; }
  function toast(t) { var el = $('qedToast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 2600); }

  function build() {
    var st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st);
    root = doc.createElement('div'); root.id = 'qed'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'تعديل الأسئلة'); root.innerHTML = HTML;
    doc.body.appendChild(root);
    var tt = doc.createElement('div'); tt.id = 'qedToast'; tt.setAttribute('role', 'status'); doc.body.appendChild(tt);
    // لا يصل شيء من اللمس أو لوحة المفاتيح داخل المحرر إلى اللعبة
    ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'wheel', 'keydown'].forEach(function (t) { root.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    $('qedList').addEventListener('input', function (e) {
      var c = e.target.closest('.card'); if (!c) return; var i = +c.dataset.i, f = e.target.dataset.f;
      if (f === 'q') draft[i].q = e.target.value; else if (f != null) draft[i].a[+f] = e.target.value;
    });
    $('qedList').addEventListener('click', function (e) {
      if (e.target.id === 'qedAdd') {
        draft.push({ q: '', a: ['', '', ''] }); var fr = {}; fr[draft.length - 1] = true; render(fr);
        var el = $('qedq' + (draft.length - 1)); el.focus(); el.scrollIntoView({ block: 'center' }); return;
      }
      var d = e.target.dataset.del; if (d == null) return;
      draft.splice(+d, 1); render(); toast('حُذف السؤال ' + (+d + 1) + '، و«إلغاء» يتراجع عن كل التغييرات');
    });
    $('qedList').addEventListener('keydown', function (e) {   // Enter ينتقل إلى الخانة التالية
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault();
      var all = Array.prototype.slice.call($('qedList').querySelectorAll('input')), k = all.indexOf(e.target);
      if (k >= 0 && k < all.length - 1) all[k + 1].focus(); else $('qedAdd').click();
    });
    $('qedList').addEventListener('paste', function (e) {
      var t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!t || t.indexOf('\t') < 0) return;
      e.preventDefault(); showImport(XL.toQs(XL.delimited(t, '\t')), 'الخلايا الملصوقة');
    });
    $('qedImp').onclick = function () { $('qedFile').click(); };
    $('qedFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; readFile(f);
    });
    $('qedImpMsg').addEventListener('click', function (e) {
      var k = e.target.dataset.imp; if (!k) return; var res = pendingImp; pendingImp = null; msg('qedImpMsg'); if (k === 'no' || !res) return;
      var rows = res.qs.map(function (x) { return { q: x.q, a: x.a.slice(), chk: true }; }), start = k === 'rep' ? 0 : draft.length;
      draft = k === 'rep' ? rows : draft.concat(rows); var fr = {}; rows.forEach(function (_, j) { fr[start + j] = true; });
      render(fr); msg('qedMsg'); toast('أُضيف إلى القائمة: ' + nQn(rows.length) + '. راجعها ثم اضغط «حفظ والعودة»');
      var el = $('qedq' + start); if (el) el.scrollIntoView({ block: 'center' });
    });
    $('qedReset').onclick = function () { draft = window.MASAR_Q.defaults(); render(); msg('qedMsg'); toast('عادت الأسئلة الأولى، اضغط «حفظ والعودة» لاعتمادها'); };
    $('qedCancel').onclick = close;
    $('qedSave').onclick = save;
  }
  function readFile(f) {
    var p = f.arrayBuffer ? f.arrayBuffer() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(f); });
    return p.then(function (buf) {
      var isZip = new Uint8Array(buf.slice(0, 2))[0] === 0x50;
      return (/\.xlsx$/i.test(f.name) || isZip ? XL.xlsx(buf) : Promise.resolve(XL.delimited(XL.decode(buf)))).then(function (rows) { showImport(XL.toQs(rows), 'الملف «' + f.name + '»'); });
    }).catch(function () {
      msg('qedImpMsg', /\.xls$/i.test(f.name) ? 'هذا ملف إكسل قديم (xls). احفظه من إكسل بصيغة xlsx ثم أعد المحاولة.' : 'تعذّرت قراءة الملف. احفظه من إكسل بصيغة xlsx أو CSV ثم أعد المحاولة.');
    });
  }
  function showImport(res, from) {
    var n = res.qs.length; if (!n) { msg('qedImpMsg', 'لم أجد أسئلة في ' + esc(from) + '.'); return; }
    pendingImp = res; var parts = ['وجدتُ ' + nQ(n) + ' في ' + esc(from) + '.'];
    if (res.header) parts.push('تركتُ سطر العناوين الأول.');
    if (res.bad.length) parts.push(nL(res.bad) + ' ' + (res.bad.length === 1 ? 'ناقص وسيظهر مظللًا لتكمله' : 'ناقصة وستظهر مظللة لتكملها') + '.');
    if (res.extra.length) parts.push('في ' + nL(res.extra) + ' أكثر من إجابتين غير صحيحتين، فأخذت أول اثنتين فقط.');
    if (res.empty) parts.push('تركتُ الأسطر الفارغة.');
    msg('qedImpMsg', parts.join(' ') + '<div class="row"><button class="btn ok" type="button" data-imp="add">إضافة إلى القائمة</button><button class="btn" type="button" data-imp="rep">استبدال القائمة</button><button class="btn" type="button" data-imp="no">إلغاء</button></div>');
    $('qedImpMsg').scrollIntoView({ block: 'nearest' });
  }
  function save() {
    var inc = [];
    draft.forEach(function (x, i) { var any = x.q.trim() || x.a.some(function (v) { return v.trim(); }); if (any && incomplete(x)) inc.push(i); });
    if (inc.length && !saveWarned) {
      saveWarned = true; inc.forEach(function (i) { draft[i].chk = true; }); render();
      msg('qedMsg', 'في القائمة أسئلة ناقصة مظللة بالأحمر (' + inc.map(function (i) { return i + 1; }).join('، ') + '). أكملها، أو اضغط «حفظ والعودة» مرة أخرى لتركها وحفظ الباقي.');
      $('qedMsg').scrollIntoView({ block: 'nearest' }); return;
    }
    var clean = draft.map(function (x) { return { q: x.q.trim(), a: x.a.map(function (s) { return s.trim(); }) }; }).filter(function (x) { return !incomplete(x); });
    if (!clean.length) { toast('أضف سؤالًا واحدًا كاملًا على الأقل'); return; }
    var dropped = draft.filter(function (x) { return x.q.trim() || x.a.some(function (v) { return v.trim(); }); }).length - clean.length;
    var stored = window.MASAR_Q.save(clean);
    hide();
    window.MASAR_Q.lastSave = { count: clean.length, dropped: dropped, stored: stored };
    toast('حُفظت القائمة: ' + nQn(clean.length) + (dropped ? '، وتُركت الناقصة (' + dropped + ')' : '') + '. اختر المستوى لتبدأ بها');
  }
  function hide() { root.classList.remove('on'); if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur(); if (window.MASAR_Q) window.MASAR_Q.closed(); }
  function close() { pendingImp = null; hide(); }
  function open() {
    if (!root) build();
    draft = window.MASAR_Q.list(); saveWarned = false; pendingImp = null; msg('qedImpMsg'); msg('qedMsg'); render();
    root.classList.add('on'); $('qedList').scrollTop = 0;
  }
  window.MasarEditor = { open: open, close: close, save: save, readFile: readFile, XL: XL, draft: function () { return draft; }, isOpen: function () { return !!root && root.classList.contains('on'); } };
})();
