"use strict";

// The sale dialogue shared by Baba Ana and Mirko: put finds on the tray, see the offer, take the notes.
const MarketUI=(()=>{
  const element=id=>document.getElementById(id);
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className) node.className=className;
    if(text!==undefined) node.textContent=text;
    return node;
  };
  const euro=n=>"€"+n.toLocaleString("en-GB"), num=n=>n.toLocaleString("en-GB");
  const maxSlots=4, maxBills=14;
  function mount(api) {
    const dialog=element("market-dialogue"), place=element("market-place"), title=element("market-name");
    const portrait=element("market-portrait"), speech=element("market-speech");
    const stock=element("market-stock"), slots=element("market-slots"), offer=element("market-offer");
    const pay=element("market-pay"), wallet=element("market-wallet"), sell=element("market-sell");
    let dealer=null, tray=[];

    dialog.querySelector("[data-close]").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("keydown",event=>event.stopPropagation());
    dialog.addEventListener("click",event=>{
      if(event.target!==dialog) return;
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
    });
    dialog.addEventListener("close",()=>{ dealer=null; tray=[]; pay.replaceChildren(); });

    const loupe=()=>Market.level(api.state(),"loupe");
    const price=id=>Market.rate(dealer,id,loupe());
    const icon=(id,size=32)=>{
      const canvas=make("canvas","market-icon"); canvas.width=canvas.height=size; canvas.setAttribute("aria-hidden","true");
      Items.drawIcon(canvas,id);
      return canvas;
    };
    function say(key) { speech.textContent=Market.dealers[dealer][key]; }

    function render() {
      const bag=api.bag(), state=api.state(), held=Market.stock(bag);
      const onTray=id=>tray.filter(t=>t===id).length;
      stock.replaceChildren(...held.map(id=>{
        const left=bag[id]-onTray(id), value=price(id), item=Items.catalog[id];
        const li=make("li"), button=make("button","market-item");
        button.type="button"; button.dataset.rarity=item.rarity;
        button.disabled=left<=0;
        const text=make("span","market-item-text");
        text.append(make("b",null,item.name+(left>1?" × "+left:"")),make("small",null,item.rarity));
        button.append(icon(id),text,make("span","market-price"+(value?"":" none"),value?euro(value):"Not here"));
        button.addEventListener("click",()=>{
          if(!value) { say("refuse"); return; }
          if(tray.length>=maxSlots) return;
          tray.push(id); pay.replaceChildren(); render();
        });
        li.append(button);
        return li;
      }));
      if(!held.length) stock.append(make("li","market-empty","Nothing in your bag to sell."));
      slots.replaceChildren(...Array.from({length:maxSlots},(_,i)=>{
        const id=tray[i], slot=make("button","market-slot");
        slot.type="button";
        slot.setAttribute("aria-label",id?"Take "+Items.name(id)+" off the tray":"Empty tray slot");
        if(id) {
          slot.dataset.rarity=Items.catalog[id].rarity;
          slot.append(icon(id,48),make("span","market-slot-price",euro(price(id))));
          slot.addEventListener("click",()=>{ tray.splice(i,1); render(); });
        } else slot.disabled=true;
        return slot;
      }));
      const total=tray.reduce((n,id)=>n+price(id),0);
      offer.textContent=euro(total);
      sell.disabled=!tray.length;
      sell.textContent=tray.length?`Sell for ${euro(total)}`:"Sell";
      wallet.textContent=num(state.euros);
    }
    function showNotes(total) {
      const parts=Market.change(total), shown=parts.slice(0,maxBills);
      pay.replaceChildren(...shown.map((value,i)=>{
        const canvas=make("canvas","bill"+(value<5?" coin":""));
        Market.draw(canvas,value,i*3+total);
        canvas.dataset.value=value;
        canvas.style.setProperty("--i",i);
        canvas.style.setProperty("--tilt",((i%5)-2)*3.2+"deg");
        canvas.setAttribute("role","img"); canvas.setAttribute("aria-label",value+" euro "+(value<5?"coin":"note"));
        return canvas;
      }));
      if(parts.length>maxBills) pay.append(make("span","bill-more","+"+(parts.length-maxBills)+" more"));
    }
    sell.addEventListener("click",()=>{
      if(!tray.length) return;
      const total=tray.reduce((n,id)=>n+price(id),0), bag=api.bag(), state=api.state();
      for(const id of tray) bag[id]--;
      const repaid=Market.credit(state,total); state.sold+=tray.length;
      tray=[]; showNotes(total); say("thanks");
      // What went straight to the yard for a replacement explorer.
      if(repaid) speech.textContent+=` (${euro(repaid)} of it goes to Škver for the explorer${state.debt?`; ${euro(state.debt)} still owed`:", and that settles it"}.)`;
      render();
      api.sold(total);
    });
    function open(id) {
      dealer=id; tray=[];
      const info=Market.dealers[id];
      dialog.dataset.dealer=id;
      place.textContent=info.place; title.textContent=info.name;
      MarketArt.portrait(portrait,id);
      portrait.setAttribute("aria-label","Pixel portrait of "+info.name);
      pay.replaceChildren();
      speech.textContent=info.hello;
      render();
      dialog.showModal();
      dialog.scrollTop=0;
    }
    function update() { if(dialog.open) wallet.textContent=num(api.state().euros); }
    return {open,update,euro,get modal(){return dialog.open;},close:()=>{ if(dialog.open) dialog.close(); }};
  }
  return {mount,euro,num};
})();
