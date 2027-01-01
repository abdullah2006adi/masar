/* المسار الضيق — «تعديل الأسئلة»: قائمة يحرّرها المعلّم، وزر (+) لسؤال جديد، واستيراد من إكسل.
   سطر لكل سؤال: رقمه، ثم السؤال، ثم الإجابة الصحيحة، ثم الإجابتان غير الصحيحتين، ثم زر الحذف (على نمط الصورة التي أرسلها المعلّم).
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

  // الترتيب من الصورة التي أرسلها المعلّم (سطر لكل سؤال)، والألوان من اللعبة نفسها:
  // خشب لوحة «اختر المستوى» وخطها الكريمي وأزرارها، والأخضر والأحمر من جيوب اللوح
  var WOODTXT = 'color:#fff7e0;text-shadow:0 0 1px #43200c,1px 1px 0 #43200c,-1px -1px 0 #43200c,1px -1px 0 #43200c,-1px 1px 0 #43200c,1px 2px 0 #43200c';
  var CSS = '\
#qed{position:fixed;inset:0;z-index:50;display:none;background:rgba(28,12,2,.62);touch-action:pan-y;overscroll-behavior:contain;direction:rtl;font-family:"MasarFont","MasarFontLatin","Vazirmatn","Segoe UI",Tahoma,Arial,sans-serif}\
#qed.on{display:block}\
#qed *{box-sizing:border-box;-webkit-user-select:text;user-select:text}\
#qed .pn{position:absolute;inset:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));max-width:1240px;margin:0 auto;display:flex;flex-direction:column;border-radius:30px;border:7px solid #8a4b1d;background:repeating-linear-gradient(176deg,rgba(90,44,12,0) 0 17px,rgba(90,44,12,.07) 17px 19px,rgba(90,44,12,0) 19px 41px,rgba(90,44,12,.05) 41px 42px),linear-gradient(#d79a5c,#c5854a 50%,#b06f38);box-shadow:0 12px 34px rgba(0,0,0,.55);overflow:hidden}\
#qed .pn::before{content:"";position:absolute;inset:9px;border-radius:21px;border:3px solid #f3d490;box-shadow:0 1.5px 0 rgba(110,60,20,.45);pointer-events:none}\
#qed .top{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:20px 24px 6px}\
#qed h2{margin:0 0 0 auto;font-weight:800;font-size:30px;line-height:1.3;' + WOODTXT + '}\
#qed .btn{font:800 17px "MasarFont","MasarFontLatin","Vazirmatn",Tahoma,sans-serif;border:0;border-radius:16px;padding:8px 18px 9px;color:#3a1a06;background:linear-gradient(#f2cf93,#dcae6b);box-shadow:0 5px 0 #7a4318;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;transition:transform .08s,box-shadow .08s,filter .15s}\
#qed .btn:hover{filter:brightness(1.06)}\
#qed .btn:active{transform:translateY(4px);box-shadow:0 1px 0 #7a4318}\
#qed .btn:focus-visible{outline:3px solid #ffd35a;outline-offset:2px}\
#qed .btn.ok{background:linear-gradient(#4ccb62,#27a047);box-shadow:0 5px 0 #17662b;' + WOODTXT + '}\
#qed .btn.ok:active{box-shadow:0 1px 0 #17662b}\
#qed .help{position:relative;margin:0;padding:4px 26px 2px;font-size:14px;font-weight:700;color:#3a1a06}\
#qed .msg{position:relative;margin:8px 24px 0;padding:10px 14px;border-radius:14px;background:#fff7e0;border:2.5px solid #8a4b1d;color:#3a1a06;font-size:15px;line-height:1.7;font-weight:700}\
#qed .msg .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}\
#qed .list{position:relative;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;margin:0 14px 16px;padding:4px 8px 16px;scrollbar-color:#8a4b1d rgba(90,44,12,.15)}\
#qed .qr{display:grid;grid-template-columns:32px minmax(0,1.7fr) repeat(3,minmax(0,1fr)) 40px;gap:10px;align-items:center;padding:7px 10px;margin-bottom:8px;border-radius:16px;background:rgba(90,44,12,.18);border:2px solid rgba(122,67,24,.55);box-shadow:inset 0 2px 4px rgba(60,28,6,.3),0 1.5px 0 rgba(255,242,210,.35)}\
#qed .qr.bad{border-color:#c8201c;background:rgba(200,32,28,.14)}\
#qed .qr.new{animation:qednew 1.4s ease-out}\
@keyframes qednew{from{background:rgba(255,214,90,.6)}}\
#qed .num{width:30px;height:30px;border-radius:50%;background:linear-gradient(#8a4b1d,#5a2c0e);border:2px solid #f3d490;font-weight:800;font-size:14px;display:grid;place-items:center;-webkit-user-select:none;user-select:none;' + WOODTXT + '}\
#qed input[type=text]{width:100%;min-width:0;height:42px;font:800 16px "MasarFont","MasarFontLatin","Vazirmatn",Tahoma,sans-serif;padding:4px 12px;border-radius:12px;border:2.5px solid #8a4b1d;background:linear-gradient(#fffaf0,#f8e9c8);color:#3a1a06;text-overflow:ellipsis;touch-action:manipulation;direction:rtl;box-shadow:inset 0 2px 3px rgba(90,44,12,.18);transition:border-color .15s,box-shadow .15s}\
#qed input[type=text]::placeholder{color:#a07a52;font-weight:700}\
#qed input.ok{border-color:#27a047;background:linear-gradient(#f4fdef,#dff3d2)}\
#qed input.no{border-color:#b3362b;background:linear-gradient(#fff6ef,#f8e2d4)}\
#qed input[type=text]:focus{outline:none;border-color:#e59b1c;box-shadow:0 0 0 3px rgba(255,206,80,.7),0 0 14px rgba(255,190,70,.7);text-overflow:clip}\
#qed .qr.bad input:placeholder-shown{border-color:#c8201c;background:#ffe3dc}\
#qed .del{width:40px;height:40px;border-radius:12px;border:0;background:linear-gradient(#f2cf93,#dcae6b);box-shadow:0 4px 0 #7a4318;color:#5a2c0e;font:800 24px/38px Tahoma,Arial,sans-serif;padding:0;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;transition:transform .08s,box-shadow .08s,color .15s}\
#qed .del:hover{color:#b3362b}\
#qed .del:active{transform:translateY(3px);box-shadow:0 1px 0 #7a4318}\
#qed .del:focus-visible{outline:3px solid #ffd35a;outline-offset:1px}\
#qed .head{position:relative;display:grid;grid-template-columns:32px minmax(0,1.7fr) repeat(3,minmax(0,1fr)) 40px;gap:10px;margin:0 14px;padding:6px 20px 2px;text-align:center;font-size:14px;font-weight:800;color:#3a1a06;-webkit-user-select:none;user-select:none}\
#qed .head .c{color:#17662b}#qed .head .w{color:#8e2418}\
#qed .addw{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px}\
#qed .add{width:54px;height:54px;border-radius:50%;border:0;background:linear-gradient(#4ccb62,#27a047);box-shadow:0 5px 0 #17662b;font:800 34px/50px Tahoma,Arial,sans-serif;padding:0;cursor:pointer;touch-action:manipulation;transition:transform .08s,box-shadow .08s;' + WOODTXT + '}\
#qed .add:active{transform:translateY(4px);box-shadow:0 1px 0 #17662b}\
#qed .add:focus-visible{outline:3px solid #ffd35a;outline-offset:2px}\
#qed .addl{font-size:16px;font-weight:800;color:#3a1a06;-webkit-user-select:none;user-select:none}\
#qed .pbox{position:relative;margin:8px 24px 0;padding:10px 14px 12px;border-radius:16px;background:linear-gradient(#fff7e0,#f6e6c4);border:2.5px solid #8a4b1d;box-shadow:0 3px 0 #7a4318;color:#3a1a06}\
#qed .pbox[hidden]{display:none}\
#qed .pbox b{display:block;font-size:18px;font-weight:800;margin-bottom:2px}\
#qed .pbox p{margin:0 0 8px;font-size:14px;font-weight:700;line-height:1.7}\
#qed .pbox textarea{display:block;width:100%;height:110px;resize:vertical;font:700 16px "MasarFont","MasarFontLatin","Vazirmatn",Tahoma,sans-serif;padding:8px 12px;border-radius:12px;border:2.5px dashed #8a4b1d;background:#fffdf6;color:#3a1a06;direction:rtl;white-space:pre;overflow:auto;touch-action:manipulation}\
#qed .pbox textarea:focus{outline:none;border-color:#e59b1c;box-shadow:0 0 0 3px rgba(255,206,80,.7),0 0 14px rgba(255,190,70,.7)}\
#qed .pbox textarea::placeholder{color:#a07a52;font-size:20px;font-weight:800}\
#qed .pbox .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}\
#qedToast{position:fixed;z-index:60;direction:rtl;font:800 16px "MasarFont","MasarFontLatin","Vazirmatn",Tahoma,sans-serif;left:50%;bottom:22px;transform:translateX(-50%);background:linear-gradient(#8a4b1d,#5a2c0e);border:2.5px solid #f3d490;color:#fff7e0;padding:10px 20px;border-radius:16px;opacity:0;transition:opacity .25s;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.5)}\
#qedToast.on{opacity:1}\
@media (max-width:900px){#qed .qr,#qed .head{grid-template-columns:26px minmax(0,1.5fr) repeat(3,minmax(0,1fr)) 34px;gap:5px}#qed .qr{padding:5px 6px;margin-bottom:6px;border-radius:12px}#qed input[type=text]{height:36px;font-size:16px;padding:3px 7px;border-radius:9px;border-width:2px}#qed .num{width:26px;height:26px;font-size:12px}#qed .del{width:34px;height:34px;font-size:20px;line-height:32px}#qed .pn{border-width:5px;border-radius:22px}#qed .pn::before{inset:6px;border-radius:16px;border-width:2px}#qed .top{padding:14px 16px 4px}#qed .list{margin:0 8px 12px}#qed .head{margin:0 8px;padding:4px 14px 0}}\
@media (max-height:480px){#qed h2{font-size:21px}#qed .btn{font-size:14px;padding:5px 12px 6px;border-radius:12px;box-shadow:0 3px 0 #7a4318}#qed .btn.ok{box-shadow:0 3px 0 #17662b}#qed .top{padding:10px 14px 2px;gap:6px}#qed .help{font-size:12px;padding:2px 18px 0}#qed .head{font-size:12px;padding-top:2px}#qed .list{padding:3px 4px 10px;margin-bottom:8px}#qed .add{width:44px;height:44px;font-size:28px;line-height:40px}}';

  var HTML = '\
<div class="pn">\
 <div class="top"><h2>تعديل الأسئلة</h2>\
  <button class="btn" id="qedPaste" type="button">لصق من إكسل</button>\
  <button class="btn" id="qedImp" type="button">استيراد من إكسل</button>\
  <button class="btn" id="qedReset" type="button">الأسئلة الأولى</button>\
  <button class="btn" id="qedCancel" type="button">إلغاء</button>\
  <button class="btn ok" id="qedSave" type="button">حفظ والعودة</button>\
  <input type="file" id="qedFile" accept=".xlsx,.csv,.txt,text/csv" hidden></div>\
 <p class="help">سؤال في كل سطر. من إكسل: العمود A السؤال، B الإجابة الصحيحة، C و D الإجابتان غير الصحيحتين. انسخ الخلايا من إكسل، ثم اضغط «لصق من إكسل» أو Ctrl+V في أي مكان هنا.</p>\
 <div class="pbox" id="qedPbox" hidden><b>لصق من إكسل</b>\
  <p>حدّد في إكسل الأعمدة الأربعة: السؤال، ثم الإجابة الصحيحة، ثم الإجابتين غير الصحيحتين، وانسخها (Ctrl+C)، ثم الصقها في المربع (Ctrl+V). على الجوال: اضغط مطولًا داخل المربع واختر «لصق».</p>\
  <textarea id="qedPtxt" placeholder="الصق هنا" aria-label="الصق الخلايا المنسوخة من إكسل هنا" spellcheck="false"></textarea>\
  <div class="row"><button class="btn ok" id="qedPgo" type="button">قراءة الأسئلة</button><button class="btn" id="qedPno" type="button">إغلاق</button></div></div>\
 <div class="msg" id="qedImpMsg" hidden></div><div class="msg" id="qedMsg" hidden></div>\
 <div class="head" aria-hidden="true"><span></span><span>السؤال</span><span class="c">الإجابة الصحيحة</span><span class="w">إجابة غير صحيحة</span><span class="w">إجابة غير صحيحة</span><span></span></div>\
 <div class="list" id="qedList"></div>\
</div>';

  var root = null, draft = [], pendingImp = null, saveWarned = false, toastT = 0;
  var PH = ['السؤال', 'الإجابة الصحيحة', 'إجابة غير صحيحة', 'إجابة غير صحيحة'];
  function nQ(n) { return n === 1 ? 'سؤالًا واحدًا' : n === 2 ? 'سؤالين' : n <= 10 ? n + ' أسئلة' : n + ' سؤالًا'; }
  function nQn(n) { return n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? n + ' أسئلة' : n + ' سؤالًا'; }
  function nL(a) { return (a.length === 1 ? 'السطر ' : 'الأسطر ') + a.join('، '); }
  function incomplete(x) { return !String(x.q).trim() || x.a.some(function (v) { return !String(v).trim(); }); }
  function inp(id, f, val, cls, ph, n) { return '<input type="text" id="' + id + '" data-f="' + f + '"' + (cls ? ' class="' + cls + '"' : '') + ' value="' + esc(val) + '" placeholder="' + ph + '" aria-label="' + ph + ' ' + n + '" autocomplete="off" enterkeyhint="next">'; }
  function cardHTML(x, i, fresh) {
    var n = i + 1;
    return '<div class="qr' + (x.chk && incomplete(x) ? ' bad' : '') + (fresh ? ' new' : '') + '" data-i="' + i + '"><div class="num">' + n + '</div>' +
      inp('qedq' + i, 'q', x.q, '', PH[0], n) + inp('qeda' + i + '_0', '0', x.a[0], 'ok', PH[1], n) +
      inp('qeda' + i + '_1', '1', x.a[1], 'no', PH[2], n) + inp('qeda' + i + '_2', '2', x.a[2], 'no', PH[3], n) +
      '<button class="del" type="button" data-del="' + i + '" title="حذف السؤال ' + n + '" aria-label="حذف السؤال ' + n + '">×</button></div>';
  }
  function render(fresh) {
    $('qedList').innerHTML = draft.map(function (x, i) { return cardHTML(x, i, fresh && fresh[i]); }).join('') +
      '<div class="addw"><button class="add" id="qedAdd" type="button" aria-label="سؤال جديد" title="سؤال جديد">+</button><span class="addl">سؤال جديد</span></div>';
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
      var c = e.target.closest('.qr'); if (!c) return; var i = +c.dataset.i, f = e.target.dataset.f;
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
    // Ctrl+V في أي مكان من المحرر يُدخل الخلايا المنسوخة من إكسل، حتى إن لم تكن في خانة.
    // لصق كلمات عادية داخل خانة يبقى لصقًا عاديًا
    doc.addEventListener('paste', function (e) {
      if (!root || !root.classList.contains('on')) return;
      var tg = e.target; if (tg && tg.id === 'qedPtxt') return;
      var t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!t) return;
      var inField = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA');
      if (inField && !looksLikeRows(t)) return;
      e.preventDefault(); importText(t);
    }, true);
    $('qedPtxt').addEventListener('paste', function (e) {
      var t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!t) return;
      e.preventDefault(); $('qedPtxt').value = t; if (importText(t)) closePaste();
    });
    $('qedPgo').onclick = function () { if (importText($('qedPtxt').value)) closePaste(); };
    $('qedPno').onclick = closePaste;
    $('qedPaste').onclick = function () {
      msg('qedImpMsg'); var box = $('qedPbox'), ta = $('qedPtxt'); ta.value = ''; box.hidden = false; ta.focus();
      box.scrollIntoView({ block: 'nearest' });
      // إن سمح المتصفح بقراءة الحافظة تُقرأ مباشرة، وإلا يبقى المربع جاهزًا لـ Ctrl+V
      try {
        if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) {
          if (box.hidden || !t || !t.trim() || ta.value) return; if (looksLikeRows(t) && importText(t)) closePaste();
        }, function () {});
      } catch (err) {}
    };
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
  function closePaste() { $('qedPbox').hidden = true; $('qedPtxt').value = ''; }
  // نص فيه خلايا إكسل: عمودان أو أكثر (مفصولة بـ Tab)، أو أكثر من سطر
  function looksLikeRows(t) {
    if (t.indexOf('\t') >= 0) return true;
    return t.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).filter(function (l) { return l.trim(); }).length > 1;
  }
  var COLW = ['', 'عمود واحد', 'عمودان', 'ثلاثة أعمدة'];
  // يقرأ ما نُسخ من إكسل: أعمدة مفصولة بـ Tab، وأسطر تنتهي بـ CRLF أو LF، وخلايا بين علامتي تنصيص فيها أسطر
  function importText(t) {
    var from = 'الخلايا الملصوقة';
    var s = String(t || '').replace(/^\uFEFF/, '').replace(/[\r\n]+$/, '');
    if (!s.trim()) { msg('qedImpMsg', 'لم يصل شيء من اللصق. انسخ الخلايا من إكسل (Ctrl+C) ثم الصقها (Ctrl+V).'); return false; }
    var rows = XL.delimited(s, '\t');
    var data = rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
    function width(r) { for (var k = r.length - 1; k >= 0; k--) if (String(r[k]).trim()) return k + 1; return 0; }
    var cols = Math.max.apply(null, data.map(width).concat(0));
    // عمود ترقيم في أول التحديد (1، 2، 3…) يُترك
    var body = data.slice(1);
    if (cols >= 5 && body.length && body.every(function (r) { return /^\s*\d{1,4}\s*[.)\-]?\s*$/.test(r[0] || '') || !String(r[0]).trim(); })) {
      rows = rows.map(function (r) { return r.slice(1); }); cols--;
    }
    if (cols < 2) {
      msg('qedImpMsg', 'وصل عمود واحد فقط من إكسل، فلا أعرف أين السؤال وأين الإجابات. حدّد في إكسل الأعمدة الأربعة معًا من A إلى D ثم انسخها والصقها.');
      return false;
    }
    var res = XL.toQs(rows); res.cols = cols;
    if (!res.qs.length) { msg('qedImpMsg', res.header ? 'وصل سطر العناوين وحده دون أسئلة تحته. حدّد في إكسل الأسطر التي تحته أيضًا ثم انسخها والصقها.' : 'لم أجد أسئلة في ' + from + '.'); return false; }
    showImport(res, from); return true;
  }
  function showImport(res, from) {
    var n = res.qs.length; if (!n) { msg('qedImpMsg', 'لم أجد أسئلة في ' + esc(from) + '.'); return; }
    pendingImp = res; var parts = ['وجدتُ ' + nQ(n) + ' في ' + esc(from) + '.'];
    if (res.header) parts.push('تركتُ سطر العناوين الأول.');
    if (res.cols && res.cols < 4) parts.push('وصل منها ' + COLW[res.cols] + ' فقط، فينقص ' + (res.cols === 2 ? 'عمودا الإجابتين غير الصحيحتين (C وD)' : 'عمود الإجابة غير الصحيحة الثانية (D)') + '، وستظهر الأسئلة مظللة لتكملها أو لتعيد النسخ مع الأعمدة الأربعة.');
    else if (res.bad.length) parts.push(nL(res.bad) + ' ' + (res.bad.length === 1 ? 'ناقص وسيظهر مظللًا لتكمله' : 'ناقصة وستظهر مظللة لتكملها') + '.');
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
