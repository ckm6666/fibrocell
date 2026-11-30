(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api={mount};
function mount(){
 const D=root.FibroCultureData?.growth,E=root.FibroCultureEngine,Contracts=root.FibroContracts,Adapters=root.FibroContractAdapters;if(!D||!E)return;
 const byId=id=>document.getElementById(id),time=byId('culture-time'),play=byId('culture-play'),result=byId('culture-result');let timer=null,record=null,events=[],runState=null;
 const request=()=>({temperature_c:Number(byId('culture-temp').value),co2_percent:Number(byId('culture-co2').value),o2_percent:Number(byId('culture-o2').value),fbs_percent:Number(byId('culture-fbs').value),medium:byId('culture-medium').value,ph:byId('culture-ph').value===''?null:Number(byId('culture-ph').value),elapsed_days:Number(time.value)});
 function stop(){if(timer!==null)clearInterval(timer);timer=null;play.textContent='播放参考培养进程';play.setAttribute('aria-pressed','false');if(runState&&runState.status==='running'&&Contracts)Contracts.setRunStatus(runState,'paused');}
 function setValue(id,value){const el=byId(id);if(el)el.value=value===null||value===undefined?'':String(value);}
 function applyRequest(q){setValue('culture-medium',q.medium);setValue('culture-temp',q.temperature_c);setValue('culture-fbs',q.fbs_percent);setValue('culture-co2',q.co2_percent);setValue('culture-o2',q.o2_percent);setValue('culture-ph',q.ph);setValue('culture-time',q.elapsed_days);}
 function syncRunState(q,current,log){
  if(!Contracts||!Adapters)return null;
  let adapted;try{adapted=Adapters.culture(q,D,E);}catch(error){return null;}
  if(!runState||runState.spec.sourceVersion!==adapted.spec.sourceVersion)runState=Contracts.makeRunState(adapted.spec);
  Contracts.setCurrentTime(runState,q.elapsed_days);
  Contracts.setResult(runState,adapted.result);
  runState.status=timer!==null?'running':(adapted.result.status==='unsupported'?'unsupported':'done');
  if(log)Contracts.recordEvent(runState,{recorded_at:new Date().toISOString(),conditions:q,result:adapted.result});
  return runState;
 }
 function setSessionStatus(text){const el=byId('culture-session-status');if(el)el.textContent=text;}
 function exportSession(){
  update();
  const q=request(),legacy={type:'culture_history_replay_log',source:D.source,current_request:q,current_result:record,events,live_cell_count:null,apoptosis_fraction:null};
  if(!Contracts||!runState)return legacy;
  const session=Contracts.serializeSession(runState,{legacy});
  return Object.assign({},legacy,{schemaVersion:session.schemaVersion,module:session.module,savedAt:session.savedAt,runState:session.runState,extra:session.extra});
 }
 function restoreSession(input){
  const data=typeof input==='string'?JSON.parse(input):input;
  if(!data||typeof data!=='object')throw new Error('会话内容为空');
  stop();
  if(Contracts&&data.schemaVersion&&data.runState){
   const parsed=Contracts.parseSession(data);
   if(parsed.runState.spec.module!=='culture_history')throw new Error('不是培养历史会话');
   applyRequest(Object.assign({},parsed.runState.spec.context,{elapsed_days:parsed.runState.currentTime===null?parsed.runState.spec.time.elapsedDays:parsed.runState.currentTime}));
   runState=parsed.runState;
   events=Array.isArray(data.events)?data.events:(parsed.extra&&parsed.extra.legacy&&Array.isArray(parsed.extra.legacy.events)?parsed.extra.legacy.events:[]);
   update(false);
   if(runState&&record.status!=='unsupported'){const restoredStatus=parsed.runState.status;if(restoredStatus==='running')Contracts.setRunStatus(runState,'paused');else if(restoredStatus!=='idle')Contracts.setRunStatus(runState,restoredStatus);}
   setSessionStatus('已恢复：'+parsed.runState.spec.context.medium+' · '+Number(parsed.runState.currentTime).toFixed(1)+' 天');
   return true;
  }
  if(data.current_request){
   applyRequest(data.current_request);
   events=Array.isArray(data.events)?data.events:[];
   update(false);
   setSessionStatus('已恢复旧版回放记录');
   return true;
  }
  throw new Error('缺少 runState 或 current_request');
 }
 function chart(current){
   const W=720,H=310,p={l:62,r:24,t:30,b:47},x=d=>p.l+(d-1)/139*(W-p.l-p.r),y=v=>H-p.b-v/80*(H-p.t-p.b);let marks='';
   for(const v of [0,20,40,60,80])marks+=`<line x1="${p.l}" x2="${W-p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#29405a"/><text x="${p.l-12}" y="${y(v)+5}" fill="#a9bfd1" text-anchor="end" font-size="13">${v}</text>`;
   for(const d of [1,35,70,105,140])marks+=`<text x="${x(d)}" y="${H-21}" fill="#a9bfd1" text-anchor="middle" font-size="13">${d}</text>`;
   marks+=`<path d="${D.points.map((a,i)=>(i?'L':'M')+x(a.source_day).toFixed(2)+' '+y(a.pdl).toFixed(2)).join(' ')}" fill="none" stroke="#7ca6b5" stroke-width="1.4"/>`;
   marks+=D.points.map(a=>`<circle cx="${x(a.source_day)}" cy="${y(a.pdl)}" r="2.6" fill="#b7dce6"/>`).join('');
   if(current?.pdl!==null&&current?.pdl!==undefined)marks+=`<line x1="${x(current.source_day)}" x2="${x(current.source_day)}" y1="${p.t}" y2="${H-p.b}" stroke="#e0b676" stroke-dasharray="4 5"/><circle cx="${x(current.source_day)}" cy="${y(current.pdl)}" r="6" fill="#f1c685" stroke="#0c1828" stroke-width="2"/>`;
   return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="MRC-5持续传代培养的32个PDL观测点；当前标记为观测或插值，不是存活预测。"><text x="${p.l}" y="17" fill="#c8dfeb" font-size="13">累积群体倍增 PDL</text>${marks}<text x="${W-p.r}" y="${H-3}" fill="#a9bfd1" text-anchor="end" font-size="13">原研究培养天数</text></svg>`;
 }
 function update(log=false){
   const q=request();record=E.evaluate(q,D);byId('culture-time-label').textContent='回放第'+q.elapsed_days.toFixed(1)+'天 · 原研究第'+(q.elapsed_days+1).toFixed(1)+'天';
   if(record.status==='unsupported'){stop();result.innerHTML=`<div class="culture-unavailable"><strong>此条件下的细胞进程尚未知</strong><ul>${record.reasons.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p>参考轨迹仍显示在右侧；不将它用于改变条件后的细胞。存活、死亡与凋亡数值保持未知。</p></div>`;}
   else result.innerHTML=`<div class="culture-readings"><article><span>${record.status==='observed'?'原始观测点':'来源区间内插值'}</span><strong>${record.pdl.toFixed(2)}</strong><small>累积PDL · 非当前细胞数</small></article><article><span>邻近记录区间净PD速度</span><strong>${record.interval_net_pdl_per_day.toFixed(3)}</strong><small>PD/天 · 非单细胞分裂速率</small></article></div><p class="note">该群体持续传代，累积PDL可上升，不能由此计算当前培养皿细胞数。来源仅一条代表性记录。</p>`;
   byId('culture-plot').innerHTML=chart(record);if(log)events.push({recorded_at:new Date().toISOString(),conditions:q,result:record});syncRunState(q,record,log);
 }
 for(const id of ['culture-temp','culture-co2','culture-o2','culture-fbs','culture-medium','culture-ph'])byId(id).addEventListener('change',()=>{stop();update(true);});
 time.addEventListener('input',()=>{stop();update();});
 play.addEventListener('click',()=>{if(timer!==null){stop();return;}update(true);if(record.status==='unsupported')return;if(Number(time.value)>=139)time.value=0;play.textContent='暂停回放';play.setAttribute('aria-pressed','true');timer=setInterval(()=>{time.value=Math.min(139,Number(time.value)+.5);update();if(Number(time.value)>=139)stop();},160);});
 byId('culture-reset').addEventListener('click',()=>{stop();byId('culture-temp').value=37;byId('culture-co2').value=5;byId('culture-o2').value=5;byId('culture-fbs').value=10;byId('culture-medium').value=D.profile.medium;byId('culture-ph').value='';time.value=0;update(true);});
 byId('culture-export').addEventListener('click',()=>{const session=exportSession();const url=URL.createObjectURL(new Blob([JSON.stringify(session,null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='FibroCell_培养历史与条件记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setSessionStatus('已保存当前回放记录');});
 const fileInput=byId('culture-session-file');
 byId('culture-restore').addEventListener('click',()=>fileInput.click());
 fileInput.addEventListener('change',()=>{const file=fileInput.files&&fileInput.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{restoreSession(String(reader.result));}catch(error){setSessionStatus('恢复失败：'+error.message);}};reader.onerror=()=>setSessionStatus('恢复失败：无法读取文件');reader.readAsText(file);fileInput.value='';});
 byId('culture-findings').innerHTML=D.findings.map(x=>`<li>${esc(x.text)}</li>`).join('');
 byId('culture-catalog').innerHTML=D.catalog.map(original=>{const x=original.id==='C11'&&root.FibroRNAStateData?{...original,status:'已接入RNA状态模块',limit:'6样本、11基因描述性观测；非培养日RNA轨迹，培养背景冲突单独保留'}:original;return `<tr><td><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></td><td>${esc(x.use)}</td><td>${esc(x.status)}</td><td>${esc(x.limit)}</td></tr>`;}).join('');
 update();api.exportSession=exportSession;api.restoreSession=restoreSession;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('hashchange',()=>{if(location.hash!=='#culture')stop();});
}
root.FibroCultureUI=api;
})(window);
