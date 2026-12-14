(() => {
  "use strict";
  const root=document.querySelector('[data-page="dashboard"]');
  if(!root)return;
  const note=root.querySelector("[data-login-note]");
  const token=()=>sessionStorage.getItem("taskmate.accessToken");
  const localDate=()=>{
    const now=new Date();
    return [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
  };
  async function load(){
    const accessToken=token();
    note.hidden=Boolean(accessToken);
    if(!accessToken)return;
    try{
      const response=await fetch("/api/dashboard?today="+localDate(),{headers:{Authorization:"Bearer "+accessToken}});
      if(!response.ok)throw new Error("Could not load your dashboard. Please sign in again.");
      const stats=await response.json();
      root.querySelector("[data-total]").textContent=stats.totalTasks;
      root.querySelector("[data-completed]").textContent=stats.completedTasks+" · "+stats.completionPercent+"%";
      root.querySelector("[data-upcoming]").textContent=stats.upcomingDeadlines;
      root.querySelector("[data-overdue]").textContent=stats.overdueTasks;
    }catch(error){note.hidden=false;note.textContent=error.message;}
  }
  void (async()=>{await (window.taskMateAuthReady||Promise.resolve());await load();})();
})();
