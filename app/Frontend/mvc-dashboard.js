(() => {
  const root=document.querySelector('[data-page="dashboard"]'); if(!root)return;
  const token=sessionStorage.getItem("taskmate.accessToken"),note=root.querySelector("[data-login-note]");
  note.hidden=Boolean(token); if(!token)return;
  const today=[new Date().getFullYear(),String(new Date().getMonth()+1).padStart(2,"0"),String(new Date().getDate()).padStart(2,"0")].join("-");
  fetch("/api/dashboard?today="+today,{headers:{Authorization:"Bearer "+token}})
    .then(async r=>{if(!r.ok)throw new Error("Could not load dashboard.");return r.json();})
    .then(s=>{root.querySelector("[data-total]").textContent=s.totalTasks;root.querySelector("[data-completed]").textContent=s.completedTasks+" · "+s.completionPercent+"%";root.querySelector("[data-upcoming]").textContent=s.upcomingDeadlines;root.querySelector("[data-overdue]").textContent=s.overdueTasks;})
    .catch(e=>{note.hidden=false;note.textContent=e.message+" Please sign in again.";});
})();
