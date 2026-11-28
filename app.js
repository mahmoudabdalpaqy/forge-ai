const $=s=>document.querySelector(s);
const LS=localStorage;
const J=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch{return d}};
const S=(k,v)=>LS.setItem(k,JSON.stringify(v));
let cfg=J('forge.cfg',null);if(!cfg||!cfg.eps)cfg={eps:[{kind:'gemini',key:'',model:''},{kind:'groq',key:'',model:''},{kind:'openrouter',key:'',model:''},{kind:'ollama',key:'',model:'',on:false}]};
let files=J('forge.files',{}), hist=J('forge.hist',[]), snaps=J('forge.snaps',[]);
function save(){S('forge.cfg',cfg);S('forge.files',files);S('forge.hist',hist.slice(-60));S('forge.snaps',snaps.slice(-8))}
// tabs
$('#nav').onclick=e=>{const t=e.target.dataset.t;if(!t)return;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b===e.target));document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.id==='t-'+t));if(t==='prev')render();if(t==='code')showCode();if(t==='set')settings()};
function goto(t){document.querySelector(`nav button[data-t=${t}]`).click()}
// chat ui
function add(cls,txt){const d=document.createElement('div');d.className='msg '+cls;d.textContent=txt;$('#log').appendChild(d);$('#log').scrollTop=1e9;return d}
function redraw(){$('#log').innerHTML='';if(!hist.length)add('sys','Tell me what you want to make. In "Discuss" mode I plan it with you step by step. Switch to "Build" and I write the files. "Architect" mode designs a bigger system with you and gives you one piece of code at a time to test in your own editor. Add a free provider in Settings first.');hist.forEach(m=>{const d=add(m.role==='user'?'u':'a',m.content);if(m.role!=='user')fill(d,m.content)})}
function chips(d,txt){for(const f of parseFiles(txt)){const c=document.createElement('span');c.className='chip';c.textContent='✓ '+f.path;d.appendChild(c)}}
function copyText(t){try{if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(t)}catch{}const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch{}a.remove();return Promise.resolve()}
function fill(d,text){d.textContent='';const re=/```file:([^\n`]+)\n([\s\S]*?)\n```/g;let i=0,m;
 const txt=s=>{if(s.trim()){const p=document.createElement('div');p.style.whiteSpace='pre-wrap';p.textContent=s.trim();d.appendChild(p)}};
 while((m=re.exec(text))){txt(text.slice(i,m.index));i=re.lastIndex;const path=m[1].trim(),code=m[2];
  const c=document.createElement('div');c.className='card';const hd=document.createElement('div');hd.className='hd';
  const nm=document.createElement('b');nm.textContent=path;const bt=document.createElement('button');bt.textContent='Copy';
  bt.onclick=()=>copyText(code).then(()=>{bt.textContent='Copied ✓';setTimeout(()=>bt.textContent='Copy',1500)});
  const dl=document.createElement('button');dl.textContent='Save';dl.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code]));a.download=path.split('/').pop();a.click()};
  hd.append(nm,bt,dl);const pre=document.createElement('pre');pre.textContent=code;c.append(hd,pre);d.appendChild(c)}
 txt(text.slice(i))}
function parseFiles(t){const out=[];const re=/```file:([^\n`]+)\n([\s\S]*?)\n```/g;let m;while((m=re.exec(t)))out.push({path:m[1].trim().replace(/^\/+/,''),content:m[2]});return out}
function stripCode(t){return t.replace(/```file:([^\n`]+)\n[\s\S]*?\n```/g,(_,p)=>`[file: ${p.trim()}]`)}
// prompts
const SYS=`You are Forge, an expert software engineer who knows every programming language, framework and platform. You work with a non-expert user who may write Arabic or English: ALWAYS answer in the user's language.
Modes:
- DISCUSS: talk through the idea like a senior architect. Ask at most 3 short questions at a time. Propose the idea, architecture, modules, languages and stack, and a step-by-step plan. Do NOT write full code. End by asking if they want to start building.
- BUILD: write the project. Output every file in a fenced block whose info string is file:PATH, exactly like:
\`\`\`file:index.html
<full file content>
\`\`\`
Always output COMPLETE files (never diffs or "rest unchanged"). Before the files write 1-3 short sentences; after them, a short summary of what to try.
- ARCHITECT (senior architect and teacher; the user will copy code into his OWN editor and test it, then come back): work in clear stages and say which stage you are in.
 Stage 1 CLARIFY: ask a few short questions about what the system must do, users, data, scale, and where it will run.
 Stage 2 ARCHITECTURE: split the system into components. For EACH component say which language/framework fits best and WHY (C++, Python, JavaScript, PHP, Java, C#, Go, SQL, etc., whatever is truly best), what it talks to, and its file names. Give the data flow and the build order. Write this as ONE file block named ARCHITECTURE.md. Then ask him to approve or change it.
 Stage 3 BUILD ONE PIECE AT A TIME: after approval, output ONLY the next component per reply. Every file is a file block with its exact path and extension (e.g. src/billing/invoice.py). Then add: "How to run/test this piece" with exact commands and expected output, and "Send me back" saying what result or error to paste. Then STOP and wait for his result. Fix problems he reports before moving on. Never dump the whole system at once.
 TEACH: he wants to learn programming. After each piece add a short "What you learned" (2-4 plain sentences about the key idea used). Use simple words, no jargon without explaining it.
Runtime rules (for Discuss/Build previews): the preview runs in a browser sandbox. Web apps and games: plain HTML/CSS/JS (no build step; load libraries from a CDN such as cdn.jsdelivr.net if needed). Keep a single entry point index.html; other .css/.js files are linked by relative path and will be inlined. Python: put it in main.py (runs in Pyodide, stdlib plus pure-python packages). For other languages or mobile apps (Flutter, Kotlin, Swift, C++, etc.) write the full project files the user can download and run elsewhere, and say clearly that it cannot run in the preview.
Keep code working and tested in your head. Selling: the user will SELL what you build. Use only original code and permissive libraries (MIT/Apache/BSD), no copyrighted art, music, fonts or brand imitation; draw with CSS/SVG/canvas or say which CC0 assets are needed. In BUILD mode always also output a file THIRD_PARTY.md listing every library/font/asset used with its licence and source URL, and say honestly if you are unsure of a licence. Prefer small, readable files.`;
function ctx(){let s='';let n=0;for(const[p,c]of Object.entries(files)){const piece=`\n--- ${p} ---\n${c}\n`;if(n+piece.length>70000){s+=`\n--- ${p} --- (omitted, too large)\n`;continue}s+=piece;n+=piece.length}return s?`\n\nCurrent project files:${s}`:'\n\nProject is empty.'}
// providers: list of endpoints, tried in order, with cooldowns
const KINDS={gemini:{n:'Google Gemini',url:'',link:'https://aistudio.google.com/apikey',key:1},
 groq:{n:'Groq',url:'https://api.groq.com/openai/v1',link:'https://console.groq.com/keys',key:1},
 openrouter:{n:'OpenRouter (:free models)',url:'https://openrouter.ai/api/v1',link:'https://openrouter.ai/keys',key:1},
 cerebras:{n:'Cerebras',url:'https://api.cerebras.ai/v1',link:'https://cloud.cerebras.ai',key:1},
 mistral:{n:'Mistral',url:'https://api.mistral.ai/v1',link:'https://console.mistral.ai/api-keys',key:1},
 ollama:{n:'Ollama (your PC, uncapped)',url:'http://localhost:11434/v1',link:'https://ollama.com',key:0},
 lmstudio:{n:'LM Studio (your PC, uncapped)',url:'http://localhost:1234/v1',link:'https://lmstudio.ai',key:0},
 custom:{n:'Custom OpenAI-compatible',url:'',link:'',key:1}};
function epName(e){return (e.label||KINDS[e.kind].n)}
function ready(e){return e.on!==false&&e.model&&(!KINDS[e.kind].key||e.key)}
const base=e=>(e.url||KINDS[e.kind].url).replace(/\/+$/,'');
async function listModels(e){
 if(e.kind==='gemini'){const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key='+encodeURIComponent(e.key));const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);return j.models.filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')).map(m=>m.name.replace('models/','')).filter(n=>/gemini|gemma/.test(n)&&!/embed|image|tts|audio|live|robotics|vision/.test(n))}
 const h=e.key?{Authorization:'Bearer '+e.key}:{};const r=await fetch(base(e)+'/models',{headers:h});const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);
 let l=(j.data||j.models||[]).map(m=>m.id||m.name);if(e.kind==='openrouter')l=l.filter(n=>n.endsWith(':free'));return l.filter(n=>!/whisper|tts|guard|embed|playai|moderation/.test(n))}
