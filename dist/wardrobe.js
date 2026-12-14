"use strict";

// The character editor. What can be chosen comes from World.looks (hero.js).
const Wardrobe=(() => {
  const key="pixDalmatia.character.v1";
  const defaults={name:"Wayfarer",...World.looksDefaults};

  // Options shown as small pictures of your own character, and how close up.
  const pictured={hat:"head",hair:"head",beard:"head",eyes:"head",outfit:"body",cape:"body",
    build:"figure",held:"body",back:"body",companion:"friend",aura:"figure"};
  // Faces are shown head on, things on your back from behind.
  const facing={hat:-.62,hair:-.62,beard:-.66,eyes:-.66,cape:2.5,back:2.5};
  // What a picture leaves off so the choice itself can be seen.
  const bare={hat:"none",held:"none",back:"none",cape:"none",outfit:"summer"};
  const clear={hat:{held:"none",back:"none",outfit:"summer"},hair:bare,beard:bare,eyes:bare};

  function cleanName(value) {
    return typeof value==="string" ? Array.from(value.replace(/[\u0000-\u001f\u007f]/gu," ").trim()).slice(0,24).join("") : "";
  }
  function read() {
    const result={...defaults};
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if (!saved || typeof saved!=="object") return result;
      result.name=cleanName(saved.name) || defaults.name;
      for (const [field,{options}] of Object.entries(World.looks)) {
        if (typeof saved[field]==="string" && Object.hasOwn(options,saved[field])) result[field]=saved[field];
      }
    } catch { /* Direct-file and private sessions can restrict storage. */ }
    return result;
  }
  function mount(player,portrait,onSave,onOpen) {
    const $=selector=>document.querySelector(selector);
    const dialog=$("#wardrobe"), form=$("#wardrobe-form");
    const edit=$("#edit-character"), name=form.elements.heroName;
    const preview=$("#wardrobe-preview"), caption=$("#preview-name");
    const walk=$("#preview-walk"), calm=window.matchMedia("(prefers-reduced-motion: reduce)");
    const tabs=[...dialog.querySelectorAll("[role=tab]")];
    let draft, angle=-.48, frame=0, last=0, drag=null, tab="looks";
    const pictures=[], presetCards=[], legends={};

    function canvas(width,height) {
      const node=document.createElement("canvas");
      node.width=width; node.height=height; node.setAttribute("aria-hidden","true");
      return node;
    }
    for (const [field,{label,options,swatch}] of Object.entries(World.looks)) {
      const group=$("#"+field+"-options");
      const legend=document.createElement("legend"), heading=document.createElement("span"), chosen=document.createElement("output");
      heading.textContent=label; legend.append(heading,chosen); group.append(legend);
      legends[field]=chosen;
      const list=document.createElement("div");
      list.className="choice-grid "+(swatch ? "swatches" : pictured[field] ? "tiles" : "chips");
      for (const [value,entry] of Object.entries(options)) {
        const option=document.createElement("label"), input=document.createElement("input"), face=document.createElement("span");
        input.type="radio"; input.name=field; input.value=value;
        const text=document.createElement("span");
        text.textContent=entry.label; text.className="choice-name";
        option.title=entry.label;
        face.className="choice";
        if (swatch) {
          face.classList.add("swatch");
          face.style.setProperty("--dye","rgb("+swatch(entry).join(",")+")");
        } else if (pictured[field]) {
          const picture=canvas(96,pictured[field]==="head" ? 96 : 120);
          pictures.push({field,value,picture});
          face.append(picture);
        }
        face.append(text); option.append(input,face); list.append(option);
      }
      group.append(list);
    }
    for (const [id,{label,look}] of Object.entries(World.presets)) {
      const card=document.createElement("button"), picture=canvas(144,168), text=document.createElement("span");
      card.type="button"; card.className="preset"; card.dataset.preset=id;
      text.textContent=label; card.append(picture,text);
      card.addEventListener("click",()=>wear(look));
      $("#preset-options").append(card);
      presetCards.push({card,picture,look});
    }

    function draw() {
      const time=calm.matches ? 0 : performance.now()/1000;
      portrait(preview,draft,angle,{time,moving:walk.getAttribute("aria-pressed")==="true",crop:"stage"});
    }
    // Only the open tab is painted: a tab holds a dozen or two small figures.
    function paintChoices() {
      if (tab==="looks") {
        for (const {picture,look} of presetCards) portrait(picture,look,-.48,{crop:"figure"});
        return;
      }
      for (const {field,value,picture} of pictures) {
        if (picture.closest("[role=tabpanel]").hidden) continue;
        portrait(picture,{...draft,companion:"none",aura:"none",...clear[field],[field]:value},facing[field] ?? -.48,
          {crop:pictured[field]});
      }
    }
    function sync() {
      for (const field of Object.keys(World.looks)) {
        form.elements[field].value=draft[field];
        legends[field].textContent=World.looks[field].options[draft[field]].label;
      }
      $("#capeColor-options").hidden=draft.cape==="none";
      for (const {card,look} of presetCards) {
        card.setAttribute("aria-pressed",String(Object.keys(World.looks).every(f=>draft[f]===look[f])));
      }
      // Say why a choice made here cannot be seen yet, and offer the way out.
      for (const note of dialog.querySelectorAll(".wardrobe-note")) {
        const panel=note.parentElement.id;
        const hides=panel==="panel-face" && (draft.hat==="plume" ? "Your plumed helm covers your face and hair." :
          draft.hat==="hood" || draft.hat==="galea" ? "Your headwear hides most of your hair." : "");
        note.hidden=!hides;
        if (!hides) continue;
        const off=document.createElement("button");
        off.type="button"; off.textContent="Take it off";
        off.addEventListener("click",()=>wear({hat:"none"}));
        note.replaceChildren(hides+" ",off);
      }
    }
    function refresh() { sync(); draw(); paintChoices(); }
    function wear(look) { Object.assign(draft,look); refresh(); }
    function show(next,focus) {
      tab=next;
      for (const button of tabs) {
        const on=button.dataset.tab===next;
        button.setAttribute("aria-selected",String(on));
        button.tabIndex=on ? 0 : -1;
        $("#panel-"+button.dataset.tab).hidden=!on;
        if (on && focus) button.focus();
        if (on) button.scrollIntoView({block:"nearest",inline:"nearest"});
      }
      $(".wardrobe-panels").scrollTop=0;
      paintChoices();
    }
    // The preview breathes and walks while the editor is open.
    function animate(now) {
      if (!dialog.open) { frame=0; return; }
      if (now-last>60 && !calm.matches) { last=now; draw(); }
      frame=requestAnimationFrame(animate);
    }

    for (const button of tabs) button.addEventListener("click",()=>show(button.dataset.tab));
    $(".wardrobe-tabs").addEventListener("keydown",event=>{
      const step=event.key==="ArrowRight" ? 1 : event.key==="ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const at=tabs.findIndex(button=>button.dataset.tab===tab);
      show(tabs[(at+step+tabs.length)%tabs.length].dataset.tab,true);
    });
    edit.addEventListener("click",()=>{
      if (!onOpen()) return;
      draft={...player.appearance}; angle=-.48;
      name.value=draft.name; name.setCustomValidity("");
      caption.textContent=draft.name;
      walk.setAttribute("aria-pressed","false");
      sync();
      dialog.showModal();
      show(tab); draw();
      frame ||= requestAnimationFrame(animate);
    });
    name.addEventListener("input",()=>{
      draft.name=cleanName(name.value);
      name.setCustomValidity(draft.name ? "" : "Enter a name for your character.");
      caption.textContent=draft.name || "…";
    });
    form.addEventListener("change",event=>{
      const field=event.target.name;
      if (!Object.hasOwn(World.looks,field)) return;
      draft[field]=event.target.value; refresh();
    });
    for (const [id,turn] of [["turn-left",-1],["turn-right",1]]) {
      document.getElementById(id).addEventListener("click",()=>{ angle+=turn*Math.PI/4; draw(); });
    }
    preview.addEventListener("pointerdown",event=>{
      if (event.button>0) return;
      drag={id:event.pointerId,x:event.clientX};
      preview.setPointerCapture(event.pointerId);
    });
    preview.addEventListener("pointermove",event=>{
      if (drag?.id!==event.pointerId) return;
      angle+=(event.clientX-drag.x)*.018; drag.x=event.clientX; draw();
    });
    preview.addEventListener("lostpointercapture",()=>{ drag=null; });
    walk.addEventListener("click",()=>{
      walk.setAttribute("aria-pressed",String(walk.getAttribute("aria-pressed")!=="true")); draw();
    });
    $("#wardrobe-random").addEventListener("click",()=>{
      const any=list=>list[Math.floor(Math.random()*list.length)];
      wear(Object.fromEntries(Object.entries(World.looks).map(([field,{options}])=>[field,any(Object.keys(options))])));
    });
    form.addEventListener("submit",event=>{
      event.preventDefault();
      draft.name=cleanName(name.value);
      if (!draft.name) { name.setCustomValidity("Enter a name for your character."); name.reportValidity(); return; }
      player.appearance={...draft};
      try { localStorage.setItem(key,JSON.stringify(draft)); $("#storage-note").hidden=true; }
      catch { $("#storage-note").hidden=false; }
      onSave(); dialog.close();
    });
    dialog.querySelector(".wardrobe-close").addEventListener("click",()=>dialog.close());
    $("#wardrobe-cancel").addEventListener("click",()=>dialog.close());
    return dialog;
  }
  return {read,mount};
})();
