/* IndexedDB 封装：库 punch-power / 表 sessions(keyPath id 自增) */
(function (root) {
  'use strict';
  const DB_NAME = 'punch-power', STORE = 'sessions', VERSION = 1;
  let _db = null;

  function open() {
    if (_db) return Promise.resolve(_db);
    return new Promise(function (resolve, reject) {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = function () { _db = req.result; resolve(_db); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function _tx(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(req ? req.result : undefined); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function addSession(record) { return _tx('readwrite', function (s) { return s.add(record); }); }

  function getSessions() {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        const out = [];
        const req = db.transaction(STORE).objectStore(STORE).openCursor(null, 'prev');
        req.onsuccess = function () {
          const c = req.result;
          if (c) { out.push(c.value); c.continue(); } else { resolve(out); }
        };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function deleteSession(id) { return _tx('readwrite', function (s) { return s.delete(id); }); }

  root.PowerDB = { open: open, addSession: addSession, getSessions: getSessions, deleteSession: deleteSession };
})(typeof self !== 'undefined' ? self : this);