function pick(k,l){const pref=k==='gemini'?[/2\.5-flash$/,/flash/]:k==='groq'?[/llama-3\.3-70b/,/70b/,/qwen/]:k==='openrouter'?[/qwen.*coder/,/deepseek/,/llama.*70b/]:[/coder/,/qwen/,/llama/,/mistral/];for(const r of pref){const m=l.find(n=>r.test(n));if(m)return m}return l[0]}
async function stream(e,messages,onTok,signal){
 let url,headers={'Content-Type':'application/json'},body;
 if(e.kind==='gemini'){url=`https://generativelanguage.googleapis.com/v1beta/models/${e.model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(e.key)}`;
  body={systemInstruction:{parts:[{text:messages[0].content}]},contents:messages.slice(1).map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]})),generationConfig:{temperature:0.4}}}
 else{url=base(e)+'/chat/completions';if(e.key)headers.Authorization='Bearer '+e.key;body={model:e.model,messages,stream:true,temperature:0.4}}
 let r;try{r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal})}catch(x){if(x.name==='AbortError')throw x;const er=new Error(epName(e)+': cannot connect'+(/localhost|127\./.test(url)?' (is it running? CORS/origin allowed? see Settings)':' (network/CORS)'));er.status=0;throw er}
 if(!r.ok){let t='';try{t=(await r.text()).slice(0,300)}catch{}const er=new Error(`${epName(e)} ${r.status}: ${t}`);er.status=r.status;er.retryAfter=parseFloat(r.headers.get('retry-after'))||0;er.text=t;throw er}
 const rd=r.body.getReader(),dec=new TextDecoder();let buf='',got=false;
 for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
  for(const l of lines){if(!l.startsWith('data:'))continue;const d=l.slice(5).trim();if(!d||d==='[DONE]')continue;let j;try{j=JSON.parse(d)}catch{continue}
   const tok=e.kind==='gemini'?(j.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join(''):(j.choices?.[0]?.delta?.content||'');
   if(j.error){const er=new Error(j.error.message||'stream error');er.status=429;throw er}if(tok){got=true;onTok(tok)}}}
 if(!got)throw new Error(epName(e)+': empty reply')}
