(() => {
  "use strict";
  const root=document.querySelector('[data-page="board"]');
  if(!root)return;
  const items=root.querySelector("[data-board]"),feedback=root.querySelector("[data-feedback]");
  const token=()=>sessionStorage.getItem("taskmate.accessToken");
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const columns=[["ToDo","To do"],["InProgress","In progress"],["Completed","Completed"]];
  let tasks=[];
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
  async function allTasks(){
    const all=[];let page=1,totalPages=1;
    do{const result=await api("/api/tasks?page="+page+"&pageSize=100");all.push(...result.items);totalPages=result.totalPages;page++;}
    while(page<=totalPages);
    return all;
  }
  async function load(){
    items.innerHTML='<p class="mvc-muted">Loading board…</p>';
    try{
      tasks=await allTasks();
      const board=document.createElement("div");board.className="mvc-kanban-board";
      for(const [status,title] of columns){
        const group=document.createElement("section");group.className="mvc-kanban-column";
        const header=document.createElement("div");header.className="mvc-kanban-heading";
        const heading=document.createElement("h2");heading.textContent=title;
        const count=document.createElement("span");count.textContent=String(tasks.filter(task=>task.status===status).length);
        header.append(heading,count);group.append(header);
        const records=tasks.filter(task=>task.status===status);
        if(!records.length){const empty=document.createElement("p");empty.className="mvc-muted";empty.textContent="No tasks in this column.";group.append(empty);}
        records.forEach(task=>{
          const card=document.createElement("article");card.className="mvc-kanban-card";
          const priority=document.createElement("span");priority.className="mvc-kanban-priority priority-"+task.priority.toLowerCase();priority.textContent=task.priority;
          const link=document.createElement("a");link.href="/Tasks?edit="+encodeURIComponent(task.id);link.textContent=task.title;
          const detail=document.createElement("p");detail.textContent=[task.category,task.dueDate?"Due "+task.dueDate:"No due date"].join(" · ");
          const select=document.createElement("select");select.dataset-status=task.id;select.setAttribute("aria-label","Move "+task.title);
          columns.forEach(([value,label])=>select.add(new Option(label,value)));select.value=task.status;
          card.append(priority,link,detail,select);group.append(card);
        });
        board.append(group);
      }
      items.replaceChildren(board);feedback.textContent="";
    }catch(error){items.innerHTML='<p class="mvc-muted">'+esc(error.message)+'</p>';feedback.textContent=error.message;}
  }
  items.addEventListener("change",async event=>{
    const select=event.target.closest("[data-status]");if(!select)return;
    const task=tasks.find(item=>item.id===select.dataset.status);if(!task)return;
    const oldStatus=task.status;select.disabled=true;
    try{
      await api("/api/tasks/"+encodeURIComponent(task.id),{method:"PUT",body:JSON.stringify({
        title:task.title,description:task.description,dueDate:task.dueDate,priority:task.priority,
        status:select.value,category:task.category,courseId:task.courseId||null
      })});
      await load();
    }catch(error){select.value=oldStatus;feedback.textContent=error.message;}
    finally{select.disabled=false;}
  });
  root.querySelector("[data-refresh]").addEventListener("click",load);
  void (async()=>{await (window.taskMateAuthReady||Promise.resolve());await load();})();
})();
