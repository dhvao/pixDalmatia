"use strict";

const Wardrobe=(() => {
  const key="pixDalmatia.character.v1";
  const defaults={name:"Wayfarer",hat:"plume",cloak:"harbour",light:"tide"};
  const choices={hat:World.headwear,cloak:World.cloaks,light:World.lights};

  function cleanName(value) {
    return typeof value==="string" ? Array.from(value.replace(/[\u0000-\u001f\u007f]/gu," ").trim()).slice(0,24).join("") : "";
  }
  function read() {
    const result={...defaults};
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if (!saved || typeof saved!=="object") return result;
      result.name=cleanName(saved.name) || defaults.name;
      for (const [field,options] of Object.entries(choices)) {
        if (typeof saved[field]==="string" && Object.hasOwn(options,saved[field])) result[field]=saved[field];
      }
    } catch { /* Direct-file and private sessions can restrict storage. */ }
    return result;
  }

  function mount(player,portrait,onSave,onOpen) {
    const dialog=document.querySelector("#wardrobe"), form=document.querySelector("#wardrobe-form");
    const edit=document.querySelector("#edit-character"), name=form.elements.heroName;
    const preview=document.querySelector("#wardrobe-preview"), caption=document.querySelector("#preview-name");
    let draft,angle;
    for (const [field,options] of Object.entries(choices)) {
      const group=document.querySelector("#"+field+"-options");
      const list=document.createElement("div");
      list.className="wardrobe-choices";
      for (const [value,entry] of Object.entries(options)) {
        const label=document.createElement("label"), input=document.createElement("input");
        input.type="radio"; input.name=field; input.value=value;
        const chip=document.createElement("span");
        chip.textContent=field==="hat" ? entry : entry.label;
        if (field!=="hat") {
          const dye=field==="cloak" ? entry.coat : entry.material;
          chip.style.setProperty("--dye","rgb("+dye.color.join(",")+")");
          chip.className="dye-choice";
        }
        label.append(input,chip); list.append(label);
      }
      group.append(list);
    }
    function draw() { portrait(preview,draft,angle); }
    edit.addEventListener("click",()=>{
      if (!onOpen()) return;
      draft={...player.appearance}; angle=-.48;
      name.value=draft.name; name.setCustomValidity("");
      for (const field of Object.keys(choices)) form.elements[field].value=draft[field];
      caption.textContent=draft.name;
      dialog.showModal(); draw();
    });
    name.addEventListener("input",()=>{
      draft.name=cleanName(name.value);
      name.setCustomValidity(draft.name ? "" : "Enter a name for your character.");
      caption.textContent=draft.name || "…";
    });
    form.addEventListener("change",event=>{
      const field=event.target.name;
      if (!Object.hasOwn(choices,field)) return;
      draft[field]=event.target.value; draw();
    });
    for (const [id,turn] of [["turn-left",-1],["turn-right",1]]) {
      document.getElementById(id).addEventListener("click",()=>{ angle+=turn*Math.PI/4; draw(); });
    }
    form.addEventListener("submit",event=>{
      event.preventDefault();
      draft.name=cleanName(name.value);
      if (!draft.name) { name.setCustomValidity("Enter a name for your character."); name.reportValidity(); return; }
      player.appearance={...draft};
      try { localStorage.setItem(key,JSON.stringify(draft)); document.querySelector("#storage-note").hidden=true; }
      catch { document.querySelector("#storage-note").hidden=false; }
      onSave(); dialog.close();
    });
    dialog.querySelector(".wardrobe-close").addEventListener("click",()=>dialog.close());
    document.querySelector("#wardrobe-cancel").addEventListener("click",()=>dialog.close());
    return dialog;
  }
  return {read,mount};
})();