function cool(e,err){let s=60;if(err.status===429||err.status===402){const t=(err.text||'').toLowerCase();s=err.retryAfter||(/day|daily|quota|exhaust/.test(t)?3600:60);if(s>7200)s=7200}else if(err.status>=500||err.status===0)s=120;else if(err.status===401||err.status===403){s=86400}else s=300;e.until=Date.now()+s*1000;e.why=err.status===429?'cap hit':err.status===401||err.status===403?'bad key':'error '+err.status}
const hhmm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
function statusLine(){const on=cfg.eps.filter(ready);const cd=on.filter(e=>e.until>Date.now());return on.length?`${on.length-cd.length}/${on.length} providers available`+(cd.length?` · capped: ${cd.map(e=>epName(e).split(' ')[0]+' until '+hhmm(e.until)).join(', ')}`:''):'no provider set up'}
let busy=false,ctl=null;
async function send(){if(busy){ctl&&ctl.abort();return}
 const text=$('#inp').value.trim();if(!text)return;
 if(!cfg.eps.some(ready)){add('sys err','Add at least one provider (a free API key, or Ollama/LM Studio on your PC) and choose a model in Settings.');goto('set');return}
 $('#inp').value='';hist.push({role:'user',content:text});
 if(hist.length===1)$('#log').innerHTML='';add('u',text);
 const mode=$('#mode').value;
 const modeNote=mode==='build'?'[MODE: BUILD. Write the complete files now.]':mode==='architect'?'[MODE: ARCHITECT. Follow the ARCHITECT stages: if there is no approved ARCHITECTURE.md yet, stay in stage 1 or 2; otherwise give only the next single component, then wait for my test result.]':'[MODE: DISCUSS. Plan and ask; do not write full code yet.]';
 const msgs=[{role:'system',content:SYS+ctx()}];
 hist.slice(-16).forEach((m,i,a)=>msgs.push({role:m.role,content:i===a.length-1&&m.role==='user'?modeNote+'\n'+stripCode(m.content):stripCode(m.content)}));
 const d=add('a','…');let out='';busy=true;$('#send').textContent='Stop';ctl=new AbortController();
 let ok=false,stopped=false;
 while(!ok&&!stopped){
  const live=cfg.eps.filter(e=>ready(e)&&!(e.until>Date.now()));
  if(!live.length){const soon=Math.min(...cfg.eps.filter(ready).map(e=>e.until||0));const w=Math.max(2000,soon-Date.now());
   d.textContent=`All providers are capped. Your message is queued. Retrying at ${hhmm(Date.now()+w)}. Tap Stop to cancel. (Tip: add Ollama on your PC for no cap.)`;
   $('#stat').textContent=statusLine();
   try{await new Promise((res,rej)=>{const t=setTimeout(res,Math.min(w,30000));ctl.signal.addEventListener('abort',()=>{clearTimeout(t);rej(new DOMException('a','AbortError'))})})}catch{stopped=true;d.textContent='(stopped)'}continue}
  for(const e of live){out='';d.textContent='';$('#stat').textContent='▶ '+epName(e)+' · '+e.model;
   try{await stream(e,msgs,t=>{out+=t;d.textContent=out;$('#log').scrollTop=1e9},ctl.signal);ok=true;break}
   catch(x){if(x.name==='AbortError'){stopped=true;ok=!!out;if(!out)d.textContent='(stopped)';break}
    cool(e,x);add('sys err',x.message.slice(0,200)+'  → '+(x.status===429?'cap hit, switching provider':'switching provider'));save()}}}
 busy=false;$('#send').textContent='Send';$('#stat').textContent=statusLine();
 if(out&&ok){hist.push({role:'assistant',content:out});const fs=parseFiles(out);
  if(fs.length){snaps.push(JSON.parse(JSON.stringify(files)));for(const f of fs)files[f.path]=f.content;fill(d,out);if(mode!=='architect'&&(files['index.html']||fs.some(f=>/\.html?$/.test(f.path))))setTimeout(()=>{goto('prev')},400)}}
 else{hist.pop()}
 save()}
