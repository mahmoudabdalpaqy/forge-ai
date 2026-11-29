// app4: how-it-works panel, project memory, provider self-test, project export/import
let mem=LS.getItem('forge.mem')||'';
const _ctx=ctx;ctx=function(){return(mem.trim()?`\n\nProject memory (the user's standing decisions and rules for this project; always follow them):\n${mem.slice(0,4000)}`:'')+_ctx()};
async function testProv(e,out){const t0=Date.now();const ac=new AbortController();const to=setTimeout(()=>ac.abort(),20000);let got='';
 try{let m=e.model;if(e.kind==='openrouter'||e.kind==='gemini'||e.kind==='groq'){const ms=await models(e);m=ms[0]}
  await stream(Object.assign({},e,{model:m}),[{role:'system',content:'Reply with the single word OK.'},{role:'user',content:'ping'}],t=>{got+=t},ac.signal);
  out.textContent=`✓ ${epName(e)} · ${m}: works (${((Date.now()-t0)/1000).toFixed(1)}s)`}
 catch(x){out.textContent=`✗ ${epName(e)}: ${x.name==='AbortError'?'timed out after 20s':String(x.message).slice(0,160)}`}finally{clearTimeout(to)}}
const HOW=`<h3>كيف يعمل Forge؟ / How Forge works</h3>
<p dir="rtl">Forge صفحة تعمل داخل متصفحك فقط، بدون سيرفر وبدون تكلفة. تكتب ما تريد، فيرسل طلبك إلى نموذج ذكاء اصطناعي مجاني (Gemini أو Groq أو OpenRouter) باستخدام مفتاحك أنت. المفاتيح تبقى في هذا المتصفح فقط.</p>
<p dir="rtl"><b>الخطوات:</b> (1) ضع مفتاحاً مجانياً واحداً على الأقل في الإعدادات. (2) اختر الوضع: نقاش، أو Architect خطوة بخطوة، أو Build. (3) يكتب الملفات ويعرضها في المعاينة. (4) مراجع متخصص يفحص الكود، ثم يُشغَّل الكود في المتصفح لاكتشاف الأخطاء. (5) إن فشل يستدعي نموذجاً آخر كمصحّح (3 محاولات كحد أقصى) وتراه في الشات.</p>
<p dir="rtl"><b>إن توقف نموذج أو بلغ حده المجاني:</b> ينتقل تلقائياً للتالي ويكمل من حيث توقف بدون إعادة البناء. وإن كلها وصلت الحد، تنتظر رسالتك في طابور وتعاود تلقائياً.</p>
<p dir="rtl"><b>الذاكرة:</b> اكتب قراراتك وقواعد مشروعك في الإعدادات (ذاكرة المشروع) وسيلتزم بها في كل رد. <b>الحدود الصادقة:</b> يقلل الأخطاء ولا يضمنها، وللحدود المجانية سقف. للاستخدام بلا سقف شغّل Ollama أو LM Studio على جهازك.</p>
<p>English: runs fully in your browser, no server. Your own free keys, kept only in this browser. Chain of free models with automatic hand-over mid-build, review plus live checks, second-opinion debugging (max 3 rounds). Reduces errors, cannot promise zero.</p>`;
(function(){const o=document.createElement('div');o.id='how';o.style.cssText='display:none;position:fixed;inset:0;background:#000c;z-index:9;overflow:auto;padding:16px';
 o.innerHTML='<div style="max-width:640px;margin:auto;background:var(--p);padding:16px;border-radius:12px">'+HOW+'<button class="pri" id="howx">OK</button></div>';document.body.appendChild(o);
 $('#howx').onclick=()=>{o.style.display='none';LS.setItem('forge.seen','1')};
 const b=document.createElement('button');b.textContent='؟';b.title='How it works';b.onclick=()=>o.style.display='block';$('#newp').before(b);
 if(!LS.getItem('forge.seen'))o.style.display='block'})();
const _s4=settings;
settings=function(){_s4();const b=$('#setbox'),d=document.createElement('div');d.className='prov';
 d.innerHTML='<b>Project memory</b> <span class="small">(rules/decisions Forge must always follow; saved in this browser)</span><textarea id="memt" dir="auto" rows="4" style="width:100%" placeholder="مثال: استخدم Python فقط. لا تستخدم مكتبات مدفوعة. الواجهة بالعربية."></textarea>'+
 '<div class="row" style="padding:4px 0"><button id="tall">Test my providers</button><button id="expp">Export project</button><button id="impp">Import project</button></div><div id="tres" class="small" style="white-space:pre-wrap"></div>';
 b.prepend(d);$('#memt').value=mem;$('#memt').onchange=e=>{mem=e.target.value;LS.setItem('forge.mem',mem)};
 $('#tall').onclick=async()=>{const r=$('#tres');const L=cfg.eps.filter(ready);if(!L.length){r.textContent='No provider set up yet.';return}r.textContent='';
  for(const e of L){const s=document.createElement('div');s.textContent='… '+epName(e);r.appendChild(s);await testProv(e,s)}};
 $('#expp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({files,hist,mem},null,1)],{type:'application/json'}));a.download='forge-project.json';a.click()};
 $('#impp').onclick=()=>{const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=async()=>{try{const j=JSON.parse(await i.files[0].text());if(!j.files||typeof j.files!=='object')throw 0;if(!confirm('Replace the current project with this file?'))return;files=j.files;hist=Array.isArray(j.hist)?j.hist:[];mem=j.mem||'';LS.setItem('forge.mem',mem);snaps=[];save();redraw();render();settings()}catch{alert('Not a valid Forge project file')}};i.click()}};
