// app13: (1) "goldfish" fresh-eyes review for Spec mode (pattern from Google's Elephant-Goldfish workflow, Apache-2.0; own prompt and code):
//        /review in Spec mode sends ONLY the project documents to a reviewer that has not seen the chat, preferring a different model than the author.
//        (2) click-test (idea of numbered interactive elements from Browser Use, MIT; own code): after the normal page check passes,
//        Forge numbers every button/link/control in the built page, clicks each one in the sandbox and reports errors with the element that caused them.
const GOLDFISH_SYS=`You are a GOLDFISH reviewer. You have NOT seen the conversation that produced these documents and you must not guess what was meant. Read only the documents below. Find: 1) unstated assumptions, 2) ambiguous or vague requirements, 3) contradictions between documents, 4) requirements that cannot be tested, 5) missing failure cases and edge cases, 6) anything in plan.md or tasks.md that is not required by spec.md. For each finding give one concrete question for the author. Do NOT rewrite the documents and do not praise. Write the result as REVIEW.md in a block whose info string is file:REVIEW.md, then one line summarising how many blocking issues there are. Answer in the language of the documents.`;
const _ss13=specStage;
specStage=function(t){if(/^\s*\/review\b/i.test(t||''))return'review';return _ss13(t)};
let avoidKey='';
const _cl13=chainList;
chainList=async function(){const L=await _cl13();if(!avoidKey||L.length<2)return L;
 const k=x=>cfg.eps.indexOf(x.e)+'|'+x.m;return L.filter(x=>k(x)!==avoidKey).concat(L.filter(x=>k(x)===avoidKey))};
const _ask13=ask;
ask=async function(msgs,d,opt){
 const main=msgs&&msgs[0]&&typeof msgs[0].content==='string'&&msgs[0].content.startsWith(SYS.slice(0,60));
 const last=main?msgs[msgs.length-1].content.replace(/^\[MODE[^\]]*\]\s*/,''):'';
 if(!main||(opt&&opt.list)||$('#mode').value!=='spec'||!/^\s*\/review\b/i.test(last))return _ask13(msgs,d,opt);
 const docs=['RULES.md','spec.md','plan.md','tasks.md'].filter(f=>files[f]).map(f=>`--- ${f} ---\n${files[f]}`).join('\n\n');
 if(!files['spec.md']){d.textContent='No spec.md yet. Write the spec first in Spec mode, then use /review.';return{out:'No spec.md yet. Write the spec first, then use /review.',ok:true,stopped:false}}
 add('sys','🐟 Goldfish review: a reviewer who has not seen this chat reads only the documents'+(typeof lastWho!=='undefined'&&lastWho?' (avoiding '+lastWho.label+' if another model is available)':'')+'.');
 const m=[{role:'system',content:GOLDFISH_SYS},{role:'user',content:docs.slice(0,60000)}];
 avoidKey=(typeof lastWho!=='undefined'&&lastWho&&lastWho.key)||'';
 try{return await _ask13(m,d,opt)}finally{avoidKey=''}};
// ---- click test
function clickScript(){return `(function(){const p=m=>parent.postMessage({fid:'__ID__',m:m},'*');
 const sel='button,input[type=button],input[type=submit],[role=button],[onclick],summary,a[href^="#"],select,input[type=checkbox],input[type=radio]';
 window.prompt=()=>'test';window.confirm=()=>true;window.alert=()=>{};
 function run(){const els=[...document.querySelectorAll(sel)].filter(e=>!e.disabled&&e.offsetParent!==null).slice(0,40);let i=0;
  p('CLICKTEST '+els.length+' elements');
  (function step(){if(i>=els.length){p('CLICKDONE');return}const e=els[i++];const lab=(e.innerText||e.value||e.id||e.getAttribute('aria-label')||e.tagName).toString().trim().slice(0,30);p('CLICK #'+i+' '+lab);
   try{e.click()}catch(x){p('ERROR '+x.message)}setTimeout(step,70)})()}
 setTimeout(run,500)})();`}
function clickErrors(msgs){let cur='';const errs=[];let n=0;for(const m of msgs){const c=String(m);
  if(/^CLICKTEST (\d+)/.test(c)){n=+c.match(/^CLICKTEST (\d+)/)[1]}
  else if(/^CLICK #/.test(c))cur=c.replace(/^CLICK /,'');
  else if(/^ERROR/.test(c)&&cur)errs.push(c.replace(/^ERROR/,'ERROR after clicking '+cur+':'))}
 return{n,errs:[...new Set(errs)]}}
async function clickTest(){const page=assemble();if(!page)return null;
 const out=await sandboxRun(h=>{const id=(h.match(/fid:'([^']+)'/)||[])[1]||'';const tail='<script>'+clickScript().replace('__ID__',id)+'<\/script>';
  return(/<head[^>]*>/i.test(page)?page.replace(/<head[^>]*>/i,m=>m+h):h+page)+tail},500+40*110+800);return clickErrors(out)}
const _rc13=runCheck;
runCheck=async function(){const base=await _rc13();if(base===null||base.length)return base;
 if(!(files['index.html']||Object.keys(files).some(k=>/\.html?$/.test(k))))return base;
 try{const r=await clickTest();if(!r)return base;lastClick=r;return r.errs}catch{return base}};
let lastClick=null;
