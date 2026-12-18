"use strict";

const OrbitalUI=(()=>{
  function mount(api) {
    const node=id=>document.getElementById(id);
    const dialog=node("orbital-dialog"), art=node("orbital-canvas"), g=art.getContext("2d",{willReadFrequently:true});
    const title=node("orbital-title"), text=node("orbital-status"), eyebrow=node("orbital-origin");
    const progress=node("orbital-progress"), advance=node("orbital-advance");
    const report=node("orbital-report"), list=node("orbital-returns"), readings=node("orbital-reading");
    const repeat=node("orbital-rescan"), route=node("orbital-course");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let mode="", elapsed=0, lastFrame=0, raf=0, selected=null, plotted=[];
    const state=()=>api.state();
    const put=(element,value)=>{ if(element.textContent!==value) element.textContent=value; };
    const setMode=value=>{ mode=value; dialog.dataset.mode=value; };
    function open(value) {
      cancelAnimationFrame(raf);
      setMode(value); elapsed=0; lastFrame=performance.now();
      if(!dialog.open) dialog.showModal();
      advance.focus({preventScroll:true});
      frame(lastFrame);
    }
    function frame(stamp) {
      elapsed+=Math.max(0,Math.min(.12,(stamp-lastFrame)/1000));
      lastFrame=Math.max(stamp,lastFrame);
      const end=motion.matches?1.45:3.55;
      if(elapsed>=end) { finish(); return; }
      progress.value=elapsed/end;
      put(eyebrow,"Resnik-1 / Orbital survey");
      put(title,"Scanning the Adriatic");
      put(text,"Sweeping the chart for submerged salvage.");
      OrbitalView.scan(g,api.area,Salvage.surveySites.filter(site=>Salvage.remaining(state(),site)),motion.matches?3.05:elapsed,false);
      put(advance,"Show results");
      raf=requestAnimationFrame(frame);
    }
    function finish() {
      cancelAnimationFrame(raf);
      Orbital.survey(state()); api.changed();
      showChart();
    }
    function select(site) {
      selected=site;
      for(const button of list.children) button.setAttribute("aria-pressed",String(plotted[Number(button.dataset.index)]===selected));
      const count=site?Salvage.remaining(state(),site):0;
      put(readings,site?`${site.depth} m deep · ${count} ${count===1?"signal":"signals"}${site.orbital?" · orbital discovery":""}`:
        "All charted salvage has been recovered.");
      route.disabled=!site || !api.canRoute();
      put(route,api.canRoute()?"Plot course":"Plot from explorer");
      OrbitalView.scan(g,api.area,plotted,3.55,true,site);
    }
    function showChart() {
      cancelAnimationFrame(raf);
      setMode("chart");
      if(!dialog.open) dialog.showModal();
      put(eyebrow,"Resnik-1 / Orbital survey");
      plotted=Salvage.surveySites.filter(site=>state().found.has(site) && Salvage.remaining(state(),site));
      put(title,"Adriatic seabed chart");
      put(text,`${plotted.length} ${plotted.length===1?"site":"sites"} with salvage signals. Gold markers are orbital discoveries. The sub’s X-ray pulse is online.`);
      list.replaceChildren(...plotted.map((site,i)=>{
        const button=document.createElement("button");
        button.type="button"; button.dataset.index=i; button.dataset.deep=Boolean(site.orbital);
        button.textContent=site.name;
        button.addEventListener("click",()=>select(site));
        return button;
      }));
      select(plotted.includes(selected)?selected:plotted[0]);
      (list.querySelector('[aria-pressed="true"]') ?? repeat).focus({preventScroll:true});
    }

    node("orbital-close").addEventListener("click",()=>dismiss());
    dialog.addEventListener("cancel",event=>{ event.preventDefault(); dismiss(); });
    dialog.addEventListener("keydown",event=>event.stopPropagation());
    advance.addEventListener("click",finish);
    repeat.addEventListener("click",()=>open("scan"));
    route.addEventListener("click",()=>{
      if(!selected || !api.canRoute()) return;
      if(api.route(selected)) dialog.close();
      else put(readings,"Course blocked. Move the explorer to open water and try again.");
    });
    art.addEventListener("click",event=>{
      if(mode!=="chart") return;
      const {left,top,width,height}=art.getBoundingClientRect();
      const x=(event.clientX-left)*art.width/width, y=(event.clientY-top)*art.height/height;
      const hit=plotted.map(site=>{
        const [u,v]=OrbitalView.plot(api.area,site);
        return {site,distance:Math.hypot(x-u,y-v)};
      }).sort((a,b)=>a.distance-b.distance)[0];
      if(hit?.distance<19) select(hit.site);
    });
    function dismiss() {
      if(mode==="chart") dialog.close();
      else finish();
    }
    function reset() {
      cancelAnimationFrame(raf);
      if(dialog.open) dialog.close();
      setMode(""); selected=null; plotted=[];
    }
    return {
      survey:()=>open("scan"), chart:showChart, reset,
      get modal(){return dialog.open;}
    };
  }
  return {mount};
})();
