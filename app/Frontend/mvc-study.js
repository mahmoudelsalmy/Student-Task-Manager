(() => {
  "use strict";
  const root=document.querySelector('[data-page="study"]'); if(!root)return;
  const $=s=>root.querySelector(s), token=()=>sessionStorage.getItem("taskmate.accessToken");
  const state={mode:"focus",running:false,remainingMs:1500000,endsAt:0,startedAt:null,elapsedSeconds:0,runStartedAt:0,completed:0};
  const durations=()=>({focus:Number($("[data-focus-minutes]").value)*60,short:Number($("[data-short-minutes]").value)*60,long:Number($("[data-long-minutes]").value)*60});
  const remaining=()=>Math.max(0,state.running?state.endsAt-Date.now():state.remainingMs);
  const fmt=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  function paint(){$("[data-clock]").textContent=fmt(Math.ceil(remaining()/1000));$("[data-timer-mode-label]").textContent=state.mode==="focus"?"FOCUS SESSION":state.mode==="short"?"SHORT BREAK":"LONG BREAK";$("[data-start]").textContent=state.running?"Running…":"Start / Resume";$("[data-start]").disabled=state.running;$("[data-pause]").disabled=!state.running;$("[data-timer-status]").textContent=state.running?"Stay focused. You’re doing great.":"Ready when you are.";}
  async function api(url,options={}){const t=token();if(!t)throw new Error("Sign in to save and review focus sessions.");const r=await fetch(url,{...options,headers:{"Content-Type":"application/json",Authorization:"Bearer "+t,...(options.headers||{})}});if(r.status===401)throw new Error("Your session has expired. Sign in again.");if(r.status===204)return null;const b=r.headers.get("content-type")?.includes("json")?await r.json():null;if(!r.ok)throw new Error(b?.detail||b?.title||"Request failed.");return b;}
  async function history(){
    $("[data-login-note]").hidden=Boolean(token());
    try{
      const [summary,sessions,courses,tasks]=await Promise.all([api("/api/study/summary"),api("/api/study/sessions?limit=30"),api("/api/courses"),api("/api/tasks?page=1&pageSize=100")]);
      $("[data-week]").textContent=summary.minutesThisWeek+" min";$("[data-month]").textContent=summary.minutesThisMonth+" min";$("[data-total]").textContent=summary.totalMinutes+" min";
      const cs=$("[data-course]"),ts=$("[data-task]"),oldC=cs.value,oldT=ts.value;
      cs.replaceChildren(new Option("No course",""),...courses.map(c=>new Option(c.name,c.id)));ts.replaceChildren(new Option("No task",""),...tasks.items.map(t=>new Option(t.title,t.id)));cs.value=oldC;ts.value=oldT;
      const list=$("[data-items]");if(!sessions.length){list.innerHTML='<p class="mvc-muted">Your completed focus sessions will appear here.</p>';return;}
      list.innerHTML=sessions.map(s=>{const c=courses.find(x=>x.id===s.courseId),t=tasks.items.find(x=>x.id===s.taskId);return `<article class="mvc-item"><div><h3>${s.durationMinutes} minute focus session</h3><p>${esc(new Date(s.startedAtUtc).toLocaleString())}${c?" · "+esc(c.name):""}${t?" · "+esc(t.title):""}${s.notes?" · "+esc(s.notes):""}</p></div></article>`;}).join("");
    }catch(e){$("[data-items]").innerHTML='<p class="mvc-muted">'+esc(e.message)+'</p>';}
  }
  async function finish(){
    state.running=false;if(state.runStartedAt)state.elapsedSeconds+=Math.max(0,Math.floor((Date.now()-state.runStartedAt)/1000));state.runStartedAt=0;state.remainingMs=0;paint();
    const end=new Date(),secs=Math.max(60,Math.min(14400,state.elapsedSeconds));
    try{
      await api("/api/study/sessions",{method:"POST",body:JSON.stringify({startedAtUtc:state.startedAt.toISOString(),endedAtUtc:end.toISOString(),actualFocusSeconds:secs,courseId:$("[data-course]").value||null,taskId:$("[data-task]").value||null,notes:null})});
      state.completed++;state.startedAt=null;state.elapsedSeconds=0;state.mode=state.completed%4===0?"long":"short";state.remainingMs=durations()[state.mode]*1000;$("[data-timer-status]").textContent="Focus session saved. Take a well-earned break.";await history();
    }catch(e){$("[data-timer-status]").textContent="Could not save session: "+e.message;}
    paint();
  }
  function tick(){paint();if(state.running&&remaining()<=0){if(state.mode==="focus")void finish();else{state.mode="focus";state.remainingMs=durations().focus*1000;state.startedAt=null;state.elapsedSeconds=0;paint();}}}
  $("[data-start]").addEventListener("click",()=>{if(state.running)return;if(state.mode==="focus"&&!state.startedAt)state.startedAt=new Date();state.running=true;state.endsAt=Date.now()+state.remainingMs;state.runStartedAt=Date.now();paint();});
  $("[data-pause]").addEventListener("click",()=>{if(!state.running)return;state.remainingMs=remaining();state.running=false;if(state.mode==="focus"&&state.runStartedAt)state.elapsedSeconds+=Math.max(0,Math.floor((Date.now()-state.runStartedAt)/1000));state.runStartedAt=0;paint();});
  $("[data-reset]").addEventListener("click",()=>{state.running=false;state.mode="focus";state.remainingMs=durations().focus*1000;state.startedAt=null;state.elapsedSeconds=0;state.runStartedAt=0;paint();});
  ["[data-focus-minutes]","[data-short-minutes]","[data-long-minutes]"].forEach(s=>$(s).addEventListener("change",()=>{if(!state.running){state.remainingMs=durations()[state.mode]*1000;paint();}}));
  $("[data-refresh]").addEventListener("click",history);state.remainingMs=durations().focus*1000;paint();window.setInterval(tick,250);history();
})();
