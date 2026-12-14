(() => {
  "use strict";
  const root = document.querySelector("[data-page]");
  if (!root || !["calendar","planner"].includes(root.dataset.page)) return;
  const page = root.dataset.page;
  const items = root.querySelector("[data-items]");
  const feedback = root.querySelector("[data-feedback]");
  const form = root.querySelector("[data-create-form]");
  const token = () => sessionStorage.getItem("taskmate.accessToken");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
  const field = name => form.elements.namedItem(name);
  const state = { cursor:new Date(), courses:[], tasks:[], deadlineTasks:[], blocks:[], exams:[] };

  async function api(url, options = {}) {
    const accessToken = token();
    if (!accessToken) throw new Error("Your sign-in session is missing. Please sign in again.");
    const headers = { Authorization:"Bearer " + accessToken, ...(options.headers || {}) };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
    if (response.status === 204) return null;
    const body = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
    if (!response.ok) throw new Error(body?.detail || body?.title || "Request failed.");
    return body;
  }

  function localDate(date) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  }
  function localInputValue(date) {
    return new Date(date.getTime() - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  }
  function formatDate(date, options = { weekday:"short", month:"short", day:"numeric" }) {
    return new Intl.DateTimeFormat(undefined,options).format(date);
  }
  function formatDateTime(value) {
    return formatDate(new Date(value),{ weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit" });
  }
  function mondayOf(date) {
    const start=new Date(date.getFullYear(),date.getMonth(),date.getDate());
    start.setDate(start.getDate()-((start.getDay()+6)%7));
    return start;
  }
  function setFeedback(message,isError=false) {
    if(!feedback)return;
    feedback.textContent=message||"";
    feedback.classList.toggle("is-error",Boolean(isError));
  }
  async function getAllTasks(from,to,excludeCompleted=false) {
    const results=[];
    let pageNumber=1,totalPages=1;
    do {
      const params=new URLSearchParams({page:String(pageNumber),pageSize:"100"});
      if(from)params.set("dueFrom",from);
      if(to)params.set("dueThrough",to);
      if(excludeCompleted)params.set("excludeCompleted","true");
      const result=await api("/api/tasks?"+params.toString());
      results.push(...result.items);
      totalPages=result.totalPages;
      pageNumber++;
    } while(pageNumber<=totalPages);
    return results;
  }
  async function loadCourses() {
    state.courses=await api("/api/courses");
  }

  async function loadCalendar() {
    const anchor=new Date(state.cursor.getFullYear(),state.cursor.getMonth(),1);
    const nextMonth=new Date(anchor.getFullYear(),anchor.getMonth()+1,1);
    const from=localDate(anchor);
    const through=localDate(new Date(nextMonth.getFullYear(),nextMonth.getMonth(),0));
    items.innerHTML='<p class="mvc-muted">Loading calendar…</p>';
    try {
      const [tasks,exams]=await Promise.all([
        getAllTasks(from,through), api("/api/exams")
      ]);
      const monthExams=exams.filter(exam=>{
        const stamp=localDate(new Date(exam.scheduledAtUtc));
        return stamp>=from&&stamp<=through;
      });
      state.tasks=tasks;
      state.exams=monthExams;
      const eventsByDay=new Map();
      const add=(stamp,event)=>{
        if(!eventsByDay.has(stamp))eventsByDay.set(stamp,[]);
        eventsByDay.get(stamp).push(event);
      };
      tasks.filter(task=>task.dueDate).forEach(task=>add(task.dueDate,{kind:"task",id:task.id,title:task.title,detail:task.status+" · "+task.priority,category:task.category}));
      monthExams.forEach(exam=>add(localDate(new Date(exam.scheduledAtUtc)),{kind:"exam",id:exam.id,title:exam.title,detail:formatDateTime(exam.scheduledAtUtc)}));
      const monthLabel=new Intl.DateTimeFormat(undefined,{month:"long",year:"numeric"}).format(anchor);
      root.querySelector("[data-period]").textContent=monthLabel;
      const grid=document.createElement("div");
      grid.className="mvc-calendar-grid";
      ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].forEach(name=>{
        const label=document.createElement("div");label.className="mvc-calendar-weekday";label.textContent=name;grid.append(label);
      });
      const offset=(anchor.getDay()+6)%7;
      for(let i=0;i<offset;i++){const blank=document.createElement("div");blank.className="mvc-calendar-day is-outside";blank.setAttribute("aria-hidden","true");grid.append(blank);}
      const count=new Date(anchor.getFullYear(),anchor.getMonth()+1,0).getDate();
      for(let day=1;day<=count;day++){
        const date=new Date(anchor.getFullYear(),anchor.getMonth(),day);
        const stamp=localDate(date);
        const cell=document.createElement("section");
        cell.className="mvc-calendar-day"+(stamp===localDate(new Date())?" is-today":"");
        const heading=document.createElement("strong");heading.className="mvc-calendar-date";heading.textContent=String(day);cell.append(heading);
        const events=eventsByDay.get(stamp)||[];
        events.sort((a,b)=>a.kind.localeCompare(b.kind));
        events.forEach(event=>{
          const link=document.createElement("a");
          link.className="mvc-calendar-event "+(event.kind==="exam"?"is-exam":"is-task");
          link.href=event.kind==="exam"?"/Exams?edit="+encodeURIComponent(event.id):"/Tasks?edit="+encodeURIComponent(event.id);
          link.title=event.title+" · "+event.detail;
          link.innerHTML="<span>"+esc(event.kind==="exam"?"Exam":event.category||"Task")+"</span>"+esc(event.title);
          cell.append(link);
        });
        grid.append(cell);
      }
      items.replaceChildren(grid);
      if(!tasks.length&&!monthExams.length){
        const note=document.createElement("p");note.className="mvc-muted";note.textContent="No task deadlines or exams are scheduled in this month.";
        items.append(note);
      }
    } catch(error) {
      items.innerHTML='<p class="mvc-muted">'+esc(error.message)+'</p>';
      setFeedback(error.message,true);
    }
  }

  async function loadPlannerReferences() {
    const [courses,tasks]=await Promise.all([api("/api/courses"),getAllTasks(null,null,true)]);
    state.courses=courses;
    state.tasks=tasks;
    populateCourses();
    populateTasks();
  }
  function populateCourses(selected=field("courseId").value) {
    const select=field("courseId");
    select.replaceChildren(new Option("No course",""),...state.courses.map(course=>
      new Option(course.code?course.name+" ("+course.code+")":course.name,course.id)));
    select.value=selected||"";
  }
  function populateTasks(selected=field("taskId").value) {
    const select=field("taskId");
    const courseId=field("courseId").value;
    const choices=courseId?state.tasks.filter(task=>task.courseId===courseId):state.tasks;
    select.replaceChildren(new Option("No task",""),...choices.map(task=>new Option(task.title,task.id)));
    select.value=choices.some(task=>task.id===selected)?selected:"";
  }
  function resetBlockForm() {
    form.reset();
    field("id").value="";
    root.querySelector("[data-form-title]").textContent="Schedule a study block";
    root.querySelector("[data-submit-label]").textContent="Add study block";
    root.querySelector("[data-cancel-edit]").hidden=true;
    populateCourses();
    populateTasks();
    setFeedback("");
  }
  function editBlock(block) {
    field("id").value=block.id;
    field("title").value=block.title;
    field("startsAt").value=localInputValue(new Date(block.startsAtUtc));
    field("durationMinutes").value=block.durationMinutes;
    field("courseId").value=block.courseId||"";
    populateTasks(block.taskId||"");
    root.querySelector("[data-form-title]").textContent="Edit study block";
    root.querySelector("[data-submit-label]").textContent="Save changes";
    root.querySelector("[data-cancel-edit]").hidden=false;
    form.scrollIntoView({behavior:"smooth",block:"start"});
  }

  async function loadPlan() {
    const from=mondayOf(state.cursor);
    const next=new Date(from);next.setDate(next.getDate()+7);
    const throughDate=new Date(next);throughDate.setDate(throughDate.getDate()-1);
    root.querySelector("[data-period]").textContent=formatDate(from)+" – "+formatDate(throughDate);
    items.innerHTML='<p class="mvc-muted">Loading study plan…</p>';
    try {
      const query=new URLSearchParams({fromUtc:from.toISOString(),throughUtc:next.toISOString()});
      const [blocks,tasks]=await Promise.all([
        api("/api/study/plan?"+query.toString()),
        getAllTasks(localDate(from),localDate(throughDate),true)
      ]);
      state.blocks=blocks;state.deadlineTasks=tasks;
      const days=document.createElement("div");days.className="mvc-planner-days";
      for(let dayIndex=0;dayIndex<7;dayIndex++){
        const day=new Date(from);day.setDate(from.getDate()+dayIndex);
        const stamp=localDate(day);
        const group=document.createElement("section");group.className="mvc-planner-day";
        const heading=document.createElement("div");heading.className="mvc-planner-day-heading";
        const title=document.createElement("h3");title.textContent=formatDate(day);
        const add=document.createElement("button");add.type="button";add.className="mvc-secondary-button";add.dataset.addDate=stamp;add.textContent="Plan block";
        const due=state.deadlineTasks.filter(task=>task.dueDate===stamp);
        const planned=blocks.filter(block=>localDate(new Date(block.startsAtUtc))===stamp);
        const suggestedMinutes=due.reduce((sum,task)=>sum+(task.category==="Exam"?60:task.category==="Assignment"?45:30),0);
        const summary=document.createElement("p");summary.className="mvc-muted mvc-planner-day-summary";
        summary.textContent=(due.length?due.length+" deadline"+(due.length===1?"":"s")+" · "+suggestedMinutes+" min suggested":"Open time")+
          (planned.length?" · "+planned.length+" planned":"");
        heading.append(title,summary,add);group.append(heading);
        due.forEach(task=>{
          const row=document.createElement("article");row.className="mvc-planner-entry is-deadline";
          row.innerHTML='<div><span class="mvc-entry-label">Deadline · '+esc(task.category)+'</span><strong>'+esc(task.title)+'</strong><small>'+esc(task.status+" · "+task.priority)+'</small></div><a href="/Tasks?edit='+encodeURIComponent(task.id)+'">Open task</a>';
          group.append(row);
        });
        planned.forEach(block=>{
          const course=state.courses.find(item=>item.id===block.courseId);
          const relatedTask=state.tasks.find(item=>item.id===block.taskId);
          const row=document.createElement("article");row.className="mvc-planner-entry is-planned";
          const detail=formatDate(new Date(block.startsAtUtc),{hour:"numeric",minute:"2-digit"})+" · "+block.durationMinutes+" min";
          row.innerHTML='<div><span class="mvc-entry-label">Study block</span><strong>'+esc(block.title)+'</strong><small>'+esc([detail,course?.name,relatedTask?.title].filter(Boolean).join(" · "))+'</small></div>';
          const actions=document.createElement("div");actions.className="mvc-record-actions";
          const edit=document.createElement("button");edit.type="button";edit.className="mvc-secondary-button";edit.dataset.editBlock=block.id;edit.textContent="Edit";
          const remove=document.createElement("button");remove.type="button";remove.className="mvc-delete-button";remove.dataset.deleteBlock=block.id;remove.textContent="Delete";
          actions.append(edit,remove);row.append(actions);group.append(row);
        });
        if(!due.length&&!planned.length){const empty=document.createElement("p");empty.className="mvc-muted";empty.textContent="No deadlines or study blocks.";group.append(empty);}
        days.append(group);
      }
      items.replaceChildren(days);
    } catch(error) {
      items.innerHTML='<p class="mvc-muted">'+esc(error.message)+'</p>';
      setFeedback(error.message,true);
    }
  }

  if(page==="calendar"){
    root.querySelector("[data-refresh]").addEventListener("click",loadCalendar);
    root.querySelector("[data-month-prev]").addEventListener("click",()=>{state.cursor=new Date(state.cursor.getFullYear(),state.cursor.getMonth()-1,1);void loadCalendar();});
    root.querySelector("[data-month-next]").addEventListener("click",()=>{state.cursor=new Date(state.cursor.getFullYear(),state.cursor.getMonth()+1,1);void loadCalendar();});
    void (async()=>{ await (window.taskMateAuthReady || Promise.resolve()); await loadCalendar(); })();
    return;
  }

  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const time=field("startsAt").value;
    const start=new Date(time);
    if(!time||Number.isNaN(start.getTime())){setFeedback("Choose a valid start date and time.",true);return;}
    const id=field("id").value;
    const body={title:field("title").value.trim(),startsAtUtc:start.toISOString(),
      durationMinutes:Number(field("durationMinutes").value),courseId:field("courseId").value||null,taskId:field("taskId").value||null};
    const button=form.querySelector('[type="submit"]');button.disabled=true;
    try{
      await api(id?"/api/study/plan/"+encodeURIComponent(id):"/api/study/plan",{method:id?"PUT":"POST",body:JSON.stringify(body)});
      resetBlockForm();await loadPlan();setFeedback(id?"Study block updated.":"Study block scheduled.");
    }catch(error){setFeedback(error.message,true);}
    finally{button.disabled=false;}
  });
  field("courseId").addEventListener("change",()=>populateTasks(""));
  root.querySelector("[data-cancel-edit]").addEventListener("click",resetBlockForm);
  root.querySelector("[data-refresh]").addEventListener("click",loadPlan);
  root.querySelector("[data-week-prev]").addEventListener("click",()=>{state.cursor=mondayOf(state.cursor);state.cursor.setDate(state.cursor.getDate()-7);void loadPlan();});
  root.querySelector("[data-week-next]").addEventListener("click",()=>{state.cursor=mondayOf(state.cursor);state.cursor.setDate(state.cursor.getDate()+7);void loadPlan();});
  items.addEventListener("click",async event=>{
    const add=event.target.closest("[data-add-date]");
    const edit=event.target.closest("[data-edit-block]");
    const remove=event.target.closest("[data-delete-block]");
    if(add){
      resetBlockForm();
      const date=new Date(add.dataset.addDate+"T09:00:00");
      field("startsAt").value=localInputValue(date);
      form.scrollIntoView({behavior:"smooth",block:"start"});
      field("title").focus({preventScroll:true});
      return;
    }
    if(edit){
      const block=state.blocks.find(value=>value.id===edit.dataset.editBlock);
      if(block)editBlock(block);
      return;
    }
    if(!remove)return;
    const block=state.blocks.find(value=>value.id===remove.dataset.deleteBlock);
    if(!window.confirm('Delete study block "'+(block?.title||"")+'"?'))return;
    try{await api("/api/study/plan/"+encodeURIComponent(remove.dataset.deleteBlock),{method:"DELETE"});await loadPlan();setFeedback("Study block deleted.");}
    catch(error){setFeedback(error.message,true);}
  });
  (async()=>{
    try{await (window.taskMateAuthReady || Promise.resolve());await loadPlannerReferences();await loadPlan();}
    catch(error){items.innerHTML='<p class="mvc-muted">'+esc(error.message)+'</p>';setFeedback(error.message,true);}
  })();
})();
