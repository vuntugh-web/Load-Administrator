const DB_NAME = 'load-administrator-archive';
const DB_VERSION = 2;

function openDb() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) return reject(new Error('IndexedDB is not available in this browser.'));
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains('chats')) db.createObjectStore('chats', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('backups')) db.createObjectStore('backups', { keyPath: 'id' });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('Could not open local archive database.'));
    });
}

export function createArchiveDb() {
    let dbPromise;
    const db = () => dbPromise ||= openDb();
    return {
        async put(record) {
            const conn = await db();
            return new Promise((resolve, reject) => {
                const tx = conn.transaction('chats', 'readwrite');
                tx.objectStore('chats').put(record);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
        },
        async all() {
            const conn = await db();
            return new Promise((resolve, reject) => {
                const request = conn.transaction('chats', 'readonly').objectStore('chats').getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        async putBackup(record) {
            const conn=await db();
            return new Promise((resolve,reject)=>{const tx=conn.transaction('backups','readwrite');tx.objectStore('backups').put(record);tx.oncomplete=()=>resolve(record);tx.onerror=()=>reject(tx.error);});
        },
        async getBackup(id) {
            const conn=await db();
            return new Promise((resolve,reject)=>{const request=conn.transaction('backups','readonly').objectStore('backups').get(id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
        },
        async deleteBackup(id) {
            const conn=await db();
            return new Promise((resolve,reject)=>{const tx=conn.transaction('backups','readwrite');tx.objectStore('backups').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
        },
        async clear() {
            const conn = await db();
            return new Promise((resolve, reject) => {
                const tx = conn.transaction(['chats','backups'], 'readwrite');
                tx.objectStore('chats').clear();
                tx.objectStore('backups').clear();
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
        },
        async count() {
            const conn = await db();
            return new Promise((resolve, reject) => {
                const connRequest = conn.transaction('chats', 'readonly').objectStore('chats').count();
                connRequest.onsuccess = () => resolve(connRequest.result);
                connRequest.onerror = () => reject(connRequest.error);
            });
        },
        async delete(id) {
            const conn = await db();
            return new Promise((resolve, reject) => {
                const tx = conn.transaction('chats', 'readwrite');
                tx.objectStore('chats').delete(id);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
        },
    };
}