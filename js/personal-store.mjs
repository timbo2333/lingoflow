// Private articles never enter the article library, outbox or public catalog.
async function transaction(mode, run) {
  const db = await new Promise((resolve,reject) => {
    const req = indexedDB.open("LingoFlowPersonalReading",1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore("articles",{keyPath:["owner","id"]});
      store.createIndex("owner","owner");
      store.createIndex("body",["owner","hash"],{unique:true});
      store.createIndex("external",["owner","external"],{unique:true});
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onblocked = () => {
      req.onsuccess = () => req.result.close();
      reject(new Error("本机短文存储暂不可用"));
    };
  });
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction("articles",mode);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
      run(tx.objectStore("articles"), value => { result = value; });
    });
  } finally { db.close(); }
}

export function listPrivate(owner) {
  return transaction("readonly",(s,done) => {
    const req = s.index("owner").getAll(owner);
    req.onsuccess = () => done(req.result.sort((a,b)=>b.created-a.created));
  });
}
export function getPrivate(owner,id) {
  return transaction("readonly",(s,done) => {
    const req = s.get([owner,id]);
    req.onsuccess = () => done(req.result);
  });
}
export async function savePrivate(owner,data) {
  const bytes = new TextEncoder().encode(data.paragraphs.join("\n\n").normalize("NFC").replace(/\s+/g," "));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)), b=>b.toString(16).padStart(2,"0")).join("");
  const row = {owner,id:"personal:"+crypto.randomUUID(),hash,external:data.articleId,data,created:Date.now()};
  return transaction("readwrite",(s,done) => {
    const body = s.index("body").getKey([owner,hash]);
    const external = s.index("external").getKey([owner,data.articleId]);
    external.onsuccess = () => {
      if (body.result) return done("相同正文已保存，保留原来的短文及练习。");
      if (external.result) return done("短文编号已被另一篇文章使用，请换一个编号再导入。原文未更改。");
      s.add(row);
      done("已保存到本机。");
    };
  });
}
export function removePrivate(owner,id) {
  return transaction("readwrite", s => s.delete([owner,id]));
}
export function savePosition(owner,id,reading) {
  return transaction("readwrite",(s,done) => {
    const req = s.get([owner,id]);
    req.onsuccess = () => {
      const row = req.result;
      if (!row) return;
      if (reading.progress < row.reading?.progress) reading = {resume:reading.resume ?? row.reading.resume};
      row.reading = {...row.reading,...reading};
      s.put(row);
      done(row);
    };
  });
}
