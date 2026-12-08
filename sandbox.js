// Runs code.js outside GTM: a small stand-in for the sandbox APIs it uses.
// Used by test.js (Node) and by the browser tool on noxtag.com.
(function (root) {
  function makeRunner(code) {
    var fn = new Function('data', 'require', code);
    return function (data, env) {
      env = env || {};
      var dl = env.dataLayer || {}, mem = env.templateStorage || {}, ls = env.localStorage || {}, logs = env.logs || [];
      var api = {
        copyFromDataLayer: function (k) { return dl[k]; },
        getType: function (v) { if (v === null) return 'null'; if (Array.isArray(v)) return 'array'; return typeof v; },
        makeNumber: function (v) { return Number(v); },
        makeString: function (v) { return String(v); },
        Math: Math, Object: { keys: Object.keys }, JSON: { parse: function (s) { try { return JSON.parse(s); } catch (e) { return undefined; } }, stringify: JSON.stringify },
        logToConsole: function () { logs.push([].slice.call(arguments)); },
        localStorage: { getItem: function (k) { return k in ls ? ls[k] : null; }, setItem: function (k, v) { ls[k] = String(v); } },
        templateStorage: { getItem: function (k) { return mem[k]; }, setItem: function (k, v) { mem[k] = v; } }
      };
      return fn(data, function (name) { if (!(name in api)) throw new Error('unknown API ' + name); return api[name]; });
    };
  }
  if (typeof module !== 'undefined') module.exports = makeRunner; else root.noxtagMakeRunner = makeRunner;
})(this);
