"use strict";

const PlayerSave=(()=>{
  const key="pixDalmatia.progress.v1";
  const recoveryKey=key+".recovery";
  const version=1;
  const valid=record=>record?.version===version && typeof record.profile?.id==="string" &&
    record.profile.appearance && record.progress?.checkpoint && Number.isSafeInteger(record.revision);

  function database() {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open("pixDalmatia",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("saves");
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error("The save database is open in another tab"));
    });
  }

  function access(db,mode,update) {
    return new Promise((resolve,reject)=>{
      const transaction=db.transaction("saves",mode);
      const store=transaction.objectStore("saves");
      const request=store.get("solo");
      let result;
      request.onsuccess=()=>{
        try {
          result=update(request.result);
          if(mode==="readwrite") store.put(result,"solo");
        } catch(error) {
          reject(error);
          transaction.abort();
        }
      };
      transaction.oncomplete=()=>resolve(result);
      transaction.onabort=()=>reject(transaction.error);
    });
  }

  async function open() {
    let db;
    try { db=await database(); }
    catch { /* Some browsers only expose local storage to a local HTML file. */ }
    db?.addEventListener("versionchange",()=>db.close());
    const localRead=()=>JSON.parse(localStorage.getItem(key));
    let committed;
    try { committed=db?await access(db,"readonly",value=>value):localRead(); }
    catch(error) {
      if(db) throw error;
    }
    if(committed && !valid(committed)) throw new Error("Unsupported save");
    const recoveryRead=()=>{
      try {
        const record=JSON.parse(localStorage.getItem(recoveryKey));
        return valid(record)?record:null;
      } catch { return null; }
    };
    const recovery=db && recoveryRead();
    const writer=id();
    let revision=committed?.revision ?? 0;
    // A reload can interrupt a write, or that write can commit before we reopen.
    // Only recover over the matching base, or its next write from the same tab.
    const recovered=recovery && (recovery.revision===revision ||
      recovery.revision+1===revision && recovery.writer===committed?.writer);
    const current=recovered?recovery:committed;
    let last=committed && JSON.stringify([committed.profile,committed.progress]);
    let pending=null, writing=false, conflicted=false;
    function checkpoint(profile,progress) {
      if(!db || conflicted) return;
      try {
        const previous=recoveryRead();
        if(previous && (previous.revision>revision ||
            previous.revision===revision && previous.writer!==writer && previous.writer!==recovery?.writer)) return;
        if(last===JSON.stringify([profile,progress]) && !writing) return;
        localStorage.setItem(recoveryKey,JSON.stringify({version,revision,writer,profile,progress}));
      } catch { /* The regular database save still works if local storage is unavailable. */ }
    }
    async function write(profile,progress,onResult) {
      if(conflicted) return;
      pending={profile,progress,onResult};
      if(writing) return;
      writing=true;
      try {
        while(pending) {
          const next=pending;
          pending=null;
          const serialized=JSON.stringify([next.profile,next.progress]);
          if(serialized===last) continue;
          const [profile,progress]=JSON.parse(serialized);
          const update=value=>{
            if((value?.revision ?? 0)!==revision) {
              conflicted=true;
              throw new Error("Save changed in another tab");
            }
            return {version,revision:revision+1,writer,profile,progress};
          };
          try {
            if(db) await access(db,"readwrite",update);
            else localStorage.setItem(key,JSON.stringify(update(localRead())));
            revision++;
            last=serialized;
            if(db) {
              const backup=recoveryRead();
              if(backup && backup.revision<revision && (backup.writer===writer || backup.writer===recovery?.writer) &&
                  JSON.stringify([backup.profile,backup.progress])===last) {
                try { localStorage.removeItem(recoveryKey); } catch { /* The database is committed. */ }
              }
            }
            next.onResult("saved");
          } catch {
            next.onResult(conflicted?"conflict":"error");
            if(conflicted) pending=null;
          }
        }
      } finally {
        writing=false;
      }
    }
    return {current,write,checkpoint};
  }

  function id() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,"0")).join("");
  }
  return {open,id};
})();
