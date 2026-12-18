"use strict";

const NewsDesk=(()=>{
  const issues=[];
  const covered=new Map();
  const damage=new Map();
  const pending=new Map();
  let unread=0, serial=0;

  function reset() {
    issues.length=0;
    damage.clear();
    covered.clear();
    pending.clear();
    unread=0; serial=0;
  }

  function record(area,story) {
    let seen=covered.get(area);
    if(!seen) covered.set(area,seen=new Set());
    if(seen.has(story.index)) return;
    seen.add(story.index);
    let batch=pending.get(area);
    if(!batch) pending.set(area,batch=[]);
    batch.push(story);
  }

  function publish(issue) {
    const edition={...issue,number:++serial};
    issues.unshift(edition);
    if(issues.length>30) issues.pop();
    unread++;
    return edition;
  }

  function flush(area,photograph) {
    const batch=pending.get(area);
    if(!batch) return [];
    pending.delete(area);
    const editions=[];
    const city=area===Split?"Split":"Zagreb";
    const totals=new Map();
    const major=batch.filter(event=>event.headline);
    for(const source of ["player","patrol"]) {
      const events=batch.filter(event=>event.source===source && !event.quiet);
      if(!events.length) continue;
      const tally=damage.get(source) ?? {total:0,leads:new Map()};
      const total=tally.total+events.length;
      const milestone=Math.floor(total/5)>Math.floor(tally.total/5);
      if(milestone) {
        totals.set(source,total);
        if(!major.some(event=>event.source===source)) {
          const views=[tally.leads.get(area) ?? events[0],events.at(-1)];
          const subjects=Math.hypot(views[0].x-views[1].x,views[0].y-views[1].y)<4?[views[1]]:views;
          const player=source==="player";
          editions.push(publish({city,tag:"BREAKING NEWS",
            headline:player?"Lunatic on the Loose":"Air Strikes Leave Streets in Ruins",
            text:player?`${total} buildings have been destroyed so far. Emergency crews in ${city} are searching the damaged streets.`
              : `${total} buildings have been lost during fighter patrols. Crews in ${city} are checking the impact sites.`,
            photos:subjects.map(photograph),response:player}));
        }
        tally.leads.clear();
      }
      if(total%5 && !tally.leads.has(area)) tally.leads.set(area,milestone?events.at(-1):events[0]);
      tally.total=total;
      damage.set(source,tally);
    }
    for(const event of major) {
      const collateral=event.source==="patrol";
      const total=totals.get(event.source);
      totals.delete(event.source);
      const report=event.story ?? (collateral?`${event.name} collapsed during the air response. Crews are assessing the surrounding streets.`
        : `${event.name} has collapsed. Emergency crews are on scene.`);
      const text=report+(total?` The number of buildings lost has reached ${total}.`:"");
      editions.push(publish({city,tag:"SPECIAL EDITION",headline:event.headline,text,
        photos:[photograph(event)],response:event.source==="player" && !event.quiet}));
    }
    return editions;
  }

  function alien(photos) {
    return publish({city:"Split",tag:"TELEGRIN · SPECIAL EDITION",headline:"A Black Hole Over Marjan",
      text:"An unidentified craft was seen above Telegrin moments before a black hole opened. The ridge collapsed and fires broke out around the crater. Crews are responding on Marjan.",
      photos,response:false});
  }

  function mount(onOpen,onClose) {
    const panel=document.querySelector("#news"), toggle=document.querySelector("#news-toggle");
    const badge=document.querySelector("#news-count"), select=document.querySelector("#news-editions");
    const article=document.querySelector("#news-front-page"), empty=document.querySelector("#news-empty");
    const close=document.querySelector("#news-close");
    let selected=0, rendered=-1;
    const flash=mountFlash(number=>{ setOpen(true); if(!panel.hidden) { selected=number; select.value=String(number); drawIssue(); } });

    function drawIssue() {
      const issue=issues.find(edition=>edition.number===selected) ?? issues[0];
      article.hidden=!issue; empty.hidden=Boolean(issue); select.parentElement.hidden=!issue;
      if(!issue) { article.replaceChildren(); return; }
      selected=issue.number;
      const element=(tag,value,cls)=>{
        const node=document.createElement(tag);
        if(cls) node.className=cls;
        node.textContent=value;
        return node;
      };
      const photos=element("div","","news-photos");
      for(const photo of issue.photos) {
        const figure=document.createElement("figure"), image=new Image();
        image.src=photo.src; image.alt=photo.caption;
        figure.append(image,element("figcaption",photo.caption));
        photos.append(figure);
      }
      article.replaceChildren(element("div","The Dalmatian Dispatch","news-masthead"),
        element("p",`${issue.city.toUpperCase()}  /  EDITION ${String(issue.number).padStart(2,"0")}   ·   ${issue.tag}`,"news-dateline"),
        element("h3",issue.headline),photos,element("p",issue.text,"news-copy"));
    }

    function refresh() {
      if(!issues.length) flash.hide();
      badge.textContent=unread>9?"9+":String(unread);
      badge.hidden=!unread;
      // Greyed out until there is something to read.
      toggle.disabled=!issues.length;
      toggle.title=issues.length?"News (N)":"No news yet";
      toggle.setAttribute("aria-label",unread?`News, ${unread} unread`:issues.length?"News":"News, nothing yet");
      if(panel.hidden || rendered===serial) return;
      rendered=serial;
      select.replaceChildren(...issues.map(issue=>{
        const option=document.createElement("option");
        option.value=String(issue.number);
        option.textContent=issue.headline;
        return option;
      }));
      drawIssue();
      if(selected) select.value=String(selected);
    }

    function setOpen(open,focus=true) {
      if(open===!panel.hidden) return;
      if(open && (!issues.length || !onOpen())) return;
      panel.hidden=!open;
      toggle.setAttribute("aria-expanded",String(open));
      if(open) {
        flash.hide();
        panel.showModal();
        unread=0; selected=issues[0]?.number ?? 0; rendered=-1;
        refresh();
        panel.scrollTop=0;
        close.focus({preventScroll:true});
      } else {
        panel.close();
        const next=onClose() ?? toggle;
        if(focus) next.focus({preventScroll:true});
      }
    }

    toggle.addEventListener("click",()=>setOpen(panel.hidden));
    close.addEventListener("click",()=>setOpen(false));
    panel.addEventListener("cancel",event=>{ event.preventDefault(); setOpen(false); });
    select.addEventListener("change",()=>{ selected=Number(select.value); drawIssue(); });
    refresh();
    // Just printed: a card at the top of the screen, while the town goes on.
    function announce(editions) {
      refresh();
      if(panel.hidden && editions.length) flash.show(editions.at(-1),unread-1);
    }
    return {refresh,setOpen,announce,get open() {return !panel.hidden;}};
  }

  // The card for a new edition. Tap it to read; ×, a flick sideways or up, or
  // simply leaving it be puts it away. It never takes the focus or the game.
  function mountFlash(read) {
    const card=document.querySelector("#news-flash"), open=document.querySelector("#news-flash-read");
    const photo=document.querySelector("#news-flash-photo"), tag=document.querySelector("#news-flash-tag");
    const headline=document.querySelector("#news-flash-headline"), more=document.querySelector("#news-flash-more");
    const time=document.querySelector("#news-flash-time");
    let number=0, from=null, dragged=false, leaving=0;
    const settle=()=>{ card.style.translate=""; card.style.opacity=""; from=null; delete card.dataset.held; };
    function hide() { clearTimeout(leaving); card.hidden=true; delete card.dataset.leaving; settle(); }
    function dismiss(dx=0,dy=-1) {
      if(card.hidden || card.dataset.leaving) return;
      card.dataset.leaving="true";
      card.style.translate=`${dx*110}% ${dy*40}px`; card.style.opacity="0";
      leaving=setTimeout(hide,220);
    }
    function show(issue,others) {
      hide();
      number=issue.number;
      const picture=issue.photos.find(Boolean);
      photo.hidden=!picture;
      if(picture) photo.src=picture.src;
      tag.textContent=issue.tag;
      headline.textContent=issue.headline;
      more.textContent=others>0?`Tap to read · ${others} more unread`:"Tap to read";
      card.hidden=false;
      // Start the countdown over for each new card.
      time.style.animation="none"; void time.offsetWidth; time.style.animation="";
    }
    open.addEventListener("click",()=>{ if(!dragged) read(number); });
    document.querySelector("#news-flash-close").addEventListener("click",()=>dismiss());
    time.addEventListener("animationend",()=>dismiss());
    card.addEventListener("pointerdown",event=>{
      dragged=false;
      if(event.target.id==="news-flash-close") return;
      from={x:event.clientX,y:event.clientY,id:event.pointerId}; card.dataset.held="true";
    });
    card.addEventListener("pointermove",event=>{
      if(!from || event.pointerId!==from.id) return;
      const dx=event.clientX-from.x, dy=Math.min(0,event.clientY-from.y);
      if(!dragged && Math.hypot(dx,dy)<8) return;
      if(!dragged) { dragged=true; card.setPointerCapture(from.id); }
      card.style.translate=`${dx}px ${dy}px`;
      card.style.opacity=String(Math.max(.25,1-Math.hypot(dx,dy)/220));
    });
    for(const type of ["pointerup","pointercancel"]) card.addEventListener(type,event=>{
      if(!from || event.pointerId!==from.id) return;
      const dx=event.clientX-from.x, dy=event.clientY-from.y;
      if(type==="pointerup" && dragged && Math.abs(dx)>70) dismiss(Math.sign(dx),0);
      else if(type==="pointerup" && dragged && dy<-40) dismiss();
      else settle();
      if(from) { from=null; delete card.dataset.held; }
    });
    return {show,hide};
  }

  return {issues,record,flush,alien,reset,mount};
})();
