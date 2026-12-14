(() => {
  "use strict";
  const root=document.querySelector('[data-page="study"]');
  if(!root)return;
  const $=selector=>root.querySelector(selector);
  const token=()=>sessionStorage.getItem("taskmate.accessToken");
  const userScope=document.body.dataset.userKey||"anonymous";
  const timerKey="taskmate.mvcPomodoro."+userScope;
  const prefsKey="taskmate.mvcPomodoroPrefs."+userScope;
  const durations=()=>({focus:Number($("[data-focus-minutes]").value)*60,short:Number($("[data-short-minutes]").value)*60,long:Number($("[data-long-minutes]").value)*60});
  const freshTimer=(mode="focus")=>({mode,running:false,remainingMs:durations()[mode]*1000,endsAtMs:0,startedAtMs:0,runStartedAtMs:0,activeSeconds:0,completedFocuses:0,courseId:"",taskId:"",notes:"",pendingSession:null});
  const restoreTimer=()=>{
    try{
      const saved=JSON.parse(sessionStorage.getItem(timerKey)||"null");
      if(saved&&["focus","short","long"].includes(saved.mode)&&Number.isFinite(saved.remainingMs))return {...freshTimer(saved.mode),...saved};
    }catch{/* Keep timer defaults when storage is malformed. */}
    return freshTimer();
  };
  const state=restoreTimer();
  let courses=[],tasks=[];
  let timerInterval=0;
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const remaining=()=>Math.max(0,state.running?state.endsAtMs-Date.now():state.remainingMs);
  const fmt=seconds=>String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");

  async function api(url,options={}){
    const accessToken=token();
    if(!accessToken)throw new Error("Your sign-in session is missing. Please sign in again.");
    const headers={Authorization:"Bearer "+accessToken,...(options.headers||{})};
    if(options.body!==undefined)headers["Content-Type"]="application/json";
    const response=await fetch(url,{...options,headers});
    if(response.status===401)throw new Error("Your session has expired. Sign in again.");
    if(response.status===204)return null;
    const body=response.headers.get("content-type")?.includes("json")?await response.json():null;
    if(!response.ok)throw new Error(body?.detail||body?.title||"Request failed.");
    return body;
  }
  function persist(){
    sessionStorage.setItem(timerKey,JSON.stringify(state));
    sessionStorage.setItem(prefsKey,JSON.stringify({focus:$("[data-focus-minutes]").value,short:$("[data-short-minutes]").value,long:$("[data-long-minutes]").value}));
  }
  function restorePreferences(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(prefsKey)||"null");
      if(saved){$("[data-focus-minutes]").value=saved.focus||25;$("[data-short-minutes]").value=saved.short||5;$("[data-long-minutes]").value=saved.long||15;}
    }catch{/* Use defaults. */}
  }
  function timerMessage(message,isError=false){
    $("[data-timer-status]").textContent=message||"";
    $("[data-timer-status]").classList.toggle("is-error",Boolean(isError));
  }
  function paint(){
    $("[data-clock]").textContent=fmt(Math.ceil(remaining()/1000));
    $("[data-timer-mode-label]").textContent=state.mode==="focus"?"FOCUS SESSION":state.mode==="short"?"SHORT BREAK":"LONG BREAK";
    $("[data-mode]").value=state.mode;
    $("[data-start]").textContent=state.running?"Running…":state.mode==="focus"?"Start focus":"Start break";
    $("[data-start]").disabled=state.running||Boolean(state.pendingSession);
    $("[data-pause]").disabled=!state.running;
    $("[data-retry-save]").hidden=!state.pendingSession;
    $("[data-reset]").disabled=state.running;
  }
  function setMode(mode){
    state.mode=mode;state.running=false;state.remainingMs=durations()[mode]*1000;
    state.endsAtMs=0;state.runStartedAtMs=0;
    if(mode==="focus"){state.startedAtMs=0;state.activeSeconds=0;state.pendingSession=null;}
    persist();paint();timerMessage("Ready when you are.");
  }
  function start(){
    if(state.running||state.pendingSession)return;
    if(state.mode==="focus"&&!state.startedAtMs)state.startedAtMs=Date.now();
    state.running=true;state.runStartedAtMs=Date.now();state.endsAtMs=Date.now()+state.remainingMs;
    persist();paint();timerMessage(state.mode==="focus"?"Stay focused. You’re doing great.":"Take a breath. Your break is underway.");
  }
  function pause(){
    if(!state.running)return;
    const segment=Math.max(0,Math.min(state.remainingMs,Date.now()-state.runStartedAtMs));
    if(state.mode==="focus")state.activeSeconds+=Math.floor(segment/1000);
    state.remainingMs=Math.max(0,state.endsAtMs-Date.now());
    state.running=false;state.endsAtMs=0;state.runStartedAtMs=0;
    persist();paint();timerMessage("Timer paused.");
  }
  function reset(){
    const completed=state.completedFocuses,mode=state.mode;
    Object.assign(state,freshTimer(mode));state.completedFocuses=completed;
    persist();paint();timerMessage("Timer reset.");
  }
  async function saveCompletedSession(payload){
    try{
      await api("/api/study/sessions",{method:"POST",body:JSON.stringify(payload)});
      const completed=state.completedFocuses+1;
      const next=completed%4===0?"long":"short";
      const courseId=payload.courseId||"",taskId=payload.taskId||"",notes=payload.notes||"";
      Object.assign(state,freshTimer(next));
      state.completedFocuses=completed;
      state.courseId=courseId;state.taskId=taskId;state.notes=notes;
      persist();paint();timerMessage("Focus session saved. Take a well-earned break.");
      await loadHistory();
    }catch(error){
      state.pendingSession=payload;state.running=false;state.remainingMs=0;state.endsAtMs=0;state.runStartedAtMs=0;
      persist();paint();timerMessage("Could not save session: "+error.message,true);
    }
  }
  async function completeFocus(endAt=Date.now()){
    if(state.mode!=="focus"||!state.startedAtMs)return;
    const payload={
      startedAtUtc:new Date(state.startedAtMs).toISOString(),endedAtUtc:new Date(endAt).toISOString(),
      actualFocusSeconds:Math.max(60,Math.min(14400,state.activeSeconds)),
      courseId:state.courseId||null,taskId:state.taskId||null,notes:state.notes.trim()||null
    };
    state.running=false;state.remainingMs=0;state.endsAtMs=0;state.runStartedAtMs=0;
    persist();paint();await saveCompletedSession(payload);
  }
  function tick(){
    if(!state.running)return;
    paint();
    if(remaining()>0){persist();return;}
    const segmentSeconds=Math.max(0,Math.floor((state.endsAtMs-state.runStartedAtMs)/1000));
    const finishedAt=state.endsAtMs||Date.now();
    if(state.mode==="focus"){state.activeSeconds+=segmentSeconds;void completeFocus(finishedAt);}
    else{
      const completed=state.completedFocuses;
      Object.assign(state,freshTimer("focus"));state.completedFocuses=completed;
      persist();paint();timerMessage("Break complete. Ready for another focus session?");
    }
  }
  async function loadReferences(){
    const [courseList,taskResponse]=await Promise.all([api("/api/courses"),api("/api/tasks?page=1&pageSize=100")]);
    courses=courseList;tasks=taskResponse.items;
    const fill=(select,placeholder,values)=>select.replaceChildren(new Option(placeholder,""),...values);
    fill($("[data-course]"),"No course",courses.map(course=>new Option(course.name,course.id)));
    fill($("[data-task]"),"No task",tasks.map(task=>new Option(task.title,task.id)));
    fill($("[data-goal-course]"),"All courses",courses.map(course=>new Option(course.name,course.id)));
    $("[data-course]").value=state.courseId||"";$("[data-task]").value=state.taskId||"";
    $("[data-notes]").value=state.notes||"";
  }
  async function loadHistory(){
    const [summary,sessions]=await Promise.all([api("/api/study/summary"),api("/api/study/sessions?limit=30")]);
    $("[data-week]").textContent=summary.minutesThisWeek+" min";
    $("[data-month]").textContent=summary.minutesThisMonth+" min";
    $("[data-total]").textContent=summary.totalMinutes+" min";
    const list=$("[data-items]");
    if(!sessions.length){list.innerHTML='<p class="mvc-muted">Your completed focus sessions will appear here.</p>';return;}
    list.replaceChildren(...sessions.map(session=>{
      const row=document.createElement("article");row.className="mvc-item";
      const body=document.createElement("div");
      const title=document.createElement("h3");title.textContent=session.durationMinutes+" minute focus session";
      const course=courses.find(x=>x.id===session.courseId),task=tasks.find(x=>x.id===session.taskId);
      const detail=document.createElement("p");
      detail.textContent=[new Date(session.startedAtUtc).toLocaleString(),course?.name,task?.title,session.notes].filter(Boolean).join(" · ");
      body.append(title,detail);row.append(body);return row;
    }));
  }

  const goalForm=$("[data-goal-form]");
  const goalField=name=>goalForm.elements.namedItem(name);
  function clearGoalForm(){
    goalForm.reset();goalField("id").value="";goalField("targetMinutesPerWeek").value=300;
    $("[data-goal-submit]").textContent="Add goal";$("[data-goal-cancel]").hidden=true;
    $("[data-goal-feedback]").textContent="";
  }
  async function loadGoals(){
    const goals=await api("/api/study/goals"),list=$("[data-goals]");
    if(!goals.length){list.innerHTML='<p class="mvc-muted">No weekly goals yet. Add one above to track your progress.</p>';return;}
    list.replaceChildren(...goals.map(goal=>{
      const card=document.createElement("article");card.className="mvc-goal-card";
      const head=document.createElement("div");head.className="mvc-goal-heading";
      const title=document.createElement("strong");title.textContent=goal.title;
      const count=document.createElement("span");count.textContent=goal.minutesThisWeek+" / "+goal.targetMinutesPerWeek+" min";
      head.append(title,count);
      const course=courses.find(value=>value.id===goal.courseId);
      const meta=document.createElement("p");meta.className="mvc-muted";meta.textContent=course?.name||"All courses";
      const progress=document.createElement("div");progress.className="mvc-goal-progress";
      progress.setAttribute("role","progressbar");progress.setAttribute("aria-valuemin","0");
      progress.setAttribute("aria-valuemax",String(goal.targetMinutesPerWeek));progress.setAttribute("aria-valuenow",String(goal.minutesThisWeek));
      const fill=document.createElement("span");fill.style.width=Math.min(100,Math.round(goal.minutesThisWeek/goal.targetMinutesPerWeek*100))+"%";progress.append(fill);
      const actions=document.createElement("div");actions.className="mvc-record-actions";
      const edit=document.createElement("button");edit.type="button";edit.className="mvc-secondary-button";edit.textContent="Edit";
      edit.addEventListener("click",()=>{
        goalField("id").value=goal.id;goalField("title").value=goal.title;
        goalField("targetMinutesPerWeek").value=goal.targetMinutesPerWeek;goalField("courseId").value=goal.courseId||"";
        $("[data-goal-submit]").textContent="Save changes";$("[data-goal-cancel]").hidden=false;
        goalForm.scrollIntoView({behavior:"smooth",block:"center"});
      });
      const remove=document.createElement("button");remove.type="button";remove.className="mvc-delete-button";remove.textContent="Delete";
      remove.addEventListener("click",async()=>{
        if(!window.confirm('Delete weekly goal "'+goal.title+'"?'))return;
        try{await api("/api/study/goals/"+encodeURIComponent(goal.id),{method:"DELETE"});await loadGoals();}
        catch(error){$("[data-goal-feedback]").textContent=error.message;}
      });
      actions.append(edit,remove);card.append(head,meta,progress,actions);return card;
    }));
  }

  goalForm.addEventListener("submit",async event=>{
    event.preventDefault();if(!goalForm.reportValidity())return;
    const id=goalField("id").value;
    const body={title:goalField("title").value.trim(),targetMinutesPerWeek:Number(goalField("targetMinutesPerWeek").value),courseId:goalField("courseId").value||null};
    try{
      await api(id?"/api/study/goals/"+encodeURIComponent(id):"/api/study/goals",{method:id?"PUT":"POST",body:JSON.stringify(body)});
      clearGoalForm();await loadGoals();$("[data-goal-feedback]").textContent="Weekly goal saved.";
    }catch(error){$("[data-goal-feedback]").textContent=error.message;}
  });
  $("[data-goal-cancel]").addEventListener("click",clearGoalForm);
  $("[data-refresh-goals]").addEventListener("click",()=>void loadGoals());

  $("[data-start]").addEventListener("click",start);
  $("[data-pause]").addEventListener("click",pause);
  $("[data-reset]").addEventListener("click",reset);
  $("[data-retry-save]").addEventListener("click",async()=>{
    if(!state.pendingSession)return;
    const payload=state.pendingSession;state.pendingSession=null;persist();await saveCompletedSession(payload);
  });
  $("[data-mode]").addEventListener("change",event=>{
    if(state.running||state.pendingSession){event.target.value=state.mode;return;}
    setMode(event.target.value);
  });
  ["[data-focus-minutes]","[data-short-minutes]","[data-long-minutes]"].forEach(selector=>{
    $(selector).addEventListener("change",()=>{
      if(state.running)return;
      state.remainingMs=durations()[state.mode]*1000;persist();paint();
    });
  });
  $("[data-course]").addEventListener("change",event=>{state.courseId=event.target.value;persist();});
  $("[data-task]").addEventListener("change",event=>{state.taskId=event.target.value;persist();});
  $("[data-notes]").addEventListener("input",event=>{state.notes=event.target.value;persist();});
  $("[data-refresh]").addEventListener("click",()=>void loadHistory());

  function restorePreferences(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(prefsKey)||"null");
      if(saved){$("[data-focus-minutes]").value=saved.focus||25;$("[data-short-minutes]").value=saved.short||5;$("[data-long-minutes]").value=saved.long||15;}
    }catch{/* Use defaults. */}
  }
  restorePreferences();
  state.remainingMs=Number.isFinite(state.remainingMs)?state.remainingMs:durations()[state.mode]*1000;
  paint();
  void (async()=>{
    await (window.taskMateAuthReady||Promise.resolve());
    try{
      await loadReferences();await Promise.all([loadHistory(),loadGoals()]);
      if(state.running&&remaining()<=0)tick();
      else if(state.running)timerInterval=window.setInterval(tick,250);
      else persist();
    }catch(error){timerMessage(error.message,true);}
  })();
})();
