var exec = require("cordova/exec");

function call(action, args, success, error) {
  exec(success, error, "MediaLibrary", action, args || []);
}

module.exports = {
  prepareLibrary: function (success, error) {
    call("prepareLibrary", [], success, error);
  },

  play: function (options, success, error) {
    call("play", [options || {}], success, error);
  },

  pause: function (success, error) {
    call("pause", [], success, error);
  },

  resume: function (success, error) {
    call("resume", [], success, error);
  },

  stop: function (success, error) {
    call("stop", [], success, error);
  },

  setVolume: function (level, success, error) {
    call("setVolume", [level], success, error);
  },

  getStatus: function (success, error) {
    call("getStatus", [], success, error);
  }
};