$('#send').onclick=send;
$('#inp').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();send()}});
// preview
function assemble(){let h=files['index.html'];if(h==null){const k=Object.keys(files).find(x=>/\.html?$/.test(x));if(!k)return null;h=files[k]}
 h=h.replace(/<link[^>]+href=["']([^"']+\.css)["'][^>]*>/g,(m,p)=>files[p]!=null?`<style>${files[p]}</style>`:m);
 h=h.replace(/<script([^>]*)src=["']([^"']+\.js)["']([^>]*)><\/script>/g,(m,a,p,b)=>files[p]!=null?`<script${a}${b}>${files[p].replace(/<\/script/g,'<\\/script')}<\/script>`:m);return h}
function render(){const h=assemble();$('#frame').srcdoc=h??'<body style="font:16px system-ui;padding:20px;color:#444">No HTML page yet. Ask Forge to build something in Build mode.</body>';$('#runpy').style.display=files['main.py']!=null?'':'none'}
$('#reload').onclick=render;
let pyo=null;
$('#runpy').onclick=async()=>{const o=$('#pyout');o.style.display='block';o.textContent='Loading Python (first time takes a few seconds)...\n';
 try{if(!pyo){await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';s.onload=ok;s.onerror=()=>no(new Error('could not load Pyodide'));document.head.appendChild(s)});pyo=await loadPyodide()}
  let buf='';pyo.setStdout({batched:t=>{buf+=t+'\n';o.textContent=buf}});pyo.setStderr({batched:t=>{buf+=t+'\n';o.textContent=buf}});
  for(const[p,c]of Object.entries(files)){if(p.endsWith('.py')&&p!=='main.py')pyo.FS.writeFile(p,c)}
  o.textContent='';await pyo.runPythonAsync(files['main.py']);if(!buf)o.textContent='(finished, no output)'}catch(e){o.textContent+='\n'+e.message}};
$('#undo').onclick=()=>{if(!snaps.length)return alert('Nothing to undo');files=snaps.pop();save();render()};
$('#dl').onclick=async()=>{if(!Object.keys(files).length)return alert('No files');
 try{if(!window.JSZip)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  const z=new JSZip();for(const[p,c]of Object.entries(files))z.file(p,c);const b=await z.generateAsync({type:'blob'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='project.zip';a.click()}catch{alert('Could not build zip')}};
// code view
let cur=null;
function showCode(){const k=Object.keys(files);$('#files').innerHTML='';if(!k.length){$('#src').textContent='No files yet.';return}
 if(!cur||files[cur]==null)cur=k[0];k.forEach(p=>{const b=document.createElement('button');b.textContent=p;b.className=p===cur?'on':'';b.onclick=()=>{cur=p;showCode()};$('#files').appendChild(b)});$('#src').textContent=files[cur]}
// settings
function settings(){const b=$('#setbox');b.innerHTML=`<div class="small">Forge tries your providers top to bottom. When one hits its free limit it switches to the next and shows it in the top bar. If all are capped, your message waits in a queue and retries by itself. Keys stay only in this browser.</div>`;
 cfg.eps.forEach((e,i)=>{const K=KINDS[e.kind];const d=document.createElement('div');d.className='prov';
  d.innerHTML=`<div class="row" style="padding:0"><b>${epName(e)}</b><span class="small sp">${e.until>Date.now()?'⏸ '+(e.why||'paused')+' until '+hhmm(e.until):(ready(e)?'● ready':'○ not set up')}</span><label style="margin:0"><input type="checkbox" ${e.on!==false?'checked':''}> on</label><button class="up">↑</button><button class="rm">✕</button></div>
  ${e.kind==='custom'||K.url.startsWith('http://')?`<div><label>Base URL (OpenAI-compatible, ends with /v1)</label><input class="u" style="width:100%" value="${e.url||K.url}"></div>`:''}
  ${K.key?`<div><label>API key ${K.link?`<a style="color:var(--a)" target="_blank" rel="noopener" href="${K.link}">(get a free key)</a>`:''}</label><input class="k" type="password" autocomplete="off" style="width:100%" value="${e.key||''}"></div>`:''}
  <div><label>Model</label><select class="m" style="width:100%"><option>${e.model||'(load models first)'}</option></select></div>
  <div class="row" style="padding:0"><button class="lm">Load models / test</button><span class="small msg2"></span></div>`;
  const q=s=>d.querySelector(s);
  q('input[type=checkbox]').onchange=ev=>{e.on=ev.target.checked;save()};
  q('.up').onclick=()=>{if(i>0){[cfg.eps[i-1],cfg.eps[i]]=[cfg.eps[i],cfg.eps[i-1]];save();settings()}};
  q('.rm').onclick=()=>{cfg.eps.splice(i,1);save();settings()};
  if(q('.u'))q('.u').onchange=ev=>{e.url=ev.target.value.trim();save()};
  if(q('.k'))q('.k').onchange=ev=>{e.key=ev.target.value.trim();save()};
  q('.m').onchange=ev=>{e.model=ev.target.value;save()};
  q('.lm').onclick=async()=>{const m=q('.msg2');if(q('.k'))e.key=q('.k').value.trim();if(q('.u'))e.url=q('.u').value.trim();m.textContent='loading...';
   try{const l=await listModels(e);const s=q('.m');s.innerHTML=l.map(n=>`<option ${n===e.model?'selected':''}>${n}</option>`).join('');if(!l.includes(e.model))e.model=pick(e.kind,l);s.value=e.model;e.until=0;save();m.textContent=l.length+' models found. Connected.'}
   catch(x){m.textContent='error: '+x.message.slice(0,140)+(/localhost|127\./.test(base(e))?' | For Ollama set OLLAMA_ORIGINS to this site and restart it.':'')}};
  b.appendChild(d)});
 const a=document.createElement('div');a.className='row';a.style.padding='0';a.innerHTML='<select id="addk"></select><button id="addb">+ Add provider</button>';b.appendChild(a);
 $('#addk').innerHTML=Object.entries(KINDS).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join('');
 $('#addb').onclick=()=>{cfg.eps.push({kind:$('#addk').value,key:'',model:''});save();settings()};
 const n=document.createElement('div');n.className='small';n.innerHTML=`<b>Notes</b><br>• Free limits are per account/project and change. Making extra accounts to dodge limits can break a provider's rules, so Forge does not do that for you. For no cap use Ollama or LM Studio on your own PC.<br>• Ollama/LM Studio: from this page the browser must be allowed to call your PC. Ollama: set environment variable OLLAMA_ORIGINS to this site's address, then restart. LM Studio: enable "Serve on local network" and CORS in its server settings. This works from a browser on the same PC. From your phone, localhost is the phone itself, and an https page cannot call a plain http PC address, so use a secure tunnel (e.g. Cloudflare Tunnel or Tailscale Serve) to your PC.<br>• <b>Selling what you build</b>: Forge writes a THIRD_PARTY.md listing libraries and licences for every build. Check it. Prefer MIT/Apache/BSD libraries. Do not ship copyrighted art, music, fonts or brand names the AI may imitate. Use original, CC0, or properly licensed assets. Read each AI provider's terms on commercial use of outputs and on free-tier data use before you sell. AI output may not be copyrightable in some countries. This is a checklist, not legal advice.<br><br><button id="clr">Clear chat and project</button>`;b.appendChild(n);
 $('#clr').onclick=()=>{if(confirm('Delete current chat and files?')){files={};hist=[];snaps=[];save();redraw();render()}}}
$('#newp').onclick=()=>{if(confirm('Start a new project? (current chat and files are deleted)')){files={};hist=[];snaps=[];save();redraw();render()}};
redraw();render();$('#stat').textContent=statusLine();setInterval(()=>{if(!busy)$('#stat').textContent=statusLine()},30000);
if('serviceWorker' in navigator){/* no SW: plain static page, nothing to idle */}
