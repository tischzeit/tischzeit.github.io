let db;
export async function open(){db=await new Promise((ok,no)=>{const r=indexedDB.open('tischzeit',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('Bitte andere App-Fenster schließen.'));});db.onversionchange=()=>db.close();}
export function read(){return new Promise((ok,no)=>{const r=db.transaction('state').objectStore('state').get('user');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
export function write(state){return new Promise((ok,no)=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(state,'user');tx.oncomplete=()=>ok();tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error||Error('Speichern abgebrochen'));});}
