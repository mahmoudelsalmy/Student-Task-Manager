(() => {
  "use strict";
  const key="taskmate.theme";
  const controls=[...document.querySelectorAll("[data-theme-toggle]")];
  const meta=document.querySelector('meta[name="theme-color"]');
  function apply(theme,save){
    const selected=theme==="dark"?"dark":"light";
    document.documentElement.dataset.theme=selected;
    if(meta)meta.content=selected==="dark"?"#0e1218":"#f6f7f9";
    controls.forEach(button=>{
      const dark=selected==="dark";
      button.setAttribute("aria-pressed",String(dark));
      button.setAttribute("aria-label",dark?"Switch to light theme":"Switch to dark theme");
      button.textContent=dark?"Light mode":"Dark mode";
    });
    if(save){try{localStorage.setItem(key,selected);}catch{/* The theme still applies for this page. */}}
  }
  apply(document.documentElement.dataset.theme||"light",false);
  controls.forEach(button=>button.addEventListener("click",()=>{
    apply(document.documentElement.dataset.theme==="dark"?"light":"dark",true);
  }));
})();
