// app9: test gate before write + checkpoints with revert.
// Gate: a proposed change is applied to a temporary copy of the project and checked (JSON/JS syntax, then the project's own run-check: page error check or Python run).
// If it fails, one repair round runs. If it still fails the change is NOT written; it is held and the user can apply it anyway.
let cpN=0;const CPK='forge.cps';let CPS=(()=>{try{return JSON.parse(LS.getItem(CPK)||'[]')}catch{return[]}})();
function cpSave(){try{LS.setItem(CPK,JSON.stringify(CPS.slice(-12)))}catch{CPS=CPS.slice(-4);try{LS.setItem(CPK,JSON.stringify(CPS))}catch{}}if(typeof idbPut==='function')idbPut('cps',CPS.slice(-12))}
function cpMake(label){CPS.push({id:'c'+Date.now().toString(36)+(++cpN).toString(36),at:Date.now(),label:String(label).slice(0,70),files:JSON.parse(JSON.stringify(files))});CPS=CPS.slice(-12);cpSave();cpDraw()}
function cpRevert(id){const c=CPS.find(x=>x.id===id);if(!c)return false;cpMake('before revert');files=JSON.parse(JSON.stringify(c.files));save();render();showCode&&showCode();return true}
function cpDraw(){const b=$('#cpbox');if(!b)return;const l=b.querySelector('.cpl');l.innerHTML='';
 if(!CPS.length){l.textContent='No checkpoints yet. One is taken automatically before every Build change.';return}
 CPS.slice().reverse().forEach(c=>{const r=document.createElement('div');r.className='row';r.style.padding='2px 0';const t=document.createElement('span');t.className='small';t.style.flex='1';t.textContent=new Date(c.at).toLocaleTimeString()+' · '+c.label+' · '+Object.keys(c.files).length+' files';
  const bt=document.createElement('button');bt.textContent='Revert';bt.onclick=()=>{if(confirm('Restore the project to this checkpoint? Current state is saved as a checkpoint first.')){cpRevert(c.id);cpDraw()}};r.appendChild(t);r.appendChild(bt);l.appendChild(r)})}
const _s9=settings;
settings=function(){_s9();const b=$('#setbox');const d=document.createElement('div');d.className='prov';d.id='cpbox';
 d.innerHTML='<b>Checkpoints</b> <span class="small">(project snapshots; revert any time)</span><div class="cpl"></div>';b.prepend(d);cpDraw()};
function staticErrs(fs){const e=[];for(const[p,c]of Object.entries(fs)){
  if(/\.json$/i.test(p)){try{JSON.parse(c)}catch(x){e.push(p+': invalid JSON ('+String(x.message).slice(0,80)+')')}}
  else if(/\.js$/i.test(p)&&!/^\s*(import|export)\s/m.test(c)){try{new Function(c)}catch(x){e.push(p+': JavaScript syntax error ('+String(x.message).slice(0,80)+')')}}}
 return e}
async function gateCheck(fs){const tmp=Object.assign({},files);for(const f of fs)tmp[f.path]=f.content;
 const errs=staticErrs(Object.fromEntries(fs.map(f=>[f.path,tmp[f.path]])));
 if(errs.length)return errs;
 const real=files;files=tmp;let r=null;try{r=await runCheck()}catch(x){r=null}finally{files=real}
 return r||[]}
let heldPatch=null;
const _ask9=ask;
ask=async function(msgs,d,opt){
 const main=msgs&&msgs[0]&&typeof msgs[0].content==='string'&&msgs[0].content.startsWith(SYS.slice(0,60));
 const r=await _ask9(msgs,d,opt);
 if(!main||(opt&&opt.list)||!r||!r.ok||r.stopped||$('#mode').value!=='build'||LS.getItem('forge.gate')==='off')return r;
 let fs=parseFiles(r.out);if(!fs.length)return r;
 let errs=await gateCheck(fs);
 if(!errs.length){cpMake('before: '+((msgs[msgs.length-1].content||'').replace(/^\[MODE[^\]]*\]\s*/,'')));add('sys','🧪 Gate passed: the change ran clean on a temporary copy before being written.');return r}
 add('sys err','🧪 Gate: the change fails on a temporary copy:\n'+errs.slice(0,4).join('\n').slice(0,400)+'\nAsking the model to fix it before anything is written.');
 const fm=msgs.concat([{role:'assistant',content:r.out},{role:'user',content:'Your change fails these checks:\n'+errs.slice(0,4).join('\n')+'\nFix the cause. Reply with the COMPLETE corrected files in file:PATH blocks, plus one line on what was wrong.'}]);
 const r2=await _ask9(fm,d,opt);
 if(r2&&r2.ok&&!r2.stopped){const f2=parseFiles(r2.out);if(f2.length){const m=new Map(fs.map(f=>[f.path,f]));f2.forEach(f=>m.set(f.path,f));fs=[...m.values()];errs=await gateCheck(fs);
   if(!errs.length){r2.out=fs.map(f=>'```file:'+f.path+'\n'+f.content+'\n```').join('\n\n')+'\n\n'+r2.out.replace(/```file:[^\n`]+\n[\s\S]*?\n```/g,'').trim();cpMake('before: '+(msgs[msgs.length-1].content||'').slice(0,60));add('sys','🧪 Gate passed after one automatic fix.');return r2}}}
 heldPatch=fs;const note=fs.map(f=>f.path).join(', ');
 const hold=add('sys err','⛔ Not written: the change still fails ('+errs.slice(0,2).join(' | ').slice(0,200)+'). Your project is unchanged. Held files: '+note);
 const b=document.createElement('button');b.textContent='Apply anyway';b.onclick=()=>{if(!heldPatch)return;cpMake('before held patch');snaps.push(JSON.parse(JSON.stringify(files)));heldPatch.forEach(f=>files[f.path]=f.content);heldPatch=null;save();render();redraw&&0;b.disabled=true;b.textContent='Applied'};
 hold.appendChild(document.createElement('br'));hold.appendChild(b);
 r.out=r.out.replace(/```file:([^\n`]+)\n[\s\S]*?\n```/g,(_,p)=>'[held, not written: '+p.trim()+']');
 return r};
