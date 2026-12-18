"use strict";

const SalvageUI=(()=>{
  const element=id=>document.getElementById(id);
  const put=(node,text)=>{ if(node.textContent!==text) node.textContent=text; };
  const create=(tag,text)=>{ const node=document.createElement(tag); if(text) node.textContent=text; return node; };
  function mount(api) {
    const journal=element("quest-log"), catalogue=element("ship-catalogue"), dialogue=element("fisherman-dialogue");
    const journalToggle=element("quest-toggle"), jobs=element("quest-jobs"), questRoute=element("quest-route");
    const blueprint=element("ship-preview"), designs=element("ship-designs"), order=element("ship-order"), outfit=element("ship-outfit");
    const surface=element("salvage-surface"), surfaceName=element("salvage-title"), surfaceStatus=element("salvage-status");
    const primary=element("salvage-action"), secondary=element("salvage-secondary"), toast=element("salvage-toast"), scope=element("salvage-scope");
    const radarToggle=element("salvage-radar-toggle"), orbitalChart=element("salvage-orbital");
    const xray=element("dive-xray"), xrayValue=element("dive-xray-value");
    const dive=element("dive-view"), ocean=element("dive-canvas"), stick=element("dive-stick");
    const air=element("dive-oxygen"), airValue=element("dive-air-value"), depth=element("dive-depth");
    const diveName=element("dive-name"), hint=element("dive-hint");
    const collect=element("dive-action"), collectLabel=element("dive-action-label");
    const ascend=element("dive-ascend"), diveBag=element("dive-bag");
    const tabHull=element("tab-hull"), tabUpgrades=element("tab-upgrades"), panelHull=element("catalogue-hull"), panelUpgrades=element("catalogue-upgrades");
    const upgradeList=element("upgrade-list"), catalogueWallet=element("catalogue-wallet"), shipDetail=element("ship-detail"), shipBuilt=element("ship-built");
    const questWallet=element("quest-wallet"), bagWallet=element("inventory-wallet");
    const debtChips=[element("debt-chip"),...["inventory-wallet","quest-wallet","catalogue-wallet","market-wallet"].map(id=>{
      const chip=document.createElement("span");
      chip.className="debt-chip"; chip.hidden=true;
      element(id).before(chip);
      return chip;
    })];
    debtChips[0].addEventListener("click",()=>Salvage.tell(api.state(),
      `€${MarketUI.num(api.state().debt ?? 0)} still owed to Škver for the explorer. It comes out of your next sales.`));
    const accept=element("fisherman-accept"), speech=element("fisherman-speech"), portrait=element("fisherman-portrait");
    const keys=new Set();
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let selection=0, customOutfit=false, angle=-.26, pointer=null, stickX=0, stickY=0, journalKey="", actor=null, focusedDive=false, rebuilding=false;
    let reply=null, lastDiveFrame=-Infinity, lastDivePhase=null, lastScopeFrame=-Infinity;

    for(const dialog of [journal,catalogue,dialogue]) {
      dialog.querySelector("[data-close]").addEventListener("click",()=>dialog.close());
      dialog.addEventListener("keydown",event=>event.stopPropagation());
      dialog.addEventListener("click",event=>{
        if(event.target!==dialog) return;
        const r=dialog.getBoundingClientRect();
        if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
      });
    }
    journal.addEventListener("close",()=>journalToggle.setAttribute("aria-expanded","false"));
    journalToggle.addEventListener("click",()=>openJournal());
    function openJournal() {
      if(api.state().phase!=="deck") return;
      updateJournal();
      journal.showModal();
      journalToggle.setAttribute("aria-expanded","true");
    }
    function updateJournal() {
      const s=api.state(), w=api.works(), boat=api.boat(), bag=api.bag();
      const built=w.launched, board=boat.afloat || s.boarded, key=bag.palaceKey>0;
      const returns=Salvage.surveySites.filter(site=>s.found.has(site)).length;
      const recovered=Salvage.surveySites.reduce((n,site)=>n+site.loot.length-Salvage.remaining(s,site),0);
      const lost=boat.launched && boat.sink>0, rebuilding=w.autopilot && !w.launched;
      const steps=[
        lost || rebuilding?["Replace your explorer at Škver",rebuilding?
          `The yard is building your replacement: ${w.placed} of ${Works.sections.length} assemblies fitted. She launches herself when she is done.`:
          `She went down with every fitting aboard. Go to the crane post at Brodosplit and rebuy her for €${MarketUI.num(Market.rebuildPrice)}. What you cannot pay is owed to the yard and comes out of your next sales.`,
          false,"yard"]:
        ["Build an explorer at Škver",w.phase==="quiet"?
          "Go to the crane post at Brodosplit. Open the catalogue, choose a design and place your order. Every design includes a hydraulic crane and a two-seat submersible.":
          built?`${Works.designs[w.design].name} is afloat.`:
          w.phase==="complete"?"Walk to both bollards on the quayside and cast off the lines.":
          `Fitted ${w.placed} of ${Works.sections.length} assemblies. Pick up each load at the marked pad and lower it onto the outlined seat. When the hull is finished, cast off both lines.`,
          built,w.phase==="quiet" || !["complete","launching"].includes(w.phase)?"yard":"lines"],
        ["Board your explorer","Use the gangway at Škver after the launch.",board,"board"],
        ["Visit Mate at Rt Marjan","Look for Mate having an espresso at the lookout on Marjan’s western tip. He has an old radar you can fit to the explorer.",s.deal,"mate"],
        ["Fit the radar","Return to your explorer and select Fit salvage radar at the helm. The green sweep shows how far it can read the seabed.",s.radar,"board"],
        ["Search the coast for salvage",returns?
          "The radar has logged a return. Set a course to the mark, launch the submersible and descend. Approach a find and use Recover. Surface while you still have air.":
          "Check Kaštela Bay just west of Škver or sail toward the Split Channel. The radar records each return as you pass within range. Follow one to put the submersible in the water.",recovered,"search"],
        ["Sell a find to Baba Ana","Carry your Roman finds to the market at Pazar, east of the Silver Gate. Baba Ana pays fair euros for everyday finds. The finest pieces are not for her table.",s.sold>0,"ana",true],
        ["Fit an explorer upgrade","The catalogue at the crane post in Škver sells hull armour, sonar, air tanks, thrusters and more. Pay with the euros you have earned.",Object.values(s.upgrades).some(v=>v>0),"yard",true],
        ["Launch Resnik-1",s.orbital.phase==="unfunded"?
          "Once your explorer is launched, fund a seabed satellite in the Škver catalogue. Visit the launch platform beside Split Airport when it is ready.":
          s.orbital.scanned?"The orbital chart is available aboard your explorer. Use an X-ray pulse at the seabed.":
          "Visit the Resnik Launch Complex beside Split Airport to launch the satellite.",s.orbital.scanned,"yard",true],
        ["Visit Mirko at Vila Plevna","In the city centre, on Livanjska, Mirko runs an auction house for the very fine pieces. Rare and mythic finds fetch their best price there.",s.mirko,"mirko",true],
        ["Recover the Palace Key","Search Emperor’s Anchorage. Look for a legendary return inside the drowned sanctuary, in the Split Channel. Use the lamp and avoid the old nets.",key,"key"],
        ["Turn the key at the Peristil","Return to Split and take the recovered key to the stone keyhole. Get ready for what waits in the old palace.",api.realm(),"palace"]
      ];
      const next=steps.findIndex(step=>!step[2] && !step[4]);
      const signature=JSON.stringify([steps,s.paid,s.deal,Salvage.recoverable(bag),recovered,returns,s.dives,s.euros,s.sold,s.debt]);
      if(signature===journalKey) return;
      journalKey=signature;
      jobs.replaceChildren(...steps.map(([title,detail,done],i)=>{
        const li=create("li"), glyph=create("span",done?"✓":i===next?"▸":"·"), copy=create("div");
        glyph.className="quest-step-index"; glyph.setAttribute("aria-hidden","true");
        li.dataset.status=done?"done":i===next?"active":"later";
        if(i===next) li.setAttribute("aria-current","step");
        copy.append(create("strong",title),create("p",detail));
        li.append(glyph,copy);
        return li;
      }));
      const route=steps[next]?.[3];
      questRoute.hidden=!route;
      questRoute.dataset.route=route ?? "";
      put(questRoute,({yard:"Walk to crane post",lines:"Find the next mooring line",board:"Find my explorer",mate:"Route to Mate",search:"Head to a salvage site",key:"Head to Emperor’s Anchorage",palace:"Return to the Peristil",ana:"Walk to Baba Ana",mirko:"Walk to Vila Plevna"})[route] ?? "");
      put(element("quest-mark"),`${steps.filter(step=>step[2]).length} / ${steps.length} objectives`);
      put(element("quest-radar-log"),`${returns} returns · ${s.dives} dives · ${recovered} finds`+(s.debt>0?` · €${num(s.debt)} owed to Škver`:""));
      element("quest-radar-log").hidden=!s.radar;
      element("quest-resnik-route").hidden=s.orbital.phase!=="ready";
      const favour=element("quest-favour");
      favour.hidden=!s.deal;
      put(element("quest-favour-note"),s.paid?"Mate accepted your find.":
        "If you have a Roman find to spare, take it to Mate at Rt Marjan. Keep the Palace Key for the Peristil.");
      element("quest-favour-route").hidden=s.paid;
    }
    function routeTo(route) {
      journal.close();
      api.route(route);
    }
    questRoute.addEventListener("click",()=>routeTo(questRoute.dataset.route));
    element("quest-resnik-route").addEventListener("click",()=>routeTo("orbital"));
    element("quest-favour-route").addEventListener("click",()=>routeTo("mate"));

    function drawPreview() {
      SalvageView.preview(blueprint,selection,angle,Number(outfit.value));
      for(const button of designs.children) button.setAttribute("aria-pressed",String(Number(button.dataset.design)===selection));
      if(rebuilding) {
        const quote=Market.rebuildQuote(api.state().euros), name=Works.designs[selection].name;
        put(order,quote.owed?`Rebuild ${name} · €${num(quote.paid)} now, €${num(quote.owed)} owed`:`Rebuild ${name} · €${num(quote.price)}`);
      } else put(order,"Order "+Works.designs[selection].name);
      put(shipDetail,Works.designs[selection].name+" · "+Works.designs[selection].detail);
    }
    const num=n=>MarketUI.num(n);
    function showTab(name) {
      const hull=name==="hull";
      tabHull.setAttribute("aria-selected",String(hull)); tabUpgrades.setAttribute("aria-selected",String(!hull));
      panelHull.hidden=!hull; panelUpgrades.hidden=hull;
      if(hull) drawPreview(); else renderUpgrades();
    }
    tabHull.addEventListener("click",()=>showTab("hull"));
    tabUpgrades.addEventListener("click",()=>showTab("upgrades"));
    function renderUpgrades() {
      const s=api.state(), unlocked=Salvage.upgradesUnlocked(api.boat());
      put(catalogueWallet,num(s.euros));
      const lost=api.boat().launched && api.boat().sink;
      put(element("upgrade-lede"),unlocked?
        "Sell finds to Baba Ana at Pazar or Mirko at Vila Plevna. Explorer fittings are installed here at the yard. Fittings go down with her if she sinks.":
        lost?"Your explorer is on the bottom with every fitting she carried. Rebuild her from the Hull tab first.":
        "Build your explorer and cast off both mooring lines at Škver to unlock purchases.");
      upgradeList.replaceChildren(...Market.upgrades.map(u=>{
        const level=Market.level(s,u.id), tiers=u.prices.length, maxed=level>=tiers, price=Market.cost(s,u.id);
        const li=create("li"), icon=create("canvas"), info=create("div"), buy=create("div"), pips=create("div"), button=create("button");
        li.className="upgrade"; li.dataset.maxed=String(maxed);
        icon.className="upgrade-icon"; icon.setAttribute("aria-hidden","true");
        Market.drawUpgradeIcon(icon,u.id);
        info.className="upgrade-info";
        const effect=create("p"); effect.className="upgrade-effect";
        const now=create("span",u.values[level]+u.unit); now.className="now";
        effect.append(create("small",u.effect+" "),now);
        if(!maxed) { const next=create("span",u.values[level+1]+u.unit); next.className="next"; effect.append(" → ",next); }
        const text=create("p",u.text); text.className="upgrade-text";
        info.append(create("h4",u.name),text,effect);
        buy.className="upgrade-buy";
        pips.className="upgrade-pips"; pips.setAttribute("aria-label",`Tier ${level} of ${tiers}`);
        for(let i=0;i<tiers;i++) { const pip=create("i"); if(i<level) pip.className="on"; pips.append(pip); }
        button.type="button";
        if(maxed) { button.textContent="Fully fitted"; button.disabled=true; }
        else {
          button.textContent="Fit for "; const cost=create("b","€"+price); button.append(cost);
          button.disabled=!unlocked || s.euros<price;
        }
        const short=unlocked && !maxed && s.euros<price;
        buy.append(pips,button);
        if(short) { const need=create("small","Need €"+(price-s.euros)+" more"); need.className="upgrade-need"; buy.append(need); }
        button.addEventListener("click",()=>{ if(api.buyUpgrade(u.id)) renderUpgrades(); });
        li.append(icon,info,buy);
        return li;
      }));
      const li=create("li"), icon=create("canvas"), info=create("div"), controls=create("div"), button=create("button");
      li.className="upgrade orbital-upgrade";
      icon.className="upgrade-icon"; icon.setAttribute("aria-hidden","true");
      OrbitalView.icon(icon);
      info.className="upgrade-info"; controls.className="upgrade-buy";
      const phase=s.orbital.phase, available=phase==="unfunded";
      info.append(create("h4","Resnik-1 seabed satellite"),create("p",available?
        "Fund a launch pad at Split Airport. Once in orbit, Resnik-1 charts distant wrecks and unlocks the sub’s X-ray pulse.":
        phase==="orbit"?"Open the seabed chart aboard your explorer. Use an X-ray pulse while diving.":
        "Visit the Resnik Launch Complex beside Split Airport to launch the satellite."));
      put(button,available?`Buy for €${num(Orbital.price)}`:phase==="orbit"?"In orbit":"Walk to launch complex");
      button.type="button"; button.id="orbital-purchase";
      button.disabled=available && (!unlocked || s.euros<Orbital.price) || phase==="orbit";
      button.addEventListener("click",()=>{
        if(available && !Salvage.upgradesUnlocked(api.boat())) return;
        catalogue.close();
        if(available) api.buyOrbital();
        else api.route("orbital");
      });
      controls.append(button);
      if(available && unlocked && s.euros<Orbital.price) {
        const need=create("small","Need €"+num(Orbital.price-s.euros)+" more");
        need.className="upgrade-need"; controls.append(need);
      }
      li.append(icon,info,controls); upgradeList.prepend(li);
    }
    for(const [i,design] of Works.designs.entries()) {
      const button=create("button"), disc=create("i"), label=create("span",design.name);
      button.type="button"; button.dataset.design=i;
      button.title=design.name+" · "+design.detail; button.setAttribute("aria-label",design.name+", "+design.detail);
      button.style.setProperty("--swatch",`rgb(${design.color.join(",")})`);
      button.style.setProperty("--trim",`rgb(${design.trim.join(",")})`);
      button.append(disc,label);
      button.addEventListener("click",()=>{
        selection=i;
        if(!customOutfit) outfit.value=String(i);
        drawPreview();
      });
      designs.append(button);
      outfit.add(new Option(design.outfit,String(i)));
    }
    outfit.addEventListener("change",()=>{ customOutfit=true; drawPreview(); });
    element("ship-turn-left").addEventListener("click",()=>{ angle-=Math.PI/8; drawPreview(); });
    element("ship-turn-right").addEventListener("click",()=>{ angle+=Math.PI/8; drawPreview(); });
    order.addEventListener("click",()=>{
      catalogue.close();
      if(rebuilding) api.rebuild(selection,Number(outfit.value));
      else api.order(selection,Number(outfit.value));
    });
    // "rebuild" opens the hull tab again for a lost explorer, priced.
    function openCatalogue(mode) {
      const w=api.works(), boat=api.boat();
      rebuilding=mode==="rebuild" && boat.launched && boat.sink>0;
      const built=w.phase!=="quiet" && !rebuilding;
      if(built || rebuilding) { selection=w.design; outfit.value=String(w.outfit); customOutfit=w.outfit!==w.design; }
      order.hidden=built; shipBuilt.hidden=!built;
      put(shipBuilt,"Your explorer is built. Fit upgrades from the next tab.");
      for(const button of designs.children) button.disabled=built;
      outfit.disabled=built;
      put(catalogueWallet,num(api.state().euros));
      put(element("catalogue-title"),rebuilding?"Replacement explorer":"Explorer catalogue");
      showTab(built?"upgrades":"hull");
      catalogue.showModal();
    }

    function conversation(mode) {
      reply=mode;
      const s=api.state(), treasure=Salvage.recoverable(api.bag());
      const [words,label]=mode==="noBoat"?
        ["Come back when you have an explorer, eh? I’ve got something that’ll help you on the water.","See you, Mate"]:
        mode==="handoff"?
        ["Evo. Here’s the radar. It used to find my nets in a squall. Fit it to your mast and see what else it turns up.","Take Mate’s radar"]:
        mode==="repayment"?
        ["One thing before you go. If you find a Roman treasure you can spare, bring it back as repayment. If you’d rather keep it, that’s fine. You know where I take my coffee.","See you, Mate"]:
        mode==="keep"?
        ["You should enjoy that treasure. I’m old, and one good find is plenty for me.","See you, Mate"]:
        mode==="thanks"?
        ["I’ll put your find on my windowsill. My grandson will think I pulled it up myself.","See you, Mate"]:
        treasure?[s.paid?"You brought another treasure?":`You found a ${Items.name(treasure).toLowerCase()}? I’d take that for the radar, if you can part with it.`,`Give ${Items.name(treasure)}`]:
        [s.paid?"You should enjoy the rest of that treasure. One good find is plenty for me.":"Any luck out there? I’ll be on this quay if you find something you can spare.","Leave"];
      put(speech,words); put(accept,label);
      SalvageView.matePortrait(portrait,mode==="handoff",mode==="repayment" || s.paid);
    }
    function talk() {
      conversation(api.state().deal?"visit":api.boat().launched && !api.boat().sink?"handoff":"noBoat");
      dialogue.showModal();
    }
    accept.addEventListener("click",()=>{
      if(reply==="handoff") {
        api.trade();
        if(api.state().deal) conversation("repayment");
      } else if(reply==="visit" && Salvage.recoverable(api.bag())) {
        if(api.state().paid) conversation("keep");
        else if(api.trade()) conversation("thanks");
      } else dialogue.close();
    });
    primary.addEventListener("click",()=>actor?.run());
    secondary.addEventListener("click",()=>actor?.secondary?.run());
    collect.addEventListener("click",()=>api.collect());
    ascend.addEventListener("click",()=>api.ascend());
    orbitalChart.addEventListener("click",()=>api.orbitalChart());
    xray.addEventListener("click",()=>api.ping());
    diveBag.addEventListener("click",()=>api.inventory());
    radarToggle.addEventListener("click",()=>{
      const s=api.state();
      if(!s.radar || s.phase!=="deck" || !api.boat().afloat) return;
      s.radarOff=!s.radarOff;
      Salvage.tell(s,s.radarOff?"Salvage radar off.":"Salvage radar online.");
    });
    function updateSurface(time) {
      const s=api.state(), next=api.surface();
      actor=next;
      if(surface.hidden===Boolean(next)) surface.hidden=!next;
      radarToggle.hidden=!next || !s.radar || s.phase!=="deck";
      orbitalChart.hidden=!next || !s.orbital.scanned || s.phase!=="deck";
      if(!radarToggle.hidden) put(radarToggle,s.radarOff?"Turn radar on":"Turn radar off");
      const hideScope=radarToggle.hidden || !Salvage.radarActive(s);
      if(scope.hidden!==hideScope) {
        scope.hidden=hideScope; lastScopeFrame=-Infinity;
      }
      if(!hideScope && time-lastScopeFrame>=.066) {
        SalvageView.scope(scope,s,api.boat(),time,motion.matches);
        lastScopeFrame=time;
      }
      if(primary.hidden===Boolean(next?.run)) primary.hidden=!next?.run;
      if(secondary.hidden===Boolean(next?.secondary)) secondary.hidden=!next?.secondary;
      if(next) {
        put(surfaceName,next.title); put(surfaceStatus,next.text);
        const mode=next.mode ?? "";
        if(surface.dataset.mode!==mode) surface.dataset.mode=mode;
        if(next.run) put(primary,next.label);
        if(next.secondary) put(secondary,next.secondary.label);
      }
      const hideToast=!(s.noticeTime>0) || Salvage.underwater(s.phase);
      if(toast.hidden!==hideToast) toast.hidden=hideToast;
      if(!toast.hidden) put(toast,s.notice);
    }
    function releaseStick() {
      const id=pointer;
      pointer=null; stickX=stickY=0;
      if(id!==null && stick.hasPointerCapture(id)) stick.releasePointerCapture(id);
      stick.style.setProperty("--sx","0px"); stick.style.setProperty("--sy","0px");
    }
    function moveStick(event) {
      const rect=stick.getBoundingClientRect(), r=rect.width*.34;
      const dx=event.clientX-rect.left-rect.width*.5,dy=event.clientY-rect.top-rect.height*.5;
      const reach=Math.hypot(dx,dy), strength=Works.clamp((reach/r-.12)/.76);
      stickX=reach?dx/reach*strength:0; stickY=reach?dy/reach*strength:0;
      stick.style.setProperty("--sx",`${stickX*r}px`); stick.style.setProperty("--sy",`${stickY*r}px`);
    }
    stick.addEventListener("pointerdown",event=>{
      if(pointer!==null || api.state().phase!=="bottom" || event.button!==0) return;
      event.preventDefault(); pointer=event.pointerId; stick.setPointerCapture(pointer); moveStick(event);
    });
    stick.addEventListener("pointermove",event=>{ if(pointer===event.pointerId) moveStick(event); });
    for(const type of ["pointerup","pointercancel","lostpointercapture"])
      stick.addEventListener(type,event=>{ if(pointer===event.pointerId) releaseStick(); });
    const piloting=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowLeft","ArrowUp","ArrowRight","ArrowDown"]);
    window.addEventListener("keydown",event=>{
      const s=api.state();
      if(s.phase==="deck" || event.target.closest?.("dialog")) return;
      if(piloting.has(event.code)) keys.add(event.code);
      else if(!event.repeat && event.code==="KeyF") api.collect();
      else if(!event.repeat && event.code==="KeyX" && element("inventory").hidden) api.ping();
      else if(!event.repeat && event.code==="Escape" && !element("inventory").hidden) api.inventory();
      else if(!event.repeat && (event.code==="KeyR" || event.code==="Escape")) api.ascend();
      else if(!event.repeat && event.code==="KeyI" && s.phase==="bottom") api.inventory();
      else if(!event.repeat && event.code==="Tab") return;
      event.preventDefault(); event.stopImmediatePropagation();
    },true);
    window.addEventListener("keyup",event=>keys.delete(event.code),true);
    window.addEventListener("blur",()=>{ keys.clear(); releaseStick(); });
    const pressed=(a,b)=>Number(keys.has(a) || keys.has(b));
    function input() {
      const [x,y]=SalvageView.diveDirection(stickX,stickY);
      return {x,y,thrust:pressed("KeyW","ArrowUp")-pressed("KeyS","ArrowDown"),
        turn:pressed("KeyD","ArrowRight")-pressed("KeyA","ArrowLeft")};
    }
    function update(time) {
      updateSurface(time);
      const rich=api.state().euros>0 || api.state().sold>0;
      for(const chip of [bagWallet,questWallet]) { if(chip.hidden===rich) chip.hidden=!rich; put(chip,num(api.state().euros)); }
      // What is still owed to the yard is always in sight, and beside every purse.
      const owed=api.state().debt ?? 0, text="Owe €"+MarketUI.num(owed);
      for(const chip of debtChips) { if(chip.hidden===owed>0) chip.hidden=!(owed>0); if(owed>0) put(chip,text); }
      const s=api.state(), show=Salvage.underwater(s.phase), bottom=s.phase==="bottom";
      if(dive.hidden===show) dive.hidden=!show;
      const journalDisabled=s.phase!=="deck";
      if(journalToggle.disabled!==journalDisabled) journalToggle.disabled=journalDisabled;
      if(!show) {
        if(focusedDive) { focusedDive=false; releaseStick(); keys.clear(); }
        return;
      }
      if(dive.dataset.phase!==s.phase) dive.dataset.phase=s.phase;
      if(bottom && !focusedDive) { focusedDive=true; dive.focus({preventScroll:true}); }
      const d=s.dive, find=Salvage.itemNear(s);
      xray.hidden=!s.orbital.scanned || !bottom;
      if(!xray.hidden) {
        const cooldown=Math.max(0,Math.ceil(d.nextPulse-d.elapsed));
        const active=d.elapsed-d.pulseAt<Orbital.pulseDuration;
        xray.disabled=cooldown>0;
        const pressed=String(active);
        if(xray.getAttribute("aria-pressed")!==pressed) xray.setAttribute("aria-pressed",pressed);
        put(xrayValue,active?" · "+d.echoes.filter(({item})=>!s.recovered.has(d.site.name+item.i)).length:
          cooldown?` · ${cooldown}s`:"");
      }
      put(diveName,d.site.name);
      const duration=Salvage.duration[s.phase]*(motion.matches?.52:1);
      const depthFactor=s.phase==="descending"?Works.clamp(s.age/duration):s.phase==="rising"?1-Works.clamp(s.age/duration):1;
      put(depth,`${Math.round(d.site.depth*depthFactor)} m`);
      const seconds=Math.ceil(d.air);
      const airMax=Market.value(s,"tanks");
      if(air.max!==airMax) air.max=airMax;
      if(air.value!==seconds) air.value=seconds;
      put(airValue,`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`);
      const low=String(d.air<21);
      if(dive.dataset.low!==low) dive.dataset.low=low;
      put(hint,!bottom?(s.phase==="descending"?"Descending to the seabed":"Rising to the surface"):
        d.grab?"Reaching for "+Items.name(d.grab.item.id).toLowerCase()+"…":s.noticeTime>0?s.notice:find?Items.catalog[find.id].rarity+" · "+Items.name(find.id):
        d.air<21?"Air low. Return to the surface.":"Follow the glints. Loose stone and fishing nets can catch the sub.");
      const canCollect=bottom && !d.grab && Boolean(d.snag || find);
      if(collect.disabled===canCollect) collect.disabled=!canCollect;
      put(collectLabel,d.grab?"Recovering":d.snag?"Cut net":find?"Recover item":"Recover");
      if(ascend.disabled===bottom) ascend.disabled=!bottom;
      if(bottom && d.snag) {
        if(!ascend.hasAttribute("aria-description")) ascend.setAttribute("aria-description","Cut the net before surfacing");
      } else if(ascend.hasAttribute("aria-description")) ascend.removeAttribute("aria-description");
      if(diveBag.disabled===bottom) diveBag.disabled=!bottom;
      if(lastDivePhase!==s.phase || time-lastDiveFrame>=.015) {
        lastDivePhase=s.phase; lastDiveFrame=time;
        SalvageView.dive(ocean,s,time,motion.matches,api.ascii);
      }
    }
    function reset() {
      for(const dialog of [journal,catalogue,dialogue]) if(dialog.open) dialog.close();
      keys.clear(); releaseStick(); focusedDive=false; actor=null; dive.hidden=true; toast.hidden=true;
      lastDiveFrame=lastScopeFrame=-Infinity; lastDivePhase=null;
    }
    return {input,update,reset,talk,openCatalogue,openJournal,
      get modal(){return journal.open || catalogue.open || dialogue.open;}};
  }
  return {mount};
})();
