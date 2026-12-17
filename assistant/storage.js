(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var data = require('./data.js');
    module.exports = factory(data);
  } else {
    root.ServisBojleraStorage = factory(root.ServisBojleraData);
  }
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';

  var STORAGE_KEY = 'servisbojlera_demo_requests_v2';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getBackend(customStorage) {
    if (customStorage) return customStorage;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (e) {
      // Fallback if localStorage is blocked
    }
    return null;
  }

  function loadRequests(customStorage) {
    var store = getBackend(customStorage);
    if (!store) {
      return clone(DATA.SEED_REQUESTS);
    }
    try {
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        var seeded = clone(DATA.SEED_REQUESTS);
        store.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        var fallback = clone(DATA.SEED_REQUESTS);
        store.setItem(STORAGE_KEY, JSON.stringify(fallback));
        return fallback;
      }
      return parsed;
    } catch (e) {
      return clone(DATA.SEED_REQUESTS);
    }
  }

  function saveRequests(requests, customStorage) {
    var store = getBackend(customStorage);
    var copy = clone(Array.isArray(requests) ? requests : []);
    if (store) {
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(copy));
      } catch (e) {
        // Ignore storage quota issues in demo
      }
    }
    return copy;
  }

  function addRequest(request, customStorage) {
    var current = loadRequests(customStorage);
    var next = [clone(request)].concat(current);
    saveRequests(next, customStorage);
    return next;
  }

  function updateRequest(id, patch, customStorage) {
    var current = loadRequests(customStorage);
    var updated = null;
    var next = current.map(function (item) {
      if (item.id === id) {
        updated = Object.assign({}, item, patch);
        return updated;
      }
      return item;
    });
    saveRequests(next, customStorage);
    return { requests: next, updated: updated };
  }

  function resetDemoData(customStorage) {
    var seeded = clone(DATA.SEED_REQUESTS);
    saveRequests(seeded, customStorage);
    return seeded;
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    loadRequests: loadRequests,
    saveRequests: saveRequests,
    addRequest: addRequest,
    updateRequest: updateRequest,
    resetDemoData: resetDemoData
  };
});
