var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/game.ts
import * as THREE2 from "three";

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm;
  rainLoop;
  sfxPickup10;
  sfxPickup20;
  sfxPickup50;
  sfxHit;
  sfxGoal;
  sfxGameOver;
  sfxUi;
  unlocked = false;
  muted = false;
  rainActive = false;
  constructor() {
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_river.mp3"],
      loop: true,
      volume: 0.34,
      preload: true
    });
    this.rainLoop = new import_howler.Howl({
      src: ["assets/audio/sfx_rain_loop.wav"],
      loop: true,
      volume: 0.26,
      preload: true
    });
    this.sfxPickup10 = new import_howler.Howl({ src: ["assets/audio/sfx_pickup_10.wav"], volume: 0.65 });
    this.sfxPickup20 = new import_howler.Howl({ src: ["assets/audio/sfx_pickup_20.wav"], volume: 0.72 });
    this.sfxPickup50 = new import_howler.Howl({ src: ["assets/audio/sfx_pickup_50.wav"], volume: 0.8 });
    this.sfxHit = new import_howler.Howl({ src: ["assets/audio/sfx_hit.wav"], volume: 0.78 });
    this.sfxGoal = new import_howler.Howl({ src: ["assets/audio/sfx_goal.wav"], volume: 0.8 });
    this.sfxGameOver = new import_howler.Howl({ src: ["assets/audio/sfx_gameover.wav"], volume: 0.75 });
    this.sfxUi = new import_howler.Howl({ src: ["assets/audio/sfx_ui.wav"], volume: 0.6 });
  }
  unlockAndStartBgm() {
    this.unlocked = true;
    import_howler.Howler.mute(this.muted);
    if (!this.muted && !this.bgm.playing()) {
      this.bgm.play();
    }
    this.syncRainLoop();
  }
  setRainAmbience(active) {
    this.rainActive = active;
    this.syncRainLoop();
  }
  syncRainLoop() {
    if (this.rainActive && this.unlocked && !this.muted) {
      if (!this.rainLoop.playing()) {
        this.rainLoop.play();
      }
    } else if (this.rainLoop.playing()) {
      this.rainLoop.stop();
    }
  }
  setMuted(muted) {
    this.muted = muted;
    import_howler.Howler.mute(this.muted);
    if (!this.muted && this.unlocked && !this.bgm.playing()) {
      this.bgm.play();
    }
    this.syncRainLoop();
  }
  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
  isMuted() {
    return this.muted;
  }
  playPickup(kind, combo) {
    if (!this.unlocked || this.muted) return;
    const howl = kind === "tire" ? this.sfxPickup50 : kind === "can" ? this.sfxPickup20 : this.sfxPickup10;
    const id = howl.play();
    const rate = Math.min(1.36, 1 + Math.max(0, combo - 1) * 0.045);
    howl.rate(rate, id);
  }
  playHit() {
    if (!this.unlocked || this.muted) return;
    this.sfxHit.play();
  }
  playGoal() {
    if (!this.unlocked || this.muted) return;
    this.sfxGoal.play();
  }
  playGameOver() {
    if (!this.unlocked || this.muted) return;
    this.sfxGameOver.play();
  }
  playUi() {
    if (!this.unlocked || this.muted) return;
    this.sfxUi.play();
  }
};

// src/platform.ts
var memoryFallback = /* @__PURE__ */ new Map();
function getStorageBridge() {
  return window.pillowfort?.storage;
}
async function loadSetting(key, defaultValue) {
  const storage = getStorageBridge();
  if (storage) {
    try {
      const val = await Promise.race([
        storage.get(key, defaultValue),
        new Promise((resolve) => setTimeout(() => resolve(defaultValue), 800))
      ]);
      return val !== null && val !== void 0 ? val : defaultValue;
    } catch {
      return defaultValue;
    }
  }
  try {
    const raw = window.localStorage.getItem(`river_cruise_${key}`);
    if (raw !== null) return JSON.parse(raw);
  } catch {
  }
  return memoryFallback.has(key) ? memoryFallback.get(key) : defaultValue;
}
async function saveSetting(key, value) {
  memoryFallback.set(key, value);
  const storage = getStorageBridge();
  if (storage) {
    try {
      await storage.set(key, value);
    } catch {
    }
    return;
  }
  try {
    window.localStorage.setItem(`river_cruise_${key}`, JSON.stringify(value));
  } catch {
  }
}
function registerAutoSave(getPayload) {
  const storage = getStorageBridge();
  if (storage?.onAutoSave) {
    return storage.onAutoSave(getPayload, { intervalMs: 1e4 });
  }
  return () => {
  };
}

// src/types.ts
var WEATHER_IDS = ["sunny", "sunset", "night", "rain"];
var WEATHERS = {
  sunny: { id: "sunny", label: "\u6674\u308C", fullLabel: "\u6674\u308C\u30FB\u663C" },
  sunset: { id: "sunset", label: "\u5915\u66AE\u308C", fullLabel: "\u5915\u66AE\u308C" },
  night: { id: "night", label: "\u591C", fullLabel: "\u591C" },
  rain: { id: "rain", label: "\u96E8", fullLabel: "\u96E8" }
};
var STAGES = {
  nature: {
    id: "nature",
    index: 1,
    name: "\u81EA\u7136\u306E\u5DDD",
    label: "\u30B9\u30C6\u30FC\u30B81\uFF1A\u81EA\u7136\u306E\u5DDD",
    shortLabel: "\u30B9\u30C6\u30FC\u30B81",
    subtitle: "\u30CE\u30EB\u30DE\u5206\u306E\u3054\u307F\u3092\u96C6\u3081\u306A\u304C\u3089\u3001\u5CA9\u5834\u3084\u4E2D\u6D32\u3092\u3088\u3051\u3066\u30B4\u30FC\u30EB\u3092\u76EE\u6307\u305D\u3046\uFF01",
    obstacleLegend: "\u5CA9\u5834\u30FB\u4E2D\u6D32",
    courseDistance: 1200,
    baseSpeed: 22.5,
    minQuota: 20,
    maxQuota: 35
  },
  residential: {
    id: "residential",
    index: 2,
    name: "\u4F4F\u5B85\u8857\u306E\u5DDD",
    label: "\u30B9\u30C6\u30FC\u30B82\uFF1A\u4F4F\u5B85\u8857\u306E\u5DDD",
    shortLabel: "\u30B9\u30C6\u30FC\u30B82",
    subtitle: "\u4F4F\u5B85\u8857\u306E\u5DDD\u3092\u30AF\u30EB\u30FC\u30BA\uFF01\u6A4B\u811A\u3084\u30D6\u30A4\u3092\u3088\u3051\u3066\u30CE\u30EB\u30DE\u5206\u306E\u3054\u307F\u3092\u56DE\u53CE\u3057\u3088\u3046\uFF01",
    obstacleLegend: "\u6A4B\u811A\u30FB\u30D6\u30A4",
    courseDistance: 1350,
    baseSpeed: 24,
    minQuota: 28,
    maxQuota: 45
  },
  urban: {
    id: "urban",
    index: 3,
    name: "\u90FD\u4F1A\u306E\u5DDD",
    label: "\u30B9\u30C6\u30FC\u30B83\uFF1A\u90FD\u4F1A\u306E\u5DDD",
    shortLabel: "\u30B9\u30C6\u30FC\u30B83",
    subtitle: "\u8D64\u30EC\u30F3\u30AC\u306E\u9AD8\u67B6\u3068\u9AD8\u5C64\u30D3\u30EB\u304C\u4E26\u3076\u90FD\u4F1A\u306E\u5DDD\uFF01\u30CE\u30EB\u30DE\u9054\u6210\u3057\u3066\u30B4\u30FC\u30EB\u3057\u3088\u3046\uFF01",
    obstacleLegend: "\u6A4B\u811A\u30FB\u4F5C\u696D\u8239",
    courseDistance: 1500,
    baseSpeed: 25.5,
    minQuota: 35,
    maxQuota: 55
  }
};

// src/ui.ts
var WEATHER_ICONS = {
  sunny: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.6" fill="#ffd94a"/><path d="M8 1.2v2M8 12.8v2M1.2 8h2M12.8 8h2M3.2 3.2l1.4 1.4M11.4 11.4l1.4 1.4M12.8 3.2l-1.4 1.4M4.6 11.4l-1.4 1.4" stroke="#ffd94a" stroke-width="1.5" stroke-linecap="round"/></svg>',
  sunset: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 11.5h12" stroke="#ffb870" stroke-width="1.5" stroke-linecap="round"/><path d="M4.2 11.5a3.8 3.8 0 0 1 7.6 0" fill="#ff8c42"/><path d="M8 3.2v1.8M3.7 5.5l1.3 1.3M12.3 5.5L11 6.8" stroke="#ffd08a" stroke-width="1.4" stroke-linecap="round"/></svg>',
  night: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.8 2.4a5.4 5.4 0 1 0 2.8 9.8 4.4 4.4 0 0 1-2.8-9.8Z" fill="#ffe694"/><circle cx="12.4" cy="4.2" r="0.9" fill="#d8ecff"/></svg>',
  rain: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.4 9.2h7.4a2.4 2.4 0 0 0 .3-4.78A3.4 3.4 0 0 0 5.6 3.7a2.6 2.6 0 0 0-1.2 5.5Z" fill="#c8e8f8"/><path d="M5.4 11.2l-.9 2.4M8.4 11.2l-.9 2.4M11.4 11.2l-.9 2.4" stroke="#7fe4ff" stroke-width="1.5" stroke-linecap="round"/></svg>'
};
var GameUI = class {
  hudEl;
  hudStageLabelEl;
  hudWeatherBadgeEl;
  scoreEl;
  quotaCardEl;
  quotaTextEl;
  quotaFillEl;
  comboEl;
  distanceEl;
  progressFillEl;
  durabilityCardEl;
  durabilityTextEl;
  durabilityFillEl;
  popupsLayer;
  titleScreen;
  titleSubtitleEl;
  legendObstacleNameEl;
  titleBestEl;
  stageNatureBtn;
  stageResidentialBtn;
  stageUrbanBtn;
  resultScreen;
  resultBadgeEl;
  resultTitleEl;
  resultSubtitleEl;
  statQuotaEl;
  statDurabilityEl;
  statBottlesEl;
  statCansEl;
  statTiresEl;
  statTotalEl;
  statBestEl;
  nextStageBtn;
  retryBtn;
  titleBtn;
  muteBtn;
  titleMuteBtn;
  fpsEl;
  fpsVisible = true;
  lastRenderedFps = -1;
  lastRenderedWeather = null;
  damageFlashTimer = null;
  constructor(actions) {
    this.hudEl = document.getElementById("hud");
    this.hudStageLabelEl = document.getElementById("hud-stage-label");
    this.hudWeatherBadgeEl = document.getElementById("hud-weather-badge");
    this.scoreEl = document.getElementById("hud-score");
    this.quotaCardEl = document.getElementById("quota-card");
    this.quotaTextEl = document.getElementById("hud-quota");
    this.quotaFillEl = document.getElementById("quota-fill");
    this.comboEl = document.getElementById("combo-badge");
    this.distanceEl = document.getElementById("hud-distance");
    this.progressFillEl = document.getElementById("progress-fill");
    this.durabilityCardEl = document.getElementById("durability-card");
    this.durabilityTextEl = document.getElementById("hud-durability");
    this.durabilityFillEl = document.getElementById("durability-fill");
    this.popupsLayer = document.getElementById("popups-layer");
    this.titleScreen = document.getElementById("title-screen");
    this.titleSubtitleEl = document.getElementById("title-subtitle");
    this.legendObstacleNameEl = document.getElementById("legend-obstacle-name");
    this.titleBestEl = document.getElementById("title-best-score");
    this.stageNatureBtn = document.getElementById("stage-btn-nature");
    this.stageResidentialBtn = document.getElementById("stage-btn-residential");
    this.stageUrbanBtn = document.getElementById("stage-btn-urban");
    this.resultScreen = document.getElementById("result-screen");
    this.resultBadgeEl = document.getElementById("result-badge");
    this.resultTitleEl = document.getElementById("result-title");
    this.resultSubtitleEl = document.getElementById("result-subtitle");
    this.statQuotaEl = document.getElementById("stat-quota");
    this.statDurabilityEl = document.getElementById("stat-durability");
    this.statBottlesEl = document.getElementById("stat-bottles");
    this.statCansEl = document.getElementById("stat-cans");
    this.statTiresEl = document.getElementById("stat-tires");
    this.statTotalEl = document.getElementById("stat-total");
    this.statBestEl = document.getElementById("stat-best");
    this.nextStageBtn = document.getElementById("next-stage-btn");
    this.retryBtn = document.getElementById("retry-btn");
    this.titleBtn = document.getElementById("title-btn");
    this.muteBtn = document.getElementById("mute-btn");
    this.titleMuteBtn = document.getElementById("title-mute-btn");
    this.fpsEl = document.getElementById("fps-counter");
    const startBtn = document.getElementById("start-btn");
    startBtn.addEventListener("click", () => actions.onStart());
    this.retryBtn.addEventListener("click", () => actions.onRetry());
    this.nextStageBtn.addEventListener("click", () => actions.onNextStage());
    this.titleBtn.addEventListener("click", () => actions.onReturnToTitle());
    this.stageNatureBtn.addEventListener("click", () => actions.onSelectStage("nature"));
    this.stageResidentialBtn.addEventListener("click", () => actions.onSelectStage("residential"));
    this.stageUrbanBtn.addEventListener("click", () => actions.onSelectStage("urban"));
    this.muteBtn.addEventListener("click", () => actions.onToggleMute());
    this.titleMuteBtn.addEventListener("click", () => actions.onToggleMute());
  }
  updateFps(fps) {
    if (!this.fpsEl) return;
    const rounded = Math.max(0, Math.round(fps));
    if (rounded === this.lastRenderedFps) return;
    this.lastRenderedFps = rounded;
    this.fpsEl.textContent = `FPS: ${rounded}`;
    this.fpsEl.classList.toggle("fps-warn", rounded >= 30 && rounded < 50);
    this.fpsEl.classList.toggle("fps-low", rounded < 30);
  }
  toggleFpsVisible() {
    this.fpsVisible = !this.fpsVisible;
    if (this.fpsEl) {
      this.fpsEl.classList.toggle("hidden", !this.fpsVisible);
    }
    return this.fpsVisible;
  }
  setMuted(muted) {
    const icon = muted ? "\u{1F507}" : "\u{1F50A}";
    this.muteBtn.textContent = icon;
    this.titleMuteBtn.textContent = icon;
  }
  flashDurabilityDamage() {
    this.durabilityCardEl.classList.remove("damage-flash");
    void this.durabilityCardEl.offsetWidth;
    this.durabilityCardEl.classList.add("damage-flash");
    if (this.damageFlashTimer !== null) {
      window.clearTimeout(this.damageFlashTimer);
    }
    this.damageFlashTimer = window.setTimeout(() => {
      this.durabilityCardEl.classList.remove("damage-flash");
      this.damageFlashTimer = null;
    }, 420);
  }
  update(state) {
    const isTitle = state.screen === "title";
    const isPlaying = state.screen === "playing";
    const isOver = state.screen === "gameover";
    const cfg = STAGES[state.stageId];
    const weatherCfg = WEATHERS[state.weatherId];
    this.titleScreen.classList.toggle("hidden", !isTitle);
    this.hudEl.classList.toggle("hidden", !isPlaying);
    this.resultScreen.classList.toggle("hidden", !isOver);
    if (isTitle) {
      this.stageNatureBtn.classList.toggle("active", state.stageId === "nature");
      this.stageResidentialBtn.classList.toggle("active", state.stageId === "residential");
      this.stageUrbanBtn.classList.toggle("active", state.stageId === "urban");
      this.stageNatureBtn.setAttribute("aria-pressed", String(state.stageId === "nature"));
      this.stageResidentialBtn.setAttribute("aria-pressed", String(state.stageId === "residential"));
      this.stageUrbanBtn.setAttribute("aria-pressed", String(state.stageId === "urban"));
      this.titleSubtitleEl.textContent = cfg.subtitle;
      this.legendObstacleNameEl.textContent = cfg.obstacleLegend;
      this.titleBestEl.textContent = state.highScore > 0 ? `${cfg.shortLabel} \u30CF\u30A4\u30B9\u30B3\u30A2\uFF1A${state.highScore.toLocaleString()} \u70B9` : "";
      return;
    }
    if (isPlaying) {
      this.hudStageLabelEl.textContent = cfg.label;
      if (this.lastRenderedWeather !== state.weatherId) {
        this.lastRenderedWeather = state.weatherId;
        this.hudWeatherBadgeEl.className = `hud-weather-pill weather-${state.weatherId}`;
        this.hudWeatherBadgeEl.innerHTML = `${WEATHER_ICONS[state.weatherId]}<span>${weatherCfg.label}</span>`;
      }
      this.scoreEl.textContent = state.score.toLocaleString();
      this.quotaTextEl.innerHTML = `${state.trashCollectedTotal}<span class="hud-unit"> / ${state.trashQuota}\u500B</span>`;
      const quotaPct = state.trashQuota > 0 ? Math.min(100, Math.max(0, state.trashCollectedTotal / state.trashQuota * 100)) : 100;
      this.quotaFillEl.style.width = `${quotaPct.toFixed(1)}%`;
      this.quotaCardEl.classList.toggle("quota-met", state.quotaMet);
      if (state.combo >= 2) {
        this.comboEl.textContent = `${state.combo}\u9023\u7D9A\uFF01`;
        this.comboEl.classList.add("visible");
      } else {
        this.comboEl.classList.remove("visible");
      }
      const rem = Math.max(0, Math.ceil(state.distanceRemaining));
      this.distanceEl.innerHTML = `${rem}<span class="hud-unit">m</span>`;
      const pct = Math.min(
        100,
        Math.max(0, (state.totalDistance - state.distanceRemaining) / state.totalDistance * 100)
      );
      this.progressFillEl.style.width = `${pct.toFixed(1)}%`;
      const hp = Math.max(0, Math.round(state.durability));
      const maxHp = Math.max(1, Math.round(state.maxDurability));
      const hpPct = Math.min(100, Math.max(0, hp / maxHp * 100));
      this.durabilityTextEl.innerHTML = `${hp}<span class="hud-unit"> / ${maxHp}</span>`;
      this.durabilityFillEl.style.width = `${hpPct.toFixed(1)}%`;
      this.durabilityCardEl.classList.toggle("mid-durability", hpPct > 25 && hpPct <= 50);
      this.durabilityCardEl.classList.toggle("low-durability", hpPct <= 25);
      return;
    }
    if (isOver) {
      const canAdvance = state.cleared && state.stageId !== "urban";
      this.nextStageBtn.classList.toggle("hidden", !canAdvance);
      this.retryBtn.classList.toggle("primary-btn", !canAdvance);
      this.retryBtn.classList.toggle("secondary-btn", canAdvance);
      if (state.cleared) {
        this.resultBadgeEl.textContent = `${cfg.label}\uFF08${weatherCfg.label}\uFF09 \u30CE\u30EB\u30DE\u9054\u6210\uFF01`;
        this.resultTitleEl.textContent = "\u30B9\u30C6\u30FC\u30B8\u30AF\u30EA\u30A2\uFF01";
        this.resultSubtitleEl.textContent = state.stageId === "nature" ? "\u30CE\u30EB\u30DE\u3092\u9054\u6210\u3057\u3066\u7740\u5CB8\uFF01\u6B21\u306F\u4F4F\u5B85\u8857\u306E\u5DDD\u3092\u304D\u308C\u3044\u306B\u3057\u3088\u3046\uFF01" : state.stageId === "residential" ? "\u30CE\u30EB\u30DE\u3092\u9054\u6210\u3057\u3066\u7740\u5CB8\uFF01\u6B21\u306F\u90FD\u4F1A\u306E\u5DDD\u3092\u304D\u308C\u3044\u306B\u3057\u3088\u3046\uFF01" : "\u30CE\u30EB\u30DE\u3092\u9054\u6210\u3057\u3066\u7740\u5CB8\uFF01\u90FD\u4F1A\u306E\u5DDD\u3082\u30D4\u30AB\u30D4\u30AB\u306B\u306A\u308A\u307E\u3057\u305F\uFF01";
      } else if (state.failReason === "quota_missed") {
        const shortage = Math.max(1, state.trashQuota - state.trashCollectedTotal);
        this.resultBadgeEl.textContent = `${cfg.label}\uFF08${weatherCfg.label}\uFF09 \u30CE\u30EB\u30DE\u672A\u9054\u6210`;
        this.resultTitleEl.textContent = "\u30CE\u30EB\u30DE\u672A\u9054\u6210\u2026";
        this.resultSubtitleEl.textContent = `\u8239\u7740\u304D\u5834\u306B\u5230\u7740\u3057\u307E\u3057\u305F\u304C\u3001\u3054\u307F\u304C \u3042\u3068 ${shortage} \u500B \u8DB3\u308A\u307E\u305B\u3093\u3067\u3057\u305F\uFF01`;
      } else {
        this.resultBadgeEl.textContent = `${cfg.label}\uFF08${weatherCfg.label}\uFF09 \u30B2\u30FC\u30E0\u30AA\u30FC\u30D0\u30FC`;
        this.resultTitleEl.textContent = "\u8239\u304C\u7834\u640D\u3057\u307E\u3057\u305F\uFF01";
        this.resultSubtitleEl.textContent = `\u8010\u4E45\u5024\u304C 0 \u306B\u306A\u308A\u307E\u3057\u305F\uFF08\u30B4\u30FC\u30EB\u307E\u3067\u3042\u3068 ${Math.ceil(state.distanceRemaining)}m\uFF09`;
      }
      this.statQuotaEl.textContent = `${state.trashCollectedTotal} / ${state.trashQuota} \u500B\uFF08${state.quotaMet ? "\u9054\u6210" : "\u672A\u9054\u6210"}\uFF09`;
      this.statQuotaEl.classList.toggle("quota-ok", state.quotaMet);
      this.statQuotaEl.classList.toggle("quota-ng", !state.quotaMet);
      this.statDurabilityEl.textContent = `${Math.max(0, Math.round(state.durability))} / ${Math.round(state.maxDurability)}`;
      this.statDurabilityEl.classList.toggle("quota-ok", state.durability > 50);
      this.statDurabilityEl.classList.toggle("quota-ng", state.durability <= 0);
      this.statBottlesEl.textContent = `${state.trashCollected.bottle} \u500B`;
      this.statCansEl.textContent = `${state.trashCollected.can} \u500B`;
      this.statTiresEl.textContent = `${state.trashCollected.tire} \u500B`;
      this.statTotalEl.textContent = `${state.score.toLocaleString()} \u70B9`;
      this.statBestEl.textContent = `${state.highScore.toLocaleString()} \u70B9`;
    }
  }
  spawnPopup(evt) {
    const el = document.createElement("div");
    el.className = `score-popup ${evt.kind}`;
    el.textContent = evt.text;
    const margin = Math.min(130, window.innerWidth * 0.22);
    const clampedX = Math.max(margin, Math.min(window.innerWidth - margin, Math.round(evt.screenX)));
    el.style.left = `${clampedX}px`;
    el.style.top = `${Math.round(evt.screenY)}px`;
    this.popupsLayer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 900);
  }
};

// src/world.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var RiverWorld = class _RiverWorld {
  scene;
  camera;
  renderer;
  boatGroup;
  startDockObj = null;
  goalDockObj = null;
  models;
  scrollDistance = 0;
  currentStage = "nature";
  currentWeather = "sunny";
  waterTex;
  grassTex;
  embankmentTex;
  walkwayTex;
  urbanConcreteTex;
  redBrickTex;
  riverMat;
  foamStreakMat;
  foamStreakMesh;
  hemiLight;
  sun;
  sunBaseOffset = new THREE.Vector3(18, 32, 16);
  horizonGroup;
  natureHorizonGroup;
  residentialHorizonGroup;
  urbanHorizonGroup;
  natureBankGroup;
  residentialBankGroup;
  urbanBankGroup;
  natureSceneryGroup;
  residentialSceneryGroup;
  urbanSceneryGroup;
  // Weather & time-of-day visuals
  skyDome;
  skyUniforms;
  starsPoints;
  moonGroup;
  cloudMat;
  horizonSkylineMats = [];
  // Boat & dock lighting
  boatHeadlight;
  boatDeckLight;
  boatLampMesh;
  boatBeamMesh;
  startDockLight = null;
  goalDockLight = null;
  // Emissive material registries for dusk/night/rain glow
  emissiveLampMats = [];
  emissiveWindowWarmMats = [];
  emissiveWindowCoolMats = [];
  emissiveHazardMats = [];
  trashGlowMats = [];
  streetlampHalos = [];
  streetlampHaloMat;
  urbanStreetlampHaloMesh = null;
  // Rain 3D streaks & river surface ripples
  rainLines;
  rainPositions;
  rainDrops = [];
  rainRipples = [];
  rainRippleMesh;
  curvedRibbons = [];
  natureProps = [];
  residentialProps = [];
  urbanProps = [];
  urbanInstancedBatches = [];
  foamStreaks = [];
  particles = [];
  particleGeo;
  particleMatCache = /* @__PURE__ */ new Map();
  wakeMat;
  wakeTimer = 0;
  waterTime = 0;
  boatMaterials = [];
  // Reusable scratch objects to avoid per-frame allocations
  _dummyPos = new THREE.Vector3();
  _dummyQuat = new THREE.Quaternion();
  _dummyScale = new THREE.Vector3();
  _dummyMat = new THREE.Matrix4();
  _dummyEuler = new THREE.Euler(0, 0, 0, "YXZ");
  _dummyColor = new THREE.Color();
  _yAxis = new THREE.Vector3(0, 1, 0);
  constructor(canvas) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(8247551);
    this.scene.fog = new THREE.Fog(10217215, 58, 152);
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 230);
    this.camera.position.set(0, 6.4, 11.4);
    this.camera.lookAt(0, 1, -14);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.boatGroup = new THREE.Group();
    this.boatGroup.rotation.order = "YXZ";
    this.scene.add(this.boatGroup);
    this.natureBankGroup = new THREE.Group();
    this.residentialBankGroup = new THREE.Group();
    this.urbanBankGroup = new THREE.Group();
    this.natureSceneryGroup = new THREE.Group();
    this.residentialSceneryGroup = new THREE.Group();
    this.urbanSceneryGroup = new THREE.Group();
    this.scene.add(this.natureBankGroup);
    this.scene.add(this.residentialBankGroup);
    this.scene.add(this.urbanBankGroup);
    this.scene.add(this.natureSceneryGroup);
    this.scene.add(this.residentialSceneryGroup);
    this.scene.add(this.urbanSceneryGroup);
    this.particleGeo = new THREE.IcosahedronGeometry(0.18, 0);
    this.wakeMat = new THREE.MeshBasicMaterial({
      color: 15269119,
      transparent: true,
      opacity: 0.72
    });
    this.streetlampHaloMat = new THREE.MeshBasicMaterial({
      color: 16769178,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.setupLighting();
    this.setupSkyAndHorizon();
    this.setupBoatLighting();
    this.setupRainSystem();
  }
  setStage(stageId) {
    this.currentStage = stageId;
    const isNature = stageId === "nature";
    const isResidential = stageId === "residential";
    const isUrban = stageId === "urban";
    this.natureBankGroup.visible = isNature;
    this.natureSceneryGroup.visible = isNature;
    this.natureHorizonGroup.visible = isNature;
    this.residentialBankGroup.visible = isResidential;
    this.residentialSceneryGroup.visible = isResidential;
    this.residentialHorizonGroup.visible = isResidential;
    this.urbanBankGroup.visible = isUrban;
    this.urbanSceneryGroup.visible = isUrban;
    this.urbanHorizonGroup.visible = isUrban;
    this.applyAtmosphere();
    this.updateCurvedGeometry();
    this.syncSceneryTransforms();
  }
  setWeather(weatherId) {
    this.currentWeather = weatherId;
    this.applyAtmosphere();
  }
  applyAtmosphere() {
    const isNature = this.currentStage === "nature";
    const isResidential = this.currentStage === "residential";
    const isUrban = this.currentStage === "urban";
    const weather = this.currentWeather;
    const fog = this.scene.fog;
    if (weather === "sunny") {
      this.sunBaseOffset.set(18, 32, 16);
      this.skyUniforms.uSunDir.value.set(0.32, 0.58, -0.75).normalize();
      this.skyUniforms.uSunColor.value.setHex(16774870);
      this.skyUniforms.uSunGlow.value = isUrban ? 0.35 : 0.65;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(16777215);
      this.cloudMat.emissive.setHex(0);
      this.cloudMat.emissiveIntensity = 0;
      this.renderer.toneMappingExposure = 1.06;
      if (isNature) {
        this.skyUniforms.uTopColor.value.setHex(3909874);
        this.skyUniforms.uMidColor.value.setHex(7656191);
        this.skyUniforms.uHorizonColor.value.setHex(11726079);
        this.scene.background = new THREE.Color(8247551);
        fog.color.setHex(10217215);
        fog.near = 58;
        fog.far = 152;
        this.hemiLight.color.setHex(14678015);
        this.hemiLight.groundColor.setHex(3833162);
        this.hemiLight.intensity = 1.5;
        this.sun.color.setHex(16774620);
        this.sun.intensity = 2.5;
        if (this.riverMat) {
          this.riverMat.color.setHex(3856110);
          this.riverMat.roughness = 0.24;
          this.riverMat.metalness = 0.08;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(15137791);
          this.foamStreakMat.opacity = 0.42;
        }
      } else if (isResidential) {
        this.skyUniforms.uTopColor.value.setHex(4632821);
        this.skyUniforms.uMidColor.value.setHex(8706303);
        this.skyUniforms.uHorizonColor.value.setHex(12775679);
        this.scene.background = new THREE.Color(8969471);
        fog.color.setHex(11857151);
        fog.near = 58;
        fog.far = 152;
        this.hemiLight.color.setHex(14678015);
        this.hemiLight.groundColor.setHex(4947032);
        this.hemiLight.intensity = 1.5;
        this.sun.color.setHex(16774620);
        this.sun.intensity = 2.5;
        if (this.riverMat) {
          this.riverMat.color.setHex(3328228);
          this.riverMat.roughness = 0.24;
          this.riverMat.metalness = 0.08;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(15137791);
          this.foamStreakMat.opacity = 0.42;
        }
      } else {
        this.skyUniforms.uTopColor.value.setHex(7185604);
        this.skyUniforms.uMidColor.value.setHex(10668254);
        this.skyUniforms.uHorizonColor.value.setHex(13164523);
        this.scene.background = new THREE.Color(10931168);
        fog.color.setHex(12901608);
        fog.near = 64;
        fog.far = 172;
        this.hemiLight.color.setHex(14872824);
        this.hemiLight.groundColor.setHex(4083028);
        this.hemiLight.intensity = 1.65;
        this.sun.color.setHex(16775146);
        this.sun.intensity = 2.35;
        if (this.riverMat) {
          this.riverMat.color.setHex(2918026);
          this.riverMat.roughness = 0.18;
          this.riverMat.metalness = 0.16;
        }
        if (this.foamStreakMat) {
          this.foamStreakMat.color.setHex(14480885);
          this.foamStreakMat.opacity = 0.24;
        }
      }
    } else if (weather === "sunset") {
      this.sunBaseOffset.set(-22, 13, -18);
      this.skyUniforms.uTopColor.value.setHex(isUrban ? 3878236 : 4928622);
      this.skyUniforms.uMidColor.value.setHex(isUrban ? 13068398 : 14577256);
      this.skyUniforms.uHorizonColor.value.setHex(isUrban ? 15902059 : 16757606);
      this.skyUniforms.uSunDir.value.set(-0.26, 0.16, -0.95).normalize();
      this.skyUniforms.uSunColor.value.setHex(16765565);
      this.skyUniforms.uSunGlow.value = 1.25;
      this.scene.background = new THREE.Color(16097130);
      fog.color.setHex(isUrban ? 14718576 : 16032882);
      fog.near = 52;
      fog.far = isUrban ? 164 : 150;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(16763299);
      this.cloudMat.emissive.setHex(7220506);
      this.cloudMat.emissiveIntensity = 0.35;
      this.hemiLight.color.setHex(16760460);
      this.hemiLight.groundColor.setHex(isUrban ? 3811902 : 4993092);
      this.hemiLight.intensity = 1.32;
      this.sun.color.setHex(16751434);
      this.sun.intensity = 2.65;
      this.renderer.toneMappingExposure = 1.05;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 3436410 : isResidential ? 3116968 : 3447731);
        this.riverMat.roughness = 0.16;
        this.riverMat.metalness = 0.22;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(16768959);
        this.foamStreakMat.opacity = isUrban ? 0.28 : 0.42;
      }
    } else if (weather === "night") {
      this.sunBaseOffset.set(16, 28, 12);
      this.skyUniforms.uTopColor.value.setHex(462884);
      this.skyUniforms.uMidColor.value.setHex(1122887);
      this.skyUniforms.uHorizonColor.value.setHex(2243177);
      this.skyUniforms.uSunDir.value.set(0.32, 0.38, -0.86).normalize();
      this.skyUniforms.uSunColor.value.setHex(13164287);
      this.skyUniforms.uSunGlow.value = 0.38;
      this.scene.background = new THREE.Color(1451850);
      fog.color.setHex(1847641);
      fog.near = 50;
      fog.far = isUrban ? 168 : 152;
      this.starsPoints.visible = true;
      this.moonGroup.visible = true;
      this.cloudMat.color.setHex(3558256);
      this.cloudMat.emissive.setHex(1187899);
      this.cloudMat.emissiveIntensity = 0.25;
      this.hemiLight.color.setHex(5997252);
      this.hemiLight.groundColor.setHex(1846343);
      this.hemiLight.intensity = 1.18;
      this.sun.color.setHex(11062527);
      this.sun.intensity = 1.38;
      this.renderer.toneMappingExposure = 1.12;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 1724518 : isResidential ? 1925765 : 2125201);
        this.riverMat.roughness = 0.15;
        this.riverMat.metalness = 0.25;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(10409205);
        this.foamStreakMat.opacity = isUrban ? 0.28 : 0.38;
      }
    } else {
      this.sunBaseOffset.set(12, 30, 14);
      this.skyUniforms.uTopColor.value.setHex(4676718);
      this.skyUniforms.uMidColor.value.setHex(6848401);
      this.skyUniforms.uHorizonColor.value.setHex(9413813);
      this.skyUniforms.uSunDir.value.set(0.2, 0.7, -0.68).normalize();
      this.skyUniforms.uSunColor.value.setHex(14214896);
      this.skyUniforms.uSunGlow.value = 0.15;
      this.scene.background = new THREE.Color(8229798);
      fog.color.setHex(9085106);
      fog.near = 42;
      fog.far = isUrban ? 148 : 136;
      this.starsPoints.visible = false;
      this.moonGroup.visible = false;
      this.cloudMat.color.setHex(8163230);
      this.cloudMat.emissive.setHex(2635330);
      this.cloudMat.emissiveIntensity = 0.18;
      this.hemiLight.color.setHex(12111065);
      this.hemiLight.groundColor.setHex(3557972);
      this.hemiLight.intensity = 1.48;
      this.sun.color.setHex(14412018);
      this.sun.intensity = 1.45;
      this.renderer.toneMappingExposure = 1.02;
      if (this.riverMat) {
        this.riverMat.color.setHex(isUrban ? 2056043 : isResidential ? 2389900 : 2589593);
        this.riverMat.roughness = 0.16;
        this.riverMat.metalness = 0.22;
      }
      if (this.foamStreakMat) {
        this.foamStreakMat.color.setHex(13363445);
        this.foamStreakMat.opacity = 0.36;
      }
    }
    this.sun.position.set(
      this.getRiverCenterX(0) + this.sunBaseOffset.x,
      this.sunBaseOffset.y,
      this.sunBaseOffset.z
    );
    const isRain = weather === "rain";
    this.rainLines.visible = isRain;
    this.rainRippleMesh.visible = isRain;
    const isNight = weather === "night";
    const isSunset = weather === "sunset";
    this.boatHeadlight.intensity = isNight ? 56 : isSunset ? 22 : isRain ? 18 : 0;
    this.boatDeckLight.intensity = isNight ? 9.5 : isSunset ? 3.5 : isRain ? 2.5 : 0;
    this.boatLampMesh.visible = isNight || isSunset || isRain;
    this.boatBeamMesh.visible = isNight || isSunset;
    const beamMat = this.boatBeamMesh.material;
    beamMat.uniforms.uOpacity.value = isNight ? 0.24 : 0.12;
    const dockLightIntensity = isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0;
    if (this.startDockLight) this.startDockLight.intensity = dockLightIntensity;
    if (this.goalDockLight) this.goalDockLight.intensity = dockLightIntensity * 1.2;
    const showHalos = isNight || isSunset || isRain;
    this.streetlampHaloMat.opacity = isNight ? 0.56 : isSunset ? 0.34 : 0.22;
    for (const halo of this.streetlampHalos) {
      halo.visible = showHalos;
    }
    if (this.urbanStreetlampHaloMesh) {
      this.urbanStreetlampHaloMesh.visible = showHalos;
    }
    const lampIntensity = isNight ? 2.8 : isSunset ? 1.5 : isRain ? 1.15 : 0.45;
    for (const mat of this.emissiveLampMats) {
      mat.emissiveIntensity = lampIntensity;
    }
    const warmWinIntensity = isNight ? 1.85 : isSunset ? 0.85 : isRain ? 0.42 : 0;
    for (const mat of this.emissiveWindowWarmMats) {
      mat.emissive.setHex(16764789);
      mat.emissiveIntensity = warmWinIntensity;
    }
    const coolWinIntensity = isNight ? 1.25 : isSunset ? 0.48 : isRain ? 0.28 : 0;
    for (const mat of this.emissiveWindowCoolMats) {
      mat.emissive.setHex(isSunset ? 16758906 : 10279167);
      mat.emissiveIntensity = coolWinIntensity;
    }
    const hazardIntensity = isNight ? 0.55 : isRain ? 0.22 : 0;
    for (const mat of this.emissiveHazardMats) {
      mat.emissive.setHex(16763187);
      mat.emissiveIntensity = hazardIntensity;
    }
    const trashGlow = isNight ? 0.36 : isRain ? 0.14 : 0;
    for (const mat of this.trashGlowMats) {
      mat.emissive.copy(mat.color);
      mat.emissiveIntensity = trashGlow;
    }
    for (const item of this.horizonSkylineMats) {
      if (isNight) {
        item.mat.color.setHex(2043986);
        item.mat.emissive.setHex(2767708);
        item.mat.emissiveIntensity = 0.45;
      } else if (isSunset) {
        item.mat.color.setHex(item.baseColor).lerp(new THREE.Color(13205109), 0.35);
        item.mat.emissive.setHex(3809320);
        item.mat.emissiveIntensity = 0.2;
      } else {
        item.mat.color.setHex(item.baseColor);
        item.mat.emissive.setHex(0);
        item.mat.emissiveIntensity = 0;
      }
    }
    this.setBoatFlash(0);
  }
  static smootherstep(t) {
    const c = Math.max(0, Math.min(1, t));
    return c * c * c * (c * (c * 6 - 15) + 10);
  }
  getCurveXAtDistance(s) {
    const startStraight = 48;
    const startRamp = 60;
    const goalStraight = 55;
    const goalRamp = 70;
    const courseLength = STAGES[this.currentStage].courseDistance;
    const goalStraightStart = courseLength - goalStraight;
    if (s <= startStraight || s >= goalStraightStart) {
      return 0;
    }
    const startEnv = s < startStraight + startRamp ? _RiverWorld.smootherstep((s - startStraight) / startRamp) : 1;
    const goalEnv = s > goalStraightStart - goalRamp ? _RiverWorld.smootherstep((goalStraightStart - s) / goalRamp) : 1;
    const envelope = startEnv * goalEnv;
    const u = s - startStraight;
    if (this.currentStage === "urban") {
      return envelope * (14 * Math.sin(u * 0.028) + 5.8 * Math.sin(u * 0.061));
    }
    if (this.currentStage === "residential") {
      return envelope * (13 * Math.sin(u * 0.026) - 5.5 * Math.sin(u * 0.054));
    }
    return envelope * (15 * Math.sin(u * 0.023) + 6 * Math.sin(u * 0.049));
  }
  getCurveSlopeAtDistance(s) {
    const eps = 0.25;
    return (this.getCurveXAtDistance(s + eps) - this.getCurveXAtDistance(s - eps)) / (2 * eps);
  }
  getRiverCenterX(z) {
    return this.getCurveXAtDistance(this.scrollDistance - z);
  }
  getRiverSlope(z) {
    return this.getCurveSlopeAtDistance(this.scrollDistance - z);
  }
  getRiverYaw(z) {
    return -Math.atan(this.getRiverSlope(z));
  }
  setScrollDistance(dist) {
    this.scrollDistance = dist;
    this.updateCurvedGeometry();
    this.syncSceneryTransforms();
  }
  setupLighting() {
    const hemi = new THREE.HemisphereLight(14678015, 3833162, 1.5);
    this.scene.add(hemi);
    this.hemiLight = hemi;
    const sun = new THREE.DirectionalLight(16774620, 2.5);
    sun.position.set(18, 32, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -22;
    sun.shadow.bias = -5e-4;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }
  setupSkyAndHorizon() {
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(3909874) },
      uMidColor: { value: new THREE.Color(7656191) },
      uHorizonColor: { value: new THREE.Color(11726079) },
      uSunDir: { value: new THREE.Vector3(0.32, 0.58, -0.75).normalize() },
      uSunColor: { value: new THREE.Color(16774870) },
      uSunGlow: { value: 0.65 }
    };
    const skyGeo = new THREE.SphereGeometry(205, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunGlow;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
          col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 12.0) * 0.35 + pow(sunDot, 120.0) * 0.9;
          col += uSunColor * halo * uSunGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
    const starCount = 240;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.84);
      const r = 185;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 15398143,
      size: 1.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.starsPoints.visible = false;
    this.starsPoints.frustumCulled = false;
    this.scene.add(this.starsPoints);
    this.moonGroup = new THREE.Group();
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 16, 12),
      new THREE.MeshBasicMaterial({ color: 16775388, fog: false })
    );
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(10.5, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 11194623,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      })
    );
    this.moonGroup.add(moonDisc);
    this.moonGroup.add(moonHalo);
    this.moonGroup.position.set(66, 39, -148);
    this.moonGroup.visible = false;
    this.scene.add(this.moonGroup);
    this.horizonGroup = new THREE.Group();
    this.scene.add(this.horizonGroup);
    this.natureHorizonGroup = new THREE.Group();
    this.residentialHorizonGroup = new THREE.Group();
    this.urbanHorizonGroup = new THREE.Group();
    this.horizonGroup.add(this.natureHorizonGroup);
    this.horizonGroup.add(this.residentialHorizonGroup);
    this.horizonGroup.add(this.urbanHorizonGroup);
    const hillMatFar = new THREE.MeshStandardMaterial({
      color: 5945477,
      roughness: 0.9,
      flatShading: true
    });
    const hillMatMid = new THREE.MeshStandardMaterial({
      color: 4170594,
      roughness: 0.88,
      flatShading: true
    });
    const hillConfigs = [
      { x: -92, z: -135, r: 34, h: 28, mat: hillMatFar },
      { x: -58, z: -138, r: 32, h: 25, mat: hillMatFar },
      { x: -22, z: -142, r: 28, h: 22, mat: hillMatFar },
      { x: 24, z: -140, r: 30, h: 25, mat: hillMatFar },
      { x: 60, z: -134, r: 36, h: 30, mat: hillMatFar },
      { x: 96, z: -132, r: 34, h: 27, mat: hillMatFar },
      { x: -42, z: -122, r: 22, h: 16, mat: hillMatMid },
      { x: 46, z: -120, r: 24, h: 17, mat: hillMatMid }
    ];
    for (const hc of hillConfigs) {
      const geo = new THREE.ConeGeometry(hc.r, hc.h, 6);
      const mesh = new THREE.Mesh(geo, hc.mat);
      mesh.position.set(hc.x, hc.h * 0.42 - 1, hc.z);
      this.natureHorizonGroup.add(mesh);
    }
    const urbanHillMat = new THREE.MeshStandardMaterial({
      color: 8110760,
      roughness: 0.92,
      flatShading: true
    });
    for (const hc of [
      { x: -86, z: -146, r: 38, h: 20 },
      { x: -34, z: -148, r: 34, h: 17 },
      { x: 28, z: -148, r: 36, h: 18 },
      { x: 84, z: -144, r: 38, h: 21 }
    ]) {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(hc.r, hc.h, 6), urbanHillMat);
      mesh.position.set(hc.x, hc.h * 0.42 - 1, hc.z);
      this.residentialHorizonGroup.add(mesh);
    }
    const skylineColors = [11850982, 13163752, 14275527];
    const skylineMats = skylineColors.map((col) => {
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, flatShading: true });
      this.horizonSkylineMats.push({ mat, baseColor: col });
      return mat;
    });
    const skylineSpecs = [
      [-92, 12, 18, 10],
      [-76, 14, 14, 10],
      [-60, 11, 22, 10],
      [-46, 15, 16, 10],
      [-32, 10, 12, 9],
      [30, 12, 15, 10],
      [44, 14, 21, 10],
      [60, 11, 14, 9],
      [74, 15, 19, 10],
      [90, 13, 15, 10]
    ];
    for (let i = 0; i < skylineSpecs.length; i++) {
      const [bx, bw, bh, bd] = skylineSpecs[i];
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        skylineMats[i % skylineMats.length]
      );
      bldg.position.set(bx, bh * 0.5 - 1, -134 - i % 3 * 4);
      this.residentialHorizonGroup.add(bldg);
    }
    const metroSpecsColors = [
      [9023170, 0.65],
      [10797264, 0.72],
      [12505307, 0.78],
      [7642546, 0.6]
    ];
    const metroMats = metroSpecsColors.map(([col, rough]) => {
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: rough, flatShading: true });
      this.horizonSkylineMats.push({ mat, baseColor: col });
      return mat;
    });
    const metroSpecs = [
      [-98, 16, 48, 14],
      [-80, 14, 58, 13],
      [-64, 18, 42, 14],
      [-46, 15, 64, 14],
      [-30, 13, 46, 12],
      [-14, 14, 54, 12],
      [2, 16, 40, 12],
      [18, 15, 62, 14],
      [34, 14, 48, 12],
      [50, 18, 56, 14],
      [68, 15, 44, 13],
      [86, 16, 52, 14]
    ];
    const metroGeoBuckets = metroMats.map(() => []);
    for (let i = 0; i < metroSpecs.length; i++) {
      const [bx, bw, bh, bd] = metroSpecs[i];
      const g = new THREE.BoxGeometry(bw, bh, bd);
      g.translate(bx, bh * 0.5 - 1, -152 - i % 3 * 6);
      metroGeoBuckets[i % metroMats.length].push(g);
    }
    for (let m = 0; m < metroMats.length; m++) {
      const bucket = metroGeoBuckets[m];
      if (bucket.length === 0) continue;
      const merged = mergeGeometries(bucket, false);
      for (const g of bucket) g.dispose();
      if (merged) {
        const mesh = new THREE.Mesh(merged, metroMats[m]);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        this.urbanHorizonGroup.add(mesh);
      }
    }
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 16777215,
      roughness: 0.85,
      flatShading: true
    });
    this.cloudMat = cloudMat;
    const cloudSpots = [
      [-55, 25, -88, 1.3],
      [-28, 26, -85, 1.4],
      [18, 30, -105, 1.8],
      [48, 24, -75, 1.3],
      [-10, 29, -118, 1.6],
      [75, 27, -95, 1.5]
    ];
    const cloudOffsets = [
      [0, 0, 0, 3.2],
      [-2.8, -0.4, 0.4, 2.3],
      [2.7, -0.3, -0.3, 2.4],
      [0.4, 1.1, 0.2, 2.1]
    ];
    const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudInstanced = new THREE.InstancedMesh(
      cloudGeo,
      cloudMat,
      cloudSpots.length * cloudOffsets.length
    );
    cloudInstanced.castShadow = false;
    cloudInstanced.receiveShadow = false;
    cloudInstanced.frustumCulled = false;
    let cIdx = 0;
    for (const [cx, cy, cz, sc] of cloudSpots) {
      for (const [ox, oy, oz, rad] of cloudOffsets) {
        this._dummyPos.set(cx + ox * sc, cy + oy * sc, cz + oz * sc);
        this._dummyQuat.identity();
        this._dummyScale.set(1.2 * rad * sc, 0.65 * rad * sc, 0.9 * rad * sc);
        this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
        cloudInstanced.setMatrixAt(cIdx++, this._dummyMat);
      }
    }
    cloudInstanced.instanceMatrix.needsUpdate = true;
    this.horizonGroup.add(cloudInstanced);
  }
  setupBoatLighting() {
    this.boatHeadlight = new THREE.SpotLight(16773572, 0, 40, Math.PI / 4.2, 0.55, 1.4);
    this.boatHeadlight.position.set(0, 1.65, -1.6);
    const target = new THREE.Object3D();
    target.position.set(0, 0, -15);
    this.boatGroup.add(target);
    this.boatHeadlight.target = target;
    this.boatGroup.add(this.boatHeadlight);
    this.boatDeckLight = new THREE.PointLight(16765565, 0, 14, 1.7);
    this.boatDeckLight.position.set(0, 2.15, 0.2);
    this.boatGroup.add(this.boatDeckLight);
    this.boatLampMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({ color: 16775126 })
    );
    this.boatLampMesh.position.set(0, 1.45, -1.85);
    this.boatLampMesh.visible = false;
    this.boatGroup.add(this.boatLampMesh);
    const beamGeo = new THREE.ConeGeometry(3.4, 13.5, 20, 1, true);
    beamGeo.translate(0, -6.75, 0);
    beamGeo.rotateX(Math.PI / 2 - 0.12);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(16772784) },
        uOpacity: { value: 0.22 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float fade = pow(clamp(vUv.y, 0.0, 1.0), 1.85);
          float tipSoft = smoothstep(1.0, 0.88, vUv.y);
          gl_FragColor = vec4(uColor, fade * tipSoft * uOpacity);
        }
      `
    });
    this.boatBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    this.boatBeamMesh.position.set(0, 1.42, -1.85);
    this.boatBeamMesh.visible = false;
    this.boatGroup.add(this.boatBeamMesh);
  }
  setupRainSystem() {
    const dropCount = 260;
    this.rainPositions = new Float32Array(dropCount * 2 * 3);
    this.rainDrops = [];
    for (let i = 0; i < dropCount; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 54,
        y: Math.random() * 24,
        z: -62 + Math.random() * 78,
        speed: 32 + Math.random() * 14,
        len: 1.05 + Math.random() * 0.75
      });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 14480127,
      transparent: true,
      opacity: 0.44,
      depthWrite: false
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
    const rippleCount = 26;
    const rippleGeo = new THREE.RingGeometry(0.14, 0.24, 12);
    rippleGeo.rotateX(-Math.PI / 2);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 16777215,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.rainRippleMesh = new THREE.InstancedMesh(rippleGeo, rippleMat, rippleCount);
    this.rainRippleMesh.visible = false;
    this.rainRippleMesh.frustumCulled = false;
    this.scene.add(this.rainRippleMesh);
    this.rainRipples = [];
    for (let i = 0; i < rippleCount; i++) {
      const maxAge = 0.35 + Math.random() * 0.25;
      const z = -10 - Math.random() * 42;
      this.rainRipples.push({
        z,
        age: Math.random() * maxAge,
        maxAge,
        maxScale: 1.5 + Math.random() * 1.4,
        laneX: (Math.random() - 0.5) * 19
      });
      this._dummyPos.set(0, 0.045, z);
      this._dummyQuat.identity();
      this._dummyScale.setScalar(1e-3);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.rainRippleMesh.setMatrixAt(i, this._dummyMat);
      this._dummyColor.setRGB(0, 0, 0);
      this.rainRippleMesh.setColorAt(i, this._dummyColor);
    }
    this.rainRippleMesh.instanceMatrix.needsUpdate = true;
    if (this.rainRippleMesh.instanceColor) {
      this.rainRippleMesh.instanceColor.needsUpdate = true;
    }
  }
  async loadAssets() {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url, rx, ry) => new Promise((resolve) => {
      texLoader.load(
        url,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(rx, ry);
          resolve(t);
        },
        void 0,
        () => {
          const fallback = new THREE.DataTexture(new Uint8Array([180, 185, 190, 255]), 1, 1);
          fallback.needsUpdate = true;
          resolve(fallback);
        }
      );
    });
    [
      this.waterTex,
      this.grassTex,
      this.embankmentTex,
      this.walkwayTex,
      this.urbanConcreteTex,
      this.redBrickTex
    ] = await Promise.all([
      loadTex("assets/textures/water_diffuse.png", 3, 22),
      loadTex("assets/textures/bank_grass.png", 3, 18),
      loadTex("assets/textures/concrete_embankment.png", 1.4, 42),
      loadTex("assets/textures/walkway_paving.png", 1.6, 36),
      loadTex("assets/textures/urban_concrete.png", 1.1, 34),
      loadTex("assets/textures/red_brick.png", 1.5, 1.5)
    ]);
    this.buildRiverAndBanks();
    const gltfLoader = new GLTFLoader();
    const loadGlb = async (url, scale = 1) => {
      const gltf = await gltfLoader.loadAsync(url);
      const root = gltf.scene;
      root.scale.setScalar(scale);
      root.traverse((child) => {
        if (child.isMesh) {
          const m = child;
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });
      return root;
    };
    const [
      boat,
      bottle,
      can,
      tire,
      rockReef,
      sandbar,
      bridgePier,
      riverBuoy,
      mooredBarge,
      startDock,
      goalDock,
      tree,
      rock,
      houseA,
      houseB,
      houseC,
      apartment,
      streetlamp,
      urbanTree,
      hedgeFence,
      bankStairs,
      brickViaductBay,
      skyscraperGlass,
      skyscraperOffice,
      urbanMidrise
    ] = await Promise.all([
      loadGlb("assets/models/boat.glb", 1),
      loadGlb("assets/models/trash_bottle.glb", 1.35),
      loadGlb("assets/models/trash_can.glb", 1.35),
      loadGlb("assets/models/trash_tire.glb", 1.25),
      loadGlb("assets/models/rock_reef.glb", 1),
      loadGlb("assets/models/sandbar.glb", 1),
      loadGlb("assets/models/bridge_pier.glb", 1),
      loadGlb("assets/models/river_buoy.glb", 1),
      loadGlb("assets/models/moored_barge.glb", 1),
      loadGlb("assets/models/start_dock.glb", 1),
      loadGlb("assets/models/goal_dock.glb", 1),
      loadGlb("assets/models/tree.glb", 1.15),
      loadGlb("assets/models/rock.glb", 1.1),
      loadGlb("assets/models/house_a.glb", 1.05),
      loadGlb("assets/models/house_b.glb", 1.05),
      loadGlb("assets/models/house_c.glb", 1.05),
      loadGlb("assets/models/apartment.glb", 1.02),
      loadGlb("assets/models/streetlamp.glb", 1),
      loadGlb("assets/models/urban_tree.glb", 1.05),
      loadGlb("assets/models/hedge_fence.glb", 1),
      loadGlb("assets/models/bank_stairs.glb", 1),
      loadGlb("assets/models/brick_viaduct_bay.glb", 1),
      loadGlb("assets/models/skyscraper_glass.glb", 1),
      loadGlb("assets/models/skyscraper_office.glb", 1),
      loadGlb("assets/models/urban_midrise.glb", 1)
    ]);
    brickViaductBay.traverse((child) => {
      if (child.isMesh) {
        const mesh = child;
        const mat = mesh.material;
        if (mat && mat.name.includes("ViaductBrick")) {
          mat.map = this.redBrickTex;
          mat.color.setHex(15638408);
          mat.roughness = 0.8;
          mat.needsUpdate = true;
        }
      }
    });
    const startSign = this.createDockSignMesh("\u30B9\u30BF\u30FC\u30C8", "\u8239\u7740\u304D\u5834", "#0b5c7a", "#74f2ff", "#ffffff", 2.22, 0.86);
    startSign.position.set(10.55, 2.45, -3.51);
    startDock.add(startSign);
    const goalSign = this.createDockSignMesh("\u30B4\u30FC\u30EB", "\u8239\u7740\u304D\u5834", "#d92626", "#ffd13b", "#ffffff", 4.45, 1.14);
    goalSign.position.set(10.3, 5.85, 4.8);
    goalDock.add(goalSign);
    this.models = {
      boat,
      bottle,
      can,
      tire,
      rockReef,
      sandbar,
      bridgePier,
      riverBuoy,
      mooredBarge,
      startDock,
      goalDock,
      tree,
      rock,
      houseA,
      houseB,
      houseC,
      apartment,
      streetlamp,
      urbanTree,
      hedgeFence,
      bankStairs,
      brickViaductBay,
      skyscraperGlass,
      skyscraperOffice,
      urbanMidrise
    };
    const boatInstance = this.models.boat.clone(true);
    this.boatMaterials = [];
    boatInstance.traverse((child) => {
      if (child.isMesh) {
        const mesh = child;
        if (mesh.material) {
          const clonedMat = mesh.material.clone();
          mesh.material = clonedMat;
          this.boatMaterials.push(clonedMat);
        }
      }
    });
    this.boatGroup.add(boatInstance);
    this.registerEmissiveMaterials();
    this.populateNatureScenery();
    this.populateResidentialScenery();
    this.populateUrbanScenery();
    this.setStage(this.currentStage);
  }
  registerEmissiveMaterials() {
    const seen = /* @__PURE__ */ new Set();
    const lampNames = ["LampGlobe", "DockLantern", "GoalLantern", "BuoyBeacon", "BargeBeacon", "EcoBeacon"];
    const warmWinNames = ["HouseAWin", "HouseBWin", "HouseCWin", "AptWin", "MidWin", "BargeWin", "ViaductGlass"];
    const coolWinNames = ["OffWin", "SkyGlass", "SkyGlassDark"];
    const hazardNames = ["PierHazardYellow"];
    const scanGroup = (root, isTrash = false) => {
      root.traverse((child) => {
        if (!child.isMesh) return;
        const mat = child.material;
        if (!mat || !mat.isMeshStandardMaterial || seen.has(mat)) return;
        seen.add(mat);
        if (isTrash) {
          this.trashGlowMats.push(mat);
          return;
        }
        const name = mat.name || "";
        if (lampNames.some((n) => name.includes(n))) {
          if (mat.emissive.getHex() === 0) {
            mat.emissive.setHex(16765557);
          }
          this.emissiveLampMats.push(mat);
        } else if (warmWinNames.some((n) => name.includes(n))) {
          this.emissiveWindowWarmMats.push(mat);
        } else if (coolWinNames.some((n) => name.includes(n))) {
          this.emissiveWindowCoolMats.push(mat);
        } else if (hazardNames.some((n) => name.includes(n))) {
          this.emissiveHazardMats.push(mat);
        }
      });
    };
    scanGroup(this.models.bottle, true);
    scanGroup(this.models.can, true);
    scanGroup(this.models.tire, true);
    for (const model of [
      this.models.streetlamp,
      this.models.startDock,
      this.models.goalDock,
      this.models.riverBuoy,
      this.models.mooredBarge,
      this.models.bridgePier,
      this.models.houseA,
      this.models.houseB,
      this.models.houseC,
      this.models.apartment,
      this.models.brickViaductBay,
      this.models.skyscraperGlass,
      this.models.skyscraperOffice,
      this.models.urbanMidrise
    ]) {
      scanGroup(model);
    }
  }
  attachStreetlampHalo(lamp) {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), this.streetlampHaloMat);
    halo.position.set(0, 4.35, 0);
    halo.visible = false;
    lamp.add(halo);
    this.streetlampHalos.push(halo);
  }
  registerCurvedRibbon(geo, mat, receiveShadow, recomputeNormals, parent = this.scene, stage) {
    const pos = geo.attributes.position;
    const count = pos.count;
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      baseX[i] = pos.getX(i);
      baseZ[i] = pos.getZ(i);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = receiveShadow;
    mesh.frustumCulled = false;
    parent.add(mesh);
    this.curvedRibbons.push({ mesh, baseX, baseZ, recomputeNormals, stage });
    return mesh;
  }
  updateCurvedGeometry() {
    for (const ribbon of this.curvedRibbons) {
      if (ribbon.stage && ribbon.stage !== this.currentStage) continue;
      const geo = ribbon.mesh.geometry;
      const pos = geo.attributes.position;
      const { baseX, baseZ } = ribbon;
      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, baseX[i] + this.getRiverCenterX(baseZ[i]));
      }
      pos.needsUpdate = true;
      if (ribbon.recomputeNormals) {
        geo.computeVertexNormals();
      }
    }
  }
  buildRiverAndBanks() {
    const zSegs = 76;
    const riverLength = 190;
    const centerZ = -68;
    const riverGeo = new THREE.PlaneGeometry(25, riverLength, 2, zSegs);
    riverGeo.rotateX(-Math.PI / 2);
    riverGeo.translate(0, 0, centerZ);
    this.riverMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 3856110,
      roughness: 0.24,
      metalness: 0.08
    });
    this.registerCurvedRibbon(riverGeo, this.riverMat, true, false);
    const streakCount = 34;
    const streakGeo = new THREE.PlaneGeometry(0.24, 5.2);
    streakGeo.rotateX(-Math.PI / 2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 15137791,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.foamStreakMat = streakMat;
    this.foamStreakMesh = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    this.foamStreakMesh.frustumCulled = false;
    this.scene.add(this.foamStreakMesh);
    for (let i = 0; i < streakCount; i++) {
      const laneX = (Math.random() - 0.5) * 19.5;
      const z = -135 + Math.random() * 155;
      const scaleX = 0.6 + Math.random() * 0.9;
      const scaleY = 0.7 + Math.random() * 1.1;
      this.foamStreaks.push({
        z,
        laneX,
        scaleX,
        scaleY,
        speedMult: 1.05 + Math.random() * 0.25
      });
      this._dummyPos.set(this.getRiverCenterX(z) + laneX, 0.03, z);
      this._dummyQuat.setFromAxisAngle(this._yAxis, this.getRiverYaw(z));
      this._dummyScale.set(scaleX, 1, scaleY);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.foamStreakMesh.setMatrixAt(i, this._dummyMat);
    }
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;
    const shoreFoamMat = new THREE.MeshBasicMaterial({
      color: 15269375,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const bankMat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      color: 7785562,
      roughness: 0.85
    });
    const edgeSoilMat = new THREE.MeshStandardMaterial({
      color: 11963736,
      roughness: 0.92,
      flatShading: true
    });
    for (const side of [-1, 1]) {
      const foamGeo = new THREE.PlaneGeometry(0.6, riverLength, 1, zSegs);
      foamGeo.rotateX(-Math.PI / 2);
      foamGeo.translate(side * 10.65, 0.04, centerZ);
      this.registerCurvedRibbon(foamGeo, shoreFoamMat, false, false, this.natureBankGroup, "nature");
      const slopeGeo = new THREE.PlaneGeometry(3.25, riverLength, 1, zSegs);
      slopeGeo.rotateX(-Math.PI / 2);
      slopeGeo.rotateZ(side * 0.57);
      slopeGeo.translate(side * 11.65, 0.52, centerZ);
      this.registerCurvedRibbon(slopeGeo, edgeSoilMat, true, true, this.natureBankGroup, "nature");
      const terraceGeo = new THREE.PlaneGeometry(54, riverLength, 1, zSegs);
      terraceGeo.rotateX(-Math.PI / 2);
      terraceGeo.translate(side * 39.8, 1.35, centerZ);
      this.registerCurvedRibbon(terraceGeo, bankMat, true, false, this.natureBankGroup, "nature");
    }
    const embankmentMat = new THREE.MeshStandardMaterial({
      map: this.embankmentTex,
      color: 14476006,
      roughness: 0.84
    });
    const copingMat = new THREE.MeshStandardMaterial({
      color: 15593972,
      roughness: 0.72,
      flatShading: true
    });
    const walkwayMat = new THREE.MeshStandardMaterial({
      map: this.walkwayTex,
      color: 16051938,
      roughness: 0.82
    });
    const residentialGroundMat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      color: 9228404,
      roughness: 0.86
    });
    for (const side of [-1, 1]) {
      const foamGeo = new THREE.PlaneGeometry(0.55, riverLength, 1, zSegs);
      foamGeo.rotateX(-Math.PI / 2);
      foamGeo.translate(side * 10.55, 0.04, centerZ);
      this.registerCurvedRibbon(foamGeo, shoreFoamMat, false, false, this.residentialBankGroup, "residential");
      const embGeo = new THREE.PlaneGeometry(3.15, riverLength, 1, zSegs);
      embGeo.rotateX(-Math.PI / 2);
      embGeo.rotateZ(side * 0.6);
      embGeo.translate(side * 11.65, 0.54, centerZ);
      this.registerCurvedRibbon(embGeo, embankmentMat, true, true, this.residentialBankGroup, "residential");
      const copingGeo = new THREE.PlaneGeometry(0.52, riverLength, 1, zSegs);
      copingGeo.rotateX(-Math.PI / 2);
      copingGeo.translate(side * 13.05, 1.43, centerZ);
      this.registerCurvedRibbon(copingGeo, copingMat, true, false, this.residentialBankGroup, "residential");
      const walkGeo = new THREE.PlaneGeometry(4.5, riverLength, 1, zSegs);
      walkGeo.rotateX(-Math.PI / 2);
      walkGeo.translate(side * 15.5, 1.4, centerZ);
      this.registerCurvedRibbon(walkGeo, walkwayMat, true, false, this.residentialBankGroup, "residential");
      const groundGeo = new THREE.PlaneGeometry(52, riverLength, 1, zSegs);
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.translate(side * 43.7, 1.38, centerZ);
      this.registerCurvedRibbon(groundGeo, residentialGroundMat, true, false, this.residentialBankGroup, "residential");
    }
    const urbanWallMat = new THREE.MeshStandardMaterial({
      map: this.urbanConcreteTex,
      color: 11383992,
      roughness: 0.86
    });
    const urbanDampBaseMat = new THREE.MeshStandardMaterial({
      color: 5727841,
      roughness: 0.78,
      flatShading: true
    });
    const urbanLedgeMat = new THREE.MeshStandardMaterial({
      map: this.walkwayTex,
      color: 12765130,
      roughness: 0.84
    });
    const urbanCopingMat = new THREE.MeshStandardMaterial({
      color: 7765378,
      roughness: 0.78,
      flatShading: true
    });
    const urbanGroundMat = new THREE.MeshStandardMaterial({
      color: 9278875,
      roughness: 0.88
    });
    const urbanFoamMat = new THREE.MeshBasicMaterial({
      color: 13167852,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    });
    const urbanZSegs = 48;
    const leftFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, urbanZSegs);
    leftFoamGeo.rotateX(-Math.PI / 2);
    leftFoamGeo.translate(-10.45, 0.04, centerZ);
    this.registerCurvedRibbon(leftFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, "urban");
    const leftDampGeo = new THREE.PlaneGeometry(1.15, riverLength, 1, urbanZSegs);
    leftDampGeo.rotateX(-Math.PI / 2);
    leftDampGeo.rotateZ(-1.12);
    leftDampGeo.translate(-10.72, 0.14, centerZ);
    this.registerCurvedRibbon(leftDampGeo, urbanDampBaseMat, false, false, this.urbanBankGroup, "urban");
    const leftWallGeo = new THREE.PlaneGeometry(2.25, riverLength, 1, urbanZSegs);
    leftWallGeo.rotateX(-Math.PI / 2);
    leftWallGeo.rotateZ(-1.26);
    leftWallGeo.translate(-11.24, 1.5, centerZ);
    this.registerCurvedRibbon(leftWallGeo, urbanWallMat, false, false, this.urbanBankGroup, "urban");
    const leftLedgeGeo = new THREE.PlaneGeometry(4.2, riverLength, 1, urbanZSegs);
    leftLedgeGeo.rotateX(-Math.PI / 2);
    leftLedgeGeo.translate(-13.55, 2.5, centerZ);
    this.registerCurvedRibbon(leftLedgeGeo, urbanLedgeMat, false, false, this.urbanBankGroup, "urban");
    const leftCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, urbanZSegs);
    leftCityGroundGeo.rotateX(-Math.PI / 2);
    leftCityGroundGeo.translate(-45.5, 2.48, centerZ);
    this.registerCurvedRibbon(leftCityGroundGeo, urbanGroundMat, false, false, this.urbanBankGroup, "urban");
    const rightFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, urbanZSegs);
    rightFoamGeo.rotateX(-Math.PI / 2);
    rightFoamGeo.translate(10.45, 0.04, centerZ);
    this.registerCurvedRibbon(rightFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, "urban");
    const rightLowWallGeo = new THREE.PlaneGeometry(2.15, riverLength, 1, urbanZSegs);
    rightLowWallGeo.rotateX(-Math.PI / 2);
    rightLowWallGeo.rotateZ(1.08);
    rightLowWallGeo.translate(11.02, 0.56, centerZ);
    this.registerCurvedRibbon(rightLowWallGeo, urbanWallMat, true, false, this.urbanBankGroup, "urban");
    const rightLedgeGeo = new THREE.PlaneGeometry(2.55, riverLength, 1, urbanZSegs);
    rightLedgeGeo.rotateX(-Math.PI / 2);
    rightLedgeGeo.translate(12.72, 1.44, centerZ);
    this.registerCurvedRibbon(rightLedgeGeo, urbanLedgeMat, true, false, this.urbanBankGroup, "urban");
    const rightUpperWallGeo = new THREE.PlaneGeometry(1.85, riverLength, 1, urbanZSegs);
    rightUpperWallGeo.rotateX(-Math.PI / 2);
    rightUpperWallGeo.rotateZ(1.28);
    rightUpperWallGeo.translate(14.12, 2.3, centerZ);
    this.registerCurvedRibbon(rightUpperWallGeo, urbanWallMat, false, false, this.urbanBankGroup, "urban");
    const rightCopingGeo = new THREE.PlaneGeometry(0.85, riverLength, 1, urbanZSegs);
    rightCopingGeo.rotateX(-Math.PI / 2);
    rightCopingGeo.translate(14.78, 3.16, centerZ);
    this.registerCurvedRibbon(rightCopingGeo, urbanCopingMat, false, false, this.urbanBankGroup, "urban");
    const rightCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, urbanZSegs);
    rightCityGroundGeo.rotateX(-Math.PI / 2);
    rightCityGroundGeo.translate(45.1, 3.12, centerZ);
    this.registerCurvedRibbon(rightCityGroundGeo, urbanGroundMat, false, false, this.urbanBankGroup, "urban");
    this.updateCurvedGeometry();
  }
  createGuardrailSegment() {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 15397108, roughness: 0.45, metalness: 0.25 });
    const railMat = new THREE.MeshStandardMaterial({ color: 16251644, roughness: 0.35, metalness: 0.3 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 1885660, roughness: 0.4 });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 6.85), railMat);
    topRail.position.set(0, 0.94, 0);
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    group.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 6.85), railMat);
    midRail.position.set(0, 0.54, 0);
    midRail.castShadow = true;
    group.add(midRail);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.9), stripeMat);
    accent.position.set(0, 0.94, 0);
    group.add(accent);
    for (const pz of [-2.3, 0, 2.3]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.12), postMat);
      post.position.set(0, 0.5, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }
    return group;
  }
  populateNatureScenery() {
    const numRows = 24;
    for (let i = 0; i < numRows; i++) {
      const z = -140 + i / numRows * 165;
      for (const side of [-1, 1]) {
        const tree = this.models.tree.clone(true);
        const laneX = side * (14.5 + (i * 7 + (side > 0 ? 3 : 0)) % 9 * 1.6);
        const tz = z + (side > 0 ? 3.5 : 0);
        const sc = 0.85 + (i * 13 + (side > 0 ? 5 : 1)) % 7 * 0.1;
        tree.position.set(this.getRiverCenterX(tz) + laneX, 1.25, tz);
        tree.rotation.y = (i * 1.7 + side) % (Math.PI * 2);
        tree.scale.setScalar(sc);
        this.natureSceneryGroup.add(tree);
        this.natureProps.push({ obj: tree, side, laneX, hideNearDock: true });
        if (i % 2 === 0) {
          const rock = this.models.rock.clone(true);
          const rLaneX = side * (12.2 + i * 3 % 4 * 0.6);
          const rz = z + 2.2;
          rock.position.set(this.getRiverCenterX(rz) + rLaneX, 0.75, rz);
          rock.rotation.y = i * 2.1;
          rock.scale.setScalar(0.75 + i % 3 * 0.28);
          this.natureSceneryGroup.add(rock);
          this.natureProps.push({ obj: rock, side, laneX: rLaneX, hideNearDock: true });
        }
      }
    }
  }
  populateResidentialScenery() {
    const numRows = 24;
    const span = 165;
    const buildingTemplates = [
      this.models.houseA,
      this.models.houseB,
      this.models.houseC,
      this.models.apartment,
      this.models.houseB,
      this.models.houseA,
      this.models.houseC
    ];
    for (let i = 0; i < numRows; i++) {
      const z = -140 + i / numRows * span;
      for (const side of [-1, 1]) {
        const faceRiverYaw = side === 1 ? 0 : Math.PI;
        const hasStairs = i % 6 === 2 && side === -1 || i % 6 === 5 && side === 1;
        if (!hasStairs) {
          const rail = this.createGuardrailSegment();
          const railLaneX = side * 13.15;
          rail.position.set(this.getRiverCenterX(z) + railLaneX, 1.4, z);
          this.residentialSceneryGroup.add(rail);
          this.residentialProps.push({
            obj: rail,
            side,
            laneX: railLaneX,
            alignToRiver: true,
            baseYaw: 0,
            hideNearDock: true
          });
        } else {
          const stairs = this.models.bankStairs.clone(true);
          const sLaneX = side * 11.7;
          stairs.position.set(this.getRiverCenterX(z) + sLaneX, 0, z);
          this.residentialSceneryGroup.add(stairs);
          this.residentialProps.push({
            obj: stairs,
            side,
            laneX: sLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true
          });
        }
        if (i % 3 === (side === 1 ? 1 : 0)) {
          const lamp = this.models.streetlamp.clone(true);
          this.attachStreetlampHalo(lamp);
          const lampLaneX = side * 16.95;
          const lz = z + 1.2;
          lamp.position.set(this.getRiverCenterX(lz) + lampLaneX, 1.4, lz);
          this.residentialSceneryGroup.add(lamp);
          this.residentialProps.push({
            obj: lamp,
            side,
            laneX: lampLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true
          });
        }
        if (i % 2 === 0) {
          const hedge = this.models.hedgeFence.clone(true);
          const hLaneX = side * 18.2;
          hedge.position.set(this.getRiverCenterX(z) + hLaneX, 1.38, z);
          this.residentialSceneryGroup.add(hedge);
          this.residentialProps.push({
            obj: hedge,
            side,
            laneX: hLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: true
          });
        } else {
          const uTree = this.models.urbanTree.clone(true);
          const tLaneX = side * 18;
          const tz = z + (side > 0 ? 0.8 : -0.6);
          uTree.position.set(this.getRiverCenterX(tz) + tLaneX, 1.38, tz);
          uTree.scale.setScalar(0.88 + (i * 5 + (side > 0 ? 2 : 0)) % 4 * 0.08);
          this.residentialSceneryGroup.add(uTree);
          this.residentialProps.push({
            obj: uTree,
            side,
            laneX: tLaneX,
            alignToRiver: false,
            baseYaw: i * 1.3 % (Math.PI * 2),
            hideNearDock: true
          });
        }
        if (i % 2 === (side === 1 ? 0 : 1)) {
          const bIdx = (i * 3 + (side > 0 ? 0 : 2)) % buildingTemplates.length;
          const bldg = buildingTemplates[bIdx].clone(true);
          const isApt = bIdx === 3;
          const bLaneX = side * (isApt ? 23.6 : 22.6 + i * 7 % 3 * 0.75);
          const bz = z + (side > 0 ? 1 : -1);
          bldg.position.set(this.getRiverCenterX(bz) + bLaneX, 1.38, bz);
          const sc = isApt ? 1 : 0.94 + (i * 11 + (side > 0 ? 1 : 3)) % 4 * 0.05;
          bldg.scale.setScalar(sc);
          this.residentialSceneryGroup.add(bldg);
          this.residentialProps.push({
            obj: bldg,
            side,
            laneX: bLaneX,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: false
          });
        }
        if (i % 2 === (side === 1 ? 1 : 0)) {
          const bIdx = (i * 5 + (side > 0 ? 3 : 1)) % buildingTemplates.length;
          const bldg2 = buildingTemplates[bIdx].clone(true);
          const bLaneX2 = side * (32.8 + i * 3 % 4 * 1.4);
          const bz2 = z + 2.4;
          bldg2.position.set(this.getRiverCenterX(bz2) + bLaneX2, 1.38, bz2);
          bldg2.scale.setScalar(0.95 + i * 7 % 3 * 0.08);
          this.residentialSceneryGroup.add(bldg2);
          this.residentialProps.push({
            obj: bldg2,
            side,
            laneX: bLaneX2,
            alignToRiver: true,
            baseYaw: faceRiverYaw,
            hideNearDock: false
          });
        }
      }
    }
  }
  extractMergedParts(root) {
    root.updateMatrixWorld(true);
    const byMaterial = /* @__PURE__ */ new Map();
    root.traverse((child) => {
      if (!child.isMesh) return;
      const mesh = child;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat || !mesh.geometry) return;
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      let list = byMaterial.get(mat);
      if (!list) {
        list = [];
        byMaterial.set(mat, list);
      }
      list.push(geo);
    });
    const parts = [];
    for (const [material, geos] of byMaterial.entries()) {
      if (geos.length === 0) continue;
      if (geos.length === 1) {
        parts.push({ geometry: geos[0], material });
        continue;
      }
      const commonKeys = Object.keys(geos[0].attributes).filter(
        (key) => geos.every((g) => Boolean(g.attributes[key]))
      );
      for (const g of geos) {
        for (const key of Object.keys(g.attributes)) {
          if (!commonKeys.includes(key)) {
            g.deleteAttribute(key);
          }
        }
      }
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (merged) {
        parts.push({ geometry: merged, material });
      }
    }
    return parts;
  }
  createInstancedBatch(template, items, parent, options) {
    const parts = this.extractMergedParts(template);
    const meshes = [];
    const castShadow = options?.castShadow ?? false;
    const receiveShadow = options?.receiveShadow ?? false;
    for (const part of parts) {
      const inst = new THREE.InstancedMesh(part.geometry, part.material, items.length);
      inst.castShadow = castShadow;
      inst.receiveShadow = receiveShadow;
      inst.frustumCulled = false;
      parent.add(inst);
      meshes.push(inst);
    }
    let haloMesh;
    if (options?.haloOffsetY !== void 0) {
      const haloGeo = new THREE.SphereGeometry(0.75, 10, 8);
      haloMesh = new THREE.InstancedMesh(haloGeo, this.streetlampHaloMat, items.length);
      haloMesh.visible = false;
      haloMesh.frustumCulled = false;
      parent.add(haloMesh);
    }
    return { meshes, items, haloMesh, haloOffsetY: options?.haloOffsetY };
  }
  createUrbanRailingSegment(lengthZ = 8.4) {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 2765111, roughness: 0.48, metalness: 0.55 });
    const railMat = new THREE.MeshStandardMaterial({ color: 3489350, roughness: 0.42, metalness: 0.6 });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, lengthZ), railMat);
    topRail.position.set(0, 0.96, 0);
    group.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, lengthZ), railMat);
    midRail.position.set(0, 0.52, 0);
    group.add(midRail);
    const half = lengthZ * 0.42;
    for (const pz of [-half, -half * 0.33, half * 0.33, half]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1, 0.09), postMat);
      post.position.set(0, 0.5, pz);
      group.add(post);
    }
    return group;
  }
  populateUrbanScenery() {
    const span = 165;
    this.urbanInstancedBatches = [];
    const viaductBays = 20;
    const viaductItems = [];
    for (let i = 0; i < viaductBays; i++) {
      const z = -140 + i / viaductBays * span;
      viaductItems.push({
        y: 2.48,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: -1,
        laneX: -15.05,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
    }
    this.urbanInstancedBatches.push(
      this.createInstancedBatch(this.models.brickViaductBay, viaductItems, this.urbanSceneryGroup)
    );
    const railRows = 20;
    const railItems = [];
    const lampItems = [];
    const treeItems = [];
    for (let i = 0; i < railRows; i++) {
      const z = -140 + i / railRows * span;
      railItems.push({
        y: 3.16,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: 1,
        laneX: 14.35,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
      railItems.push({
        y: 1.44,
        z,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        side: 1,
        laneX: 11.62,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: true
      });
      if (i % 3 === 1) {
        lampItems.push({
          y: 3.12,
          z,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          side: 1,
          laneX: 15.25,
          alignToRiver: true,
          baseYaw: 0,
          hideNearDock: false
        });
      }
      if (i % 3 === 0) {
        const sc = 1.32 + i % 3 * 0.14;
        treeItems.push({
          y: 3.1,
          z: z + 1.8,
          scaleX: sc,
          scaleY: sc,
          scaleZ: sc,
          side: 1,
          laneX: 15.65,
          alignToRiver: false,
          baseYaw: i * 1.9 % (Math.PI * 2),
          hideNearDock: false
        });
      }
    }
    const railTemplate = this.createUrbanRailingSegment(8.45);
    this.urbanInstancedBatches.push(
      this.createInstancedBatch(railTemplate, railItems, this.urbanSceneryGroup)
    );
    const lampBatch = this.createInstancedBatch(
      this.models.streetlamp,
      lampItems,
      this.urbanSceneryGroup,
      { haloOffsetY: 4.35 }
    );
    this.urbanStreetlampHaloMesh = lampBatch.haloMesh ?? null;
    this.urbanInstancedBatches.push(lampBatch);
    this.urbanInstancedBatches.push(
      this.createInstancedBatch(this.models.urbanTree, treeItems, this.urbanSceneryGroup)
    );
    const leftFrontTemplates = [
      this.models.skyscraperGlass,
      this.models.urbanMidrise,
      this.models.skyscraperOffice,
      this.models.skyscraperGlass
    ];
    const rightFrontTemplates = [
      this.models.urbanMidrise,
      this.models.skyscraperOffice,
      this.models.urbanMidrise,
      this.models.skyscraperGlass
    ];
    const glassItems = [];
    const officeItems = [];
    const midriseItems = [];
    const pushTower = (tpl, item) => {
      if (tpl === this.models.skyscraperGlass) {
        glassItems.push(item);
      } else if (tpl === this.models.skyscraperOffice) {
        officeItems.push(item);
      } else {
        midriseItems.push(item);
      }
    };
    const towerRows = 10;
    for (let i = 0; i < towerRows; i++) {
      const z = -140 + i / towerRows * span;
      const lTpl = leftFrontTemplates[i % leftFrontTemplates.length];
      const lIsMid = lTpl === this.models.urbanMidrise;
      const lLaneX = -(lIsMid ? 24 : 25.8 + i % 2 * 1.6);
      const lHeightScale = 0.92 + i * 7 % 4 * 0.1;
      pushTower(lTpl, {
        y: 2.48,
        z,
        scaleX: 1,
        scaleY: lHeightScale,
        scaleZ: 1,
        side: -1,
        laneX: lLaneX,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
      const lBackTpl = i % 2 === 0 ? this.models.skyscraperOffice : this.models.skyscraperGlass;
      pushTower(lBackTpl, {
        y: 2.48,
        z: z + 7.5,
        scaleX: 1.08,
        scaleY: 1.08 + i % 3 * 0.12,
        scaleZ: 1.08,
        side: -1,
        laneX: -(41.5 + i % 3 * 2.5),
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
      const rTpl = rightFrontTemplates[(i + 1) % rightFrontTemplates.length];
      const rIsMid = rTpl === this.models.urbanMidrise;
      const rLaneX = rIsMid ? 22.8 : 24.8 + i % 2 * 1.5;
      pushTower(rTpl, {
        y: 3.12,
        z: z + 4.5,
        scaleX: 1,
        scaleY: 0.9 + i * 5 % 4 * 0.09,
        scaleZ: 1,
        side: 1,
        laneX: rLaneX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
      const rBackTpl = i % 2 === 0 ? this.models.skyscraperGlass : this.models.skyscraperOffice;
      pushTower(rBackTpl, {
        y: 3.12,
        z: z + 11,
        scaleX: 1.05,
        scaleY: 1.05 + i % 3 * 0.1,
        scaleZ: 1.05,
        side: 1,
        laneX: 39.5 + i % 3 * 2.2,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
    }
    if (glassItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.skyscraperGlass, glassItems, this.urbanSceneryGroup)
      );
    }
    if (officeItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.skyscraperOffice, officeItems, this.urbanSceneryGroup)
      );
    }
    if (midriseItems.length > 0) {
      this.urbanInstancedBatches.push(
        this.createInstancedBatch(this.models.urbanMidrise, midriseItems, this.urbanSceneryGroup)
      );
    }
  }
  getActiveSceneryProps() {
    if (this.currentStage === "nature") return this.natureProps;
    if (this.currentStage === "residential") return this.residentialProps;
    return this.urbanProps;
  }
  syncSceneryTransforms() {
    const startDockVisible = Boolean(this.startDockObj?.visible);
    const startDockZ = this.startDockObj?.position.z ?? 9999;
    const goalDockVisible = Boolean(this.goalDockObj?.visible);
    const goalDockZ = this.goalDockObj?.position.z ?? 9999;
    if (this.currentStage === "urban") {
      for (const batch of this.urbanInstancedBatches) {
        const { meshes, items, haloMesh, haloOffsetY } = batch;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          let hidden = false;
          if (item.hideNearDock && item.side === 1 && item.laneX < 19) {
            const blocksStart = startDockVisible && Math.abs(item.z - startDockZ) < 11.5;
            const blocksGoal = goalDockVisible && Math.abs(item.z - goalDockZ) < 12.5;
            hidden = blocksStart || blocksGoal;
          }
          if (hidden) {
            this._dummyPos.set(0, -100, item.z);
            this._dummyQuat.identity();
            this._dummyScale.set(0, 0, 0);
            this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
            for (let m = 0; m < meshes.length; m++) {
              meshes[m].setMatrixAt(i, this._dummyMat);
            }
            if (haloMesh) {
              haloMesh.setMatrixAt(i, this._dummyMat);
            }
            continue;
          }
          const wx = this.getRiverCenterX(item.z) + item.laneX;
          const yaw = item.alignToRiver ? this.getRiverYaw(item.z) + item.baseYaw : item.baseYaw;
          this._dummyPos.set(wx, item.y, item.z);
          this._dummyQuat.setFromAxisAngle(this._yAxis, yaw);
          this._dummyScale.set(item.scaleX, item.scaleY, item.scaleZ);
          this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
          for (let m = 0; m < meshes.length; m++) {
            meshes[m].setMatrixAt(i, this._dummyMat);
          }
          if (haloMesh) {
            this._dummyPos.set(wx, item.y + (haloOffsetY ?? 4.35), item.z);
            this._dummyQuat.identity();
            this._dummyScale.set(1, 1, 1);
            this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
            haloMesh.setMatrixAt(i, this._dummyMat);
          }
        }
        for (let m = 0; m < meshes.length; m++) {
          meshes[m].instanceMatrix.needsUpdate = true;
        }
        if (haloMesh) {
          haloMesh.instanceMatrix.needsUpdate = true;
        }
      }
      return;
    }
    const activeProps = this.getActiveSceneryProps();
    for (const sp of activeProps) {
      const pz = sp.obj.position.z;
      sp.obj.position.x = this.getRiverCenterX(pz) + sp.laneX;
      if (sp.alignToRiver) {
        sp.obj.rotation.y = this.getRiverYaw(pz) + (sp.baseYaw ?? 0);
      }
      if (sp.hideNearDock && sp.side === 1 && sp.laneX < 19) {
        const blocksStart = startDockVisible && Math.abs(pz - startDockZ) < 11.5;
        const blocksGoal = goalDockVisible && Math.abs(pz - goalDockZ) < 12.5;
        sp.obj.visible = !(blocksStart || blocksGoal);
      } else {
        sp.obj.visible = true;
      }
    }
  }
  createTrashMesh(kind) {
    const wrapper = new THREE.Group();
    const base = kind === "tire" ? this.models.tire.clone(true) : kind === "can" ? this.models.can.clone(true) : this.models.bottle.clone(true);
    wrapper.add(base);
    const ringColor = kind === "tire" ? 16769095 : kind === "can" ? 16749176 : 9369599;
    const ringGeo = new THREE.RingGeometry(0.62, 0.88, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    wrapper.add(ring);
    this.scene.add(wrapper);
    return wrapper;
  }
  createObstacleMesh(kind) {
    const wrapper = new THREE.Group();
    const base = kind === "sandbar" ? this.models.sandbar.clone(true) : kind === "bridge_pier" ? this.models.bridgePier.clone(true) : kind === "river_buoy" ? this.models.riverBuoy.clone(true) : kind === "moored_barge" ? this.models.mooredBarge.clone(true) : this.models.rockReef.clone(true);
    wrapper.add(base);
    const foamRings = [];
    if (kind === "rock_reef") {
      const innerGeo = new THREE.RingGeometry(1.38, 1.98, 16);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 16777215,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.08, 1.24, 1);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.08, baseScaleY: 1.24 });
      const outerGeo = new THREE.RingGeometry(1.86, 2.38, 16);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 14220031,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.045;
      outer.scale.set(1.12, 1.28, 1);
      wrapper.add(outer);
      foamRings.push({ mesh: outer, baseScaleX: 1.12, baseScaleY: 1.28 });
    } else if (kind === "sandbar") {
      const shoalGeo = new THREE.RingGeometry(1.58, 2.32, 20);
      const shoalMat = new THREE.MeshBasicMaterial({
        color: 8319736,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const shoal = new THREE.Mesh(shoalGeo, shoalMat);
      shoal.rotation.x = -Math.PI / 2;
      shoal.position.y = 0.04;
      shoal.scale.set(1.04, 1.44, 1);
      wrapper.add(shoal);
      foamRings.push({ mesh: shoal, baseScaleX: 1.04, baseScaleY: 1.44 });
      const rippleGeo = new THREE.RingGeometry(1.56, 1.94, 20);
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 15793919,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ripple = new THREE.Mesh(rippleGeo, rippleMat);
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.y = 0.055;
      ripple.scale.set(1.05, 1.44, 1);
      wrapper.add(ripple);
      foamRings.push({ mesh: ripple, baseScaleX: 1.05, baseScaleY: 1.44 });
    } else if (kind === "bridge_pier") {
      const innerGeo = new THREE.RingGeometry(1.42, 1.96, 16);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 16777215,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.02, 1.42, 1);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.02, baseScaleY: 1.42 });
      const warnGeo = new THREE.RingGeometry(1.88, 2.28, 16);
      const warnMat = new THREE.MeshBasicMaterial({
        color: 16769126,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const warn = new THREE.Mesh(warnGeo, warnMat);
      warn.rotation.x = -Math.PI / 2;
      warn.position.y = 0.045;
      warn.scale.set(1.04, 1.44, 1);
      wrapper.add(warn);
      foamRings.push({ mesh: warn, baseScaleX: 1.04, baseScaleY: 1.44 });
    } else if (kind === "moored_barge") {
      const innerGeo = new THREE.RingGeometry(1.56, 2.02, 18);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 16777215,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      inner.scale.set(1.05, 1.56, 1);
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1.05, baseScaleY: 1.56 });
      const warnGeo = new THREE.RingGeometry(1.96, 2.34, 18);
      const warnMat = new THREE.MeshBasicMaterial({
        color: 16754764,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const warn = new THREE.Mesh(warnGeo, warnMat);
      warn.rotation.x = -Math.PI / 2;
      warn.position.y = 0.045;
      warn.scale.set(1.08, 1.6, 1);
      wrapper.add(warn);
      foamRings.push({ mesh: warn, baseScaleX: 1.08, baseScaleY: 1.6 });
    } else {
      const innerGeo = new THREE.RingGeometry(1.18, 1.56, 18);
      const innerMat = new THREE.MeshBasicMaterial({
        color: 16777215,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.055;
      wrapper.add(inner);
      foamRings.push({ mesh: inner, baseScaleX: 1, baseScaleY: 1 });
      const outerGeo = new THREE.RingGeometry(1.52, 1.92, 18);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 16757606,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.rotation.x = -Math.PI / 2;
      outer.position.y = 0.045;
      wrapper.add(outer);
      foamRings.push({ mesh: outer, baseScaleX: 1, baseScaleY: 1 });
    }
    wrapper.userData.foamRings = foamRings;
    this.scene.add(wrapper);
    return wrapper;
  }
  createDockSignMesh(title, subtitle, bgColor, borderColor, textColor, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 72px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.fillText(title, canvas.width / 2, 74);
    ctx.fillStyle = borderColor;
    ctx.font = '800 42px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 144);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    return mesh;
  }
  ensureStartDock() {
    if (!this.startDockObj) {
      this.startDockObj = this.models.startDock.clone(true);
      const isNight = this.currentWeather === "night";
      const isSunset = this.currentWeather === "sunset";
      const isRain = this.currentWeather === "rain";
      this.startDockLight = new THREE.PointLight(
        16764531,
        isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0,
        24,
        1.6
      );
      this.startDockLight.position.set(9.4, 3.6, -1.5);
      this.startDockObj.add(this.startDockLight);
      this.scene.add(this.startDockObj);
    }
    this.startDockObj.visible = true;
    return this.startDockObj;
  }
  hideStartDock() {
    if (this.startDockObj) {
      this.startDockObj.visible = false;
    }
  }
  ensureGoalDock() {
    if (!this.goalDockObj) {
      this.goalDockObj = this.models.goalDock.clone(true);
      const isNight = this.currentWeather === "night";
      const isSunset = this.currentWeather === "sunset";
      const isRain = this.currentWeather === "rain";
      this.goalDockLight = new THREE.PointLight(
        16766072,
        (isNight ? 18 : isSunset ? 8 : isRain ? 5 : 0) * 1.2,
        28,
        1.5
      );
      this.goalDockLight.position.set(9.6, 4.4, 1.5);
      this.goalDockObj.add(this.goalDockLight);
      this.scene.add(this.goalDockObj);
    }
    this.goalDockObj.visible = true;
    return this.goalDockObj;
  }
  hideGoalDock() {
    if (this.goalDockObj) {
      this.goalDockObj.visible = false;
    }
  }
  placeDockAtZ(dock, z) {
    dock.position.set(this.getRiverCenterX(z), 0, z);
    dock.rotation.y = this.getRiverYaw(z);
  }
  setBoatFlash(invulnTime) {
    const flashing = invulnTime > 0 && Math.floor(invulnTime * 14) % 2 === 0;
    const isNight = this.currentWeather === "night";
    const isSunset = this.currentWeather === "sunset";
    const isRain = this.currentWeather === "rain";
    for (const mat of this.boatMaterials) {
      if (flashing) {
        mat.emissive.setHex(16726832);
        mat.emissiveIntensity = 0.65;
      } else if (mat.name.includes("EcoBeacon")) {
        mat.emissive.setHex(3404454);
        mat.emissiveIntensity = isNight ? 2.4 : isSunset ? 1.6 : isRain ? 1.4 : 1;
      } else if (mat.name.includes("CabinGlass")) {
        mat.emissive.setHex(16766072);
        mat.emissiveIntensity = isNight ? 1.15 : isSunset ? 0.55 : isRain ? 0.32 : 0;
      } else {
        mat.emissive.setHex(0);
        mat.emissiveIntensity = 0;
      }
    }
  }
  getParticleMaterial(color) {
    let mat = this.particleMatCache.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.particleMatCache.set(color, mat);
    }
    return mat;
  }
  spawnPickupBurst(pos, kind) {
    const color = kind === "tire" ? 16769095 : kind === "can" ? 16744039 : 7664383;
    const count = kind === "tire" ? 16 : 11;
    for (let i = 0; i < count; i++) {
      const mat = this.getParticleMaterial(i % 3 === 0 ? 16777215 : color);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(pos.x, pos.y + 0.45, pos.z);
      const angle = Math.PI * 2 * i / count + Math.random() * 0.4;
      const spd = 2.8 + Math.random() * 3.8;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 3.6 + Math.random() * 3.4,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        gravity: 11.5,
        baseScale: kind === "tire" ? 1.35 : 1
      });
    }
  }
  spawnSplashBurst(pos) {
    for (let i = 0; i < 16; i++) {
      const mat = this.getParticleMaterial(i % 2 === 0 ? 16777215 : 10089471);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(pos.x, 0.35, pos.z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 4 + Math.random() * 3.5,
        vz: Math.sin(angle) * spd + 2.5,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.2,
        gravity: 13,
        baseScale: 1.2
      });
    }
  }
  spawnGoalConfetti(boatX) {
    const palette = [16731471, 16765243, 1885660, 2934639, 16747556];
    for (let i = 0; i < 36; i++) {
      const mat = this.getParticleMaterial(palette[i % palette.length]);
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.set(boatX + (Math.random() - 0.5) * 7, 2.2 + Math.random() * 2.5, -1.5);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 8,
        vy: 4.5 + Math.random() * 5.5,
        vz: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.6,
        gravity: 6.5,
        baseScale: 1.3
      });
    }
  }
  updateEnvironment(dt, scrollSpeed, boatLaneX, waterFlowSpeed) {
    this.waterTime += dt;
    const distDelta = scrollSpeed * dt;
    const flowDelta = (waterFlowSpeed ?? scrollSpeed) * dt;
    this.scrollDistance += distDelta;
    this.updateCurvedGeometry();
    const boatCenterX = this.getRiverCenterX(0);
    const boatWorldX = boatCenterX + boatLaneX;
    const boatYaw = this.getRiverYaw(0);
    this.sun.position.set(
      boatCenterX + this.sunBaseOffset.x,
      this.sunBaseOffset.y,
      this.sunBaseOffset.z
    );
    this.sun.target.position.set(boatCenterX, 0, -18);
    this.sun.target.updateMatrixWorld();
    this.horizonGroup.position.x = boatCenterX * 0.35;
    this.skyDome.position.x = boatCenterX;
    this.starsPoints.position.x = boatCenterX;
    this.moonGroup.position.x = boatCenterX + 62;
    this.waterTex.offset.y += flowDelta * 0.115;
    this.waterTex.offset.x = Math.sin(this.waterTime * 0.9) * 0.04;
    this.grassTex.offset.y += distDelta * 0.095;
    this.embankmentTex.offset.y += distDelta * 0.22;
    this.walkwayTex.offset.y += distDelta * 0.19;
    this.urbanConcreteTex.offset.y += distDelta * 0.18;
    for (let i = 0; i < this.foamStreaks.length; i++) {
      const st = this.foamStreaks[i];
      st.z += flowDelta * st.speedMult;
      if (st.z > 22) {
        st.z = -140 - Math.random() * 15;
        st.laneX = (Math.random() - 0.5) * 19.5;
      }
      this._dummyPos.set(this.getRiverCenterX(st.z) + st.laneX, 0.03, st.z);
      this._dummyQuat.setFromAxisAngle(this._yAxis, this.getRiverYaw(st.z));
      this._dummyScale.set(st.scaleX, 1, st.scaleY);
      this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
      this.foamStreakMesh.setMatrixAt(i, this._dummyMat);
    }
    this.foamStreakMesh.instanceMatrix.needsUpdate = true;
    if (this.currentWeather === "rain") {
      const posAttr = this.rainLines.geometry.attributes.position;
      const windX = -3.6;
      const windSlantX = -0.14;
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.speed * dt;
        d.x += windX * dt;
        d.z += flowDelta * 0.45;
        if (d.y < 0 || d.z > 18) {
          d.y = 18 + Math.random() * 8;
          d.x = (Math.random() - 0.5) * 54;
          d.z = -62 + Math.random() * 76;
        }
        const wx = boatCenterX + d.x;
        const idx = i * 6;
        this.rainPositions[idx] = wx;
        this.rainPositions[idx + 1] = d.y;
        this.rainPositions[idx + 2] = d.z;
        this.rainPositions[idx + 3] = wx - windSlantX * d.len;
        this.rainPositions[idx + 4] = d.y + d.len;
        this.rainPositions[idx + 5] = d.z;
      }
      posAttr.needsUpdate = true;
      for (let i = 0; i < this.rainRipples.length; i++) {
        const rp = this.rainRipples[i];
        rp.age += dt;
        rp.z += flowDelta * 0.85;
        if (rp.age >= rp.maxAge || rp.z > 14) {
          rp.age = 0;
          rp.maxAge = 0.34 + Math.random() * 0.24;
          rp.maxScale = 1.4 + Math.random() * 1.5;
          rp.laneX = (Math.random() - 0.5) * 18.8;
          rp.z = -52 + Math.random() * 62;
        }
        const u = rp.age / rp.maxAge;
        const sc = 0.35 + u * rp.maxScale;
        this._dummyPos.set(this.getRiverCenterX(rp.z) + rp.laneX, 0.045, rp.z);
        this._dummyQuat.identity();
        this._dummyScale.setScalar(sc);
        this._dummyMat.compose(this._dummyPos, this._dummyQuat, this._dummyScale);
        this.rainRippleMesh.setMatrixAt(i, this._dummyMat);
        const fade = Math.max(0, 1 - u);
        this._dummyColor.setRGB(0.85 * fade, 0.96 * fade, 1 * fade);
        this.rainRippleMesh.setColorAt(i, this._dummyColor);
      }
      this.rainRippleMesh.instanceMatrix.needsUpdate = true;
      if (this.rainRippleMesh.instanceColor) {
        this.rainRippleMesh.instanceColor.needsUpdate = true;
      }
    }
    if (this.currentStage === "urban") {
      for (const batch of this.urbanInstancedBatches) {
        for (const item of batch.items) {
          item.z += distDelta;
          if (item.z > 26) {
            item.z -= 165;
          }
        }
      }
    } else {
      const activeProps = this.getActiveSceneryProps();
      for (const sp of activeProps) {
        sp.obj.position.z += distDelta;
        if (sp.obj.position.z > 26) {
          sp.obj.position.z -= 165;
        }
      }
    }
    this.syncSceneryTransforms();
    this.wakeTimer += dt;
    if (this.wakeTimer >= 0.045 && scrollSpeed > 3.5) {
      this.wakeTimer = 0;
      const cosY = Math.cos(boatYaw);
      const sinY = Math.sin(boatYaw);
      for (const side of [-1, 1]) {
        const mesh = new THREE.Mesh(this.particleGeo, this.wakeMat);
        const lx = side * 0.75;
        const lz = 1.85;
        mesh.position.set(
          boatWorldX + lx * cosY + lz * sinY,
          0.12,
          -lx * sinY + lz * cosY
        );
        this.scene.add(mesh);
        this.particles.push({
          mesh,
          vx: side * (1.2 + Math.random() * 0.8) + sinY * scrollSpeed * 0.35,
          vy: 0.4 + Math.random() * 0.4,
          vz: scrollSpeed * 0.48,
          life: 0,
          maxLife: 0.42,
          gravity: 2.2,
          baseScale: 0.85
        });
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * t);
    }
  }
  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight
    };
  }
  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = w < h ? 68 : 54;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }
  render() {
    this.renderer.render(this.scene, this.camera);
  }
};

// src/game.ts
var RIVER_HALF_WIDTH = 9;
var DOCK_MOOR_X = 5.75;
var SLOWED_SPEED = 11.5;
var DEPART_DURATION = 1.65;
var DOCK_APPROACH_DIST = 28;
var DOCK_DURATION = 2.3;
var MAX_DURABILITY = 100;
var OBSTACLE_DAMAGE = 25;
var TRASH_POINTS = {
  bottle: 10,
  can: 20,
  tire: 50
};
var RiverGame = class {
  state;
  world;
  audio;
  ui;
  trashList = [];
  obstacleList = [];
  keys = { left: false, right: false };
  pointerActive = false;
  pointerTargetX = null;
  paused = false;
  running = false;
  timer = new THREE2.Timer();
  rafId = 0;
  fpsSampleStart = 0;
  fpsFrameCount = 0;
  fpsInitialized = false;
  elapsed = 0;
  slowTimer = 0;
  shakeTimer = 0;
  nextWaveDist = 26;
  waveIndex = 0;
  camAngle = 0;
  hasStartedOnce = false;
  // Start / Goal dock transition tracking
  startDockZ = 0;
  departTimer = 0;
  dockTimer = 0;
  dockDuration = DOCK_DURATION;
  dockStartDist = DOCK_APPROACH_DIST;
  dockStartX = 0;
  constructor(canvas) {
    this.world = new RiverWorld(canvas);
    this.audio = new AudioManager();
    const initialStage = STAGES.nature;
    this.state = {
      screen: "title",
      stageId: initialStage.id,
      stageLabel: initialStage.label,
      weatherId: "sunny",
      weatherLabel: WEATHERS.sunny.label,
      dockPhase: "moored_start",
      cleared: false,
      failReason: "none",
      score: 0,
      highScore: 0,
      highScores: { nature: 0, residential: 0, urban: 0 },
      durability: MAX_DURABILITY,
      maxDurability: MAX_DURABILITY,
      distanceRemaining: initialStage.courseDistance,
      totalDistance: initialStage.courseDistance,
      combo: 0,
      lives: Math.ceil(MAX_DURABILITY / OBSTACLE_DAMAGE),
      trashCollected: { bottle: 0, can: 0, tire: 0 },
      trashCollectedTotal: 0,
      trashQuota: initialStage.minQuota,
      quotaMet: false,
      player: { x: DOCK_MOOR_X, z: 0, vx: 0, speed: 0, invuln: 0 }
    };
    this.ui = new GameUI({
      onStart: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      },
      onRetry: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      },
      onNextStage: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        const nextStage = this.state.stageId === "nature" ? "residential" : "urban";
        this.selectStage(nextStage);
        this.startRun();
      },
      onReturnToTitle: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.returnToTitle();
      },
      onSelectStage: (stageId) => {
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.selectStage(stageId);
      },
      onToggleMute: () => {
        this.audio.unlockAndStartBgm();
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
        void saveSetting("muted", muted);
      }
    });
    this.bindInputs(canvas);
    this.bindLifecycle(canvas);
  }
  getStageConfig() {
    return STAGES[this.state.stageId];
  }
  async init() {
    await this.world.loadAssets();
    void Promise.all([
      loadSetting("high_score", 0),
      loadSetting("high_score_residential", 0),
      loadSetting("high_score_urban", 0),
      loadSetting("muted", false)
    ]).then(([bestNature, bestResidential, bestUrban, muted]) => {
      if (Number.isFinite(bestNature) && bestNature > this.state.highScores.nature) {
        this.state.highScores.nature = bestNature;
      }
      if (Number.isFinite(bestResidential) && bestResidential > this.state.highScores.residential) {
        this.state.highScores.residential = bestResidential;
      }
      if (Number.isFinite(bestUrban) && bestUrban > this.state.highScores.urban) {
        this.state.highScores.urban = bestUrban;
      }
      this.state.highScore = this.state.highScores[this.state.stageId];
      this.audio.setMuted(Boolean(muted));
      this.ui.setMuted(Boolean(muted));
      this.ui.update(this.state);
    });
    registerAutoSave(() => ({
      high_score: this.state.highScores.nature,
      high_score_residential: this.state.highScores.residential,
      high_score_urban: this.state.highScores.urban,
      muted: this.audio.isMuted()
    }));
    this.setupTitleScene();
    this.world.resize();
    this.ui.update(this.state);
    this.running = true;
    this.loop(performance.now());
  }
  selectStage(stageId) {
    const cfg = STAGES[stageId];
    this.state.stageId = stageId;
    this.state.stageLabel = cfg.label;
    this.state.totalDistance = cfg.courseDistance;
    this.state.highScore = this.state.highScores[stageId];
    if (this.world.models) {
      this.world.setStage(stageId);
      if (this.state.screen === "title") {
        this.setupTitleScene();
      }
    }
    this.ui.update(this.state);
  }
  setWeather(weatherId) {
    this.state.weatherId = weatherId;
    this.state.weatherLabel = WEATHERS[weatherId].label;
    this.world.setWeather(weatherId);
    this.audio.setRainAmbience(weatherId === "rain");
    this.ui.update(this.state);
  }
  pickRandomWeather() {
    if (!this.hasStartedOnce) {
      this.hasStartedOnce = true;
      return WEATHER_IDS[Math.floor(Math.random() * WEATHER_IDS.length)];
    }
    const candidates = WEATHER_IDS.filter((id) => id !== this.state.weatherId);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  returnToTitle() {
    this.state.screen = "title";
    this.setWeather("sunny");
    this.setupTitleScene();
    this.ui.update(this.state);
  }
  getHandle() {
    return {
      state: this.state,
      sim: (seconds) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.world.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => {
        this.startRun();
      },
      selectStage: (stageId) => {
        this.selectStage(stageId);
      },
      setWeather: (weatherId) => {
        this.setWeather(weatherId);
      },
      moveToTrash: () => {
        const nearest = this.trashList.filter((t) => !t.collected && t.z < 1).sort((a, b) => b.z - a.z)[0];
        if (!nearest) return false;
        this.state.player.x = nearest.x;
        return true;
      },
      moveToObstacle: () => {
        const nearest = this.obstacleList.filter((o) => !o.hit && o.z < 0).sort((a, b) => b.z - a.z)[0];
        if (!nearest) return false;
        this.state.player.x = nearest.x;
        return true;
      },
      moveToGoal: () => {
        if (this.state.screen === "playing") {
          for (const obs of this.obstacleList) {
            this.world.scene.remove(obs.mesh);
          }
          this.obstacleList = [];
          this.world.hideStartDock();
          const goalOffset = 26;
          this.world.setScrollDistance(this.getStageConfig().courseDistance - goalOffset);
          this.camAngle = 0;
          this.state.dockPhase = "cruising";
          this.state.distanceRemaining = goalOffset;
          this.state.player.speed = this.getStageConfig().baseSpeed;
          const dock = this.world.ensureGoalDock();
          this.world.placeDockAtZ(dock, -goalOffset);
        }
      }
    };
  }
  clearEntities() {
    for (const t of this.trashList) {
      this.world.scene.remove(t.mesh);
    }
    this.trashList = [];
    for (const obs of this.obstacleList) {
      this.world.scene.remove(obs.mesh);
    }
    this.obstacleList = [];
    this.world.hideStartDock();
    this.world.hideGoalDock();
  }
  setupTitleScene() {
    this.clearEntities();
    this.world.setStage(this.state.stageId);
    this.world.setScrollDistance(0);
    this.startDockZ = 0;
    const startDock = this.world.ensureStartDock();
    this.world.placeDockAtZ(startDock, 0);
    this.state.dockPhase = "moored_start";
    this.state.player.x = DOCK_MOOR_X;
    this.state.player.speed = 0;
    const preview = [
      ["bottle", -3.4, -18],
      ["can", -0.6, -27],
      ["tire", 1.8, -36],
      ["bottle", -4.5, -47],
      ["can", 0.8, -58]
    ];
    for (const [kind, x, z] of preview) {
      this.addTrash(kind, x, z);
    }
    if (this.state.stageId === "urban") {
      this.addObstacle("bridge_pier", -5.2, -35);
      this.addObstacle("moored_barge", -1, -54);
    } else if (this.state.stageId === "residential") {
      this.addObstacle("bridge_pier", -5.4, -36);
      this.addObstacle("river_buoy", -1.2, -52);
    } else {
      this.addObstacle("rock_reef", -5.8, -34);
      this.addObstacle("sandbar", -1.8, -56);
    }
  }
  rollStageQuota(cfg) {
    const span = Math.max(1, cfg.maxQuota - cfg.minQuota + 1);
    return cfg.minQuota + Math.floor(Math.random() * span);
  }
  startRun() {
    const cfg = this.getStageConfig();
    this.clearEntities();
    const weatherId = this.pickRandomWeather();
    this.state.weatherId = weatherId;
    this.state.weatherLabel = WEATHERS[weatherId].label;
    this.world.setStage(this.state.stageId);
    this.world.setWeather(weatherId);
    this.audio.setRainAmbience(weatherId === "rain");
    this.world.setScrollDistance(0);
    this.startDockZ = 0;
    const startDock = this.world.ensureStartDock();
    this.world.placeDockAtZ(startDock, 0);
    this.camAngle = 0;
    this.world.camera.position.set(2.4, 5.7, 10.8);
    this.world.camera.lookAt(2.4, 1.2, -12);
    const stageQuota = this.rollStageQuota(cfg);
    this.state.screen = "playing";
    this.state.dockPhase = "departing";
    this.state.cleared = false;
    this.state.failReason = "none";
    this.state.score = 0;
    this.state.highScore = this.state.highScores[this.state.stageId];
    this.state.durability = MAX_DURABILITY;
    this.state.maxDurability = MAX_DURABILITY;
    this.state.distanceRemaining = cfg.courseDistance;
    this.state.totalDistance = cfg.courseDistance;
    this.state.combo = 0;
    this.state.lives = Math.ceil(MAX_DURABILITY / OBSTACLE_DAMAGE);
    this.state.trashCollected = { bottle: 0, can: 0, tire: 0 };
    this.state.trashCollectedTotal = 0;
    this.state.trashQuota = stageQuota;
    this.state.quotaMet = false;
    this.state.player = { x: DOCK_MOOR_X, z: 0, vx: 0, speed: 0, invuln: 0 };
    this.departTimer = 0;
    this.dockTimer = 0;
    this.slowTimer = 0;
    this.shakeTimer = 0;
    this.waveIndex = 0;
    this.nextWaveDist = 34;
    this.pointerActive = false;
    this.pointerTargetX = null;
    this.addTrash("bottle", 1.2, -40);
    this.addTrash("bottle", -0.8, -49);
    this.addTrash("can", -2.6, -58);
    this.addTrash("bottle", 2.4, -72);
    this.addTrash("tire", 3.8, -86);
    if (this.state.stageId === "urban") {
      this.addObstacle("river_buoy", -3.6, -88);
      this.addTrash("can", 1.4, -104);
      this.addObstacle("moored_barge", 3.2, -118);
      this.addObstacle("bridge_pier", -3.4, -140);
    } else if (this.state.stageId === "residential") {
      this.addObstacle("river_buoy", -3.6, -90);
      this.addTrash("can", 1.6, -106);
      this.addObstacle("bridge_pier", 3.4, -122);
    } else {
      this.addObstacle("rock_reef", -3.8, -90);
      this.addTrash("can", 1.6, -106);
      this.addObstacle("sandbar", 3.5, -122);
    }
    this.addTrash("bottle", -2.8, -124);
    this.ui.update(this.state);
    this.ui.spawnPopup({
      text: `\u30CE\u30EB\u30DE\uFF1A\u3054\u307F ${stageQuota}\u500B\uFF01`,
      kind: "quota",
      screenX: window.innerWidth * 0.5,
      screenY: Math.max(150, window.innerHeight * 0.36)
    });
  }
  addTrash(kind, x, z) {
    const mesh = this.world.createTrashMesh(kind);
    mesh.position.set(this.world.getRiverCenterX(z) + x, 0.06, z);
    this.trashList.push({
      kind,
      points: TRASH_POINTS[kind],
      mesh,
      x,
      z,
      bobPhase: Math.random() * Math.PI * 2,
      collected: false
    });
  }
  addObstacle(kind, x, z) {
    const mesh = this.world.createObstacleMesh(kind);
    let yawOffset = 0;
    if (kind === "rock_reef") {
      yawOffset = (Math.random() - 0.5) * 0.65;
    } else if (kind === "sandbar") {
      yawOffset = Math.random() < 0.5 ? 0 : Math.PI;
    } else if (kind === "river_buoy") {
      yawOffset = Math.random() * Math.PI * 2;
    } else if (kind === "moored_barge") {
      yawOffset = (Math.random() - 0.5) * 0.14;
    }
    mesh.position.set(this.world.getRiverCenterX(z) + x, 0, z);
    mesh.rotation.y = this.world.getRiverYaw(z) + yawOffset;
    let hitHalfX = 2.1;
    let hitHalfZ = 2.45;
    if (kind === "sandbar") {
      hitHalfX = 2.3;
      hitHalfZ = 3;
    } else if (kind === "bridge_pier") {
      hitHalfX = 1.95;
      hitHalfZ = 2.55;
    } else if (kind === "river_buoy") {
      hitHalfX = 1.65;
      hitHalfZ = 1.65;
    } else if (kind === "moored_barge") {
      hitHalfX = 2.05;
      hitHalfZ = 2.85;
    }
    this.obstacleList.push({
      kind,
      mesh,
      x,
      z,
      yawOffset,
      hitHalfX,
      hitHalfZ,
      foamPhase: Math.random() * Math.PI * 2,
      hit: false
    });
  }
  spawnNextWave() {
    if (this.state.distanceRemaining < 165) return;
    this.waveIndex++;
    const spawnZ = -126;
    const lanes = [-6.6, -3.3, 0, 3.3, 6.6];
    const isUrban = this.state.stageId === "urban";
    const obstacleCount = isUrban ? this.waveIndex % 2 === 0 ? 2 : 1 : this.waveIndex % 3 === 0 ? 2 : 1;
    const usedLanes = /* @__PURE__ */ new Set();
    const primaryObs = this.state.stageId === "nature" ? "rock_reef" : "bridge_pier";
    const secondaryObs = this.state.stageId === "nature" ? "sandbar" : "river_buoy";
    for (let i = 0; i < obstacleCount; i++) {
      let laneIdx = Math.floor(Math.random() * lanes.length);
      let tries = 0;
      while ((usedLanes.has(laneIdx) || i > 0 && (usedLanes.has(laneIdx - 1) || usedLanes.has(laneIdx + 1))) && tries < 10) {
        laneIdx = (laneIdx + 1) % lanes.length;
        tries++;
      }
      usedLanes.add(laneIdx);
      let kind;
      if (isUrban) {
        const urbanPool = ["bridge_pier", "moored_barge", "river_buoy"];
        kind = urbanPool[(this.waveIndex + i + Math.floor(Math.random() * 2)) % urbanPool.length];
      } else {
        kind = (this.waveIndex + i) % 2 === 0 ? Math.random() < 0.65 ? secondaryObs : primaryObs : Math.random() < 0.65 ? primaryObs : secondaryObs;
      }
      const jitter = kind === "sandbar" || kind === "bridge_pier" || kind === "moored_barge" ? 0.45 : 0.75;
      const ox = THREE2.MathUtils.clamp(lanes[laneIdx] + (Math.random() - 0.5) * jitter, -7.2, 7.2);
      this.addObstacle(kind, ox, spawnZ - i * 6.5);
    }
    const openLanes = lanes.map((_, idx) => idx).filter((idx) => !usedLanes.has(idx));
    const trashLaneIdx = openLanes[Math.floor(Math.random() * openLanes.length)];
    const baseX = lanes[trashLaneIdx];
    const drift = (Math.random() - 0.5) * 2.2;
    const roll = Math.random();
    if (roll < 0.24) {
      this.addTrash("bottle", THREE2.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 12);
      this.addTrash("tire", THREE2.MathUtils.clamp(baseX + drift * 0.6, -8.2, 8.2), spawnZ + 2);
    } else if (roll < 0.62) {
      this.addTrash("bottle", THREE2.MathUtils.clamp(baseX - 1.2, -8.2, 8.2), spawnZ + 14);
      this.addTrash("can", THREE2.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 5);
      this.addTrash("can", THREE2.MathUtils.clamp(baseX + 1.2, -8.2, 8.2), spawnZ - 4);
    } else {
      this.addTrash("bottle", THREE2.MathUtils.clamp(baseX, -8.2, 8.2), spawnZ + 11);
      this.addTrash("bottle", THREE2.MathUtils.clamp(baseX + drift * 0.5, -8.2, 8.2), spawnZ + 2);
      this.addTrash("can", THREE2.MathUtils.clamp(baseX + drift, -8.2, 8.2), spawnZ - 7);
    }
  }
  pollGamepadAxis() {
    if (!navigator.getGamepads) return 0;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad) continue;
      let axis = 0;
      if (Math.abs(pad.axes[0] || 0) > 0.18) {
        axis = pad.axes[0];
      } else if (pad.buttons[14]?.pressed) {
        axis = -1;
      } else if (pad.buttons[15]?.pressed) {
        axis = 1;
      }
      if (this.state.screen !== "playing" && (pad.buttons[0]?.pressed || pad.buttons[9]?.pressed)) {
        this.audio.unlockAndStartBgm();
        this.startRun();
      }
      if (axis !== 0) return axis;
    }
    return 0;
  }
  beginGoalDocking() {
    this.state.dockPhase = "docking";
    this.dockTimer = 0;
    this.dockStartDist = Math.max(0.5, this.state.distanceRemaining);
    this.dockStartX = this.state.player.x;
    this.dockDuration = Math.max(1.25, this.dockStartDist / DOCK_APPROACH_DIST * DOCK_DURATION);
    this.pointerActive = false;
    this.pointerTargetX = null;
    this.world.hideStartDock();
    const dock = this.world.ensureGoalDock();
    this.world.placeDockAtZ(dock, -this.state.distanceRemaining);
    const boatWorldX = this.world.getRiverCenterX(0) + this.state.player.x;
    const screen = this.world.projectToScreen(new THREE2.Vector3(boatWorldX, 2.5, 0));
    this.ui.spawnPopup({
      text: this.state.quotaMet ? "\u8239\u7740\u304D\u5834\u3078\u7740\u5CB8\uFF01" : "\u30CE\u30EB\u30DE\u672A\u9054\u6210\u2026",
      kind: this.state.quotaMet ? "dock" : "hit",
      screenX: screen.x,
      screenY: screen.y
    });
  }
  step(dt) {
    this.elapsed += dt;
    const baseSpeed = this.getStageConfig().baseSpeed;
    if (this.state.screen === "title") {
      this.world.updateEnvironment(dt, 0, DOCK_MOOR_X, 5.5);
      const startDock = this.world.ensureStartDock();
      this.world.placeDockAtZ(startDock, 0);
      const centerX2 = this.world.getRiverCenterX(0);
      const riverYaw2 = this.world.getRiverYaw(0);
      this.world.boatGroup.position.set(
        centerX2 + DOCK_MOOR_X,
        Math.sin(this.elapsed * 2.2) * 0.06,
        0
      );
      this.world.boatGroup.rotation.set(
        Math.sin(this.elapsed * 1.9) * 0.022,
        riverYaw2,
        Math.cos(this.elapsed * 1.7) * 0.025
      );
      for (const t of this.trashList) {
        t.z += 5.5 * dt;
        if (t.z > 14) t.z -= 74;
        t.mesh.position.set(
          this.world.getRiverCenterX(t.z) + t.x,
          0.06 + Math.sin(this.elapsed * 3 + t.bobPhase) * 0.08,
          t.z
        );
        t.mesh.rotation.y += dt * 0.8;
      }
      for (const obs of this.obstacleList) {
        this.updateObstacleTransform(obs);
      }
      const camX = centerX2 + 2.4 + Math.sin(this.elapsed * 0.35) * 0.45;
      this.world.camera.position.set(camX, 5.7, 10.8);
      this.world.camera.lookAt(centerX2 + 2.8, 1.3, -10);
      return;
    }
    if (this.state.screen === "gameover") {
      if (this.state.dockPhase === "moored_goal") {
        this.world.updateEnvironment(dt, 0, DOCK_MOOR_X, 5.2);
        const goalDock = this.world.ensureGoalDock();
        this.world.placeDockAtZ(goalDock, 0);
        const centerX3 = this.world.getRiverCenterX(0);
        const riverYaw3 = this.world.getRiverYaw(0);
        this.world.boatGroup.position.set(
          centerX3 + DOCK_MOOR_X,
          Math.sin(this.elapsed * 2.1) * 0.06,
          0
        );
        this.world.boatGroup.rotation.set(
          Math.sin(this.elapsed * 1.8) * 0.02,
          riverYaw3,
          Math.cos(this.elapsed * 1.6) * 0.022
        );
        const targetAngle2 = Math.atan(this.world.getRiverSlope(0)) * 0.55;
        this.camAngle += (targetAngle2 - this.camAngle) * Math.min(1, dt * 3.5);
        const camTargetX2 = centerX3 + 1.8 - Math.sin(this.camAngle) * 12.2;
        const camTargetZ2 = Math.cos(this.camAngle) * 12.2;
        this.world.camera.position.x += (camTargetX2 - this.world.camera.position.x) * Math.min(1, dt * 4);
        this.world.camera.position.y += (6.1 - this.world.camera.position.y) * Math.min(1, dt * 4);
        this.world.camera.position.z += (camTargetZ2 - this.world.camera.position.z) * Math.min(1, dt * 4);
        this.world.camera.lookAt(centerX3 + 2.4, 1.5, -5);
        return;
      }
      this.world.updateEnvironment(dt, 4.5, this.state.player.x);
      const centerX2 = this.world.getRiverCenterX(0);
      const riverYaw2 = this.world.getRiverYaw(0);
      const damaged = this.state.failReason === "boat_destroyed";
      this.world.boatGroup.position.set(
        centerX2 + this.state.player.x,
        (damaged ? -0.12 : 0) + Math.sin(this.elapsed * 2.2) * (damaged ? 0.05 : 0.08),
        0
      );
      const targetRoll = damaged ? 0.24 : 0;
      this.world.boatGroup.rotation.z += (targetRoll - this.world.boatGroup.rotation.z) * Math.min(1, dt * 4);
      this.world.boatGroup.rotation.y += (riverYaw2 - this.world.boatGroup.rotation.y) * Math.min(1, dt * 4);
      const targetAngle = Math.atan(this.world.getRiverSlope(0)) * 0.55;
      this.camAngle += (targetAngle - this.camAngle) * Math.min(1, dt * 3.5);
      this.world.camera.position.set(
        centerX2 + this.state.player.x * 0.42 - Math.sin(this.camAngle) * 11.4,
        6.3,
        Math.cos(this.camAngle) * 11.4
      );
      this.world.camera.lookAt(this.world.getRiverCenterX(-18) * 0.5 + centerX2 * 0.5, 1, -15);
      return;
    }
    const p = this.state.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.state.dockPhase === "docking") {
      this.dockTimer += dt;
      const u = Math.min(1, this.dockTimer / this.dockDuration);
      const easeOut = 1 - Math.pow(1 - u, 2.35);
      const newDist = this.dockStartDist * (1 - easeOut);
      const distStep2 = Math.max(0, this.state.distanceRemaining - newDist);
      this.state.distanceRemaining = newDist;
      p.speed = dt > 0 ? distStep2 / dt : 0;
      const latEase = u * u * (3 - 2 * u);
      const newX = THREE2.MathUtils.lerp(this.dockStartX, DOCK_MOOR_X, latEase);
      p.vx = dt > 0 ? (newX - p.x) / dt : 0;
      p.x = newX;
      this.world.updateEnvironment(dt, p.speed, p.x, Math.max(5.2, p.speed));
      const goalDock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(goalDock, -this.state.distanceRemaining);
      const centerX2 = this.world.getRiverCenterX(0);
      const riverYaw2 = this.world.getRiverYaw(0);
      const boatWorldX2 = centerX2 + p.x;
      const steerFactor = THREE2.MathUtils.clamp(p.vx / 14.5, -1, 1) * (1 - u * 0.85);
      this.world.boatGroup.position.set(boatWorldX2, Math.sin(this.elapsed * 2.8) * 0.07, 0);
      this.world.boatGroup.rotation.set(
        0.02 * (1 - u) + Math.sin(this.elapsed * 2.4) * 0.02,
        riverYaw2 - steerFactor * 0.28,
        -steerFactor * 0.22
      );
      this.world.setBoatFlash(0);
      for (let i = this.trashList.length - 1; i >= 0; i--) {
        const item = this.trashList[i];
        item.z += Math.max(4.5, p.speed) * dt;
        item.mesh.position.set(
          this.world.getRiverCenterX(item.z) + item.x,
          0.08 + Math.sin(this.elapsed * 3.6 + item.bobPhase) * 0.09,
          item.z
        );
        if (item.z > 16) {
          this.world.scene.remove(item.mesh);
          this.trashList.splice(i, 1);
        }
      }
      const targetCamAngle2 = Math.atan(this.world.getRiverSlope(0)) * 0.55;
      this.camAngle += (targetCamAngle2 - this.camAngle) * Math.min(1, dt * 4.5);
      const camTargetX2 = centerX2 + THREE2.MathUtils.lerp(p.x * 0.44, 3, u) - Math.sin(this.camAngle) * 11.2;
      const camTargetZ2 = Math.cos(this.camAngle) * 11.2;
      this.world.camera.position.x += (camTargetX2 - this.world.camera.position.x) * Math.min(1, dt * 5);
      this.world.camera.position.y += (THREE2.MathUtils.lerp(6.3, 5.9, u) - this.world.camera.position.y) * Math.min(1, dt * 5);
      this.world.camera.position.z += (camTargetZ2 - this.world.camera.position.z) * Math.min(1, dt * 5);
      const lookX = THREE2.MathUtils.lerp(
        this.world.getRiverCenterX(-20) * 0.5 + (centerX2 + p.x * 0.24) * 0.5,
        centerX2 + 3.8,
        u
      );
      this.world.camera.lookAt(lookX, THREE2.MathUtils.lerp(1, 1.6, u), THREE2.MathUtils.lerp(-15, -6, u));
      if (u >= 1) {
        this.state.distanceRemaining = 0;
        this.world.setScrollDistance(this.state.totalDistance);
        p.x = DOCK_MOOR_X;
        p.vx = 0;
        p.speed = 0;
        this.state.dockPhase = "moored_goal";
        const quotaMet = this.state.quotaMet;
        this.finishRun(quotaMet, quotaMet ? "none" : "quota_missed");
      } else {
        this.ui.update(this.state);
      }
      return;
    }
    const maxLatSpeed = 14.5;
    let steerInput = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (steerInput === 0) {
      steerInput = this.pollGamepadAxis();
    }
    if (this.state.dockPhase === "departing") {
      this.departTimer += dt;
      const u = Math.min(1, this.departTimer / DEPART_DURATION);
      const s = u * u * (3 - 2 * u);
      p.speed = baseSpeed * s;
      const desiredAutoX = THREE2.MathUtils.lerp(DOCK_MOOR_X, 1.5, s);
      const autoVx = THREE2.MathUtils.clamp((desiredAutoX - p.x) * 4.5, -9.5, 4);
      if (u > 0.45 && (steerInput !== 0 || this.pointerActive && this.pointerTargetX !== null)) {
        const playerBlend = Math.min(1, (u - 0.45) / 0.35);
        let playerVx = 0;
        if (steerInput !== 0) {
          playerVx = steerInput * maxLatSpeed;
        } else if (this.pointerActive && this.pointerTargetX !== null) {
          playerVx = THREE2.MathUtils.clamp((this.pointerTargetX - p.x) * 4.2, -maxLatSpeed, maxLatSpeed);
        }
        const targetVx = THREE2.MathUtils.lerp(autoVx, playerVx, playerBlend);
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 10);
      } else {
        p.vx += (autoVx - p.vx) * Math.min(1, dt * 8);
      }
      if (u >= 1) {
        this.state.dockPhase = "cruising";
      }
    } else {
      const targetSpeed = this.slowTimer > 0 ? SLOWED_SPEED : baseSpeed;
      p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 6);
      if (steerInput !== 0) {
        const targetVx = steerInput * maxLatSpeed;
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 11);
      } else if (this.pointerActive && this.pointerTargetX !== null) {
        const diff = this.pointerTargetX - p.x;
        const desiredVx = THREE2.MathUtils.clamp(diff * 4.2, -maxLatSpeed, maxLatSpeed);
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * 12);
      } else {
        p.vx *= Math.pow(12e-4, dt);
        if (Math.abs(p.vx) < 0.05) p.vx = 0;
      }
    }
    const nearStartDock = this.world.startDockObj?.visible && this.startDockZ > -7.5 && this.startDockZ < 7.5;
    const nearGoalDock = this.state.distanceRemaining < 36;
    const maxRightX = nearStartDock || nearGoalDock ? DOCK_MOOR_X : RIVER_HALF_WIDTH;
    p.x = THREE2.MathUtils.clamp(p.x + p.vx * dt, -RIVER_HALF_WIDTH, maxRightX);
    if (p.x <= -RIVER_HALF_WIDTH + 0.01 || p.x >= maxRightX - 0.01) {
      p.vx *= 0.4;
    }
    const distStep = p.speed * dt;
    this.state.distanceRemaining = Math.max(0, this.state.distanceRemaining - distStep);
    this.world.updateEnvironment(dt, p.speed, p.x, Math.max(5.5, p.speed));
    if (this.world.startDockObj?.visible) {
      this.startDockZ += distStep;
      if (this.startDockZ > 24) {
        this.world.hideStartDock();
      } else {
        this.world.placeDockAtZ(this.world.startDockObj, this.startDockZ);
      }
    }
    this.nextWaveDist -= distStep;
    if (this.nextWaveDist <= 0) {
      this.spawnNextWave();
      this.nextWaveDist = this.state.stageId === "urban" ? 22 + Math.random() * 7 : 25 + Math.random() * 8;
    }
    const centerX = this.world.getRiverCenterX(0);
    const riverYaw = this.world.getRiverYaw(0);
    const boatWorldX = centerX + p.x;
    const bankRatio = p.vx / maxLatSpeed;
    this.world.boatGroup.position.set(boatWorldX, Math.sin(this.elapsed * 3.8) * 0.09, 0);
    this.world.boatGroup.rotation.set(
      0.04 * (p.speed / baseSpeed) + Math.sin(this.elapsed * 3.1) * 0.025,
      riverYaw - bankRatio * 0.22,
      -bankRatio * 0.34
    );
    this.world.setBoatFlash(p.invuln);
    if (this.state.distanceRemaining <= 145) {
      const dock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(dock, -this.state.distanceRemaining);
    }
    for (let i = this.trashList.length - 1; i >= 0; i--) {
      const item = this.trashList[i];
      item.z += distStep;
      const worldX = this.world.getRiverCenterX(item.z) + item.x;
      item.mesh.position.set(
        worldX,
        0.08 + Math.sin(this.elapsed * 3.6 + item.bobPhase) * 0.09,
        item.z
      );
      item.mesh.rotation.y += dt * 1.1;
      if (!item.collected && Math.abs(item.z + 1) < 2.2 && Math.abs(item.x - p.x) < 2.25) {
        item.collected = true;
        this.onCollectTrash(item);
        this.world.scene.remove(item.mesh);
        this.trashList.splice(i, 1);
        continue;
      }
      if (item.z > 16) {
        this.world.scene.remove(item.mesh);
        this.trashList.splice(i, 1);
      }
    }
    for (let i = this.obstacleList.length - 1; i >= 0; i--) {
      const obs = this.obstacleList[i];
      obs.z += distStep;
      this.updateObstacleTransform(obs);
      if (!obs.hit && p.invuln <= 0 && Math.abs(obs.z) < obs.hitHalfZ && Math.abs(obs.x - p.x) < obs.hitHalfX) {
        obs.hit = true;
        this.onHitObstacle(obs);
        if (this.state.durability <= 0) {
          return;
        }
      }
      if (obs.z > 5) {
        const fade = Math.max(0, 1 - (obs.z - 5) / 3.5);
        obs.mesh.scale.setScalar(fade);
      }
      if (obs.z > 8.5) {
        this.world.scene.remove(obs.mesh);
        this.obstacleList.splice(i, 1);
      }
    }
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.65 * (this.shakeTimer / 0.45) : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 * (this.shakeTimer / 0.45) : 0;
    const targetCamAngle = Math.atan(this.world.getRiverSlope(0)) * 0.58;
    this.camAngle += (targetCamAngle - this.camAngle) * Math.min(1, dt * 4.5);
    const camTargetX = centerX + p.x * 0.44 - Math.sin(this.camAngle) * 11.4;
    const camTargetZ = Math.cos(this.camAngle) * 11.4;
    this.world.camera.position.x += (camTargetX - this.world.camera.position.x) * Math.min(1, dt * 7);
    this.world.camera.position.y += (6.3 - this.world.camera.position.y) * Math.min(1, dt * 5) + shakeY;
    this.world.camera.position.z += (camTargetZ - this.world.camera.position.z) * Math.min(1, dt * 7);
    this.world.camera.position.x += shakeX;
    const lookAheadX = this.world.getRiverCenterX(-22) * 0.52 + (centerX + p.x * 0.24) * 0.48;
    this.world.camera.lookAt(lookAheadX, 1, -16);
    if (this.state.distanceRemaining <= DOCK_APPROACH_DIST) {
      this.beginGoalDocking();
    }
    this.ui.update(this.state);
  }
  updateObstacleTransform(obs) {
    const bobY = obs.kind === "river_buoy" ? Math.sin(this.elapsed * 2.8 + obs.foamPhase) * 0.08 : obs.kind === "moored_barge" ? Math.sin(this.elapsed * 2.1 + obs.foamPhase) * 0.05 : 0;
    obs.mesh.position.set(this.world.getRiverCenterX(obs.z) + obs.x, bobY, obs.z);
    obs.mesh.rotation.y = this.world.getRiverYaw(obs.z) + obs.yawOffset;
    if (obs.kind === "river_buoy") {
      obs.mesh.rotation.z = Math.sin(this.elapsed * 2.1 + obs.foamPhase) * 0.09;
      obs.mesh.rotation.x = Math.cos(this.elapsed * 1.7 + obs.foamPhase) * 0.06;
    } else if (obs.kind === "moored_barge") {
      obs.mesh.rotation.z = Math.sin(this.elapsed * 1.6 + obs.foamPhase) * 0.035;
      obs.mesh.rotation.x = Math.cos(this.elapsed * 1.3 + obs.foamPhase) * 0.02;
    }
    this.animateObstacleFoam(obs);
  }
  animateObstacleFoam(obs) {
    const foamRings = obs.mesh.userData.foamRings;
    if (!foamRings) return;
    for (let i = 0; i < foamRings.length; i++) {
      const ring = foamRings[i];
      const pulse = 1 + Math.sin(this.elapsed * (3.2 - i * 0.7) + obs.foamPhase + i * 1.4) * (0.045 + i * 0.02);
      ring.mesh.scale.set(ring.baseScaleX * pulse, ring.baseScaleY * pulse, 1);
    }
  }
  onCollectTrash(item) {
    this.state.combo += 1;
    this.state.trashCollected[item.kind] += 1;
    this.state.trashCollectedTotal += 1;
    this.state.score += item.points;
    const justMetQuota = !this.state.quotaMet && this.state.trashCollectedTotal >= this.state.trashQuota;
    if (justMetQuota) {
      this.state.quotaMet = true;
    }
    this.audio.playPickup(item.kind, this.state.combo);
    const itemWorldX = this.world.getRiverCenterX(item.z) + item.x;
    const worldPos = new THREE2.Vector3(itemWorldX, 1.2, item.z);
    this.world.spawnPickupBurst(worldPos, item.kind);
    const boatWorldX = this.world.getRiverCenterX(0) + this.state.player.x;
    const screen = this.world.projectToScreen(new THREE2.Vector3(boatWorldX, 2.2, -0.5));
    this.ui.spawnPopup({
      text: `+${item.points}`,
      kind: item.kind,
      screenX: screen.x,
      screenY: screen.y
    });
    if (justMetQuota) {
      this.audio.playPickup("tire", 6);
      this.ui.spawnPopup({
        text: "\u30CE\u30EB\u30DE\u9054\u6210\uFF01",
        kind: "quota",
        screenX: screen.x,
        screenY: Math.max(96, screen.y - 46)
      });
    }
  }
  onHitObstacle(obs) {
    const p = this.state.player;
    p.invuln = 1.65;
    this.slowTimer = 1.45;
    this.shakeTimer = 0.45;
    this.state.combo = 0;
    this.state.durability = Math.max(0, this.state.durability - OBSTACLE_DAMAGE);
    this.state.lives = Math.ceil(this.state.durability / OBSTACLE_DAMAGE);
    const pushDir = p.x >= obs.x ? 1 : -1;
    p.vx = pushDir * 11.5;
    this.audio.playHit();
    this.ui.flashDurabilityDamage();
    const boatWorldX = this.world.getRiverCenterX(0) + p.x;
    this.world.spawnSplashBurst(new THREE2.Vector3(boatWorldX, 0.5, -0.6));
    let hitText = `\u30AC\u30C4\u30F3\uFF01 \u8010\u4E45-${OBSTACLE_DAMAGE}`;
    if (obs.kind === "sandbar") hitText = `\u5EA7\u7901\uFF01 \u8010\u4E45-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === "bridge_pier") hitText = `\u6A4B\u811A\u306B\u885D\u7A81\uFF01 \u8010\u4E45-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === "river_buoy") hitText = `\u30D6\u30A4\u306B\u885D\u7A81\uFF01 \u8010\u4E45-${OBSTACLE_DAMAGE}`;
    else if (obs.kind === "moored_barge") hitText = `\u4F5C\u696D\u8239\u306B\u885D\u7A81\uFF01 \u8010\u4E45-${OBSTACLE_DAMAGE}`;
    const screen = this.world.projectToScreen(new THREE2.Vector3(boatWorldX, 2.5, 0));
    this.ui.spawnPopup({
      text: hitText,
      kind: "hit",
      screenX: screen.x,
      screenY: screen.y
    });
    if (this.state.durability <= 0) {
      this.finishRun(false, "boat_destroyed");
    }
  }
  finishRun(cleared, failReason = "none") {
    this.state.screen = "gameover";
    this.state.cleared = cleared;
    this.state.failReason = cleared ? "none" : failReason;
    this.world.setBoatFlash(0);
    if (cleared) {
      this.state.dockPhase = "moored_goal";
      this.audio.playGoal();
      const goalDock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(goalDock, 0);
      this.world.spawnGoalConfetti(this.world.getRiverCenterX(0) + DOCK_MOOR_X);
    } else {
      if (failReason === "quota_missed") {
        this.state.dockPhase = "moored_goal";
        const goalDock = this.world.ensureGoalDock();
        this.world.placeDockAtZ(goalDock, 0);
      }
      this.audio.playGameOver();
    }
    const stageId = this.state.stageId;
    if (this.state.score > this.state.highScores[stageId]) {
      this.state.highScores[stageId] = this.state.score;
      this.state.highScore = this.state.score;
      const key = stageId === "nature" ? "high_score" : stageId === "residential" ? "high_score_residential" : "high_score_urban";
      void saveSetting(key, this.state.score);
    }
    this.ui.update(this.state);
  }
  bindInputs(canvas) {
    window.addEventListener("keydown", (e) => {
      if (e.code === "F3") {
        e.preventDefault();
        this.ui.toggleFpsVisible();
        return;
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.keys.left = true;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.keys.right = true;
      } else if ((e.code === "Enter" || e.code === "Space") && this.state.screen !== "playing") {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.playUi();
        this.startRun();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.keys.left = false;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.keys.right = false;
      }
    });
    const updatePointerTarget = (clientX) => {
      const norm = clientX / Math.max(1, window.innerWidth) * 2 - 1;
      this.pointerTargetX = THREE2.MathUtils.clamp(norm * (RIVER_HALF_WIDTH + 1.2), -RIVER_HALF_WIDTH, RIVER_HALF_WIDTH);
    };
    canvas.addEventListener("pointerdown", (e) => {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      this.pointerActive = true;
      updatePointerTarget(e.clientX);
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.pointerActive || this.state.screen !== "playing") return;
      updatePointerTarget(e.clientX);
    });
    const endPointer = () => {
      this.pointerActive = false;
      this.pointerTargetX = null;
    };
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);
  }
  bindLifecycle(canvas) {
    window.addEventListener("resize", () => this.world.resize());
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.paused = false;
    });
  }
  updateFpsCounter(now) {
    if (!this.fpsInitialized) {
      this.fpsInitialized = true;
      this.fpsSampleStart = now;
      this.fpsFrameCount = 0;
      return;
    }
    this.fpsFrameCount += 1;
    const elapsedMs = now - this.fpsSampleStart;
    if (elapsedMs >= 250) {
      const fps = this.fpsFrameCount * 1e3 / elapsedMs;
      this.ui.updateFps(fps);
      this.fpsSampleStart = now;
      this.fpsFrameCount = 0;
    }
  }
  loop = (now) => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);
    this.updateFpsCounter(now);
    this.timer.update(now);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    if (!this.paused && dt > 0) {
      this.step(dt);
    }
    this.world.render();
  };
  destroy() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }
};

// src/main.ts
async function bootstrap() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Missing #game-canvas element");
  }
  const game = new RiverGame(canvas);
  window.game = game.getHandle();
  try {
    await Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 600))
    ]);
  } catch {
  }
  await game.init();
}
void bootstrap();
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9wbGF0Zm9ybS50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy93b3JsZC50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyohXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvKiogR2xvYmFsIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuIEFsbCBjb250YWluZWQgbWV0aG9kcyBhbmQgcHJvcGVydGllcyBhcHBseVxuICAgKiB0byBhbGwgc291bmRzIHRoYXQgYXJlIGN1cnJlbnRseSBwbGF5aW5nIG9yIHdpbGwgYmUgaW4gdGhlIGZ1dHVyZS5cbiAgICovXG4gIHZhciBIb3dsZXJHbG9iYWwgPSBmdW5jdGlvbigpIHtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIHRoZSBnbG9iYWwgSG93bGVyIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBDcmVhdGUgYSBnbG9iYWwgSUQgY291bnRlci5cbiAgICAgIHNlbGYuX2NvdW50ZXIgPSAxMDAwO1xuXG4gICAgICAvLyBQb29sIG9mIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdHMuXG4gICAgICBzZWxmLl9odG1sNUF1ZGlvUG9vbCA9IFtdO1xuICAgICAgc2VsZi5odG1sNVBvb2xTaXplID0gMTA7XG5cbiAgICAgIC8vIEludGVybmFsIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7fTtcbiAgICAgIHNlbGYuX2hvd2xzID0gW107XG4gICAgICBzZWxmLl9tdXRlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5fdm9sdW1lID0gMTtcbiAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5dGhyb3VnaCc7XG4gICAgICBzZWxmLl9uYXZpZ2F0b3IgPSAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgd2luZG93Lm5hdmlnYXRvcikgPyB3aW5kb3cubmF2aWdhdG9yIDogbnVsbDtcblxuICAgICAgLy8gUHVibGljIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLm1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgc2VsZi5ub0F1ZGlvID0gZmFsc2U7XG4gICAgICBzZWxmLnVzaW5nV2ViQXVkaW8gPSB0cnVlO1xuICAgICAgc2VsZi5hdXRvU3VzcGVuZCA9IHRydWU7XG4gICAgICBzZWxmLmN0eCA9IG51bGw7XG5cbiAgICAgIC8vIFNldCB0byBmYWxzZSB0byBkaXNhYmxlIHRoZSBhdXRvIGF1ZGlvIHVubG9ja2VyLlxuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gdHJ1ZTtcblxuICAgICAgLy8gU2V0dXAgdGhlIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICBzZWxmLl9zZXR1cCgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgZ2xvYmFsIHZvbHVtZSBmb3IgYWxsIHNvdW5kcy5cbiAgICAgKiBAcGFyYW0gIHtGbG9hdH0gdm9sIFZvbHVtZSBmcm9tIDAuMCB0byAxLjAuXG4gICAgICogQHJldHVybiB7SG93bGVyL0Zsb2F0fSAgICAgUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24odm9sKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdm9sID0gcGFyc2VGbG9hdCh2b2wpO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAvLyBEb24ndCB1cGRhdGUgYW55IG9mIHRoZSBub2RlcyBpZiB3ZSBhcmUgbXV0ZWQuXG4gICAgICAgIGlmIChzZWxmLl9tdXRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB1c2luZyBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBhZGp1c3QgdGhlIG1hc3RlciBnYWluLlxuICAgICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbmQgY2hhbmdlIHZvbHVtZSBmb3IgYWxsIEhUTUw1IGF1ZGlvIG5vZGVzLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGNoYW5nZSB0aGUgdm9sdW1lcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiB2b2w7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIG11dGluZyBhbmQgdW5tdXRpbmcgZ2xvYmFsbHkuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gbXV0ZWQgSXMgbXV0ZWQgb3Igbm90LlxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgLy8gV2l0aCBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBtdXRlIHRoZSBtYXN0ZXIgZ2Fpbi5cbiAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc2VsZi5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBtdXRlIGFsbCBIVE1MNSBBdWRpbyBub2Rlcy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIG1hcmsgdGhlIGF1ZGlvIG5vZGUgYXMgbXV0ZWQuXG4gICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSAobXV0ZWQpID8gdHJ1ZSA6IHNvdW5kLl9tdXRlZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBzdG9wcGluZyBhbGwgc291bmRzIGdsb2JhbGx5LlxuICAgICAqL1xuICAgIHN0b3A6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgc3RvcCB0aGVtLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHNlbGYuX2hvd2xzW2ldLnN0b3AoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSBhbGwgY3VycmVudGx5IGxvYWRlZCBIb3dsIG9iamVjdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICBmb3IgKHZhciBpPXNlbGYuX2hvd2xzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0udW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgdG8gbWFrZSBzdXJlIGl0IGlzIGZ1bGx5IHJlc2V0LlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbyAmJiBzZWxmLmN0eCAmJiB0eXBlb2Ygc2VsZi5jdHguY2xvc2UgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LmNsb3NlKCk7XG4gICAgICAgIHNlbGYuY3R4ID0gbnVsbDtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBjb2RlYyBzdXBwb3J0IG9mIHNwZWNpZmljIGV4dGVuc2lvbi5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV4dCBBdWRpbyBmaWxlIGV4dGVudGlvbi5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufVxuICAgICAqL1xuICAgIGNvZGVjczogZnVuY3Rpb24oZXh0KSB7XG4gICAgICByZXR1cm4gKHRoaXMgfHwgSG93bGVyKS5fY29kZWNzW2V4dC5yZXBsYWNlKC9eeC0vLCAnJyldO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTZXR1cCB2YXJpb3VzIHN0YXRlIHZhbHVlcyBmb3IgZ2xvYmFsIHRyYWNraW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfc2V0dXA6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gS2VlcHMgdHJhY2sgb2YgdGhlIHN1c3BlbmQvcmVzdW1lIHN0YXRlIG9mIHRoZSBBdWRpb0NvbnRleHQuXG4gICAgICBzZWxmLnN0YXRlID0gc2VsZi5jdHggPyBzZWxmLmN0eC5zdGF0ZSB8fCAnc3VzcGVuZGVkJyA6ICdzdXNwZW5kZWQnO1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IGJlZ2luIHRoZSAzMC1zZWNvbmQgc3VzcGVuZCBwcm9jZXNzXG4gICAgICBzZWxmLl9hdXRvU3VzcGVuZCgpO1xuXG4gICAgICAvLyBDaGVjayBpZiBhdWRpbyBpcyBhdmFpbGFibGUuXG4gICAgICBpZiAoIXNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICAvLyBObyBhdWRpbyBpcyBhdmFpbGFibGUgb24gdGhpcyBzeXN0ZW0gaWYgbm9BdWRpbyBpcyBzZXQgdG8gdHJ1ZS5cbiAgICAgICAgaWYgKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlIGNhbnBsYXl0aHJvdWdoIGV2ZW50IGlzIGF2YWlsYWJsZS5cbiAgICAgICAgICAgIGlmICh0eXBlb2YgdGVzdC5vbmNhbnBsYXl0aHJvdWdoID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzZWxmLl9jYW5QbGF5RXZlbnQgPSAnY2FucGxheSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFRlc3QgdG8gbWFrZSBzdXJlIGF1ZGlvIGlzbid0IGRpc2FibGVkIGluIEludGVybmV0IEV4cGxvcmVyLlxuICAgICAgdHJ5IHtcbiAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcbiAgICAgICAgaWYgKHRlc3QubXV0ZWQpIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIChlKSB7fVxuXG4gICAgICAvLyBDaGVjayBmb3Igc3VwcG9ydGVkIGNvZGVjcy5cbiAgICAgIGlmICghc2VsZi5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX3NldHVwQ29kZWNzKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBmb3IgYnJvd3NlciBzdXBwb3J0IGZvciB2YXJpb3VzIGNvZGVjcyBhbmQgY2FjaGUgdGhlIHJlc3VsdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cENvZGVjczogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdmFyIGF1ZGlvVGVzdCA9IG51bGw7XG5cbiAgICAgIC8vIE11c3Qgd3JhcCBpbiBhIHRyeS9jYXRjaCBiZWNhdXNlIElFMTEgaW4gc2VydmVyIG1vZGUgdGhyb3dzIGFuIGVycm9yLlxuICAgICAgdHJ5IHtcbiAgICAgICAgYXVkaW9UZXN0ID0gKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpID8gbmV3IEF1ZGlvKCkgOiBudWxsO1xuICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoIWF1ZGlvVGVzdCB8fCB0eXBlb2YgYXVkaW9UZXN0LmNhblBsYXlUeXBlICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICB2YXIgbXBlZ1Rlc3QgPSBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wZWc7JykucmVwbGFjZSgvXm5vJC8sICcnKTtcblxuICAgICAgLy8gT3BlcmEgdmVyc2lvbiA8MzMgaGFzIG1peGVkIE1QMyBzdXBwb3J0LCBzbyB3ZSBuZWVkIHRvIGNoZWNrIGZvciBhbmQgYmxvY2sgaXQuXG4gICAgICB2YXIgdWEgPSBzZWxmLl9uYXZpZ2F0b3IgPyBzZWxmLl9uYXZpZ2F0b3IudXNlckFnZW50IDogJyc7XG4gICAgICB2YXIgY2hlY2tPcGVyYSA9IHVhLm1hdGNoKC9PUFJcXC8oXFxkKykvZyk7XG4gICAgICB2YXIgaXNPbGRPcGVyYSA9IChjaGVja09wZXJhICYmIHBhcnNlSW50KGNoZWNrT3BlcmFbMF0uc3BsaXQoJy8nKVsxXSwgMTApIDwgMzMpO1xuICAgICAgdmFyIGNoZWNrU2FmYXJpID0gdWEuaW5kZXhPZignU2FmYXJpJykgIT09IC0xICYmIHVhLmluZGV4T2YoJ0Nocm9tZScpID09PSAtMTtcbiAgICAgIHZhciBzYWZhcmlWZXJzaW9uID0gdWEubWF0Y2goL1ZlcnNpb25cXC8oLio/KSAvKTtcbiAgICAgIHZhciBpc09sZFNhZmFyaSA9IChjaGVja1NhZmFyaSAmJiBzYWZhcmlWZXJzaW9uICYmIHBhcnNlSW50KHNhZmFyaVZlcnNpb25bMV0sIDEwKSA8IDE1KTtcblxuICAgICAgc2VsZi5fY29kZWNzID0ge1xuICAgICAgICBtcDM6ICEhKCFpc09sZE9wZXJhICYmIChtcGVnVGVzdCB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wMzsnKS5yZXBsYWNlKC9ebm8kLywgJycpKSksXG4gICAgICAgIG1wZWc6ICEhbXBlZ1Rlc3QsXG4gICAgICAgIG9wdXM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cIm9wdXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nZzogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBvZ2E6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2F2OiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdjsgY29kZWNzPVwiMVwiJykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93YXYnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgYWFjOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGNhZjogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtY2FmOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG00YTogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW00YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL200YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRiOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtcDQ6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIHdlYmE6ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIHdlYm06ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIGRvbGJ5OiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXA0OyBjb2RlY3M9XCJlYy0zXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBmbGFjOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtZmxhYzsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2ZsYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJylcbiAgICAgIH07XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTb21lIGJyb3dzZXJzL2RldmljZXMgd2lsbCBvbmx5IGFsbG93IGF1ZGlvIHRvIGJlIHBsYXllZCBhZnRlciBhIHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICogQXR0ZW1wdCB0byBhdXRvbWF0aWNhbGx5IHVubG9jayBhdWRpbyBvbiB0aGUgZmlyc3QgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBDb25jZXB0IGZyb206IGh0dHA6Ly9wYXVsYmFrYXVzLmNvbS90dXRvcmlhbHMvaHRtbDUvd2ViLWF1ZGlvLW9uLWlvcy9cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3VubG9ja0F1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIE9ubHkgcnVuIHRoaXMgaWYgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZCBhbmQgaXQgaGFzbid0IGFscmVhZHkgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChzZWxmLl9hdWRpb1VubG9ja2VkIHx8ICFzZWxmLmN0eCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgICAgIHNlbGYuYXV0b1VubG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTb21lIG1vYmlsZSBkZXZpY2VzL3BsYXRmb3JtcyBoYXZlIGRpc3RvcnRpb24gaXNzdWVzIHdoZW4gb3BlbmluZy9jbG9zaW5nIHRhYnMgYW5kL29yIHdlYiB2aWV3cy5cbiAgICAgIC8vIEJ1Z3MgaW4gdGhlIGJyb3dzZXIgKGVzcGVjaWFsbHkgTW9iaWxlIFNhZmFyaSkgY2FuIGNhdXNlIHRoZSBzYW1wbGVSYXRlIHRvIGNoYW5nZSBmcm9tIDQ0MTAwIHRvIDQ4MDAwLlxuICAgICAgLy8gQnkgY2FsbGluZyBIb3dsZXIudW5sb2FkKCksIHdlIGNyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgd2l0aCB0aGUgY29ycmVjdCBzYW1wbGVSYXRlLlxuICAgICAgaWYgKCFzZWxmLl9tb2JpbGVVbmxvYWRlZCAmJiBzZWxmLmN0eC5zYW1wbGVSYXRlICE9PSA0NDEwMCkge1xuICAgICAgICBzZWxmLl9tb2JpbGVVbmxvYWRlZCA9IHRydWU7XG4gICAgICAgIHNlbGYudW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNjcmF0Y2ggYnVmZmVyIGZvciBlbmFibGluZyBpT1MgdG8gZGlzcG9zZSBvZiB3ZWIgYXVkaW8gYnVmZmVycyBjb3JyZWN0bHksIGFzIHBlcjpcbiAgICAgIC8vIGh0dHA6Ly9zdGFja292ZXJmbG93LmNvbS9xdWVzdGlvbnMvMjQxMTk2ODRcbiAgICAgIHNlbGYuX3NjcmF0Y2hCdWZmZXIgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXIoMSwgMSwgMjIwNTApO1xuXG4gICAgICAvLyBDYWxsIHRoaXMgbWV0aG9kIG9uIHRvdWNoIHN0YXJ0IHRvIGNyZWF0ZSBhbmQgcGxheSBhIGJ1ZmZlcixcbiAgICAgIC8vIHRoZW4gY2hlY2sgaWYgdGhlIGF1ZGlvIGFjdHVhbGx5IHBsYXllZCB0byBkZXRlcm1pbmUgaWZcbiAgICAgIC8vIGF1ZGlvIGhhcyBub3cgYmVlbiB1bmxvY2tlZCBvbiBpT1MsIEFuZHJvaWQsIGV0Yy5cbiAgICAgIHZhciB1bmxvY2sgPSBmdW5jdGlvbihlKSB7XG4gICAgICAgIC8vIENyZWF0ZSBhIHBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cyB0aGF0IGNhblxuICAgICAgICAvLyBiZSB1c2VkIGZvciBwbGF5aW5nIHNvdW5kcyB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uIEhUTUw1XG4gICAgICAgIC8vIEF1ZGlvIG9iamVjdHMgbXVzdCBiZSBpbmRpdmlkdWFsbHkgdW5sb2NrZWQsIGFzIG9wcG9zZWRcbiAgICAgICAgLy8gdG8gdGhlIFdlYkF1ZGlvIEFQSSB3aGljaCBvbmx5IG5lZWRzIGEgc2luZ2xlIGFjdGl2YXRpb24uXG4gICAgICAgIC8vIFRoaXMgbXVzdCBvY2N1ciBiZWZvcmUgV2ViQXVkaW8gc2V0dXAgb3IgdGhlIHNvdXJjZS5vbmVuZGVkXG4gICAgICAgIC8vIGV2ZW50IHdpbGwgbm90IGZpcmUuXG4gICAgICAgIHdoaWxlIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGggPCBzZWxmLmh0bWw1UG9vbFNpemUpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIGF1ZGlvTm9kZSA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBNYXJrIHRoaXMgQXVkaW8gb2JqZWN0IGFzIHVubG9ja2VkIHRvIGVuc3VyZSBpdCBjYW4gZ2V0IHJldHVybmVkXG4gICAgICAgICAgICAvLyB0byB0aGUgdW5sb2NrZWQgcG9vbCB3aGVuIHJlbGVhc2VkLlxuICAgICAgICAgICAgYXVkaW9Ob2RlLl91bmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgICAgIC8vIEFkZCB0aGUgYXVkaW8gbm9kZSB0byB0aGUgcG9vbC5cbiAgICAgICAgICAgIHNlbGYuX3JlbGVhc2VIdG1sNUF1ZGlvKGF1ZGlvTm9kZSk7XG4gICAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbnkgYXNzaWduZWQgYXVkaW8gbm9kZXMgYW5kIHVubG9jayB0aGVtLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIHVubG9jayB0aGUgYXVkaW8gbm9kZXMuXG4gICAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLl91bmxvY2tlZCkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLl91bmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUubG9hZCgpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRml4IEFuZHJvaWQgY2FuIG5vdCBwbGF5IGluIHN1c3BlbmQgc3RhdGUuXG4gICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcblxuICAgICAgICAvLyBDcmVhdGUgYW4gZW1wdHkgYnVmZmVyLlxuICAgICAgICB2YXIgc291cmNlID0gc2VsZi5jdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBzZWxmLl9zY3JhdGNoQnVmZmVyO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChzZWxmLmN0eC5kZXN0aW5hdGlvbik7XG5cbiAgICAgICAgLy8gUGxheSB0aGUgZW1wdHkgYnVmZmVyLlxuICAgICAgICBpZiAodHlwZW9mIHNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzb3VyY2Uubm90ZU9uKDApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNvdXJjZS5zdGFydCgwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENhbGxpbmcgcmVzdW1lKCkgb24gYSBzdGFjayBpbml0aWF0ZWQgYnkgdXNlciBnZXN0dXJlIGlzIHdoYXQgYWN0dWFsbHkgdW5sb2NrcyB0aGUgYXVkaW8gb24gQW5kcm9pZCBDaHJvbWUgPj0gNTUuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgc2VsZi5jdHgucmVzdW1lKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXR1cCBhIHRpbWVvdXQgdG8gY2hlY2sgdGhhdCB3ZSBhcmUgdW5sb2NrZWQgb24gdGhlIG5leHQgZXZlbnQgbG9vcC5cbiAgICAgICAgc291cmNlLm9uZW5kZWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzb3VyY2UuZGlzY29ubmVjdCgwKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgdW5sb2NrZWQgc3RhdGUgYW5kIHByZXZlbnQgdGhpcyBjaGVjayBmcm9tIGhhcHBlbmluZyBhZ2Fpbi5cbiAgICAgICAgICBzZWxmLl9hdWRpb1VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFJlbW92ZSB0aGUgdG91Y2ggc3RhcnQgbGlzdGVuZXIuXG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hlbmQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgICAgIC8vIExldCBhbGwgc291bmRzIGtub3cgdGhhdCBhdWRpbyBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHNlbGYuX2hvd2xzW2ldLl9lbWl0KCd1bmxvY2snKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhIHRvdWNoIHN0YXJ0IGxpc3RlbmVyIHRvIGF0dGVtcHQgYW4gdW5sb2NrIGluLlxuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC4gSWYgbm9uZSBhcmUgbGVmdCxcbiAgICAgKiByZXR1cm4gYSBuZXcgQXVkaW8gb2JqZWN0IGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICogQHJldHVybiB7QXVkaW99IEhUTUw1IEF1ZGlvIG9iamVjdC5cbiAgICAgKi9cbiAgICBfb2J0YWluSHRtbDVBdWRpbzogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBSZXR1cm4gdGhlIG5leHQgb2JqZWN0IGZyb20gdGhlIHBvb2wgaWYgb25lIGV4aXN0cy5cbiAgICAgIGlmIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnBvcCgpO1xuICAgICAgfVxuXG4gICAgICAvLy5DaGVjayBpZiB0aGUgYXVkaW8gaXMgbG9ja2VkIGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICB2YXIgdGVzdFBsYXkgPSBuZXcgQXVkaW8oKS5wbGF5KCk7XG4gICAgICBpZiAodGVzdFBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmICh0ZXN0UGxheSBpbnN0YW5jZW9mIFByb21pc2UgfHwgdHlwZW9mIHRlc3RQbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgIHRlc3RQbGF5LmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignSFRNTDUgQXVkaW8gcG9vbCBleGhhdXN0ZWQsIHJldHVybmluZyBwb3RlbnRpYWxseSBsb2NrZWQgYXVkaW8gb2JqZWN0LicpO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG5ldyBBdWRpbygpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gYW4gYWN0aXZhdGVkIEhUTUw1IEF1ZGlvIG9iamVjdCB0byB0aGUgcG9vbC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3JlbGVhc2VIdG1sNUF1ZGlvOiBmdW5jdGlvbihhdWRpbykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gRG9uJ3QgYWRkIGF1ZGlvIHRvIHRoZSBwb29sIGlmIHdlIGRvbid0IGtub3cgaWYgaXQgaGFzIGJlZW4gdW5sb2NrZWQuXG4gICAgICBpZiAoYXVkaW8uX3VubG9ja2VkKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnB1c2goYXVkaW8pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSBzdXNwZW5kIHRoZSBXZWIgQXVkaW8gQXVkaW9Db250ZXh0IGFmdGVyIG5vIHNvdW5kIGhhcyBwbGF5ZWQgZm9yIDMwIHNlY29uZHMuXG4gICAgICogVGhpcyBzYXZlcyBwcm9jZXNzaW5nL2VuZXJneSBhbmQgZml4ZXMgdmFyaW91cyBicm93c2VyLXNwZWNpZmljIGJ1Z3Mgd2l0aCBhdWRpbyBnZXR0aW5nIHN0dWNrLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfYXV0b1N1c3BlbmQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuYXV0b1N1c3BlbmQgfHwgIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5zdXNwZW5kID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBpZiBhbnkgc291bmRzIGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8c2VsZi5faG93bHNbaV0uX3NvdW5kcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fc291bmRzW2pdLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIHNvdW5kIGhhcyBwbGF5ZWQgYWZ0ZXIgMzAgc2Vjb25kcywgc3VzcGVuZCB0aGUgY29udGV4dC5cbiAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGluZyc7XG5cbiAgICAgICAgLy8gSGFuZGxlIHVwZGF0aW5nIHRoZSBzdGF0ZSBvZiB0aGUgYXVkaW8gY29udGV4dCBhZnRlciBzdXNwZW5kaW5nLlxuICAgICAgICB2YXIgaGFuZGxlU3VzcGVuc2lvbiA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGVkJztcblxuICAgICAgICAgIGlmIChzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQpIHtcbiAgICAgICAgICAgIGRlbGV0ZSBzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQ7XG4gICAgICAgICAgICBzZWxmLl9hdXRvUmVzdW1lKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIEVpdGhlciB0aGUgc3RhdGUgZ2V0cyBzdXNwZW5kZWQgb3IgaXQgaXMgaW50ZXJydXB0ZWQuXG4gICAgICAgIC8vIEVpdGhlciB3YXksIHdlIG5lZWQgdG8gdXBkYXRlIHRoZSBzdGF0ZSB0byBzdXNwZW5kZWQuXG4gICAgICAgIHNlbGYuY3R4LnN1c3BlbmQoKS50aGVuKGhhbmRsZVN1c3BlbnNpb24sIGhhbmRsZVN1c3BlbnNpb24pO1xuICAgICAgfSwgMzAwMDApO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSByZXN1bWUgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgd2hlbiBhIG5ldyBzb3VuZCBpcyBwbGF5ZWQuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvUmVzdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKCFzZWxmLmN0eCB8fCB0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnICYmIHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlID09PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LnJlc3VtZSgpLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdydW5uaW5nJztcblxuICAgICAgICAgIC8vIEVtaXQgdG8gYWxsIEhvd2xzIHRoYXQgdGhlIGF1ZGlvIGhhcyByZXN1bWVkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3Jlc3VtZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRpbmcnKSB7XG4gICAgICAgIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cbiAgfTtcblxuICAvLyBTZXR1cCB0aGUgZ2xvYmFsIGF1ZGlvIGNvbnRyb2xsZXIuXG4gIHZhciBIb3dsZXIgPSBuZXcgSG93bGVyR2xvYmFsKCk7XG5cbiAgLyoqIEdyb3VwIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhbiBhdWRpbyBncm91cCBjb250cm9sbGVyLlxuICAgKiBAcGFyYW0ge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICovXG4gIHZhciBIb3dsID0gZnVuY3Rpb24obykge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFRocm93IGFuIGVycm9yIGlmIG5vIHNvdXJjZSBpcyBwcm92aWRlZC5cbiAgICBpZiAoIW8uc3JjIHx8IG8uc3JjLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc29sZS5lcnJvcignQW4gYXJyYXkgb2Ygc291cmNlIGZpbGVzIG11c3QgYmUgcGFzc2VkIHdpdGggYW55IG5ldyBIb3dsLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHNlbGYuaW5pdChvKTtcbiAgfTtcbiAgSG93bC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSBhIG5ldyBIb3dsIGdyb3VwIG9iamVjdC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG8gUGFzc2VkIGluIHByb3BlcnRpZXMgZm9yIHRoaXMgZ3JvdXAuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbihvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9hdXRvcGxheSA9IG8uYXV0b3BsYXkgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9mb3JtYXQgPSAodHlwZW9mIG8uZm9ybWF0ICE9PSAnc3RyaW5nJykgPyBvLmZvcm1hdCA6IFtvLmZvcm1hdF07XG4gICAgICBzZWxmLl9odG1sNSA9IG8uaHRtbDUgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9tdXRlZCA9IG8ubXV0ZSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2xvb3AgPSBvLmxvb3AgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9wb29sID0gby5wb29sIHx8IDU7XG4gICAgICBzZWxmLl9wcmVsb2FkID0gKHR5cGVvZiBvLnByZWxvYWQgPT09ICdib29sZWFuJyB8fCBvLnByZWxvYWQgPT09ICdtZXRhZGF0YScpID8gby5wcmVsb2FkIDogdHJ1ZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBvLnJhdGUgfHwgMTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IG8uc3ByaXRlIHx8IHt9O1xuICAgICAgc2VsZi5fc3JjID0gKHR5cGVvZiBvLnNyYyAhPT0gJ3N0cmluZycpID8gby5zcmMgOiBbby5zcmNdO1xuICAgICAgc2VsZi5fdm9sdW1lID0gby52b2x1bWUgIT09IHVuZGVmaW5lZCA/IG8udm9sdW1lIDogMTtcbiAgICAgIHNlbGYuX3hociA9IHtcbiAgICAgICAgbWV0aG9kOiBvLnhociAmJiBvLnhoci5tZXRob2QgPyBvLnhoci5tZXRob2QgOiAnR0VUJyxcbiAgICAgICAgaGVhZGVyczogby54aHIgJiYgby54aHIuaGVhZGVycyA/IG8ueGhyLmhlYWRlcnMgOiBudWxsLFxuICAgICAgICB3aXRoQ3JlZGVudGlhbHM6IG8ueGhyICYmIG8ueGhyLndpdGhDcmVkZW50aWFscyA/IG8ueGhyLndpdGhDcmVkZW50aWFscyA6IGZhbHNlLFxuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgYWxsIG90aGVyIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gMDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ3VubG9hZGVkJztcbiAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgc2VsZi5fZW5kVGltZXJzID0ge307XG4gICAgICBzZWxmLl9xdWV1ZSA9IFtdO1xuICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcblxuICAgICAgLy8gU2V0dXAgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgc2VsZi5fb25lbmQgPSBvLm9uZW5kID8gW3tmbjogby5vbmVuZH1dIDogW107XG4gICAgICBzZWxmLl9vbmZhZGUgPSBvLm9uZmFkZSA/IFt7Zm46IG8ub25mYWRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubG9hZCA9IG8ub25sb2FkID8gW3tmbjogby5vbmxvYWR9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkZXJyb3IgPSBvLm9ubG9hZGVycm9yID8gW3tmbjogby5vbmxvYWRlcnJvcn1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXllcnJvciA9IG8ub25wbGF5ZXJyb3IgPyBbe2ZuOiBvLm9ucGxheWVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGF1c2UgPSBvLm9ucGF1c2UgPyBbe2ZuOiBvLm9ucGF1c2V9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wbGF5ID0gby5vbnBsYXkgPyBbe2ZuOiBvLm9ucGxheX1dIDogW107XG4gICAgICBzZWxmLl9vbnN0b3AgPSBvLm9uc3RvcCA/IFt7Zm46IG8ub25zdG9wfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubXV0ZSA9IG8ub25tdXRlID8gW3tmbjogby5vbm11dGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb252b2x1bWUgPSBvLm9udm9sdW1lID8gW3tmbjogby5vbnZvbHVtZX1dIDogW107XG4gICAgICBzZWxmLl9vbnJhdGUgPSBvLm9ucmF0ZSA/IFt7Zm46IG8ub25yYXRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc2VlayA9IG8ub25zZWVrID8gW3tmbjogby5vbnNlZWt9XSA6IFtdO1xuICAgICAgc2VsZi5fb251bmxvY2sgPSBvLm9udW5sb2NrID8gW3tmbjogby5vbnVubG9ja31dIDogW107XG4gICAgICBzZWxmLl9vbnJlc3VtZSA9IFtdO1xuXG4gICAgICAvLyBXZWIgQXVkaW8gb3IgSFRNTDUgQXVkaW8/XG4gICAgICBzZWxmLl93ZWJBdWRpbyA9IEhvd2xlci51c2luZ1dlYkF1ZGlvICYmICFzZWxmLl9odG1sNTtcblxuICAgICAgLy8gQXV0b21hdGljYWxseSB0cnkgdG8gZW5hYmxlIGF1ZGlvLlxuICAgICAgaWYgKHR5cGVvZiBIb3dsZXIuY3R4ICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4ICYmIEhvd2xlci5hdXRvVW5sb2NrKSB7XG4gICAgICAgIEhvd2xlci5fdW5sb2NrQXVkaW8oKTtcbiAgICAgIH1cblxuICAgICAgLy8gS2VlcCB0cmFjayBvZiB0aGlzIEhvd2wgZ3JvdXAgaW4gdGhlIGdsb2JhbCBjb250cm9sbGVyLlxuICAgICAgSG93bGVyLl9ob3dscy5wdXNoKHNlbGYpO1xuXG4gICAgICAvLyBJZiB0aGV5IHNlbGVjdGVkIGF1dG9wbGF5LCBhZGQgYSBwbGF5IGV2ZW50IHRvIHRoZSBsb2FkIHF1ZXVlLlxuICAgICAgaWYgKHNlbGYuX2F1dG9wbGF5KSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExvYWQgdGhlIHNvdXJjZSBmaWxlIHVubGVzcyBvdGhlcndpc2Ugc3BlY2lmaWVkLlxuICAgICAgaWYgKHNlbGYuX3ByZWxvYWQgJiYgc2VsZi5fcHJlbG9hZCAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHNlbGYubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgYXVkaW8gZmlsZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgbG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgdXJsID0gbnVsbDtcblxuICAgICAgLy8gSWYgbm8gYXVkaW8gaXMgYXZhaWxhYmxlLCBxdWl0IGltbWVkaWF0ZWx5LlxuICAgICAgaWYgKEhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBhdWRpbyBzdXBwb3J0LicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSBvdXIgc291cmNlIGlzIGluIGFuIGFycmF5LlxuICAgICAgaWYgKHR5cGVvZiBzZWxmLl9zcmMgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHNlbGYuX3NyYyA9IFtzZWxmLl9zcmNdO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggdGhlIHNvdXJjZXMgYW5kIHBpY2sgdGhlIGZpcnN0IG9uZSB0aGF0IGlzIGNvbXBhdGlibGUuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc3JjLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHZhciBleHQsIHN0cjtcblxuICAgICAgICBpZiAoc2VsZi5fZm9ybWF0ICYmIHNlbGYuX2Zvcm1hdFtpXSkge1xuICAgICAgICAgIC8vIElmIGFuIGV4dGVuc2lvbiB3YXMgc3BlY2lmaWVkLCB1c2UgdGhhdCBpbnN0ZWFkLlxuICAgICAgICAgIGV4dCA9IHNlbGYuX2Zvcm1hdFtpXTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdXJjZSBpcyBhIHN0cmluZy5cbiAgICAgICAgICBzdHIgPSBzZWxmLl9zcmNbaV07XG4gICAgICAgICAgaWYgKHR5cGVvZiBzdHIgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm9uLXN0cmluZyBmb3VuZCBpbiBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzIC0gaWdub3JpbmcuJyk7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBFeHRyYWN0IHRoZSBmaWxlIGV4dGVuc2lvbiBmcm9tIHRoZSBVUkwgb3IgYmFzZTY0IGRhdGEgVVJJLlxuICAgICAgICAgIGV4dCA9IC9eZGF0YTphdWRpb1xcLyhbXjssXSspOy9pLmV4ZWMoc3RyKTtcbiAgICAgICAgICBpZiAoIWV4dCkge1xuICAgICAgICAgICAgZXh0ID0gL1xcLihbXi5dKykkLy5leGVjKHN0ci5zcGxpdCgnPycsIDEpWzBdKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoZXh0KSB7XG4gICAgICAgICAgICBleHQgPSBleHRbMV0udG9Mb3dlckNhc2UoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb2cgYSB3YXJuaW5nIGlmIG5vIGV4dGVuc2lvbiB3YXMgZm91bmQuXG4gICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdObyBmaWxlIGV4dGVuc2lvbiB3YXMgZm91bmQuIENvbnNpZGVyIHVzaW5nIHRoZSBcImZvcm1hdFwiIHByb3BlcnR5IG9yIHNwZWNpZnkgYW4gZXh0ZW5zaW9uLicpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhpcyBleHRlbnNpb24gaXMgYXZhaWxhYmxlLlxuICAgICAgICBpZiAoZXh0ICYmIEhvd2xlci5jb2RlY3MoZXh0KSkge1xuICAgICAgICAgIHVybCA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIXVybCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm8gY29kZWMgc3VwcG9ydCBmb3Igc2VsZWN0ZWQgYXVkaW8gc291cmNlcy4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9zcmMgPSB1cmw7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgLy8gSWYgdGhlIGhvc3RpbmcgcGFnZSBpcyBIVFRQUyBhbmQgdGhlIHNvdXJjZSBpc24ndCxcbiAgICAgIC8vIGRyb3AgZG93biB0byBIVE1MNSBBdWRpbyB0byBhdm9pZCBNaXhlZCBDb250ZW50IGVycm9ycy5cbiAgICAgIGlmICh3aW5kb3cubG9jYXRpb24ucHJvdG9jb2wgPT09ICdodHRwczonICYmIHVybC5zbGljZSgwLCA1KSA9PT0gJ2h0dHA6Jykge1xuICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBzb3VuZCBvYmplY3QgYW5kIGFkZCBpdCB0byB0aGUgcG9vbC5cbiAgICAgIG5ldyBTb3VuZChzZWxmKTtcblxuICAgICAgLy8gTG9hZCBhbmQgZGVjb2RlIHRoZSBhdWRpbyBkYXRhIGZvciBwbGF5YmFjay5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBsb2FkQnVmZmVyKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUGxheSBhIHNvdW5kIG9yIHJlc3VtZSBwcmV2aW91cyBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmcvTnVtYmVyfSBzcHJpdGUgICBTcHJpdGUgbmFtZSBmb3Igc3ByaXRlIHBsYXliYWNrIG9yIHNvdW5kIGlkIHRvIGNvbnRpbnVlIHByZXZpb3VzLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7TnVtYmVyfSAgICAgICAgICBTb3VuZCBJRC5cbiAgICAgKi9cbiAgICBwbGF5OiBmdW5jdGlvbihzcHJpdGUsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaWQgPSBudWxsO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgaWYgYSBzcHJpdGUsIHNvdW5kIGlkIG9yIG5vdGhpbmcgd2FzIHBhc3NlZFxuICAgICAgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIGlkID0gc3ByaXRlO1xuICAgICAgICBzcHJpdGUgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAnc3RyaW5nJyAmJiBzZWxmLl9zdGF0ZSA9PT0gJ2xvYWRlZCcgJiYgIXNlbGYuX3Nwcml0ZVtzcHJpdGVdKSB7XG4gICAgICAgIC8vIElmIHRoZSBwYXNzZWQgc3ByaXRlIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBVc2UgdGhlIGRlZmF1bHQgc291bmQgc3ByaXRlIChwbGF5cyB0aGUgZnVsbCBhdWRpbyBsZW5ndGgpLlxuICAgICAgICBzcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHNpbmdsZSBwYXVzZWQgc291bmQgdGhhdCBpc24ndCBlbmRlZC5cbiAgICAgICAgLy8gSWYgdGhlcmUgaXMsIHBsYXkgdGhhdCBzb3VuZC4gSWYgbm90LCBjb250aW51ZSBhcyB1c3VhbC5cbiAgICAgICAgaWYgKCFzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHZhciBudW0gPSAwO1xuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX3BhdXNlZCAmJiAhc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgICAgICBudW0rKztcbiAgICAgICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbaV0uX2lkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChudW0gPT09IDEpIHtcbiAgICAgICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlkID0gbnVsbDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzZWxlY3RlZCBub2RlLCBvciBnZXQgb25lIGZyb20gdGhlIHBvb2wuXG4gICAgICB2YXIgc291bmQgPSBpZCA/IHNlbGYuX3NvdW5kQnlJZChpZCkgOiBzZWxmLl9pbmFjdGl2ZVNvdW5kKCk7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBkb2Vzbid0IGV4aXN0LCBkbyBub3RoaW5nLlxuICAgICAgaWYgKCFzb3VuZCkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH1cblxuICAgICAgLy8gU2VsZWN0IHRoZSBzcHJpdGUgZGVmaW5pdGlvbi5cbiAgICAgIGlmIChpZCAmJiAhc3ByaXRlKSB7XG4gICAgICAgIHNwcml0ZSA9IHNvdW5kLl9zcHJpdGUgfHwgJ19fZGVmYXVsdCc7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCB3ZSBtdXN0IHdhaXQgdG8gZ2V0IHRoZSBhdWRpbydzIGR1cmF0aW9uLlxuICAgICAgLy8gV2UgYWxzbyBuZWVkIHRvIHdhaXQgdG8gbWFrZSBzdXJlIHdlIGRvbid0IHJ1biBpbnRvIHJhY2UgY29uZGl0aW9ucyB3aXRoXG4gICAgICAvLyB0aGUgb3JkZXIgb2YgZnVuY3Rpb24gY2FsbHMuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICAgIC8vIFNldCB0aGUgc3ByaXRlIHZhbHVlIG9uIHRoaXMgc291bmQuXG4gICAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgICAgLy8gTWFyayB0aGlzIHNvdW5kIGFzIG5vdCBlbmRlZCBpbiBjYXNlIGFub3RoZXIgc291bmQgaXMgcGxheWVkIGJlZm9yZSB0aGlzIG9uZSBsb2Fkcy5cbiAgICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgICAgLy8gQWRkIHRoZSBzb3VuZCB0byB0aGUgcXVldWUgdG8gYmUgcGxheWVkIG9uIGxvYWQuXG4gICAgICAgIHZhciBzb3VuZElkID0gc291bmQuX2lkO1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BsYXknLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBsYXkoc291bmRJZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc291bmRJZDtcbiAgICAgIH1cblxuICAgICAgLy8gRG9uJ3QgcGxheSB0aGUgc291bmQgaWYgYW4gaWQgd2FzIHBhc3NlZCBhbmQgaXQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgaWYgKGlkICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgIC8vIFRyaWdnZXIgdGhlIHBsYXkgZXZlbnQsIGluIG9yZGVyIHRvIGtlZXAgaXRlcmF0aW5nIHRocm91Z2ggcXVldWUuXG4gICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoJ3BsYXknKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgQXVkaW9Db250ZXh0IGlzbid0IHN1c3BlbmRlZCwgYW5kIHJlc3VtZSBpdCBpZiBpdCBpcy5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBIb3dsZXIuX2F1dG9SZXN1bWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGV0ZXJtaW5lIGhvdyBsb25nIHRvIHBsYXkgZm9yIGFuZCB3aGVyZSB0byBzdGFydCBwbGF5aW5nLlxuICAgICAgdmFyIHNlZWsgPSBNYXRoLm1heCgwLCBzb3VuZC5fc2VlayA+IDAgPyBzb3VuZC5fc2VlayA6IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMCk7XG4gICAgICB2YXIgZHVyYXRpb24gPSBNYXRoLm1heCgwLCAoKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMCkgLSBzZWVrKTtcbiAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG4gICAgICB2YXIgc3RhcnQgPSBzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSAvIDEwMDA7XG4gICAgICB2YXIgc3RvcCA9IChzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzFdKSAvIDEwMDA7XG4gICAgICBzb3VuZC5fc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgICAvLyBNYXJrIHRoZSBzb3VuZCBhcyBlbmRlZCBpbnN0YW50bHkgc28gdGhhdCB0aGlzIGFzeW5jIHBsYXliYWNrXG4gICAgICAvLyBkb2Vzbid0IGdldCBncmFiYmVkIGJ5IGFub3RoZXIgY2FsbCB0byBwbGF5IHdoaWxlIHRoaXMgb25lIHdhaXRzIHRvIHN0YXJ0LlxuICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGFyYW1ldGVycyBvZiB0aGUgc291bmQuXG4gICAgICB2YXIgc2V0UGFyYW1zID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIHNvdW5kLl9wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICBzb3VuZC5fc3RhcnQgPSBzdGFydDtcbiAgICAgICAgc291bmQuX3N0b3AgPSBzdG9wO1xuICAgICAgICBzb3VuZC5fbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcbiAgICAgIH07XG5cbiAgICAgIC8vIEVuZCB0aGUgc291bmQgaW5zdGFudGx5IGlmIHNlZWsgaXMgYXQgdGhlIGVuZC5cbiAgICAgIGlmIChzZWVrID49IHN0b3ApIHtcbiAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEJlZ2luIHRoZSBhY3R1YWwgcGxheWJhY2suXG4gICAgICB2YXIgbm9kZSA9IHNvdW5kLl9ub2RlO1xuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIFdlYiBBdWRpbyBwbGF5YmFjay5cbiAgICAgICAgdmFyIHBsYXlXZWJBdWRpbyA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgc2VsZi5fcmVmcmVzaEJ1ZmZlcihzb3VuZCk7XG5cbiAgICAgICAgICAvLyBTZXR1cCB0aGUgcGxheWJhY2sgcGFyYW1zLlxuICAgICAgICAgIHZhciB2b2wgPSAoc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkKSA/IDAgOiBzb3VuZC5fdm9sdW1lO1xuICAgICAgICAgIG5vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgICAgLy8gUGxheSB0aGUgc291bmQgdXNpbmcgdGhlIHN1cHBvcnRlZCBtZXRob2QuXG4gICAgICAgICAgaWYgKHR5cGVvZiBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzb3VuZC5fbG9vcCA/IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIDg2NDAwKSA6IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIGR1cmF0aW9uKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTdGFydCBhIG5ldyB0aW1lciBpZiBub25lIGlzIHByZXNlbnQuXG4gICAgICAgICAgaWYgKHRpbWVvdXQgIT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgIH0sIDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoSG93bGVyLnN0YXRlID09PSAncnVubmluZycgJiYgSG93bGVyLmN0eC5zdGF0ZSAhPT0gJ2ludGVycnVwdGVkJykge1xuICAgICAgICAgIHBsYXlXZWJBdWRpbygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFdhaXQgZm9yIHRoZSBhdWRpbyBjb250ZXh0IHRvIHJlc3VtZSBiZWZvcmUgcGxheWluZy5cbiAgICAgICAgICBzZWxmLm9uY2UoJ3Jlc3VtZScsIHBsYXlXZWJBdWRpbyk7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIEhUTUw1IEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheUh0bWw1ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgbm9kZS5tdXRlZCA9IHNvdW5kLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCB8fCBIb3dsZXIuX211dGVkIHx8IG5vZGUubXV0ZWQ7XG4gICAgICAgICAgbm9kZS52b2x1bWUgPSBzb3VuZC5fdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAvLyBTb21lIGJyb3dzZXJzIHdpbGwgdGhyb3cgYW4gZXJyb3IgaWYgdGhpcyBpcyBjYWxsZWQgd2l0aG91dCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgcGxheSA9IG5vZGUucGxheSgpO1xuXG4gICAgICAgICAgICAvLyBTdXBwb3J0IG9sZGVyIGJyb3dzZXJzIHRoYXQgZG9uJ3Qgc3VwcG9ydCBwcm9taXNlcywgYW5kIHRodXMgZG9uJ3QgaGF2ZSB0aGlzIGlzc3VlLlxuICAgICAgICAgICAgaWYgKHBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmIChwbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgcGxheS50aGVuID09PSAnZnVuY3Rpb24nKSkge1xuICAgICAgICAgICAgICAvLyBJbXBsZW1lbnRzIGEgbG9jayB0byBwcmV2ZW50IERPTUV4Y2VwdGlvbjogVGhlIHBsYXkoKSByZXF1ZXN0IHdhcyBpbnRlcnJ1cHRlZCBieSBhIGNhbGwgdG8gcGF1c2UoKS5cbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgICAgIC8vIFNldCBwYXJhbSB2YWx1ZXMgaW1tZWRpYXRlbHkuXG4gICAgICAgICAgICAgIHNldFBhcmFtcygpO1xuXG4gICAgICAgICAgICAgIC8vIFJlbGVhc2VzIHRoZSBsb2NrIGFuZCBleGVjdXRlcyBxdWV1ZWQgYWN0aW9ucy5cbiAgICAgICAgICAgICAgcGxheVxuICAgICAgICAgICAgICAgIC50aGVuKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIG5vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgIC5jYXRjaChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgICAgICdvbiBtb2JpbGUgZGV2aWNlcyBhbmQgQ2hyb21lIHdoZXJlIHBsYXliYWNrIHdhcyBub3Qgd2l0aGluIGEgdXNlciBpbnRlcmFjdGlvbi4nKTtcblxuICAgICAgICAgICAgICAgICAgLy8gUmVzZXQgdGhlIGVuZGVkIGFuZCBwYXVzZWQgdmFsdWVzLlxuICAgICAgICAgICAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBTZXR0aW5nIHJhdGUgYmVmb3JlIHBsYXlpbmcgd29uJ3Qgd29yayBpbiBJRSwgc28gd2Ugc2V0IGl0IGFnYWluIGhlcmUuXG4gICAgICAgICAgICBub2RlLnBsYXliYWNrUmF0ZSA9IHNvdW5kLl9yYXRlO1xuXG4gICAgICAgICAgICAvLyBJZiB0aGUgbm9kZSBpcyBzdGlsbCBwYXVzZWQsIHRoZW4gd2UgY2FuIGFzc3VtZSB0aGVyZSB3YXMgYSBwbGF5YmFjayBpc3N1ZS5cbiAgICAgICAgICAgIGlmIChub2RlLnBhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHVwIHRoZSBlbmQgdGltZXIgb24gc3ByaXRlcyBvciBsaXN0ZW4gZm9yIHRoZSBlbmRlZCBldmVudC5cbiAgICAgICAgICAgIGlmIChzcHJpdGUgIT09ICdfX2RlZmF1bHQnIHx8IHNvdW5kLl9sb29wKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgIC8vIEZpcmUgZW5kZWQgb24gdGhpcyBhdWRpbyBub2RlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2VuZGVkKHNvdW5kKTtcblxuICAgICAgICAgICAgICAgIC8vIENsZWFyIHRoaXMgbGlzdGVuZXIuXG4gICAgICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSwgZmFsc2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCBlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICAvLyBJZiB0aGlzIGlzIHN0cmVhbWluZyBhdWRpbywgbWFrZSBzdXJlIHRoZSBzcmMgaXMgc2V0IGFuZCBsb2FkIGFnYWluLlxuICAgICAgICBpZiAobm9kZS5zcmMgPT09ICdkYXRhOmF1ZGlvL3dhdjtiYXNlNjQsVWtsR1JpZ0FBQUJYUVZaRlptMTBJQklBQUFBQkFBRUFSS3dBQUloWUFRQUNBQkFBQUFCa1lYUmhBZ0FBQUFFQScpIHtcbiAgICAgICAgICBub2RlLnNyYyA9IHNlbGYuX3NyYztcbiAgICAgICAgICBub2RlLmxvYWQoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFBsYXkgaW1tZWRpYXRlbHkgaWYgcmVhZHksIG9yIHdhaXQgZm9yIHRoZSAnY2FucGxheXRocm91Z2gnZSB2ZW50LlxuICAgICAgICB2YXIgbG9hZGVkTm9SZWFkeVN0YXRlID0gKHdpbmRvdyAmJiB3aW5kb3cuZWplY3RhKSB8fCAoIW5vZGUucmVhZHlTdGF0ZSAmJiBIb3dsZXIuX25hdmlnYXRvci5pc0NvY29vbkpTKTtcbiAgICAgICAgaWYgKG5vZGUucmVhZHlTdGF0ZSA+PSAzIHx8IGxvYWRlZE5vUmVhZHlTdGF0ZSkge1xuICAgICAgICAgIHBsYXlIdG1sNSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcbiAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgICAgIHZhciBsaXN0ZW5lciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgLy8gQmVnaW4gcGxheWJhY2suXG4gICAgICAgICAgICBwbGF5SHRtbDUoKTtcblxuICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgIG5vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcbiAgICAgICAgICB9O1xuICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc291bmQuX2lkO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQYXVzZSBwbGF5YmFjayBhbmQgc2F2ZSBjdXJyZW50IHBvc2l0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElEIChlbXB0eSB0byBwYXVzZSBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgcGF1c2U6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkIG9yIGEgcGxheSgpIHByb21pc2UgaXMgcGVuZGluZywgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHBhdXNlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwYXVzZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIHBhdXNlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCAmJiAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VsZi5zZWVrKGlkc1tpXSk7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291bmQgaGFzIGJlZW4gY3JlYXRlZC5cbiAgICAgICAgICAgICAgaWYgKCFzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AoMCk7XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZpcmUgdGhlIHBhdXNlIGV2ZW50LCB1bmxlc3MgYHRydWVgIGlzIHBhc3NlZCBhcyB0aGUgMm5kIGFyZ3VtZW50LlxuICAgICAgICBpZiAoIWFyZ3VtZW50c1sxXSkge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BhdXNlJywgc291bmQgPyBzb3VuZC5faWQgOiBudWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RvcCBwbGF5YmFjayBhbmQgcmVzZXQgdG8gc3RhcnQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHN0b3AgYWxsIGluIGdyb3VwKS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpbnRlcm5hbCBJbnRlcm5hbCBVc2U6IHRydWUgcHJldmVudHMgZXZlbnQgZmlyaW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oaWQsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gc3RvcCB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnc3RvcCcsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuc3RvcChpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgc3RvcHBlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCdzIEF1ZGlvQnVmZmVyU291cmNlTm9kZSBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5ub3RlT2ZmKDApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSB8fCBzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuY3VycmVudFRpbWUgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGF1c2UoKTtcblxuICAgICAgICAgICAgICAvLyBJZiB0aGlzIGlzIGEgbGl2ZSBzdHJlYW0sIHN0b3AgZG93bmxvYWQgb25jZSB0aGUgYXVkaW8gaXMgc3RvcHBlZC5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFyU291bmQoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc3RvcCcsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBNdXRlL3VubXV0ZSBhIHNpbmdsZSBzb3VuZCBvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBTZXQgdG8gdHJ1ZSB0byBtdXRlIGFuZCBmYWxzZSB0byB1bm11dGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBUaGUgc291bmQgSUQgdG8gdXBkYXRlIChvbWl0IHRvIG11dGUvdW5tdXRlIGFsbCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBtdXRlOiBmdW5jdGlvbihtdXRlZCwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBtdXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ211dGUnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLm11dGUobXV0ZWQsIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBhcHBseWluZyBtdXRlL3VubXV0ZSB0byBhbGwgc291bmRzLCB1cGRhdGUgdGhlIGdyb3VwJ3MgdmFsdWUuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICBpZiAodHlwZW9mIG11dGVkID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9tdXRlZDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBtdXRlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgc291bmQuX211dGVkID0gbXV0ZWQ7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgYWN0aXZlIGZhZGUgYW5kIHNldCB0aGUgdm9sdW1lIHRvIHRoZSBlbmQgdmFsdWUuXG4gICAgICAgICAgaWYgKHNvdW5kLl9pbnRlcnZhbCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoc291bmQuX2lkKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc291bmQuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSBIb3dsZXIuX211dGVkID8gdHJ1ZSA6IG11dGVkO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ211dGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSB2b2x1bWUgb2YgdGhpcyBzb3VuZCBvciBvZiB0aGUgSG93bCBncm91cC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgdm9sdW1lKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2b2x1bWUgdmFsdWUuXG4gICAgICogICB2b2x1bWUoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCB2b2x1bWUuXG4gICAgICogICB2b2x1bWUodm9sKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICB2b2x1bWUodm9sLCBpZCkgLT4gU2V0cyB0aGUgdm9sdW1lIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciB2b2wsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoZSB2YWx1ZSBvZiB0aGUgZ3JvdXBzJyB2b2x1bWUuXG4gICAgICAgIHJldHVybiBzZWxmLl92b2x1bWU7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxIHx8IGFyZ3MubGVuZ3RoID09PSAyICYmIHR5cGVvZiBhcmdzWzFdID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgdm9sdW1lLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIHZvbCA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdm9sdW1lLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHZvbHVtZSB3aGVuIGNhcGFibGUuXG4gICAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICd2b2x1bWUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi52b2x1bWUuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAgdm9sdW1lLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSBvbmUgb3IgYWxsIHZvbHVtZXMuXG4gICAgICAgIGlkID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8aWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgICAgc291bmQuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICAgIGlmICghYXJnc1syXSkge1xuICAgICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZFtpXSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUgJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS52b2x1bWUgPSB2b2wgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3ZvbHVtZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX3NvdW5kc1swXTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3ZvbHVtZSA6IDA7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBGYWRlIGEgY3VycmVudGx5IHBsYXlpbmcgc291bmQgYmV0d2VlbiB0d28gdm9sdW1lcyAoaWYgbm8gaWQgaXMgcGFzc2VkLCBhbGwgc291bmRzIHdpbGwgZmFkZSkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBmcm9tIFRoZSB2YWx1ZSB0byBmYWRlIGZyb20gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gdG8gICBUaGUgdm9sdW1lIHRvIGZhZGUgdG8gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbGVuICBUaW1lIGluIG1pbGxpc2Vjb25kcyB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICBUaGUgc291bmQgaWQgKG9taXQgdG8gZmFkZSBhbGwgc291bmRzKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGZhZGU6IGZ1bmN0aW9uKGZyb20sIHRvLCBsZW4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gZmFkZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnZmFkZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuZmFkZShmcm9tLCB0bywgbGVuLCBpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSB0by9mcm9tL2xlbiB2YWx1ZXMgYXJlIG51bWJlcnMuXG4gICAgICBmcm9tID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgcGFyc2VGbG9hdChmcm9tKSksIDEpO1xuICAgICAgdG8gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KHRvKSksIDEpO1xuICAgICAgbGVuID0gcGFyc2VGbG9hdChsZW4pO1xuXG4gICAgICAvLyBTZXQgdGhlIHZvbHVtZSB0byB0aGUgc3RhcnQgcG9zaXRpb24uXG4gICAgICBzZWxmLnZvbHVtZShmcm9tLCBpZCk7XG5cbiAgICAgIC8vIEZhZGUgdGhlIHZvbHVtZSBvZiBvbmUgb3IgYWxsIHNvdW5kcy5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhIGxpbmVhciBmYWRlIG9yIGZhbGwgYmFjayB0byB0aW1lb3V0cyB3aXRoIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAvLyBTdG9wIHRoZSBwcmV2aW91cyBmYWRlIGlmIG5vIHNwcml0ZSBpcyBiZWluZyB1c2VkIChvdGhlcndpc2UsIHZvbHVtZSBoYW5kbGVzIHRoaXMpLlxuICAgICAgICAgIGlmICghaWQpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbywgbGV0IHRoZSBuYXRpdmUgbWV0aG9kcyBkbyB0aGUgYWN0dWFsIGZhZGUuXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgIHZhciBjdXJyZW50VGltZSA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG4gICAgICAgICAgICB2YXIgZW5kID0gY3VycmVudFRpbWUgKyAobGVuIC8gMTAwMCk7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gZnJvbTtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUoZnJvbSwgY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0bywgZW5kKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9zdGFydEZhZGVJbnRlcnZhbChzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWRzW2ldLCB0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RhcnRzIHRoZSBpbnRlcm5hbCBpbnRlcnZhbCB0byBmYWRlIGEgc291bmQuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBzb3VuZCBSZWZlcmVuY2UgdG8gc291bmQgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGlzR3JvdXAgICBJZiB0cnVlLCBzZXQgdGhlIHZvbHVtZSBvbiB0aGUgZ3JvdXAuXG4gICAgICovXG4gICAgX3N0YXJ0RmFkZUludGVydmFsOiBmdW5jdGlvbihzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWQsIGlzR3JvdXApIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB2b2wgPSBmcm9tO1xuICAgICAgdmFyIGRpZmYgPSB0byAtIGZyb207XG4gICAgICB2YXIgc3RlcHMgPSBNYXRoLmFicyhkaWZmIC8gMC4wMSk7XG4gICAgICB2YXIgc3RlcExlbiA9IE1hdGgubWF4KDQsIChzdGVwcyA+IDApID8gbGVuIC8gc3RlcHMgOiBsZW4pO1xuICAgICAgdmFyIGxhc3RUaWNrID0gRGF0ZS5ub3coKTtcblxuICAgICAgLy8gU3RvcmUgdGhlIHZhbHVlIGJlaW5nIGZhZGVkIHRvLlxuICAgICAgc291bmQuX2ZhZGVUbyA9IHRvO1xuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSB2YWx1ZSBvbiBlYWNoIGludGVydmFsIHRpY2suXG4gICAgICBzb3VuZC5faW50ZXJ2YWwgPSBzZXRJbnRlcnZhbChmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgYmFzZWQgb24gdGhlIHRpbWUgc2luY2UgdGhlIGxhc3QgdGljay5cbiAgICAgICAgdmFyIHRpY2sgPSAoRGF0ZS5ub3coKSAtIGxhc3RUaWNrKSAvIGxlbjtcbiAgICAgICAgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuICAgICAgICB2b2wgKz0gZGlmZiAqIHRpY2s7XG5cbiAgICAgICAgLy8gUm91bmQgdG8gd2l0aGluIDIgZGVjaW1hbCBwb2ludHMuXG4gICAgICAgIHZvbCA9IE1hdGgucm91bmQodm9sICogMTAwKSAvIDEwMDtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHZvbHVtZSBpcyBpbiB0aGUgcmlnaHQgYm91bmRzLlxuICAgICAgICBpZiAoZGlmZiA8IDApIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1heCh0bywgdm9sKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1pbih0bywgdm9sKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoYW5nZSB0aGUgdm9sdW1lLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYudm9sdW1lKHZvbCwgc291bmQuX2lkLCB0cnVlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAncyB2b2x1bWUuXG4gICAgICAgIGlmIChpc0dyb3VwKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB0aGUgZmFkZSBpcyBjb21wbGV0ZSwgc3RvcCBpdCBhbmQgZmlyZSBldmVudC5cbiAgICAgICAgaWYgKCh0byA8IGZyb20gJiYgdm9sIDw9IHRvKSB8fCAodG8gPiBmcm9tICYmIHZvbCA+PSB0bykpIHtcbiAgICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgICAgc291bmQuX2ludGVydmFsID0gbnVsbDtcbiAgICAgICAgICBzb3VuZC5fZmFkZVRvID0gbnVsbDtcbiAgICAgICAgICBzZWxmLnZvbHVtZSh0bywgc291bmQuX2lkKTtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSwgc3RlcExlbik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEludGVybmFsIG1ldGhvZCB0aGF0IHN0b3BzIHRoZSBjdXJyZW50bHkgcGxheWluZyBmYWRlIHdoZW5cbiAgICAgKiBhIG5ldyBmYWRlIHN0YXJ0cywgdm9sdW1lIGlzIGNoYW5nZWQgb3IgdGhlIHNvdW5kIGlzIHN0b3BwZWQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfc3RvcEZhZGU6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQgJiYgc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgY2xlYXJJbnRlcnZhbChzb3VuZC5faW50ZXJ2YWwpO1xuICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICBzZWxmLnZvbHVtZShzb3VuZC5fZmFkZVRvLCBpZCk7XG4gICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgaWQpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgbG9vcCBwYXJhbWV0ZXIgb24gYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgbG9vcCgpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AobG9vcCkgLT4gU2V0cyB0aGUgbG9vcCB2YWx1ZSBmb3IgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICBsb29wKGxvb3AsIGlkKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL0Jvb2xlYW59IFJldHVybnMgc2VsZiBvciBjdXJyZW50IGxvb3AgdmFsdWUuXG4gICAgICovXG4gICAgbG9vcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciBsb29wLCBpZCwgc291bmQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGZvciBsb29wIGFuZCBpZC5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIGdyb3UncyBsb29wIHZhbHVlLlxuICAgICAgICByZXR1cm4gc2VsZi5fbG9vcDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBsb29wID0gYXJnc1swXTtcbiAgICAgICAgICBzZWxmLl9sb29wID0gbG9vcDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIGxvb3AgdmFsdWUuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fbG9vcCA6IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgbG9vcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbG9vcCA9IGxvb3A7XG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBsb29wO1xuICAgICAgICAgICAgaWYgKGxvb3ApIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wO1xuXG4gICAgICAgICAgICAgIC8vIElmIHBsYXlpbmcsIHJlc3RhcnQgcGxheWJhY2sgdG8gZW5zdXJlIGxvb3BpbmcgdXBkYXRlcy5cbiAgICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZHNbaV0pKSB7XG4gICAgICAgICAgICAgICAgc2VsZi5wYXVzZShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICAgIHNlbGYucGxheShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBwbGF5YmFjayByYXRlIG9mIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHJhdGUoKSAtPiBSZXR1cm5zIHRoZSBmaXJzdCBzb3VuZCBub2RlJ3MgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqICAgcmF0ZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKHJhdGUpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICByYXRlKHJhdGUsIGlkKSAtPiBTZXRzIHRoZSBwbGF5YmFjayByYXRlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICovXG4gICAgcmF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciByYXRlLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFdlIHdpbGwgc2ltcGx5IHJldHVybiB0aGUgY3VycmVudCByYXRlIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyByYXRlIHZhbHVlLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHBsYXliYWNrIHJhdGUgb3IgcmV0dXJuIHRoZSBjdXJyZW50IHZhbHVlLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiByYXRlID09PSAnbnVtYmVyJykge1xuICAgICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwbGF5YmFjayByYXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICdyYXRlJyxcbiAgICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYucmF0ZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCByYXRlLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3JhdGUgPSByYXRlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICAvLyBLZWVwIHRyYWNrIG9mIG91ciBwb3NpdGlvbiB3aGVuIHRoZSByYXRlIGNoYW5nZWQgYW5kIHVwZGF0ZSB0aGUgcGxheWJhY2tcbiAgICAgICAgICAgIC8vIHN0YXJ0IHBvc2l0aW9uIHNvIHdlIGNhbiBwcm9wZXJseSBhZGp1c3QgdGhlIHNlZWsgcG9zaXRpb24gZm9yIHRpbWUgZWxhcHNlZC5cbiAgICAgICAgICAgIGlmIChzZWxmLnBsYXlpbmcoaWRbaV0pKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBzZWxmLl93ZWJBdWRpbyA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgOiBzb3VuZC5fcGxheVN0YXJ0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc291bmQuX3JhdGUgPSByYXRlO1xuXG4gICAgICAgICAgICAvLyBDaGFuZ2UgdGhlIHBsYXliYWNrIHJhdGUuXG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUocmF0ZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBsYXliYWNrUmF0ZSA9IHJhdGU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFJlc2V0IHRoZSB0aW1lcnMuXG4gICAgICAgICAgICB2YXIgc2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICB2YXIgZHVyYXRpb24gPSAoKHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWs7XG4gICAgICAgICAgICB2YXIgdGltZW91dCA9IChkdXJhdGlvbiAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuXG4gICAgICAgICAgICAvLyBTdGFydCBhIG5ldyBlbmQgdGltZXIgaWYgc291bmQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gfHwgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZFtpXSk7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgncmF0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9yYXRlIDogc2VsZi5fcmF0ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHNlZWsgcG9zaXRpb24gb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgc2VlaygpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICogICBzZWVrKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoc2VlaykgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiB0aGUgZmlyc3Qgc291bmQgbm9kZS5cbiAgICAgKiAgIHNlZWsoc2VlaywgaWQpIC0+IFNldHMgdGhlIHNlZWsgcG9zaXRpb24gb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKi9cbiAgICBzZWVrOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHNlZWssIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2UgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGVyZSBpcyBubyBJRCwgYmFpbCBvdXQuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICByZXR1cm4gMDtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzZWVrIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmICh0eXBlb2Ygc2VlayA9PT0gJ251bWJlcicgJiYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzZWVrJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zZWVrLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiBzZWVrID49IDApIHtcbiAgICAgICAgICAvLyBQYXVzZSB0aGUgc291bmQgYW5kIHVwZGF0ZSBwb3NpdGlvbiBmb3IgcmVzdGFydGluZyBwbGF5YmFjay5cbiAgICAgICAgICB2YXIgcGxheWluZyA9IHNlbGYucGxheWluZyhpZCk7XG4gICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQsIHRydWUpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIE1vdmUgdGhlIHBvc2l0aW9uIG9mIHRoZSB0cmFjayBhbmQgY2FuY2VsIHRpbWVyLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VlaztcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgc2VlayBwb3NpdGlvbiBmb3IgSFRNTDUgQXVkaW8uXG4gICAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gU2VlayBhbmQgZW1pdCB3aGVuIHJlYWR5LlxuICAgICAgICAgIHZhciBzZWVrQW5kRW1pdCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgLy8gUmVzdGFydCB0aGUgcGxheWJhY2sgaWYgdGhlIHNvdW5kIHdhcyBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkLCB0cnVlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc2VlaycsIGlkKTtcbiAgICAgICAgICB9O1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIHBsYXkgbG9jayB0byBiZSB1bnNldCBiZWZvcmUgZW1pdHRpbmcgKEhUTUw1IEF1ZGlvKS5cbiAgICAgICAgICBpZiAocGxheWluZyAmJiAhc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciBlbWl0U2VlayA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgICAgICAgc2Vla0FuZEVtaXQoKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KGVtaXRTZWVrLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciByZWFsVGltZSA9IHNlbGYucGxheWluZyhpZCkgPyBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lIC0gc291bmQuX3BsYXlTdGFydCA6IDA7XG4gICAgICAgICAgICB2YXIgcmF0ZVNlZWsgPSBzb3VuZC5fcmF0ZVNlZWsgPyBzb3VuZC5fcmF0ZVNlZWsgLSBzb3VuZC5fc2VlayA6IDA7XG4gICAgICAgICAgICByZXR1cm4gc291bmQuX3NlZWsgKyAocmF0ZVNlZWsgKyByZWFsVGltZSAqIE1hdGguYWJzKHNvdW5kLl9yYXRlKSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fbm9kZS5jdXJyZW50VGltZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGEgc3BlY2lmaWMgc291bmQgaXMgY3VycmVudGx5IHBsYXlpbmcgb3Igbm90IChpZiBpZCBpcyBwcm92aWRlZCksIG9yIGNoZWNrIGlmIGF0IGxlYXN0IG9uZSBvZiB0aGUgc291bmRzIGluIHRoZSBncm91cCBpcyBwbGF5aW5nIG9yIG5vdC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCB0aGUgd2hvbGUgc291bmQgZ3JvdXAgaXMgY2hlY2tlZC5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufSBUcnVlIGlmIHBsYXlpbmcgYW5kIGZhbHNlIGlmIG5vdC5cbiAgICAgKi9cbiAgICBwbGF5aW5nOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBDaGVjayB0aGUgcGFzc2VkIHNvdW5kIElEIChpZiBhbnkpLlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gIXNvdW5kLl9wYXVzZWQgOiBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gT3RoZXJ3aXNlLCBsb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hlY2sgaWYgYW55IGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgdGhlIGR1cmF0aW9uIG9mIHRoaXMgc291bmQuIFBhc3NpbmcgYSBzb3VuZCBpZCB3aWxsIHJldHVybiB0aGUgc3ByaXRlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIGlkIHRvIGNoZWNrLiBJZiBub25lIGlzIHBhc3NlZCwgcmV0dXJuIGZ1bGwgc291cmNlIGR1cmF0aW9uLlxuICAgICAqIEByZXR1cm4ge051bWJlcn0gQXVkaW8gZHVyYXRpb24gaW4gc2Vjb25kcy5cbiAgICAgKi9cbiAgICBkdXJhdGlvbjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBkdXJhdGlvbiA9IHNlbGYuX2R1cmF0aW9uO1xuXG4gICAgICAvLyBJZiB3ZSBwYXNzIGFuIElELCBnZXQgdGhlIHNvdW5kIGFuZCByZXR1cm4gdGhlIHNwcml0ZSBsZW5ndGguXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGR1cmF0aW9uID0gc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdIC8gMTAwMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGR1cmF0aW9uO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm5zIHRoZSBjdXJyZW50IGxvYWRlZCBzdGF0ZSBvZiB0aGlzIEhvd2wuXG4gICAgICogQHJldHVybiB7U3RyaW5nfSAndW5sb2FkZWQnLCAnbG9hZGluZycsICdsb2FkZWQnXG4gICAgICovXG4gICAgc3RhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3N0YXRlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBVbmxvYWQgYW5kIGRlc3Ryb3kgdGhlIGN1cnJlbnQgSG93bCBvYmplY3QuXG4gICAgICogVGhpcyB3aWxsIGltbWVkaWF0ZWx5IHN0b3AgYWxsIHNvdW5kIGluc3RhbmNlcyBhdHRhY2hlZCB0byB0aGlzIGdyb3VwLlxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFN0b3AgcGxheWluZyBhbnkgYWN0aXZlIHNvdW5kcy5cbiAgICAgIHZhciBzb3VuZHMgPSBzZWxmLl9zb3VuZHM7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8c291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIFN0b3AgdGhlIHNvdW5kIGlmIGl0IGlzIGN1cnJlbnRseSBwbGF5aW5nLlxuICAgICAgICBpZiAoIXNvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgc2VsZi5zdG9wKHNvdW5kc1tpXS5faWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUmVtb3ZlIHRoZSBzb3VyY2Ugb3IgZGlzY29ubmVjdC5cbiAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIFNldCB0aGUgc291cmNlIHRvIDAtc2Vjb25kIHNpbGVuY2UgdG8gc3RvcCBhbnkgZG93bmxvYWRpbmcgKGV4Y2VwdCBpbiBJRSkuXG4gICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZHNbaV0uX25vZGUpO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIGFueSBldmVudCBsaXN0ZW5lcnMuXG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc291bmRzW2ldLl9lcnJvckZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNvdW5kc1tpXS5fbG9hZEZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc291bmRzW2ldLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gUmVsZWFzZSB0aGUgQXVkaW8gb2JqZWN0IGJhY2sgdG8gdGhlIHBvb2wuXG4gICAgICAgICAgSG93bGVyLl9yZWxlYXNlSHRtbDVBdWRpbyhzb3VuZHNbaV0uX25vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gRW1wdHkgb3V0IGFsbCBvZiB0aGUgbm9kZXMuXG4gICAgICAgIGRlbGV0ZSBzb3VuZHNbaV0uX25vZGU7XG5cbiAgICAgICAgLy8gTWFrZSBzdXJlIGFsbCB0aW1lcnMgYXJlIGNsZWFyZWQgb3V0LlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kc1tpXS5faWQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgdGhlIHJlZmVyZW5jZXMgaW4gdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAgdmFyIGluZGV4ID0gSG93bGVyLl9ob3dscy5pbmRleE9mKHNlbGYpO1xuICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgSG93bGVyLl9ob3dscy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZWxldGUgdGhpcyBzb3VuZCBmcm9tIHRoZSBjYWNoZSAoaWYgbm8gb3RoZXIgSG93bCBpcyB1c2luZyBpdCkuXG4gICAgICB2YXIgcmVtQ2FjaGUgPSB0cnVlO1xuICAgICAgZm9yIChpPTA7IGk8SG93bGVyLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoSG93bGVyLl9ob3dsc1tpXS5fc3JjID09PSBzZWxmLl9zcmMgfHwgc2VsZi5fc3JjLmluZGV4T2YoSG93bGVyLl9ob3dsc1tpXS5fc3JjKSA+PSAwKSB7XG4gICAgICAgICAgcmVtQ2FjaGUgPSBmYWxzZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY2FjaGUgJiYgcmVtQ2FjaGUpIHtcbiAgICAgICAgZGVsZXRlIGNhY2hlW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIGdsb2JhbCBlcnJvcnMuXG4gICAgICBIb3dsZXIubm9BdWRpbyA9IGZhbHNlO1xuXG4gICAgICAvLyBDbGVhciBvdXQgYHNlbGZgLlxuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmID0gbnVsbDtcblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIG9uY2UgIChJTlRFUk5BTCkgTWFya3MgZXZlbnQgdG8gZmlyZSBvbmx5IG9uY2UuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCwgb25jZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIGlmICh0eXBlb2YgZm4gPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgZXZlbnRzLnB1c2gob25jZSA/IHtpZDogaWQsIGZuOiBmbiwgb25jZTogb25jZX0gOiB7aWQ6IGlkLCBmbjogZm59KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBhIGN1c3RvbSBldmVudC4gQ2FsbCB3aXRob3V0IHBhcmFtZXRlcnMgdG8gcmVtb3ZlIGFsbCBldmVudHMuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIHJlbW92ZS4gTGVhdmUgZW1wdHkgdG8gcmVtb3ZlIGFsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IHJlbW92ZSBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvZmY6IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBBbGxvdyBwYXNzaW5nIGp1c3QgYW4gZXZlbnQgYW5kIElELlxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBmbjtcbiAgICAgICAgZm4gPSBudWxsO1xuICAgICAgfVxuXG4gICAgICBpZiAoZm4gfHwgaWQpIHtcbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGV2ZW50IHN0b3JlIGFuZCByZW1vdmUgdGhlIHBhc3NlZCBmdW5jdGlvbi5cbiAgICAgICAgZm9yIChpPTA7IGk8ZXZlbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgdmFyIGlzSWQgPSAoaWQgPT09IGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgaWYgKGZuID09PSBldmVudHNbaV0uZm4gJiYgaXNJZCB8fCAhZm4gJiYgaXNJZCkge1xuICAgICAgICAgICAgZXZlbnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldmVudCkge1xuICAgICAgICAvLyBDbGVhciBvdXQgYWxsIGV2ZW50cyBvZiB0aGlzIHR5cGUuXG4gICAgICAgIHNlbGZbJ19vbicgKyBldmVudF0gPSBbXTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIGV2ZXJ5IHR5cGUuXG4gICAgICAgIHZhciBrZXlzID0gT2JqZWN0LmtleXMoc2VsZik7XG4gICAgICAgIGZvciAoaT0wOyBpPGtleXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoKGtleXNbaV0uaW5kZXhPZignX29uJykgPT09IDApICYmIEFycmF5LmlzQXJyYXkoc2VsZltrZXlzW2ldXSkpIHtcbiAgICAgICAgICAgIHNlbGZba2V5c1tpXV0gPSBbXTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudCBhbmQgcmVtb3ZlIGl0IG9uY2UgZmlyZWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIGNhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSBsaXN0ZW4gdG8gZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb25jZTogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLm9uKGV2ZW50LCBmbiwgaWQsIDEpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRW1pdCBhbGwgZXZlbnRzIG9mIGEgc3BlY2lmaWMgdHlwZSBhbmQgcGFzcyB0aGUgc291bmQgaWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICAgU291bmQgSUQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBtc2cgICBNZXNzYWdlIHRvIGdvIHdpdGggZXZlbnQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW1pdDogZnVuY3Rpb24oZXZlbnQsIGlkLCBtc2cpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIGZpcmUgYWxsIGZ1bmN0aW9ucy5cbiAgICAgIGZvciAodmFyIGk9ZXZlbnRzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgLy8gT25seSBmaXJlIHRoZSBsaXN0ZW5lciBpZiB0aGUgY29ycmVjdCBJRCBpcyB1c2VkLlxuICAgICAgICBpZiAoIWV2ZW50c1tpXS5pZCB8fCBldmVudHNbaV0uaWQgPT09IGlkIHx8IGV2ZW50ID09PSAnbG9hZCcpIHtcbiAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKGZuKSB7XG4gICAgICAgICAgICBmbi5jYWxsKHRoaXMsIGlkLCBtc2cpO1xuICAgICAgICAgIH0uYmluZChzZWxmLCBldmVudHNbaV0uZm4pLCAwKTtcblxuICAgICAgICAgIC8vIElmIHRoaXMgZXZlbnQgd2FzIHNldHVwIHdpdGggYG9uY2VgLCByZW1vdmUgaXQuXG4gICAgICAgICAgaWYgKGV2ZW50c1tpXS5vbmNlKSB7XG4gICAgICAgICAgICBzZWxmLm9mZihldmVudCwgZXZlbnRzW2ldLmZuLCBldmVudHNbaV0uaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQYXNzIHRoZSBldmVudCB0eXBlIGludG8gbG9hZCBxdWV1ZSBzbyB0aGF0IGl0IGNhbiBjb250aW51ZSBzdGVwcGluZy5cbiAgICAgIHNlbGYuX2xvYWRRdWV1ZShldmVudCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBRdWV1ZSBvZiBhY3Rpb25zIGluaXRpYXRlZCBiZWZvcmUgdGhlIHNvdW5kIGhhcyBsb2FkZWQuXG4gICAgICogVGhlc2Ugd2lsbCBiZSBjYWxsZWQgaW4gc2VxdWVuY2UsIHdpdGggdGhlIG5leHQgb25seSBmaXJpbmdcbiAgICAgKiBhZnRlciB0aGUgcHJldmlvdXMgaGFzIGZpbmlzaGVkIGV4ZWN1dGluZyAoZXZlbiBpZiBhc3luYyBsaWtlIHBsYXkpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2xvYWRRdWV1ZTogZnVuY3Rpb24oZXZlbnQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX3F1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdmFyIHRhc2sgPSBzZWxmLl9xdWV1ZVswXTtcblxuICAgICAgICAvLyBSZW1vdmUgdGhpcyB0YXNrIGlmIGEgbWF0Y2hpbmcgZXZlbnQgd2FzIHBhc3NlZC5cbiAgICAgICAgaWYgKHRhc2suZXZlbnQgPT09IGV2ZW50KSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUuc2hpZnQoKTtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJ1biB0aGUgdGFzayBpZiBubyBldmVudCB0eXBlIGlzIHBhc3NlZC5cbiAgICAgICAgaWYgKCFldmVudCkge1xuICAgICAgICAgIHRhc2suYWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZpcmVkIHdoZW4gcGxheWJhY2sgZW5kcyBhdCB0aGUgZW5kIG9mIHRoZSBkdXJhdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW5kZWQ6IGZ1bmN0aW9uKHNvdW5kKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc3ByaXRlID0gc291bmQuX3Nwcml0ZTtcblxuICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIElFIGFuZCB0aGVyZSB3YXMgbmV0d29yayBsYXRlbmN5IHdlIG1heSBiZSBjbGlwcGluZ1xuICAgICAgLy8gYXVkaW8gYmVmb3JlIGl0IGNvbXBsZXRlcyBwbGF5aW5nLiBMZXRzIGNoZWNrIHRoZSBub2RlIHRvIG1ha2Ugc3VyZSBpdFxuICAgICAgLy8gYmVsaWV2ZXMgaXQgaGFzIGNvbXBsZXRlZCwgYmVmb3JlIGVuZGluZyB0aGUgcGxheWJhY2suXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbm9kZS5wYXVzZWQgJiYgIXNvdW5kLl9ub2RlLmVuZGVkICYmIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lIDwgc291bmQuX3N0b3ApIHtcbiAgICAgICAgc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgMTAwKTtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIFNob3VsZCB0aGlzIHNvdW5kIGxvb3A/XG4gICAgICB2YXIgbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcblxuICAgICAgLy8gRmlyZSB0aGUgZW5kZWQgZXZlbnQuXG4gICAgICBzZWxmLl9lbWl0KCdlbmQnLCBzb3VuZC5faWQpO1xuXG4gICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBmb3IgSFRNTDUgQXVkaW8gbG9vcC5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKS5wbGF5KHNvdW5kLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhpcyB0aW1lciBpZiBvbiBhIFdlYiBBdWRpbyBsb29wLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIGxvb3ApIHtcbiAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgIHZhciB0aW1lb3V0ID0gKChzb3VuZC5fc3RvcCAtIHNvdW5kLl9zdGFydCkgKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgIH1cblxuICAgICAgLy8gTWFyayB0aGUgbm9kZSBhcyBwYXVzZWQuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcblxuICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuXG4gICAgICAgIC8vIEF0dGVtcHQgdG8gYXV0by1zdXNwZW5kIEF1ZGlvQ29udGV4dCBpZiBubyBzb3VuZHMgYXJlIHN0aWxsIHBsYXlpbmcuXG4gICAgICAgIEhvd2xlci5fYXV0b1N1c3BlbmQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gV2hlbiB1c2luZyBhIHNwcml0ZSwgZW5kIHRoZSB0cmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc2VsZi5zdG9wKHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDbGVhciB0aGUgZW5kIHRpbWVyIGZvciBhIHNvdW5kIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElELlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFyVGltZXI6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmIChzZWxmLl9lbmRUaW1lcnNbaWRdKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSB0aW1lb3V0IG9yIHJlbW92ZSB0aGUgZW5kZWQgbGlzdGVuZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5fZW5kVGltZXJzW2lkXSAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9lbmRUaW1lcnNbaWRdKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbaWRdLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZGVsZXRlIHNlbGYuX2VuZFRpbWVyc1tpZF07XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gdGhlIHNvdW5kIGlkZW50aWZpZWQgYnkgdGhpcyBJRCwgb3IgcmV0dXJuIG51bGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBTb3VuZCBJRFxuICAgICAqIEByZXR1cm4ge09iamVjdH0gICAgU291bmQgb2JqZWN0IG9yIG51bGwuXG4gICAgICovXG4gICAgX3NvdW5kQnlJZDogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGZpbmQgdGhlIG9uZSB3aXRoIHRoaXMgSUQuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChpZCA9PT0gc2VsZi5fc291bmRzW2ldLl9pZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV07XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBpbmFjdGl2ZSBzb3VuZCBmcm9tIHRoZSBwb29sIG9yIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICogQHJldHVybiB7U291bmR9IFNvdW5kIHBsYXliYWNrIG9iamVjdC5cbiAgICAgKi9cbiAgICBfaW5hY3RpdmVTb3VuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIHNlbGYuX2RyYWluKCk7XG5cbiAgICAgIC8vIEZpbmQgdGhlIGZpcnN0IGluYWN0aXZlIG5vZGUgdG8gcmVjeWNsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fc291bmRzW2ldLnJlc2V0KCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaW5hY3RpdmUgbm9kZSB3YXMgZm91bmQsIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICByZXR1cm4gbmV3IFNvdW5kKHNlbGYpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBEcmFpbiBleGNlc3MgaW5hY3RpdmUgc291bmRzIGZyb20gdGhlIHBvb2wuXG4gICAgICovXG4gICAgX2RyYWluOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBsaW1pdCA9IHNlbGYuX3Bvb2w7XG4gICAgICB2YXIgY250ID0gMDtcbiAgICAgIHZhciBpID0gMDtcblxuICAgICAgLy8gSWYgdGhlcmUgYXJlIGxlc3Mgc291bmRzIHRoYW4gdGhlIG1heCBwb29sIHNpemUsIHdlIGFyZSBkb25lLlxuICAgICAgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGggPCBsaW1pdCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENvdW50IHRoZSBudW1iZXIgb2YgaW5hY3RpdmUgc291bmRzLlxuICAgICAgZm9yIChpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgY250Kys7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUmVtb3ZlIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMsIGdvaW5nIGluIHJldmVyc2Ugb3JkZXIuXG4gICAgICBmb3IgKGk9c2VsZi5fc291bmRzLmxlbmd0aCAtIDE7IGk+PTA7IGktLSkge1xuICAgICAgICBpZiAoY250IDw9IGxpbWl0KSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBhdWRpbyBzb3VyY2Ugd2hlbiB1c2luZyBXZWIgQXVkaW8uXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNlbGYuX3NvdW5kc1tpXS5fbm9kZSkge1xuICAgICAgICAgICAgc2VsZi5fc291bmRzW2ldLl9ub2RlLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gUmVtb3ZlIHNvdW5kcyB1bnRpbCB3ZSBoYXZlIHRoZSBwb29sIHNpemUuXG4gICAgICAgICAgc2VsZi5fc291bmRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjbnQtLTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgYWxsIElEJ3MgZnJvbSB0aGUgc291bmRzIHBvb2wuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBPbmx5IHJldHVybiBvbmUgSUQgaWYgb25lIGlzIHBhc3NlZC5cbiAgICAgKiBAcmV0dXJuIHtBcnJheX0gICAgQXJyYXkgb2YgSURzLlxuICAgICAqL1xuICAgIF9nZXRTb3VuZElkczogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgdmFyIGlkcyA9IFtdO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWRzLnB1c2goc2VsZi5fc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gaWRzO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIFtpZF07XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExvYWQgdGhlIHNvdW5kIGJhY2sgaW50byB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfcmVmcmVzaEJ1ZmZlcjogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdGhlIGJ1ZmZlciBzb3VyY2UgZm9yIHBsYXliYWNrLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlID0gSG93bGVyLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBjYWNoZVtzZWxmLl9zcmNdO1xuXG4gICAgICAvLyBDb25uZWN0IHRvIHRoZSBjb3JyZWN0IG5vZGUuXG4gICAgICBpZiAoc291bmQuX3Bhbm5lcikge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuY29ubmVjdChzb3VuZC5fcGFubmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9ub2RlKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgbG9vcGluZyBhbmQgcGxheWJhY2sgcmF0ZS5cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wID0gc291bmQuX2xvb3A7XG4gICAgICBpZiAoc291bmQuX2xvb3ApIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wIHx8IDA7XG4gICAgICB9XG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UucGxheWJhY2tSYXRlLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9yYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFByZXZlbnQgbWVtb3J5IGxlYWtzIGJ5IGNsZWFuaW5nIHVwIHRoZSBidWZmZXIgc291cmNlIGFmdGVyIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBTb3VuZCdzIGF1ZGlvIG5vZGUgY29udGFpbmluZyB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9jbGVhbkJ1ZmZlcjogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGlzSU9TID0gSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudmVuZG9yLmluZGV4T2YoJ0FwcGxlJykgPj0gMDtcblxuICAgICAgaWYgKCFub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgaWYgKEhvd2xlci5fc2NyYXRjaEJ1ZmZlciAmJiBub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5vbmVuZGVkID0gbnVsbDtcbiAgICAgICAgbm9kZS5idWZmZXJTb3VyY2UuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgaWYgKGlzSU9TKSB7XG4gICAgICAgICAgdHJ5IHsgbm9kZS5idWZmZXJTb3VyY2UuYnVmZmVyID0gSG93bGVyLl9zY3JhdGNoQnVmZmVyOyB9IGNhdGNoKGUpIHt9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIG5vZGUuYnVmZmVyU291cmNlID0gbnVsbDtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldCB0aGUgc291cmNlIHRvIGEgMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG5vZGUgQXVkaW8gbm9kZSB0byBjbGVhci5cbiAgICAgKi9cbiAgICBfY2xlYXJTb3VuZDogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIGNoZWNrSUUgPSAvTVNJRSB8VHJpZGVudFxcLy8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci51c2VyQWdlbnQpO1xuICAgICAgaWYgKCFjaGVja0lFKSB7XG4gICAgICAgIG5vZGUuc3JjID0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJztcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgc291bmQgb2JqZWN0LCB3aGljaCBlYWNoIG5vZGUgYXR0YWNoZWQgdG8gYSBIb3dsIGdyb3VwIGlzIGNvbnRhaW5lZCBpbi5cbiAgICogQHBhcmFtIHtPYmplY3R9IGhvd2wgVGhlIEhvd2wgcGFyZW50IGdyb3VwLlxuICAgKi9cbiAgdmFyIFNvdW5kID0gZnVuY3Rpb24oaG93bCkge1xuICAgIHRoaXMuX3BhcmVudCA9IGhvd2w7XG4gICAgdGhpcy5pbml0KCk7XG4gIH07XG4gIFNvdW5kLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IFNvdW5kIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBkZWZhdWx0IHBhcmFtZXRlcnMuXG4gICAgICBzZWxmLl9tdXRlZCA9IHBhcmVudC5fbXV0ZWQ7XG4gICAgICBzZWxmLl9sb29wID0gcGFyZW50Ll9sb29wO1xuICAgICAgc2VsZi5fdm9sdW1lID0gcGFyZW50Ll92b2x1bWU7XG4gICAgICBzZWxmLl9yYXRlID0gcGFyZW50Ll9yYXRlO1xuICAgICAgc2VsZi5fc2VlayA9IDA7XG4gICAgICBzZWxmLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fZW5kZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgIC8vIEdlbmVyYXRlIGEgdW5pcXVlIElEIGZvciB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgLy8gQWRkIGl0c2VsZiB0byB0aGUgcGFyZW50J3MgcG9vbC5cbiAgICAgIHBhcmVudC5fc291bmRzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIENyZWF0ZSB0aGUgbmV3IG5vZGUuXG4gICAgICBzZWxmLmNyZWF0ZSgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ3JlYXRlIGFuZCBzZXR1cCBhIG5ldyBzb3VuZCBvYmplY3QsIHdoZXRoZXIgSFRNTDUgQXVkaW8gb3IgV2ViIEF1ZGlvLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGNyZWF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuICAgICAgdmFyIHZvbHVtZSA9IChIb3dsZXIuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IHNlbGYuX3BhcmVudC5fbXV0ZWQpID8gMCA6IHNlbGYuX3ZvbHVtZTtcblxuICAgICAgaWYgKHBhcmVudC5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gQ3JlYXRlIHRoZSBnYWluIG5vZGUgZm9yIGNvbnRyb2xsaW5nIHZvbHVtZSAodGhlIHNvdXJjZSB3aWxsIGNvbm5lY3QgdG8gdGhpcykuXG4gICAgICAgIHNlbGYuX25vZGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNlbGYuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzZWxmLl9ub2RlLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHNlbGYuX25vZGUuY29ubmVjdChIb3dsZXIubWFzdGVyR2Fpbik7XG4gICAgICB9IGVsc2UgaWYgKCFIb3dsZXIubm9BdWRpbykge1xuICAgICAgICAvLyBHZXQgYW4gdW5sb2NrZWQgQXVkaW8gb2JqZWN0IGZyb20gdGhlIHBvb2wuXG4gICAgICAgIHNlbGYuX25vZGUgPSBIb3dsZXIuX29idGFpbkh0bWw1QXVkaW8oKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIGVycm9ycyAoaHR0cDovL2Rldi53My5vcmcvaHRtbDUvc3BlYy1hdXRob3Itdmlldy9zcGVjLmh0bWwjbWVkaWFlcnJvcikuXG4gICAgICAgIHNlbGYuX2Vycm9yRm4gPSBzZWxmLl9lcnJvckxpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzZWxmLl9lcnJvckZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciAnY2FucGxheXRocm91Z2gnIGV2ZW50IHRvIGxldCB1cyBrbm93IHRoZSBzb3VuZCBpcyByZWFkeS5cbiAgICAgICAgc2VsZi5fbG9hZEZuID0gc2VsZi5fbG9hZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc2VsZi5fbG9hZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciB0aGUgJ2VuZGVkJyBldmVudCBvbiB0aGUgc291bmQgdG8gYWNjb3VudCBmb3IgZWRnZS1jYXNlIHdoZXJlXG4gICAgICAgIC8vIGEgZmluaXRlIHNvdW5kIGhhcyBhIGR1cmF0aW9uIG9mIEluZmluaXR5LlxuICAgICAgICBzZWxmLl9lbmRGbiA9IHNlbGYuX2VuZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIFNldHVwIHRoZSBuZXcgYXVkaW8gbm9kZS5cbiAgICAgICAgc2VsZi5fbm9kZS5zcmMgPSBwYXJlbnQuX3NyYztcbiAgICAgICAgc2VsZi5fbm9kZS5wcmVsb2FkID0gcGFyZW50Ll9wcmVsb2FkID09PSB0cnVlID8gJ2F1dG8nIDogcGFyZW50Ll9wcmVsb2FkO1xuICAgICAgICBzZWxmLl9ub2RlLnZvbHVtZSA9IHZvbHVtZSAqIEhvd2xlci52b2x1bWUoKTtcblxuICAgICAgICAvLyBCZWdpbiBsb2FkaW5nIHRoZSBzb3VyY2UuXG4gICAgICAgIHNlbGYuX25vZGUubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVzZXQgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZCB0byB0aGUgb3JpZ2luYWwgc3RhdGUgKGZvciByZWN5Y2xlKS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICByZXNldDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgb2YgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3JhdGVTZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSBuZXcgSUQgc28gdGhhdCBpdCBpc24ndCBjb25mdXNlZCB3aXRoIHRoZSBwcmV2aW91cyBzb3VuZC5cbiAgICAgIHNlbGYuX2lkID0gKytIb3dsZXIuX2NvdW50ZXI7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlcnJvciBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZXJyb3JMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIEZpcmUgYW4gZXJyb3IgZXZlbnQgYW5kIHBhc3MgYmFjayB0aGUgY29kZS5cbiAgICAgIHNlbGYuX3BhcmVudC5fZW1pdCgnbG9hZGVycm9yJywgc2VsZi5faWQsIHNlbGYuX25vZGUuZXJyb3IgPyBzZWxmLl9ub2RlLmVycm9yLmNvZGUgOiAwKTtcblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gY2FucGxheXRocm91Z2ggbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2xvYWRMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSb3VuZCB1cCB0aGUgZHVyYXRpb24gdG8gYWNjb3VudCBmb3IgdGhlIGxvd2VyIHByZWNpc2lvbiBpbiBIVE1MNSBBdWRpby5cbiAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAvLyBTZXR1cCBhIHNwcml0ZSBpZiBub25lIGlzIGRlZmluZWQuXG4gICAgICBpZiAoT2JqZWN0LmtleXMocGFyZW50Ll9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICBwYXJlbnQuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBwYXJlbnQuX2R1cmF0aW9uICogMTAwMF19O1xuICAgICAgfVxuXG4gICAgICBpZiAocGFyZW50Ll9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgcGFyZW50Ll9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICBwYXJlbnQuX2VtaXQoJ2xvYWQnKTtcbiAgICAgICAgcGFyZW50Ll9sb2FkUXVldWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gZW5kZWQgbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2VuZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIE9ubHkgaGFuZGxlIHRoZSBgZW5kZWRgYCBldmVudCBpZiB0aGUgZHVyYXRpb24gaXMgSW5maW5pdHkuXG4gICAgICBpZiAocGFyZW50Ll9kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSBwYXJlbnQgZHVyYXRpb24gdG8gbWF0Y2ggdGhlIHJlYWwgYXVkaW8gZHVyYXRpb24uXG4gICAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgICBwYXJlbnQuX2R1cmF0aW9uID0gTWF0aC5jZWlsKHNlbGYuX25vZGUuZHVyYXRpb24gKiAxMCkgLyAxMDtcblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHNwcml0ZSB0aGF0IGNvcnJlc3BvbmRzIHRvIHRoZSByZWFsIGR1cmF0aW9uLlxuICAgICAgICBpZiAocGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID09PSBJbmZpbml0eSkge1xuICAgICAgICAgIHBhcmVudC5fc3ByaXRlLl9fZGVmYXVsdFsxXSA9IHBhcmVudC5fZHVyYXRpb24gKiAxMDAwO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSByZWd1bGFyIGVuZGVkIG1ldGhvZC5cbiAgICAgICAgcGFyZW50Ll9lbmRlZChzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyIHNpbmNlIHRoZSBkdXJhdGlvbiBpcyBub3cgY29ycmVjdC5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuICAgIH1cbiAgfTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgdmFyIGNhY2hlID0ge307XG5cbiAgLyoqXG4gICAqIEJ1ZmZlciBhIHNvdW5kIGZyb20gVVJMLCBEYXRhIFVSSSBvciBjYWNoZSBhbmQgZGVjb2RlIHRvIGF1ZGlvIHNvdXJjZSAoV2ViIEF1ZGlvIEFQSSkuXG4gICAqIEBwYXJhbSAge0hvd2x9IHNlbGZcbiAgICovXG4gIHZhciBsb2FkQnVmZmVyID0gZnVuY3Rpb24oc2VsZikge1xuICAgIHZhciB1cmwgPSBzZWxmLl9zcmM7XG5cbiAgICAvLyBDaGVjayBpZiB0aGUgYnVmZmVyIGhhcyBhbHJlYWR5IGJlZW4gY2FjaGVkIGFuZCB1c2UgaXQgaW5zdGVhZC5cbiAgICBpZiAoY2FjaGVbdXJsXSkge1xuICAgICAgLy8gU2V0IHRoZSBkdXJhdGlvbiBmcm9tIHRoZSBjYWNoZS5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gY2FjaGVbdXJsXS5kdXJhdGlvbjtcblxuICAgICAgLy8gTG9hZCB0aGUgc291bmQgaW50byB0aGlzIEhvd2wuXG4gICAgICBsb2FkU291bmQoc2VsZik7XG5cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoL15kYXRhOlteO10rO2Jhc2U2NCwvLnRlc3QodXJsKSkge1xuICAgICAgLy8gRGVjb2RlIHRoZSBiYXNlNjQgZGF0YSBVUkkgd2l0aG91dCBYSFIsIHNpbmNlIHNvbWUgYnJvd3NlcnMgZG9uJ3Qgc3VwcG9ydCBpdC5cbiAgICAgIHZhciBkYXRhID0gYXRvYih1cmwuc3BsaXQoJywnKVsxXSk7XG4gICAgICB2YXIgZGF0YVZpZXcgPSBuZXcgVWludDhBcnJheShkYXRhLmxlbmd0aCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8ZGF0YS5sZW5ndGg7ICsraSkge1xuICAgICAgICBkYXRhVmlld1tpXSA9IGRhdGEuY2hhckNvZGVBdChpKTtcbiAgICAgIH1cblxuICAgICAgZGVjb2RlQXVkaW9EYXRhKGRhdGFWaWV3LmJ1ZmZlciwgc2VsZik7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExvYWQgdGhlIGJ1ZmZlciBmcm9tIHRoZSBVUkwuXG4gICAgICB2YXIgeGhyID0gbmV3IFhNTEh0dHBSZXF1ZXN0KCk7XG4gICAgICB4aHIub3BlbihzZWxmLl94aHIubWV0aG9kLCB1cmwsIHRydWUpO1xuICAgICAgeGhyLndpdGhDcmVkZW50aWFscyA9IHNlbGYuX3hoci53aXRoQ3JlZGVudGlhbHM7XG4gICAgICB4aHIucmVzcG9uc2VUeXBlID0gJ2FycmF5YnVmZmVyJztcblxuICAgICAgLy8gQXBwbHkgYW55IGN1c3RvbSBoZWFkZXJzIHRvIHRoZSByZXF1ZXN0LlxuICAgICAgaWYgKHNlbGYuX3hoci5oZWFkZXJzKSB7XG4gICAgICAgIE9iamVjdC5rZXlzKHNlbGYuX3hoci5oZWFkZXJzKS5mb3JFYWNoKGZ1bmN0aW9uKGtleSkge1xuICAgICAgICAgIHhoci5zZXRSZXF1ZXN0SGVhZGVyKGtleSwgc2VsZi5feGhyLmhlYWRlcnNba2V5XSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB4aHIub25sb2FkID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBnZXQgYSBzdWNjZXNzZnVsIHJlc3BvbnNlIGJhY2suXG4gICAgICAgIHZhciBjb2RlID0gKHhoci5zdGF0dXMgKyAnJylbMF07XG4gICAgICAgIGlmIChjb2RlICE9PSAnMCcgJiYgY29kZSAhPT0gJzInICYmIGNvZGUgIT09ICczJykge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdGYWlsZWQgbG9hZGluZyBhdWRpbyBmaWxlIHdpdGggc3RhdHVzOiAnICsgeGhyLnN0YXR1cyArICcuJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZGVjb2RlQXVkaW9EYXRhKHhoci5yZXNwb25zZSwgc2VsZik7XG4gICAgICB9O1xuICAgICAgeGhyLm9uZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gSWYgdGhlcmUgaXMgYW4gZXJyb3IsIHN3aXRjaCB0byBIVE1MNSBBdWRpby5cbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5faHRtbDUgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICAgICAgZGVsZXRlIGNhY2hlW3VybF07XG4gICAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzYWZlWGhyU2VuZCh4aHIpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2VuZCB0aGUgWEhSIHJlcXVlc3Qgd3JhcHBlZCBpbiBhIHRyeS9jYXRjaC5cbiAgICogQHBhcmFtICB7T2JqZWN0fSB4aHIgWEhSIHRvIHNlbmQuXG4gICAqL1xuICB2YXIgc2FmZVhoclNlbmQgPSBmdW5jdGlvbih4aHIpIHtcbiAgICB0cnkge1xuICAgICAgeGhyLnNlbmQoKTtcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB4aHIub25lcnJvcigpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogRGVjb2RlIGF1ZGlvIGRhdGEgZnJvbSBhbiBhcnJheSBidWZmZXIuXG4gICAqIEBwYXJhbSAge0FycmF5QnVmZmVyfSBhcnJheWJ1ZmZlciBUaGUgYXVkaW8gZGF0YS5cbiAgICogQHBhcmFtICB7SG93bH0gICAgICAgIHNlbGZcbiAgICovXG4gIHZhciBkZWNvZGVBdWRpb0RhdGEgPSBmdW5jdGlvbihhcnJheWJ1ZmZlciwgc2VsZikge1xuICAgIC8vIEZpcmUgYSBsb2FkIGVycm9yIGlmIHNvbWV0aGluZyBicm9rZS5cbiAgICB2YXIgZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdEZWNvZGluZyBhdWRpbyBkYXRhIGZhaWxlZC4nKTtcbiAgICB9O1xuXG4gICAgLy8gTG9hZCB0aGUgc291bmQgb24gc3VjY2Vzcy5cbiAgICB2YXIgc3VjY2VzcyA9IGZ1bmN0aW9uKGJ1ZmZlcikge1xuICAgICAgaWYgKGJ1ZmZlciAmJiBzZWxmLl9zb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjYWNoZVtzZWxmLl9zcmNdID0gYnVmZmVyO1xuICAgICAgICBsb2FkU291bmQoc2VsZiwgYnVmZmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVycm9yKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIC8vIERlY29kZSB0aGUgYnVmZmVyIGludG8gYW4gYXVkaW8gc291cmNlLlxuICAgIGlmICh0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEubGVuZ3RoID09PSAxKSB7XG4gICAgICBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YShhcnJheWJ1ZmZlcikudGhlbihzdWNjZXNzKS5jYXRjaChlcnJvcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyLCBzdWNjZXNzLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIFNvdW5kIGlzIG5vdyBsb2FkZWQsIHNvIGZpbmlzaCBzZXR0aW5nIGV2ZXJ5dGhpbmcgdXAgYW5kIGZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IGJ1ZmZlciBUaGUgZGVjb2RlZCBidWZmZXIgc291bmQgc291cmNlLlxuICAgKi9cbiAgdmFyIGxvYWRTb3VuZCA9IGZ1bmN0aW9uKHNlbGYsIGJ1ZmZlcikge1xuICAgIC8vIFNldCB0aGUgZHVyYXRpb24uXG4gICAgaWYgKGJ1ZmZlciAmJiAhc2VsZi5fZHVyYXRpb24pIHtcbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gYnVmZmVyLmR1cmF0aW9uO1xuICAgIH1cblxuICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICBpZiAoT2JqZWN0LmtleXMoc2VsZi5fc3ByaXRlKS5sZW5ndGggPT09IDApIHtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBzZWxmLl9kdXJhdGlvbiAqIDEwMDBdfTtcbiAgICB9XG5cbiAgICAvLyBGaXJlIHRoZSBsb2FkZWQgZXZlbnQuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWQnKTtcbiAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2V0dXAgdGhlIGF1ZGlvIGNvbnRleHQgd2hlbiBhdmFpbGFibGUsIG9yIHN3aXRjaCB0byBIVE1MNSBBdWRpbyBtb2RlLlxuICAgKi9cbiAgdmFyIHNldHVwQXVkaW9Db250ZXh0ID0gZnVuY3Rpb24oKSB7XG4gICAgLy8gSWYgd2UgaGF2ZSBhbHJlYWR5IGRldGVjdGVkIHRoYXQgV2ViIEF1ZGlvIGlzbid0IHN1cHBvcnRlZCwgZG9uJ3QgcnVuIHRoaXMgc3RlcCBhZ2Fpbi5cbiAgICBpZiAoIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbyBhbmQgc2V0dXAgdGhlIEF1ZGlvQ29udGV4dCBpZiB3ZSBhcmUuXG4gICAgdHJ5IHtcbiAgICAgIGlmICh0eXBlb2YgQXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygd2Via2l0QXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IHdlYmtpdEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9IGNhdGNoKGUpIHtcbiAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIGF1ZGlvIGNvbnRleHQgY3JlYXRpb24gc3RpbGwgZmFpbGVkLCBzZXQgdXNpbmcgd2ViIGF1ZGlvIHRvIGZhbHNlLlxuICAgIGlmICghSG93bGVyLmN0eCkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBhIHdlYnZpZXcgaXMgYmVpbmcgdXNlZCBvbiBpT1M4IG9yIGVhcmxpZXIgKHJhdGhlciB0aGFuIHRoZSBicm93c2VyKS5cbiAgICAvLyBJZiBpdCBpcywgZGlzYWJsZSBXZWIgQXVkaW8gYXMgaXQgY2F1c2VzIGNyYXNoaW5nLlxuICAgIHZhciBpT1MgPSAoL2lQKGhvbmV8b2R8YWQpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnBsYXRmb3JtKSk7XG4gICAgdmFyIGFwcFZlcnNpb24gPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci5hcHBWZXJzaW9uLm1hdGNoKC9PUyAoXFxkKylfKFxcZCspXz8oXFxkKyk/Lyk7XG4gICAgdmFyIHZlcnNpb24gPSBhcHBWZXJzaW9uID8gcGFyc2VJbnQoYXBwVmVyc2lvblsxXSwgMTApIDogbnVsbDtcbiAgICBpZiAoaU9TICYmIHZlcnNpb24gJiYgdmVyc2lvbiA8IDkpIHtcbiAgICAgIHZhciBzYWZhcmkgPSAvc2FmYXJpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudC50b0xvd2VyQ2FzZSgpKTtcbiAgICAgIGlmIChIb3dsZXIuX25hdmlnYXRvciAmJiAhc2FmYXJpKSB7XG4gICAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ3JlYXRlIGFuZCBleHBvc2UgdGhlIG1hc3RlciBHYWluTm9kZSB3aGVuIHVzaW5nIFdlYiBBdWRpbyAodXNlZnVsIGZvciBwbHVnaW5zIG9yIGFkdmFuY2VkIHVzYWdlKS5cbiAgICBpZiAoSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4gPT09ICd1bmRlZmluZWQnKSA/IEhvd2xlci5jdHguY3JlYXRlR2Fpbk5vZGUoKSA6IEhvd2xlci5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShIb3dsZXIuX211dGVkID8gMCA6IEhvd2xlci5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluLmNvbm5lY3QoSG93bGVyLmN0eC5kZXN0aW5hdGlvbik7XG4gICAgfVxuXG4gICAgLy8gUmUtcnVuIHRoZSBzZXR1cCBvbiBIb3dsZXIuXG4gICAgSG93bGVyLl9zZXR1cCgpO1xuICB9O1xuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBBTUQgKEFzeW5jaHJvbm91cyBNb2R1bGUgRGVmaW5pdGlvbikgbGlicmFyaWVzIHN1Y2ggYXMgcmVxdWlyZS5qcy5cbiAgaWYgKHR5cGVvZiBkZWZpbmUgPT09ICdmdW5jdGlvbicgJiYgZGVmaW5lLmFtZCkge1xuICAgIGRlZmluZShbXSwgZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBIb3dsZXI6IEhvd2xlcixcbiAgICAgICAgSG93bDogSG93bFxuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBDb21tb25KUyBsaWJyYXJpZXMgc3VjaCBhcyBicm93c2VyaWZ5LlxuICBpZiAodHlwZW9mIGV4cG9ydHMgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZXhwb3J0cy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgZXhwb3J0cy5Ib3dsID0gSG93bDtcbiAgfVxuXG4gIC8vIEFkZCB0byBnbG9iYWwgaW4gTm9kZS5qcyAoZm9yIHRlc3RpbmcsIGV0YykuXG4gIGlmICh0eXBlb2YgZ2xvYmFsICE9PSAndW5kZWZpbmVkJykge1xuICAgIGdsb2JhbC5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgZ2xvYmFsLkhvd2xlciA9IEhvd2xlcjtcbiAgICBnbG9iYWwuSG93bCA9IEhvd2w7XG4gICAgZ2xvYmFsLlNvdW5kID0gU291bmQ7XG4gIH0gZWxzZSBpZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpIHsgIC8vIERlZmluZSBnbG9iYWxseSBpbiBjYXNlIEFNRCBpcyBub3QgYXZhaWxhYmxlIG9yIHVudXNlZC5cbiAgICB3aW5kb3cuSG93bGVyR2xvYmFsID0gSG93bGVyR2xvYmFsO1xuICAgIHdpbmRvdy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgd2luZG93Lkhvd2wgPSBIb3dsO1xuICAgIHdpbmRvdy5Tb3VuZCA9IFNvdW5kO1xuICB9XG59KSgpO1xuXG5cbi8qIVxuICogIFNwYXRpYWwgUGx1Z2luIC0gQWRkcyBzdXBwb3J0IGZvciBzdGVyZW8gYW5kIDNEIGF1ZGlvIHdoZXJlIFdlYiBBdWRpbyBpcyBzdXBwb3J0ZWQuXG4gKiAgXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvLyBTZXR1cCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuX3BvcyA9IFswLCAwLCAwXTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fb3JpZW50YXRpb24gPSBbMCwgMCwgLTEsIDAsIDEsIDBdO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogSGVscGVyIG1ldGhvZCB0byB1cGRhdGUgdGhlIHN0ZXJlbyBwYW5uaW5nIHBvc2l0aW9uIG9mIGFsbCBjdXJyZW50IEhvd2xzLlxuICAgKiBGdXR1cmUgSG93bHMgd2lsbCBub3QgdXNlIHRoaXMgdmFsdWUgdW5sZXNzIGV4cGxpY2l0bHkgc2V0LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiBBIHZhbHVlIG9mIC0xLjAgaXMgYWxsIHRoZSB3YXkgbGVmdCBhbmQgMS4wIGlzIGFsbCB0aGUgd2F5IHJpZ2h0LlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvTnVtYmVyfSAgICAgU2VsZiBvciBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4pIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgdXBkYXRlIHRoZWlyIHN0ZXJlbyBwYW5uaW5nLlxuICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgc2VsZi5faG93bHNbaV0uc3RlcmVvKHBhbik7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lciBpbiAzRCBjYXJ0ZXNpYW4gc3BhY2UuIFNvdW5kcyB1c2luZ1xuICAgKiAzRCBwb3NpdGlvbiB3aWxsIGJlIHJlbGF0aXZlIHRvIHRoZSBsaXN0ZW5lcidzIHBvc2l0aW9uLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggVGhlIHgtcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgVGhlIHktcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogVGhlIHotcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgU2VsZiBvciBjdXJyZW50IGxpc3RlbmVyIHBvc2l0aW9uLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5wb3MgPSBmdW5jdGlvbih4LCB5LCB6KSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9wb3NbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1syXSA6IHo7XG5cbiAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblguc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25ZLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWi5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0UG9zaXRpb24oc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBzZWxmLl9wb3M7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgbGlzdGVuZXIgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBzcGFjZS5cbiAgICogQSBmcm9udCBhbmQgdXAgdmVjdG9yIG11c3QgYmUgcHJvdmlkZWQuIFRoZSBmcm9udCBpcyB0aGUgZGlyZWN0aW9uIHRoZVxuICAgKiBmYWNlIG9mIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZywgYW5kIHVwIGlzIHRoZSBkaXJlY3Rpb24gdGhlIHRvcCBvZiB0aGVcbiAgICogbGlzdGVuZXIgaXMgcG9pbnRpbmcuIFRodXMsIHRoZXNlIHZhbHVlcyBhcmUgZXhwZWN0ZWQgdG8gYmUgYXQgcmlnaHQgYW5nbGVzXG4gICAqIGZyb20gZWFjaCBvdGhlci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4VXAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geVVwIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHpVcCBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHJldHVybiB7SG93bGVyL0FycmF5fSAgICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IG9yaWVudGF0aW9uIHZlY3RvcnMuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgdmFyIG9yID0gc2VsZi5fb3JpZW50YXRpb247XG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gb3JbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IG9yWzJdIDogejtcbiAgICB4VXAgPSAodHlwZW9mIHhVcCAhPT0gJ251bWJlcicpID8gb3JbM10gOiB4VXA7XG4gICAgeVVwID0gKHR5cGVvZiB5VXAgIT09ICdudW1iZXInKSA/IG9yWzRdIDogeVVwO1xuICAgIHpVcCA9ICh0eXBlb2YgelVwICE9PSAnbnVtYmVyJykgPyBvcls1XSA6IHpVcDtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHosIHhVcCwgeVVwLCB6VXBdO1xuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWC5zZXRUYXJnZXRBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFkuc2V0VGFyZ2V0QXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRaLnNldFRhcmdldEF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFguc2V0VGFyZ2V0QXRUaW1lKHhVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBZLnNldFRhcmdldEF0VGltZSh5VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWi5zZXRUYXJnZXRBdFRpbWUoelVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0T3JpZW50YXRpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBvcjtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQWRkIG5ldyBwcm9wZXJ0aWVzIHRvIHRoZSBjb3JlIGluaXQuXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgQ29yZSBpbml0IG1ldGhvZC5cbiAgICogQHJldHVybiB7SG93bH1cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gby5vcmllbnRhdGlvbiB8fCBbMSwgMCwgMF07XG4gICAgICBzZWxmLl9zdGVyZW8gPSBvLnN0ZXJlbyB8fCBudWxsO1xuICAgICAgc2VsZi5fcG9zID0gby5wb3MgfHwgbnVsbDtcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSB7XG4gICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8uY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJBbmdsZSA6IDM2MCxcbiAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiAwLFxuICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8uZGlzdGFuY2VNb2RlbCA6ICdpbnZlcnNlJyxcbiAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ubWF4RGlzdGFuY2UgOiAxMDAwMCxcbiAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiAnSFJURicsXG4gICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogMSxcbiAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiAxXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbnN0ZXJlbyA9IG8ub25zdGVyZW8gPyBbe2ZuOiBvLm9uc3RlcmVvfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucG9zID0gby5vbnBvcyA/IFt7Zm46IG8ub25wb3N9XSA6IFtdO1xuICAgICAgc2VsZi5fb25vcmllbnRhdGlvbiA9IG8ub25vcmllbnRhdGlvbiA/IFt7Zm46IG8ub25vcmllbnRhdGlvbn1dIDogW107XG5cbiAgICAgIC8vIENvbXBsZXRlIGluaXRpbGl6YXRpb24gd2l0aCBob3dsZXIuanMgY29yZSdzIGluaXQgZnVuY3Rpb24uXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcywgbyk7XG4gICAgfTtcbiAgfSkoSG93bC5wcm90b3R5cGUuaW5pdCk7XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHN0ZXJlbyBwYW5uaW5nIG9mIHRoZSBhdWRpbyBzb3VyY2UgZm9yIHRoaXMgc291bmQgb3IgYWxsIGluIHRoZSBncm91cC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBwYW4gIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuc3RlcmVvID0gZnVuY3Rpb24ocGFuLCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHN0ZXJlbyBwYW4gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3N0ZXJlbycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGVyZW8ocGFuLCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmb3IgUGFubmVyU3RlcmVvTm9kZSBzdXBwb3J0IGFuZCBmYWxsYmFjayB0byBQYW5uZXJOb2RlIGlmIGl0IGRvZXNuJ3QgZXhpc3QuXG4gICAgdmFyIHBhbm5lclR5cGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlU3RlcmVvUGFubmVyID09PSAndW5kZWZpbmVkJykgPyAnc3BhdGlhbCcgOiAnc3RlcmVvJztcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9zdGVyZW8gPSBwYW47XG4gICAgICAgIHNlbGYuX3BvcyA9IFtwYW4sIDAsIDBdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3N0ZXJlbztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHN0cmVvIHBhbm5pbmcgb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHBhbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fc3RlcmVvID0gcGFuO1xuICAgICAgICAgIHNvdW5kLl9wb3MgPSBbcGFuLCAwLCAwXTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gSWYgd2UgYXJlIGZhbGxpbmcgYmFjaywgbWFrZSBzdXJlIHRoZSBwYW5uaW5nTW9kZWwgaXMgZXF1YWxwb3dlci5cbiAgICAgICAgICAgIHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCA9ICdlcXVhbHBvd2VyJztcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8ICFzb3VuZC5fcGFubmVyLnBhbikge1xuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgcGFubmVyVHlwZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwYW5uZXJUeXBlID09PSAnc3BhdGlhbCcpIHtcbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24ocGFuLCAwLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUocGFuLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdzdGVyZW8nLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fc3RlcmVvO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIDNEIHNwYXRpYWwgcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBncm91cCByZWxhdGl2ZSB0byB0aGUgZ2xvYmFsIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgcG9zaXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHosIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2UgcG9zaXRpb24gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3BvcycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5wb3MoeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IDAgOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IC0wLjUgOiB6O1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3BhdGlhbCBwb3NpdGlvbiBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fcG9zID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgcG9zaXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8IHNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdwb3MnLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fcG9zO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgYXVkaW8gc291cmNlIGlzIHBvaW50aW5nIGluIHRoZSAzRCBjYXJ0ZXNpYW4gY29vcmRpbmF0ZVxuICAgKiBzcGFjZS4gRGVwZW5kaW5nIG9uIGhvdyBkaXJlY3Rpb24gdGhlIHNvdW5kIGlzLCBiYXNlZCBvbiB0aGUgYGNvbmVgIGF0dHJpYnV0ZXMsXG4gICAqIGEgc291bmQgcG9pbnRpbmcgYXdheSBmcm9tIHRoZSBsaXN0ZW5lciBjYW4gYmUgcXVpZXQgb3Igc2lsZW50LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgb3JpZW50YXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBvcmllbnRhdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnb3JpZW50YXRpb24nLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYub3JpZW50YXRpb24oeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9vcmllbnRhdGlvblsyXSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIG9yaWVudGF0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6XTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgb3JpZW50YXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIpIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcG9zID0gc2VsZi5fcG9zIHx8IFswLCAwLCAtMC41XTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdvcmllbnRhdGlvbicsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9vcmllbnRhdGlvbjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBwYW5uZXIgbm9kZSdzIGF0dHJpYnV0ZXMgZm9yIGEgc291bmQgb3IgZ3JvdXAgb2Ygc291bmRzLlxuICAgKiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxsIHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICogICBwYW5uZXJBdHRyKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihvKSAtPiBTZXQncyB0aGUgdmFsdWVzIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgKiAgIHBhbm5lckF0dHIobywgaWQpIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgKlxuICAgKiAgIEF0dHJpYnV0ZXM6XG4gICAqICAgICBjb25lSW5uZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIGluc2lkZSBvZiB3aGljaCB0aGVyZSB3aWxsIGJlIG5vIHZvbHVtZSByZWR1Y3Rpb24uXG4gICAqICAgICBjb25lT3V0ZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIG91dHNpZGUgb2Ygd2hpY2ggdGhlIHZvbHVtZSB3aWxsIGJlIHJlZHVjZWQgdG8gYSBjb25zdGFudCB2YWx1ZSBvZiBgY29uZU91dGVyR2FpbmAuXG4gICAqICAgICBjb25lT3V0ZXJHYWluIC0gKDAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgdGhlIGdhaW4gb3V0c2lkZSBvZiB0aGVcbiAgICogICAgICAgICAgICAgICAgICAgICBgY29uZU91dGVyQW5nbGVgLiBJdCBpcyBhIGxpbmVhciB2YWx1ZSBpbiB0aGUgcmFuZ2UgYFswLCAxXWAuXG4gICAqICAgICBkaXN0YW5jZU1vZGVsIC0gKCdpbnZlcnNlJyBieSBkZWZhdWx0KSBEZXRlcm1pbmVzIGFsZ29yaXRobSB1c2VkIHRvIHJlZHVjZSB2b2x1bWUgYXMgYXVkaW8gbW92ZXMgYXdheSBmcm9tXG4gICAqICAgICAgICAgICAgICAgICAgICAgbGlzdGVuZXIuIENhbiBiZSBgbGluZWFyYCwgYGludmVyc2VgIG9yIGBleHBvbmVudGlhbC5cbiAgICogICAgIG1heERpc3RhbmNlIC0gKDEwMDAwIGJ5IGRlZmF1bHQpIFRoZSBtYXhpbXVtIGRpc3RhbmNlIGJldHdlZW4gc291cmNlIGFuZCBsaXN0ZW5lciwgYWZ0ZXIgd2hpY2ggdGhlIHZvbHVtZVxuICAgKiAgICAgICAgICAgICAgICAgICB3aWxsIG5vdCBiZSByZWR1Y2VkIGFueSBmdXJ0aGVyLlxuICAgKiAgICAgcmVmRGlzdGFuY2UgLSAoMSBieSBkZWZhdWx0KSBBIHJlZmVyZW5jZSBkaXN0YW5jZSBmb3IgcmVkdWNpbmcgdm9sdW1lIGFzIHNvdXJjZSBtb3ZlcyBmdXJ0aGVyIGZyb20gdGhlIGxpc3RlbmVyLlxuICAgKiAgICAgICAgICAgICAgICAgICBUaGlzIGlzIHNpbXBseSBhIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgaGFzIGEgZGlmZmVyZW50IGVmZmVjdCBkZXBlbmRpbmcgb24gd2hpY2ggbW9kZWxcbiAgICogICAgICAgICAgICAgICAgICAgaXMgdXNlZCBhbmQgdGhlIHNjYWxlIG9mIHlvdXIgY29vcmRpbmF0ZXMuIEdlbmVyYWxseSwgdm9sdW1lIHdpbGwgYmUgZXF1YWwgdG8gMSBhdCB0aGlzIGRpc3RhbmNlLlxuICAgKiAgICAgcm9sbG9mZkZhY3RvciAtICgxIGJ5IGRlZmF1bHQpIEhvdyBxdWlja2x5IHRoZSB2b2x1bWUgcmVkdWNlcyBhcyBzb3VyY2UgbW92ZXMgZnJvbSBsaXN0ZW5lci4gVGhpcyBpcyBzaW1wbHkgYVxuICAgKiAgICAgICAgICAgICAgICAgICAgIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgY2FuIGJlIGluIHRoZSByYW5nZSBvZiBgWzAsIDFdYCB3aXRoIGBsaW5lYXJgIGFuZCBgWzAsIFx1MjIxRV1gXG4gICAqICAgICAgICAgICAgICAgICAgICAgd2l0aCBgaW52ZXJzZWAgYW5kIGBleHBvbmVudGlhbGAuXG4gICAqICAgICBwYW5uaW5nTW9kZWwgLSAoJ0hSVEYnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgd2hpY2ggc3BhdGlhbGl6YXRpb24gYWxnb3JpdGhtIGlzIHVzZWQgdG8gcG9zaXRpb24gYXVkaW8uXG4gICAqICAgICAgICAgICAgICAgICAgICAgQ2FuIGJlIGBIUlRGYCBvciBgZXF1YWxwb3dlcmAuXG4gICAqXG4gICAqIEByZXR1cm4ge0hvd2wvT2JqZWN0fSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCBwYW5uZXIgYXR0cmlidXRlcy5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBhbm5lckF0dHIgPSBmdW5jdGlvbigpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgdmFyIG8sIGlkLCBzb3VuZDtcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgIHJldHVybiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgIGlmICh0eXBlb2YgYXJnc1swXSA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgbyA9IGFyZ3NbMF07XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91J3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgaWYgKCFvLnBhbm5lckF0dHIpIHtcbiAgICAgICAgICAgIG8ucGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IG8uY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiBvLmNvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgICAgICBjb25lT3V0ZXJHYWluOiBvLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IG8uZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgICAgbWF4RGlzdGFuY2U6IG8ubWF4RGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJlZkRpc3RhbmNlOiBvLnJlZkRpc3RhbmNlLFxuICAgICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiBvLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICAgIHBhbm5pbmdNb2RlbDogby5wYW5uaW5nTW9kZWxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZSA6IHNlbGYuX2NvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlIDogc2VsZi5fY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gOiBzZWxmLl9jb25lT3V0ZXJHYWluLFxuICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsIDogc2VsZi5fZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5tYXhEaXN0YW5jZSA6IHNlbGYuX21heERpc3RhbmNlLFxuICAgICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJlZkRpc3RhbmNlIDogc2VsZi5fcmVmRGlzdGFuY2UsXG4gICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgOiBzZWxmLl9yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsIDogc2VsZi5fcGFubmluZ01vZGVsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoaXMgc291bmQncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3Bhbm5lckF0dHIgOiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgIG8gPSBhcmdzWzBdO1xuICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHRoZSB2YWx1ZXMgb2YgdGhlIHNwZWNpZmllZCBzb3VuZHMuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgLy8gTWVyZ2UgdGhlIG5ldyB2YWx1ZXMgaW50byB0aGUgc291bmQuXG4gICAgICAgIHZhciBwYSA9IHNvdW5kLl9wYW5uZXJBdHRyO1xuICAgICAgICBwYSA9IHtcbiAgICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8uY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lSW5uZXJBbmdsZSA6IHBhLmNvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogcGEuY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiBwYS5jb25lT3V0ZXJHYWluLFxuICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogcGEuZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IHBhLm1heERpc3RhbmNlLFxuICAgICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogcGEucmVmRGlzdGFuY2UsXG4gICAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiBwYS5yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmluZ01vZGVsIDogcGEucGFubmluZ01vZGVsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGlmIG9uZSBkb2Vzbid0IGFscmVhZHkgZXhpc3QuXG4gICAgICAgIHZhciBwYW5uZXIgPSBzb3VuZC5fcGFubmVyO1xuICAgICAgICBpZiAoIXBhbm5lcikge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBoYXZlIGEgcG9zaXRpb24gdG8gc2V0dXAgdGhlIG5vZGUgd2l0aC5cbiAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZS5cbiAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICBwYW5uZXIgPSBzb3VuZC5fcGFubmVyXG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhbm5lciB2YWx1ZXMgb3IgY3JlYXRlIGEgbmV3IHBhbm5lciBpZiBub25lIGV4aXN0cy5cbiAgICAgICAgcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gcGEuY29uZUlubmVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJBbmdsZSA9IHBhLmNvbmVPdXRlckFuZ2xlO1xuICAgICAgICBwYW5uZXIuY29uZU91dGVyR2FpbiA9IHBhLmNvbmVPdXRlckdhaW47XG4gICAgICAgIHBhbm5lci5kaXN0YW5jZU1vZGVsID0gcGEuZGlzdGFuY2VNb2RlbDtcbiAgICAgICAgcGFubmVyLm1heERpc3RhbmNlID0gcGEubWF4RGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yZWZEaXN0YW5jZSA9IHBhLnJlZkRpc3RhbmNlO1xuICAgICAgICBwYW5uZXIucm9sbG9mZkZhY3RvciA9IHBhLnJvbGxvZmZGYWN0b3I7XG4gICAgICAgIHBhbm5lci5wYW5uaW5nTW9kZWwgPSBwYS5wYW5uaW5nTW9kZWw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgU291bmQgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIFNvdW5kIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5pbml0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IHBhcmVudC5fb3JpZW50YXRpb247XG4gICAgICBzZWxmLl9zdGVyZW8gPSBwYXJlbnQuX3N0ZXJlbztcbiAgICAgIHNlbGYuX3BvcyA9IHBhcmVudC5fcG9zO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHBhcmVudC5fcGFubmVyQXR0cjtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlIFNvdW5kJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIF9zdXBlci5jYWxsKHRoaXMpO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfVxuICAgIH07XG4gIH0pKFNvdW5kLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogT3ZlcnJpZGUgdGhlIFNvdW5kLnJlc2V0IG1ldGhvZCB0byBjbGVhbiB1cCBwcm9wZXJ0aWVzIGZyb20gdGhlIHNwYXRpYWwgcGx1Z2luLlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIFNvdW5kIHJlc2V0IG1ldGhvZC5cbiAgICogQHJldHVybiB7U291bmR9XG4gICAqL1xuICBTb3VuZC5wcm90b3R5cGUucmVzZXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUmVzZXQgYWxsIHNwYXRpYWwgcGx1Z2luIHByb3BlcnRpZXMgb24gdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wYW5uZXIpIHtcbiAgICAgICAgLy8gRGlzY29ubmVjdCB0aGUgcGFubmVyLlxuICAgICAgICBzZWxmLl9wYW5uZXIuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgc2VsZi5fcGFubmVyID0gdW5kZWZpbmVkO1xuICAgICAgICBwYXJlbnQuX3JlZnJlc2hCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbXBsZXRlIHJlc2V0dGluZyBvZiB0aGUgc291bmQuXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcyk7XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLnJlc2V0KTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZSBhbmQgc2F2ZSBpdCBvbiB0aGUgc291bmQuXG4gICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBTcGVjaWZpYyBzb3VuZCB0byBzZXR1cCBwYW5uaW5nIG9uLlxuICAgKiBAcGFyYW0ge1N0cmluZ30gdHlwZSBUeXBlIG9mIHBhbm5lciB0byBjcmVhdGU6ICdzdGVyZW8nIG9yICdzcGF0aWFsJy5cbiAgICovXG4gIHZhciBzZXR1cFBhbm5lciA9IGZ1bmN0aW9uKHNvdW5kLCB0eXBlKSB7XG4gICAgdHlwZSA9IHR5cGUgfHwgJ3NwYXRpYWwnO1xuXG4gICAgLy8gQ3JlYXRlIHRoZSBuZXcgcGFubmVyIG5vZGUuXG4gICAgaWYgKHR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgc291bmQuX3Bhbm5lciA9IEhvd2xlci5jdHguY3JlYXRlUGFubmVyKCk7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZUlubmVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZU91dGVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckdhaW4gPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJHYWluO1xuICAgICAgc291bmQuX3Bhbm5lci5kaXN0YW5jZU1vZGVsID0gc291bmQuX3Bhbm5lckF0dHIuZGlzdGFuY2VNb2RlbDtcbiAgICAgIHNvdW5kLl9wYW5uZXIubWF4RGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5tYXhEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucmVmRGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5yZWZEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucm9sbG9mZkZhY3RvciA9IHNvdW5kLl9wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3I7XG4gICAgICBzb3VuZC5fcGFubmVyLnBhbm5pbmdNb2RlbCA9IHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbDtcblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24oc291bmQuX3Bvc1swXSwgc291bmQuX3Bvc1sxXSwgc291bmQuX3Bvc1syXSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblswXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsyXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHNvdW5kLl9vcmllbnRhdGlvblswXSwgc291bmQuX29yaWVudGF0aW9uWzFdLCBzb3VuZC5fb3JpZW50YXRpb25bMl0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFuLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9zdGVyZW8sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgIH1cblxuICAgIHNvdW5kLl9wYW5uZXIuY29ubmVjdChzb3VuZC5fbm9kZSk7XG5cbiAgICAvLyBVcGRhdGUgdGhlIGNvbm5lY3Rpb25zLlxuICAgIGlmICghc291bmQuX3BhdXNlZCkge1xuICAgICAgc291bmQuX3BhcmVudC5wYXVzZShzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkLCB0cnVlKTtcbiAgICB9XG4gIH07XG59KSgpO1xuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFNldHRpbmcsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTZXR0aW5nIH0gZnJvbSAnLi9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBTVEFHRVMsXG4gIFdFQVRIRVJTLFxuICBXRUFUSEVSX0lEUyxcbiAgdHlwZSBGYWlsUmVhc29uLFxuICB0eXBlIEdhbWVIYW5kbGUsXG4gIHR5cGUgR2FtZVN0YXRlLFxuICB0eXBlIE9ic3RhY2xlS2luZCxcbiAgdHlwZSBTdGFnZUNvbmZpZyxcbiAgdHlwZSBTdGFnZUlkLFxuICB0eXBlIFRyYXNoS2luZCxcbiAgdHlwZSBXZWF0aGVySWQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgeyBSaXZlcldvcmxkIH0gZnJvbSAnLi93b3JsZCc7XG5cbmludGVyZmFjZSBUcmFzaEVudGl0eSB7XG4gIGtpbmQ6IFRyYXNoS2luZDtcbiAgcG9pbnRzOiBudW1iZXI7XG4gIG1lc2g6IFRIUkVFLkdyb3VwO1xuICB4OiBudW1iZXI7XG4gIHo6IG51bWJlcjtcbiAgYm9iUGhhc2U6IG51bWJlcjtcbiAgY29sbGVjdGVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgT2JzdGFjbGVFbnRpdHkge1xuICBraW5kOiBPYnN0YWNsZUtpbmQ7XG4gIG1lc2g6IFRIUkVFLkdyb3VwO1xuICB4OiBudW1iZXI7XG4gIHo6IG51bWJlcjtcbiAgeWF3T2Zmc2V0OiBudW1iZXI7XG4gIGhpdEhhbGZYOiBudW1iZXI7XG4gIGhpdEhhbGZaOiBudW1iZXI7XG4gIGZvYW1QaGFzZTogbnVtYmVyO1xuICBoaXQ6IGJvb2xlYW47XG59XG5cbmNvbnN0IFJJVkVSX0hBTEZfV0lEVEggPSA5LjA7XG5jb25zdCBET0NLX01PT1JfWCA9IDUuNzU7IC8vIEJvYXQgY2VudGVyIFggd2hlbiBtb29yZWQgcmlnaHQgYWxvbmdzaWRlIHRoZSByaWdodC1iYW5rIHBpZXIgKGVkZ2UgYXQgeD03LjgpXG5jb25zdCBTTE9XRURfU1BFRUQgPSAxMS41O1xuY29uc3QgREVQQVJUX0RVUkFUSU9OID0gMS42NTsgLy8gc2Vjb25kcyB0byBwdWxsIHNtb290aGx5IGF3YXkgZnJvbSBzdGFydCBkb2NrXG5jb25zdCBET0NLX0FQUFJPQUNIX0RJU1QgPSAyOC4wOyAvLyBtZXRlcnMgYmVmb3JlIGdvYWwgZG9jayB0byBiZWdpbiBzbW9vdGggYXV0by1kb2NraW5nXG5jb25zdCBET0NLX0RVUkFUSU9OID0gMi4zOyAvLyBzZWNvbmRzIHRvIGdsaWRlIGluIGFuZCBtb29yIGF0IHRoZSBnb2FsIGRvY2tcbmNvbnN0IE1BWF9EVVJBQklMSVRZID0gMTAwO1xuY29uc3QgT0JTVEFDTEVfREFNQUdFID0gMjU7XG5cbmNvbnN0IFRSQVNIX1BPSU5UUzogUmVjb3JkPFRyYXNoS2luZCwgbnVtYmVyPiA9IHtcbiAgYm90dGxlOiAxMCxcbiAgY2FuOiAyMCxcbiAgdGlyZTogNTAsXG59O1xuXG5leHBvcnQgY2xhc3MgUml2ZXJHYW1lIHtcbiAgcHVibGljIHJlYWRvbmx5IHN0YXRlOiBHYW1lU3RhdGU7XG4gIHByaXZhdGUgcmVhZG9ubHkgd29ybGQ6IFJpdmVyV29ybGQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSByZWFkb25seSB1aTogR2FtZVVJO1xuXG4gIHByaXZhdGUgdHJhc2hMaXN0OiBUcmFzaEVudGl0eVtdID0gW107XG4gIHByaXZhdGUgb2JzdGFjbGVMaXN0OiBPYnN0YWNsZUVudGl0eVtdID0gW107XG5cbiAgcHJpdmF0ZSBrZXlzID0geyBsZWZ0OiBmYWxzZSwgcmlnaHQ6IGZhbHNlIH07XG4gIHByaXZhdGUgcG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJUYXJnZXRYOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBydW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgZnBzU2FtcGxlU3RhcnQgPSAwO1xuICBwcml2YXRlIGZwc0ZyYW1lQ291bnQgPSAwO1xuICBwcml2YXRlIGZwc0luaXRpYWxpemVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBzbG93VGltZXIgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRXYXZlRGlzdCA9IDI2O1xuICBwcml2YXRlIHdhdmVJbmRleCA9IDA7XG4gIHByaXZhdGUgY2FtQW5nbGUgPSAwO1xuICBwcml2YXRlIGhhc1N0YXJ0ZWRPbmNlID0gZmFsc2U7XG5cbiAgLy8gU3RhcnQgLyBHb2FsIGRvY2sgdHJhbnNpdGlvbiB0cmFja2luZ1xuICBwcml2YXRlIHN0YXJ0RG9ja1ogPSAwO1xuICBwcml2YXRlIGRlcGFydFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBkb2NrVGltZXIgPSAwO1xuICBwcml2YXRlIGRvY2tEdXJhdGlvbiA9IERPQ0tfRFVSQVRJT047XG4gIHByaXZhdGUgZG9ja1N0YXJ0RGlzdCA9IERPQ0tfQVBQUk9BQ0hfRElTVDtcbiAgcHJpdmF0ZSBkb2NrU3RhcnRYID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy53b3JsZCA9IG5ldyBSaXZlcldvcmxkKGNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBBdWRpb01hbmFnZXIoKTtcblxuICAgIGNvbnN0IGluaXRpYWxTdGFnZSA9IFNUQUdFUy5uYXR1cmU7XG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHN0YWdlSWQ6IGluaXRpYWxTdGFnZS5pZCxcbiAgICAgIHN0YWdlTGFiZWw6IGluaXRpYWxTdGFnZS5sYWJlbCxcbiAgICAgIHdlYXRoZXJJZDogJ3N1bm55JyxcbiAgICAgIHdlYXRoZXJMYWJlbDogV0VBVEhFUlMuc3VubnkubGFiZWwsXG4gICAgICBkb2NrUGhhc2U6ICdtb29yZWRfc3RhcnQnLFxuICAgICAgY2xlYXJlZDogZmFsc2UsXG4gICAgICBmYWlsUmVhc29uOiAnbm9uZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZXM6IHsgbmF0dXJlOiAwLCByZXNpZGVudGlhbDogMCwgdXJiYW46IDAgfSxcbiAgICAgIGR1cmFiaWxpdHk6IE1BWF9EVVJBQklMSVRZLFxuICAgICAgbWF4RHVyYWJpbGl0eTogTUFYX0RVUkFCSUxJVFksXG4gICAgICBkaXN0YW5jZVJlbWFpbmluZzogaW5pdGlhbFN0YWdlLmNvdXJzZURpc3RhbmNlLFxuICAgICAgdG90YWxEaXN0YW5jZTogaW5pdGlhbFN0YWdlLmNvdXJzZURpc3RhbmNlLFxuICAgICAgY29tYm86IDAsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKE1BWF9EVVJBQklMSVRZIC8gT0JTVEFDTEVfREFNQUdFKSxcbiAgICAgIHRyYXNoQ29sbGVjdGVkOiB7IGJvdHRsZTogMCwgY2FuOiAwLCB0aXJlOiAwIH0sXG4gICAgICB0cmFzaENvbGxlY3RlZFRvdGFsOiAwLFxuICAgICAgdHJhc2hRdW90YTogaW5pdGlhbFN0YWdlLm1pblF1b3RhLFxuICAgICAgcXVvdGFNZXQ6IGZhbHNlLFxuICAgICAgcGxheWVyOiB7IHg6IERPQ0tfTU9PUl9YLCB6OiAwLCB2eDogMCwgc3BlZWQ6IDAsIGludnVsbjogMCB9LFxuICAgIH07XG5cbiAgICB0aGlzLnVpID0gbmV3IEdhbWVVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfSxcbiAgICAgIG9uUmV0cnk6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9LFxuICAgICAgb25OZXh0U3RhZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICBjb25zdCBuZXh0U3RhZ2U6IFN0YWdlSWQgPSB0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnID8gJ3Jlc2lkZW50aWFsJyA6ICd1cmJhbic7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2UobmV4dFN0YWdlKTtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfSxcbiAgICAgIG9uUmV0dXJuVG9UaXRsZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpKCk7XG4gICAgICAgIHRoaXMucmV0dXJuVG9UaXRsZSgpO1xuICAgICAgfSxcbiAgICAgIG9uU2VsZWN0U3RhZ2U6IChzdGFnZUlkOiBTdGFnZUlkKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RTdGFnZShzdGFnZUlkKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkKG11dGVkKTtcbiAgICAgICAgdm9pZCBzYXZlU2V0dGluZygnbXV0ZWQnLCBtdXRlZCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRzKGNhbnZhcyk7XG4gICAgdGhpcy5iaW5kTGlmZWN5Y2xlKGNhbnZhcyk7XG4gIH1cblxuICBwcml2YXRlIGdldFN0YWdlQ29uZmlnKCk6IFN0YWdlQ29uZmlnIHtcbiAgICByZXR1cm4gU1RBR0VTW3RoaXMuc3RhdGUuc3RhZ2VJZF07XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLndvcmxkLmxvYWRBc3NldHMoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcGVyLXN0YWdlIGhpZ2ggc2NvcmVzICYgbXV0ZSBzdGF0ZSBhc3luY2hyb25vdXNseSB3aXRob3V0IGJsb2NraW5nIGJvb3RcbiAgICB2b2lkIFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmUnLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmVfcmVzaWRlbnRpYWwnLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmVfdXJiYW4nLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPGJvb2xlYW4+KCdtdXRlZCcsIGZhbHNlKSxcbiAgICBdKS50aGVuKChbYmVzdE5hdHVyZSwgYmVzdFJlc2lkZW50aWFsLCBiZXN0VXJiYW4sIG11dGVkXSkgPT4ge1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0TmF0dXJlKSAmJiBiZXN0TmF0dXJlID4gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLm5hdHVyZSkge1xuICAgICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZXMubmF0dXJlID0gYmVzdE5hdHVyZTtcbiAgICAgIH1cbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoYmVzdFJlc2lkZW50aWFsKSAmJiBiZXN0UmVzaWRlbnRpYWwgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZXMucmVzaWRlbnRpYWwpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLnJlc2lkZW50aWFsID0gYmVzdFJlc2lkZW50aWFsO1xuICAgICAgfVxuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0VXJiYW4pICYmIGJlc3RVcmJhbiA+IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy51cmJhbikge1xuICAgICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZXMudXJiYW4gPSBiZXN0VXJiYW47XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuaGlnaFNjb3Jlc1t0aGlzLnN0YXRlLnN0YWdlSWRdO1xuICAgICAgdGhpcy5hdWRpby5zZXRNdXRlZChCb29sZWFuKG11dGVkKSk7XG4gICAgICB0aGlzLnVpLnNldE11dGVkKEJvb2xlYW4obXV0ZWQpKTtcbiAgICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICAgIH0pO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoe1xuICAgICAgaGlnaF9zY29yZTogdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLm5hdHVyZSxcbiAgICAgIGhpZ2hfc2NvcmVfcmVzaWRlbnRpYWw6IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy5yZXNpZGVudGlhbCxcbiAgICAgIGhpZ2hfc2NvcmVfdXJiYW46IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy51cmJhbixcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB9KSk7XG5cbiAgICB0aGlzLnNldHVwVGl0bGVTY2VuZSgpO1xuICAgIHRoaXMud29ybGQucmVzaXplKCk7XG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gICAgdGhpcy5ydW5uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmxvb3AocGVyZm9ybWFuY2Uubm93KCkpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFN0YWdlKHN0YWdlSWQ6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBTVEFHRVNbc3RhZ2VJZF07XG4gICAgdGhpcy5zdGF0ZS5zdGFnZUlkID0gc3RhZ2VJZDtcbiAgICB0aGlzLnN0YXRlLnN0YWdlTGFiZWwgPSBjZmcubGFiZWw7XG4gICAgdGhpcy5zdGF0ZS50b3RhbERpc3RhbmNlID0gY2ZnLmNvdXJzZURpc3RhbmNlO1xuICAgIHRoaXMuc3RhdGUuaGlnaFNjb3JlID0gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzW3N0YWdlSWRdO1xuXG4gICAgaWYgKHRoaXMud29ybGQubW9kZWxzKSB7XG4gICAgICB0aGlzLndvcmxkLnNldFN0YWdlKHN0YWdlSWQpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc2V0dXBUaXRsZVNjZW5lKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFdlYXRoZXIod2VhdGhlcklkOiBXZWF0aGVySWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLndlYXRoZXJJZCA9IHdlYXRoZXJJZDtcbiAgICB0aGlzLnN0YXRlLndlYXRoZXJMYWJlbCA9IFdFQVRIRVJTW3dlYXRoZXJJZF0ubGFiZWw7XG4gICAgdGhpcy53b3JsZC5zZXRXZWF0aGVyKHdlYXRoZXJJZCk7XG4gICAgdGhpcy5hdWRpby5zZXRSYWluQW1iaWVuY2Uod2VhdGhlcklkID09PSAncmFpbicpO1xuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrUmFuZG9tV2VhdGhlcigpOiBXZWF0aGVySWQge1xuICAgIGlmICghdGhpcy5oYXNTdGFydGVkT25jZSkge1xuICAgICAgdGhpcy5oYXNTdGFydGVkT25jZSA9IHRydWU7XG4gICAgICByZXR1cm4gV0VBVEhFUl9JRFNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogV0VBVEhFUl9JRFMubGVuZ3RoKV07XG4gICAgfVxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBXRUFUSEVSX0lEUy5maWx0ZXIoKGlkKSA9PiBpZCAhPT0gdGhpcy5zdGF0ZS53ZWF0aGVySWQpO1xuICAgIHJldHVybiBjYW5kaWRhdGVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKV07XG4gIH1cblxuICBwdWJsaWMgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zZXRXZWF0aGVyKCdzdW5ueScpO1xuICAgIHRoaXMuc2V0dXBUaXRsZVNjZW5lKCk7XG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0SGFuZGxlKCk6IEdhbWVIYW5kbGUge1xuICAgIHJldHVybiB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMud29ybGQucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0U3RhZ2U6IChzdGFnZUlkOiBTdGFnZUlkKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2Uoc3RhZ2VJZCk7XG4gICAgICB9LFxuICAgICAgc2V0V2VhdGhlcjogKHdlYXRoZXJJZDogV2VhdGhlcklkKSA9PiB7XG4gICAgICAgIHRoaXMuc2V0V2VhdGhlcih3ZWF0aGVySWQpO1xuICAgICAgfSxcbiAgICAgIG1vdmVUb1RyYXNoOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG5lYXJlc3QgPSB0aGlzLnRyYXNoTGlzdFxuICAgICAgICAgIC5maWx0ZXIoKHQpID0+ICF0LmNvbGxlY3RlZCAmJiB0LnogPCAxKVxuICAgICAgICAgIC5zb3J0KChhLCBiKSA9PiBiLnogLSBhLnopWzBdO1xuICAgICAgICBpZiAoIW5lYXJlc3QpIHJldHVybiBmYWxzZTtcbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIueCA9IG5lYXJlc3QueDtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9LFxuICAgICAgbW92ZVRvT2JzdGFjbGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbmVhcmVzdCA9IHRoaXMub2JzdGFjbGVMaXN0XG4gICAgICAgICAgLmZpbHRlcigobykgPT4gIW8uaGl0ICYmIG8ueiA8IDApXG4gICAgICAgICAgLnNvcnQoKGEsIGIpID0+IGIueiAtIGEueilbMF07XG4gICAgICAgIGlmICghbmVhcmVzdCkgcmV0dXJuIGZhbHNlO1xuICAgICAgICB0aGlzLnN0YXRlLnBsYXllci54ID0gbmVhcmVzdC54O1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICBtb3ZlVG9Hb2FsOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBvYnMgb2YgdGhpcy5vYnN0YWNsZUxpc3QpIHtcbiAgICAgICAgICAgIHRoaXMud29ybGQuc2NlbmUucmVtb3ZlKG9icy5tZXNoKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5vYnN0YWNsZUxpc3QgPSBbXTtcbiAgICAgICAgICB0aGlzLndvcmxkLmhpZGVTdGFydERvY2soKTtcbiAgICAgICAgICBjb25zdCBnb2FsT2Zmc2V0ID0gMjY7XG4gICAgICAgICAgdGhpcy53b3JsZC5zZXRTY3JvbGxEaXN0YW5jZSh0aGlzLmdldFN0YWdlQ29uZmlnKCkuY291cnNlRGlzdGFuY2UgLSBnb2FsT2Zmc2V0KTtcbiAgICAgICAgICB0aGlzLmNhbUFuZ2xlID0gMDtcbiAgICAgICAgICB0aGlzLnN0YXRlLmRvY2tQaGFzZSA9ICdjcnVpc2luZyc7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyA9IGdvYWxPZmZzZXQ7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuc3BlZWQgPSB0aGlzLmdldFN0YWdlQ29uZmlnKCkuYmFzZVNwZWVkO1xuICAgICAgICAgIGNvbnN0IGRvY2sgPSB0aGlzLndvcmxkLmVuc3VyZUdvYWxEb2NrKCk7XG4gICAgICAgICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooZG9jaywgLWdvYWxPZmZzZXQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMudHJhc2hMaXN0KSB7XG4gICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZSh0Lm1lc2gpO1xuICAgIH1cbiAgICB0aGlzLnRyYXNoTGlzdCA9IFtdO1xuICAgIGZvciAoY29uc3Qgb2JzIG9mIHRoaXMub2JzdGFjbGVMaXN0KSB7XG4gICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZShvYnMubWVzaCk7XG4gICAgfVxuICAgIHRoaXMub2JzdGFjbGVMaXN0ID0gW107XG4gICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgdGhpcy53b3JsZC5oaWRlR29hbERvY2soKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBUaXRsZVNjZW5lKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJFbnRpdGllcygpO1xuICAgIHRoaXMud29ybGQuc2V0U3RhZ2UodGhpcy5zdGF0ZS5zdGFnZUlkKTtcbiAgICB0aGlzLndvcmxkLnNldFNjcm9sbERpc3RhbmNlKDApO1xuICAgIHRoaXMuc3RhcnREb2NrWiA9IDA7XG4gICAgY29uc3Qgc3RhcnREb2NrID0gdGhpcy53b3JsZC5lbnN1cmVTdGFydERvY2soKTtcbiAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0WihzdGFydERvY2ssIDApO1xuICAgIHRoaXMuc3RhdGUuZG9ja1BoYXNlID0gJ21vb3JlZF9zdGFydCc7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIueCA9IERPQ0tfTU9PUl9YO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnNwZWVkID0gMDtcblxuICAgIC8vIFBsYWNlIGEgY2hlZXJmdWwgcHJldmlldyBjbHVzdGVyIG9uIHRoZSBsZWZ0L2NlbnRlciBjaGFubmVsIChjbGVhciBvZiB0aGUgcmlnaHQtYmFuayBzdGFydCBkb2NrKVxuICAgIGNvbnN0IHByZXZpZXc6IEFycmF5PFtUcmFzaEtpbmQsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICBbJ2JvdHRsZScsIC0zLjQsIC0xOF0sXG4gICAgICBbJ2NhbicsIC0wLjYsIC0yN10sXG4gICAgICBbJ3RpcmUnLCAxLjgsIC0zNl0sXG4gICAgICBbJ2JvdHRsZScsIC00LjUsIC00N10sXG4gICAgICBbJ2NhbicsIDAuOCwgLTU4XSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgW2tpbmQsIHgsIHpdIG9mIHByZXZpZXcpIHtcbiAgICAgIHRoaXMuYWRkVHJhc2goa2luZCwgeCwgeik7XG4gICAgfVxuICAgIGlmICh0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICd1cmJhbicpIHtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ2JyaWRnZV9waWVyJywgLTUuMiwgLTM1KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ21vb3JlZF9iYXJnZScsIC0xLjAsIC01NCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICdyZXNpZGVudGlhbCcpIHtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ2JyaWRnZV9waWVyJywgLTUuNCwgLTM2KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ3JpdmVyX2J1b3knLCAtMS4yLCAtNTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdyb2NrX3JlZWYnLCAtNS44LCAtMzQpO1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgnc2FuZGJhcicsIC0xLjgsIC01Nik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByb2xsU3RhZ2VRdW90YShjZmc6IFN0YWdlQ29uZmlnKTogbnVtYmVyIHtcbiAgICBjb25zdCBzcGFuID0gTWF0aC5tYXgoMSwgY2ZnLm1heFF1b3RhIC0gY2ZnLm1pblF1b3RhICsgMSk7XG4gICAgcmV0dXJuIGNmZy5taW5RdW90YSArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHNwYW4pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0UnVuKCk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IHRoaXMuZ2V0U3RhZ2VDb25maWcoKTtcbiAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICBjb25zdCB3ZWF0aGVySWQgPSB0aGlzLnBpY2tSYW5kb21XZWF0aGVyKCk7XG4gICAgdGhpcy5zdGF0ZS53ZWF0aGVySWQgPSB3ZWF0aGVySWQ7XG4gICAgdGhpcy5zdGF0ZS53ZWF0aGVyTGFiZWwgPSBXRUFUSEVSU1t3ZWF0aGVySWRdLmxhYmVsO1xuICAgIHRoaXMud29ybGQuc2V0U3RhZ2UodGhpcy5zdGF0ZS5zdGFnZUlkKTtcbiAgICB0aGlzLndvcmxkLnNldFdlYXRoZXIod2VhdGhlcklkKTtcbiAgICB0aGlzLmF1ZGlvLnNldFJhaW5BbWJpZW5jZSh3ZWF0aGVySWQgPT09ICdyYWluJyk7XG4gICAgdGhpcy53b3JsZC5zZXRTY3JvbGxEaXN0YW5jZSgwKTtcbiAgICB0aGlzLnN0YXJ0RG9ja1ogPSAwO1xuICAgIGNvbnN0IHN0YXJ0RG9jayA9IHRoaXMud29ybGQuZW5zdXJlU3RhcnREb2NrKCk7XG4gICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooc3RhcnREb2NrLCAwKTtcblxuICAgIHRoaXMuY2FtQW5nbGUgPSAwO1xuICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnNldCgyLjQsIDUuNywgMTAuOCk7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KDIuNCwgMS4yLCAtMTIpO1xuXG4gICAgY29uc3Qgc3RhZ2VRdW90YSA9IHRoaXMucm9sbFN0YWdlUXVvdGEoY2ZnKTtcblxuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuZG9ja1BoYXNlID0gJ2RlcGFydGluZyc7XG4gICAgdGhpcy5zdGF0ZS5jbGVhcmVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5mYWlsUmVhc29uID0gJ25vbmUnO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhdGUuaGlnaFNjb3JlID0gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzW3RoaXMuc3RhdGUuc3RhZ2VJZF07XG4gICAgdGhpcy5zdGF0ZS5kdXJhYmlsaXR5ID0gTUFYX0RVUkFCSUxJVFk7XG4gICAgdGhpcy5zdGF0ZS5tYXhEdXJhYmlsaXR5ID0gTUFYX0RVUkFCSUxJVFk7XG4gICAgdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyA9IGNmZy5jb3Vyc2VEaXN0YW5jZTtcbiAgICB0aGlzLnN0YXRlLnRvdGFsRGlzdGFuY2UgPSBjZmcuY291cnNlRGlzdGFuY2U7XG4gICAgdGhpcy5zdGF0ZS5jb21ibyA9IDA7XG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9IE1hdGguY2VpbChNQVhfRFVSQUJJTElUWSAvIE9CU1RBQ0xFX0RBTUFHRSk7XG4gICAgdGhpcy5zdGF0ZS50cmFzaENvbGxlY3RlZCA9IHsgYm90dGxlOiAwLCBjYW46IDAsIHRpcmU6IDAgfTtcbiAgICB0aGlzLnN0YXRlLnRyYXNoQ29sbGVjdGVkVG90YWwgPSAwO1xuICAgIHRoaXMuc3RhdGUudHJhc2hRdW90YSA9IHN0YWdlUXVvdGE7XG4gICAgdGhpcy5zdGF0ZS5xdW90YU1ldCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUucGxheWVyID0geyB4OiBET0NLX01PT1JfWCwgejogMCwgdng6IDAsIHNwZWVkOiAwLCBpbnZ1bG46IDAgfTtcblxuICAgIHRoaXMuZGVwYXJ0VGltZXIgPSAwO1xuICAgIHRoaXMuZG9ja1RpbWVyID0gMDtcbiAgICB0aGlzLnNsb3dUaW1lciA9IDA7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLndhdmVJbmRleCA9IDA7XG4gICAgdGhpcy5uZXh0V2F2ZURpc3QgPSAzNDtcbiAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnBvaW50ZXJUYXJnZXRYID0gbnVsbDtcblxuICAgIC8vIFNlZWQgd2VsY29taW5nIGxpbmUgb2YgdHJhc2ggc3RhcnRpbmcgZmFyIGVub3VnaCBhaGVhZCBmb3IgYSBjbGVhbiBkb2NrIGRlcGFydHVyZVxuICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIDEuMiwgLTQwKTtcbiAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCAtMC44LCAtNDkpO1xuICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIC0yLjYsIC01OCk7XG4gICAgdGhpcy5hZGRUcmFzaCgnYm90dGxlJywgMi40LCAtNzIpO1xuICAgIHRoaXMuYWRkVHJhc2goJ3RpcmUnLCAzLjgsIC04Nik7XG4gICAgaWYgKHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJykge1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgncml2ZXJfYnVveScsIC0zLjYsIC04OCk7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdjYW4nLCAxLjQsIC0xMDQpO1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgnbW9vcmVkX2JhcmdlJywgMy4yLCAtMTE4KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ2JyaWRnZV9waWVyJywgLTMuNCwgLTE0MCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICdyZXNpZGVudGlhbCcpIHtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ3JpdmVyX2J1b3knLCAtMy42LCAtOTApO1xuICAgICAgdGhpcy5hZGRUcmFzaCgnY2FuJywgMS42LCAtMTA2KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ2JyaWRnZV9waWVyJywgMy40LCAtMTIyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgncm9ja19yZWVmJywgLTMuOCwgLTkwKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIDEuNiwgLTEwNik7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdzYW5kYmFyJywgMy41LCAtMTIyKTtcbiAgICB9XG4gICAgdGhpcy5hZGRUcmFzaCgnYm90dGxlJywgLTIuOCwgLTEyNCk7XG5cbiAgICB0aGlzLnVpLnVwZGF0ZSh0aGlzLnN0YXRlKTtcbiAgICB0aGlzLnVpLnNwYXduUG9wdXAoe1xuICAgICAgdGV4dDogYFx1MzBDRVx1MzBFQlx1MzBERVx1RkYxQVx1MzA1NFx1MzA3RiAke3N0YWdlUXVvdGF9XHU1MDBCXHVGRjAxYCxcbiAgICAgIGtpbmQ6ICdxdW90YScsXG4gICAgICBzY3JlZW5YOiB3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNSxcbiAgICAgIHNjcmVlblk6IE1hdGgubWF4KDE1MCwgd2luZG93LmlubmVySGVpZ2h0ICogMC4zNiksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFkZFRyYXNoKGtpbmQ6IFRyYXNoS2luZCwgeDogbnVtYmVyLCB6OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtZXNoID0gdGhpcy53b3JsZC5jcmVhdGVUcmFzaE1lc2goa2luZCk7XG4gICAgbWVzaC5wb3NpdGlvbi5zZXQodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoeikgKyB4LCAwLjA2LCB6KTtcbiAgICB0aGlzLnRyYXNoTGlzdC5wdXNoKHtcbiAgICAgIGtpbmQsXG4gICAgICBwb2ludHM6IFRSQVNIX1BPSU5UU1traW5kXSxcbiAgICAgIG1lc2gsXG4gICAgICB4LFxuICAgICAgeixcbiAgICAgIGJvYlBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBjb2xsZWN0ZWQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRPYnN0YWNsZShraW5kOiBPYnN0YWNsZUtpbmQsIHg6IG51bWJlciwgejogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWVzaCA9IHRoaXMud29ybGQuY3JlYXRlT2JzdGFjbGVNZXNoKGtpbmQpO1xuICAgIGxldCB5YXdPZmZzZXQgPSAwO1xuICAgIGlmIChraW5kID09PSAncm9ja19yZWVmJykge1xuICAgICAgeWF3T2Zmc2V0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC42NTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgeWF3T2Zmc2V0ID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDAgOiBNYXRoLlBJO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3JpdmVyX2J1b3knKSB7XG4gICAgICB5YXdPZmZzZXQgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnbW9vcmVkX2JhcmdlJykge1xuICAgICAgeWF3T2Zmc2V0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4xNDtcbiAgICB9XG4gICAgbWVzaC5wb3NpdGlvbi5zZXQodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoeikgKyB4LCAwLCB6KTtcbiAgICBtZXNoLnJvdGF0aW9uLnkgPSB0aGlzLndvcmxkLmdldFJpdmVyWWF3KHopICsgeWF3T2Zmc2V0O1xuXG4gICAgbGV0IGhpdEhhbGZYID0gMi4xO1xuICAgIGxldCBoaXRIYWxmWiA9IDIuNDU7XG4gICAgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgaGl0SGFsZlggPSAyLjM7XG4gICAgICBoaXRIYWxmWiA9IDMuMDtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdicmlkZ2VfcGllcicpIHtcbiAgICAgIGhpdEhhbGZYID0gMS45NTtcbiAgICAgIGhpdEhhbGZaID0gMi41NTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdyaXZlcl9idW95Jykge1xuICAgICAgaGl0SGFsZlggPSAxLjY1O1xuICAgICAgaGl0SGFsZlogPSAxLjY1O1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ21vb3JlZF9iYXJnZScpIHtcbiAgICAgIGhpdEhhbGZYID0gMi4wNTtcbiAgICAgIGhpdEhhbGZaID0gMi44NTtcbiAgICB9XG5cbiAgICB0aGlzLm9ic3RhY2xlTGlzdC5wdXNoKHtcbiAgICAgIGtpbmQsXG4gICAgICBtZXNoLFxuICAgICAgeCxcbiAgICAgIHosXG4gICAgICB5YXdPZmZzZXQsXG4gICAgICBoaXRIYWxmWCxcbiAgICAgIGhpdEhhbGZaLFxuICAgICAgZm9hbVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBoaXQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRXYXZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLmRpc3RhbmNlUmVtYWluaW5nIDwgMTY1KSByZXR1cm47XG5cbiAgICB0aGlzLndhdmVJbmRleCsrO1xuICAgIGNvbnN0IHNwYXduWiA9IC0xMjY7XG5cbiAgICBjb25zdCBsYW5lcyA9IFstNi42LCAtMy4zLCAwLCAzLjMsIDYuNl07XG4gICAgY29uc3QgaXNVcmJhbiA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJztcbiAgICBjb25zdCBvYnN0YWNsZUNvdW50ID0gaXNVcmJhblxuICAgICAgPyB0aGlzLndhdmVJbmRleCAlIDIgPT09IDBcbiAgICAgICAgPyAyXG4gICAgICAgIDogMVxuICAgICAgOiB0aGlzLndhdmVJbmRleCAlIDMgPT09IDBcbiAgICAgICAgPyAyXG4gICAgICAgIDogMTtcbiAgICBjb25zdCB1c2VkTGFuZXMgPSBuZXcgU2V0PG51bWJlcj4oKTtcblxuICAgIGNvbnN0IHByaW1hcnlPYnM6IE9ic3RhY2xlS2luZCA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ25hdHVyZScgPyAncm9ja19yZWVmJyA6ICdicmlkZ2VfcGllcic7XG4gICAgY29uc3Qgc2Vjb25kYXJ5T2JzOiBPYnN0YWNsZUtpbmQgPSB0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnID8gJ3NhbmRiYXInIDogJ3JpdmVyX2J1b3knO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBvYnN0YWNsZUNvdW50OyBpKyspIHtcbiAgICAgIGxldCBsYW5lSWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogbGFuZXMubGVuZ3RoKTtcbiAgICAgIGxldCB0cmllcyA9IDA7XG4gICAgICB3aGlsZSAoXG4gICAgICAgICh1c2VkTGFuZXMuaGFzKGxhbmVJZHgpIHx8XG4gICAgICAgICAgKGkgPiAwICYmICh1c2VkTGFuZXMuaGFzKGxhbmVJZHggLSAxKSB8fCB1c2VkTGFuZXMuaGFzKGxhbmVJZHggKyAxKSkpKSAmJlxuICAgICAgICB0cmllcyA8IDEwXG4gICAgICApIHtcbiAgICAgICAgbGFuZUlkeCA9IChsYW5lSWR4ICsgMSkgJSBsYW5lcy5sZW5ndGg7XG4gICAgICAgIHRyaWVzKys7XG4gICAgICB9XG4gICAgICB1c2VkTGFuZXMuYWRkKGxhbmVJZHgpO1xuICAgICAgbGV0IGtpbmQ6IE9ic3RhY2xlS2luZDtcbiAgICAgIGlmIChpc1VyYmFuKSB7XG4gICAgICAgIGNvbnN0IHVyYmFuUG9vbDogT2JzdGFjbGVLaW5kW10gPSBbJ2JyaWRnZV9waWVyJywgJ21vb3JlZF9iYXJnZScsICdyaXZlcl9idW95J107XG4gICAgICAgIGtpbmQgPSB1cmJhblBvb2xbKHRoaXMud2F2ZUluZGV4ICsgaSArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDIpKSAlIHVyYmFuUG9vbC5sZW5ndGhdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAga2luZCA9XG4gICAgICAgICAgKHRoaXMud2F2ZUluZGV4ICsgaSkgJSAyID09PSAwXG4gICAgICAgICAgICA/IE1hdGgucmFuZG9tKCkgPCAwLjY1XG4gICAgICAgICAgICAgID8gc2Vjb25kYXJ5T2JzXG4gICAgICAgICAgICAgIDogcHJpbWFyeU9ic1xuICAgICAgICAgICAgOiBNYXRoLnJhbmRvbSgpIDwgMC42NVxuICAgICAgICAgICAgICA/IHByaW1hcnlPYnNcbiAgICAgICAgICAgICAgOiBzZWNvbmRhcnlPYnM7XG4gICAgICB9XG4gICAgICBjb25zdCBqaXR0ZXIgPSBraW5kID09PSAnc2FuZGJhcicgfHwga2luZCA9PT0gJ2JyaWRnZV9waWVyJyB8fCBraW5kID09PSAnbW9vcmVkX2JhcmdlJyA/IDAuNDUgOiAwLjc1O1xuICAgICAgY29uc3Qgb3ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAobGFuZXNbbGFuZUlkeF0gKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBqaXR0ZXIsIC03LjIsIDcuMik7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKGtpbmQsIG94LCBzcGF3blogLSBpICogNi41KTtcbiAgICB9XG5cbiAgICBjb25zdCBvcGVuTGFuZXMgPSBsYW5lcy5tYXAoKF8sIGlkeCkgPT4gaWR4KS5maWx0ZXIoKGlkeCkgPT4gIXVzZWRMYW5lcy5oYXMoaWR4KSk7XG4gICAgY29uc3QgdHJhc2hMYW5lSWR4ID0gb3BlbkxhbmVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIG9wZW5MYW5lcy5sZW5ndGgpXTtcbiAgICBjb25zdCBiYXNlWCA9IGxhbmVzW3RyYXNoTGFuZUlkeF07XG4gICAgY29uc3QgZHJpZnQgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjI7XG5cbiAgICBjb25zdCByb2xsID0gTWF0aC5yYW5kb20oKTtcbiAgICBpZiAocm9sbCA8IDAuMjQpIHtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCwgLTguMiwgOC4yKSwgc3Bhd25aICsgMTIpO1xuICAgICAgdGhpcy5hZGRUcmFzaCgndGlyZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0ICogMC42LCAtOC4yLCA4LjIpLCBzcGF3blogKyAyKTtcbiAgICB9IGVsc2UgaWYgKHJvbGwgPCAwLjYyKSB7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVggLSAxLjIsIC04LjIsIDguMiksIHNwYXduWiArIDE0KTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCwgLTguMiwgOC4yKSwgc3Bhd25aICsgNSk7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdjYW4nLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVggKyAxLjIsIC04LjIsIDguMiksIHNwYXduWiAtIDQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVgsIC04LjIsIDguMiksIHNwYXduWiArIDExKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0ICogMC41LCAtOC4yLCA4LjIpLCBzcGF3blogKyAyKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0LCAtOC4yLCA4LjIpLCBzcGF3blogLSA3KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkQXhpcygpOiBudW1iZXIge1xuICAgIGlmICghbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm4gMDtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgbGV0IGF4aXMgPSAwO1xuICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzBdIHx8IDApID4gMC4xOCkge1xuICAgICAgICBheGlzID0gcGFkLmF4ZXNbMF07XG4gICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkge1xuICAgICAgICBheGlzID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkge1xuICAgICAgICBheGlzID0gMTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s5XT8ucHJlc3NlZCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9XG4gICAgICBpZiAoYXhpcyAhPT0gMCkgcmV0dXJuIGF4aXM7XG4gICAgfVxuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbkdvYWxEb2NraW5nKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZG9ja1BoYXNlID0gJ2RvY2tpbmcnO1xuICAgIHRoaXMuZG9ja1RpbWVyID0gMDtcbiAgICB0aGlzLmRvY2tTdGFydERpc3QgPSBNYXRoLm1heCgwLjUsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpO1xuICAgIHRoaXMuZG9ja1N0YXJ0WCA9IHRoaXMuc3RhdGUucGxheWVyLng7XG4gICAgdGhpcy5kb2NrRHVyYXRpb24gPSBNYXRoLm1heCgxLjI1LCAodGhpcy5kb2NrU3RhcnREaXN0IC8gRE9DS19BUFBST0FDSF9ESVNUKSAqIERPQ0tfRFVSQVRJT04pO1xuICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucG9pbnRlclRhcmdldFggPSBudWxsO1xuXG4gICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgY29uc3QgZG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0Wihkb2NrLCAtdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyk7XG5cbiAgICBjb25zdCBib2F0V29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCkgKyB0aGlzLnN0YXRlLnBsYXllci54O1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMud29ybGQucHJvamVjdFRvU2NyZWVuKG5ldyBUSFJFRS5WZWN0b3IzKGJvYXRXb3JsZFgsIDIuNSwgMCkpO1xuICAgIHRoaXMudWkuc3Bhd25Qb3B1cCh7XG4gICAgICB0ZXh0OiB0aGlzLnN0YXRlLnF1b3RhTWV0ID8gJ1x1ODIzOVx1Nzc0MFx1MzA0RFx1NTgzNFx1MzA3OFx1Nzc0MFx1NUNCOFx1RkYwMScgOiAnXHUzMENFXHUzMEVCXHUzMERFXHU2NzJBXHU5MDU0XHU2MjEwXHUyMDI2JyxcbiAgICAgIGtpbmQ6IHRoaXMuc3RhdGUucXVvdGFNZXQgPyAnZG9jaycgOiAnaGl0JyxcbiAgICAgIHNjcmVlblg6IHNjcmVlbi54LFxuICAgICAgc2NyZWVuWTogc2NyZWVuLnksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICBjb25zdCBiYXNlU3BlZWQgPSB0aGlzLmdldFN0YWdlQ29uZmlnKCkuYmFzZVNwZWVkO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCAwLCBET0NLX01PT1JfWCwgNS41KTtcbiAgICAgIGNvbnN0IHN0YXJ0RG9jayA9IHRoaXMud29ybGQuZW5zdXJlU3RhcnREb2NrKCk7XG4gICAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0WihzdGFydERvY2ssIDApO1xuXG4gICAgICBjb25zdCBjZW50ZXJYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCk7XG4gICAgICBjb25zdCByaXZlcllhdyA9IHRoaXMud29ybGQuZ2V0Uml2ZXJZYXcoMCk7XG4gICAgICB0aGlzLndvcmxkLmJvYXRHcm91cC5wb3NpdGlvbi5zZXQoXG4gICAgICAgIGNlbnRlclggKyBET0NLX01PT1JfWCxcbiAgICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4yKSAqIDAuMDYsXG4gICAgICAgIDAsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24uc2V0KFxuICAgICAgICBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjkpICogMC4wMjIsXG4gICAgICAgIHJpdmVyWWF3LFxuICAgICAgICBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAxLjcpICogMC4wMjUsXG4gICAgICApO1xuXG4gICAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50cmFzaExpc3QpIHtcbiAgICAgICAgdC56ICs9IDUuNSAqIGR0O1xuICAgICAgICBpZiAodC56ID4gMTQpIHQueiAtPSA3NDtcbiAgICAgICAgdC5tZXNoLnBvc2l0aW9uLnNldChcbiAgICAgICAgICB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCh0LnopICsgdC54LFxuICAgICAgICAgIDAuMDYgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzICsgdC5ib2JQaGFzZSkgKiAwLjA4LFxuICAgICAgICAgIHQueixcbiAgICAgICAgKTtcbiAgICAgICAgdC5tZXNoLnJvdGF0aW9uLnkgKz0gZHQgKiAwLjg7XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IG9icyBvZiB0aGlzLm9ic3RhY2xlTGlzdCkge1xuICAgICAgICB0aGlzLnVwZGF0ZU9ic3RhY2xlVHJhbnNmb3JtKG9icyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGNhbVggPSBjZW50ZXJYICsgMi40ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC4zNSkgKiAwLjQ1O1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24uc2V0KGNhbVgsIDUuNywgMTAuOCk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5sb29rQXQoY2VudGVyWCArIDIuOCwgMS4zLCAtMTApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuZG9ja1BoYXNlID09PSAnbW9vcmVkX2dvYWwnKSB7XG4gICAgICAgIHRoaXMud29ybGQudXBkYXRlRW52aXJvbm1lbnQoZHQsIDAsIERPQ0tfTU9PUl9YLCA1LjIpO1xuICAgICAgICBjb25zdCBnb2FsRG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICAgICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooZ29hbERvY2ssIDApO1xuXG4gICAgICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICAgICAgY29uc3Qgcml2ZXJZYXcgPSB0aGlzLndvcmxkLmdldFJpdmVyWWF3KDApO1xuICAgICAgICB0aGlzLndvcmxkLmJvYXRHcm91cC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgY2VudGVyWCArIERPQ0tfTU9PUl9YLFxuICAgICAgICAgIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSkgKiAwLjA2LFxuICAgICAgICAgIDAsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnNldChcbiAgICAgICAgICBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjgpICogMC4wMixcbiAgICAgICAgICByaXZlcllhdyxcbiAgICAgICAgICBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAxLjYpICogMC4wMjIsXG4gICAgICAgICk7XG5cbiAgICAgICAgY29uc3QgdGFyZ2V0QW5nbGUgPSBNYXRoLmF0YW4odGhpcy53b3JsZC5nZXRSaXZlclNsb3BlKDApKSAqIDAuNTU7XG4gICAgICAgIHRoaXMuY2FtQW5nbGUgKz0gKHRhcmdldEFuZ2xlIC0gdGhpcy5jYW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDMuNSk7XG4gICAgICAgIGNvbnN0IGNhbVRhcmdldFggPSBjZW50ZXJYICsgMS44IC0gTWF0aC5zaW4odGhpcy5jYW1BbmdsZSkgKiAxMi4yO1xuICAgICAgICBjb25zdCBjYW1UYXJnZXRaID0gTWF0aC5jb3ModGhpcy5jYW1BbmdsZSkgKiAxMi4yO1xuICAgICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi54ICs9IChjYW1UYXJnZXRYIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueCkgKiBNYXRoLm1pbigxLCBkdCAqIDQpO1xuICAgICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55ICs9ICg2LjEgLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55KSAqIE1hdGgubWluKDEsIGR0ICogNCk7XG4gICAgICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnogKz0gKGNhbVRhcmdldFogLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi56KSAqIE1hdGgubWluKDEsIGR0ICogNCk7XG4gICAgICAgIHRoaXMud29ybGQuY2FtZXJhLmxvb2tBdChjZW50ZXJYICsgMi40LCAxLjUsIC01KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCA0LjUsIHRoaXMuc3RhdGUucGxheWVyLngpO1xuICAgICAgY29uc3QgY2VudGVyWCA9IHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKDApO1xuICAgICAgY29uc3Qgcml2ZXJZYXcgPSB0aGlzLndvcmxkLmdldFJpdmVyWWF3KDApO1xuICAgICAgY29uc3QgZGFtYWdlZCA9IHRoaXMuc3RhdGUuZmFpbFJlYXNvbiA9PT0gJ2JvYXRfZGVzdHJveWVkJztcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnBvc2l0aW9uLnNldChcbiAgICAgICAgY2VudGVyWCArIHRoaXMuc3RhdGUucGxheWVyLngsXG4gICAgICAgIChkYW1hZ2VkID8gLTAuMTIgOiAwKSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikgKiAoZGFtYWdlZCA/IDAuMDUgOiAwLjA4KSxcbiAgICAgICAgMCxcbiAgICAgICk7XG4gICAgICBjb25zdCB0YXJnZXRSb2xsID0gZGFtYWdlZCA/IDAuMjQgOiAwO1xuICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24ueiArPSAodGFyZ2V0Um9sbCAtIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnopICogTWF0aC5taW4oMSwgZHQgKiA0KTtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnkgKz0gKHJpdmVyWWF3IC0gdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDQpO1xuXG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGguYXRhbih0aGlzLndvcmxkLmdldFJpdmVyU2xvcGUoMCkpICogMC41NTtcbiAgICAgIHRoaXMuY2FtQW5nbGUgKz0gKHRhcmdldEFuZ2xlIC0gdGhpcy5jYW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDMuNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi5zZXQoXG4gICAgICAgIGNlbnRlclggKyB0aGlzLnN0YXRlLnBsYXllci54ICogMC40MiAtIE1hdGguc2luKHRoaXMuY2FtQW5nbGUpICogMTEuNCxcbiAgICAgICAgNi4zLFxuICAgICAgICBNYXRoLmNvcyh0aGlzLmNhbUFuZ2xlKSAqIDExLjQsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKC0xOCkgKiAwLjUgKyBjZW50ZXJYICogMC41LCAxLjAsIC0xNSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gLS0tIEFjdGl2ZSBHYW1lcGxheSAoZGVwYXJ0aW5nIC0+IGNydWlzaW5nIC0+IGRvY2tpbmcpIC0tLVxuICAgIGNvbnN0IHAgPSB0aGlzLnN0YXRlLnBsYXllcjtcbiAgICBpZiAocC5pbnZ1bG4gPiAwKSBwLmludnVsbiA9IE1hdGgubWF4KDAsIHAuaW52dWxuIC0gZHQpO1xuICAgIGlmICh0aGlzLnNsb3dUaW1lciA+IDApIHRoaXMuc2xvd1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zbG93VGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmRvY2tQaGFzZSA9PT0gJ2RvY2tpbmcnKSB7XG4gICAgICB0aGlzLmRvY2tUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IHUgPSBNYXRoLm1pbigxLCB0aGlzLmRvY2tUaW1lciAvIHRoaXMuZG9ja0R1cmF0aW9uKTtcbiAgICAgIGNvbnN0IGVhc2VPdXQgPSAxIC0gTWF0aC5wb3coMSAtIHUsIDIuMzUpO1xuICAgICAgY29uc3QgbmV3RGlzdCA9IHRoaXMuZG9ja1N0YXJ0RGlzdCAqICgxIC0gZWFzZU91dCk7XG4gICAgICBjb25zdCBkaXN0U3RlcCA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgLSBuZXdEaXN0KTtcbiAgICAgIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPSBuZXdEaXN0O1xuICAgICAgcC5zcGVlZCA9IGR0ID4gMCA/IGRpc3RTdGVwIC8gZHQgOiAwO1xuXG4gICAgICBjb25zdCBsYXRFYXNlID0gdSAqIHUgKiAoMyAtIDIgKiB1KTtcbiAgICAgIGNvbnN0IG5ld1ggPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLmRvY2tTdGFydFgsIERPQ0tfTU9PUl9YLCBsYXRFYXNlKTtcbiAgICAgIHAudnggPSBkdCA+IDAgPyAobmV3WCAtIHAueCkgLyBkdCA6IDA7XG4gICAgICBwLnggPSBuZXdYO1xuXG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCBwLnNwZWVkLCBwLngsIE1hdGgubWF4KDUuMiwgcC5zcGVlZCkpO1xuXG4gICAgICBjb25zdCBnb2FsRG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKGdvYWxEb2NrLCAtdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyk7XG5cbiAgICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICAgIGNvbnN0IHJpdmVyWWF3ID0gdGhpcy53b3JsZC5nZXRSaXZlcllhdygwKTtcbiAgICAgIGNvbnN0IGJvYXRXb3JsZFggPSBjZW50ZXJYICsgcC54O1xuICAgICAgY29uc3Qgc3RlZXJGYWN0b3IgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocC52eCAvIDE0LjUsIC0xLCAxKSAqICgxIC0gdSAqIDAuODUpO1xuICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucG9zaXRpb24uc2V0KGJvYXRXb3JsZFgsIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuOCkgKiAwLjA3LCAwKTtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnNldChcbiAgICAgICAgMC4wMiAqICgxIC0gdSkgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpICogMC4wMixcbiAgICAgICAgcml2ZXJZYXcgLSBzdGVlckZhY3RvciAqIDAuMjgsXG4gICAgICAgIC1zdGVlckZhY3RvciAqIDAuMjIsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5zZXRCb2F0Rmxhc2goMCk7XG5cbiAgICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYXNoTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCBpdGVtID0gdGhpcy50cmFzaExpc3RbaV07XG4gICAgICAgIGl0ZW0ueiArPSBNYXRoLm1heCg0LjUsIHAuc3BlZWQpICogZHQ7XG4gICAgICAgIGl0ZW0ubWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoaXRlbS56KSArIGl0ZW0ueCxcbiAgICAgICAgICAwLjA4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy42ICsgaXRlbS5ib2JQaGFzZSkgKiAwLjA5LFxuICAgICAgICAgIGl0ZW0ueixcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKGl0ZW0ueiA+IDE2KSB7XG4gICAgICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUoaXRlbS5tZXNoKTtcbiAgICAgICAgICB0aGlzLnRyYXNoTGlzdC5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3QgdGFyZ2V0Q2FtQW5nbGUgPSBNYXRoLmF0YW4odGhpcy53b3JsZC5nZXRSaXZlclNsb3BlKDApKSAqIDAuNTU7XG4gICAgICB0aGlzLmNhbUFuZ2xlICs9ICh0YXJnZXRDYW1BbmdsZSAtIHRoaXMuY2FtQW5nbGUpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgICAgY29uc3QgY2FtVGFyZ2V0WCA9IGNlbnRlclggKyBUSFJFRS5NYXRoVXRpbHMubGVycChwLnggKiAwLjQ0LCAzLjAsIHUpIC0gTWF0aC5zaW4odGhpcy5jYW1BbmdsZSkgKiAxMS4yO1xuICAgICAgY29uc3QgY2FtVGFyZ2V0WiA9IE1hdGguY29zKHRoaXMuY2FtQW5nbGUpICogMTEuMjtcbiAgICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnggKz0gKGNhbVRhcmdldFggLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi54KSAqIE1hdGgubWluKDEsIGR0ICogNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55ICs9IChUSFJFRS5NYXRoVXRpbHMubGVycCg2LjMsIDUuOSwgdSkgLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55KSAqIE1hdGgubWluKDEsIGR0ICogNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi56ICs9IChjYW1UYXJnZXRaIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueikgKiBNYXRoLm1pbigxLCBkdCAqIDUpO1xuICAgICAgY29uc3QgbG9va1ggPSBUSFJFRS5NYXRoVXRpbHMubGVycChcbiAgICAgICAgdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoLTIwKSAqIDAuNSArIChjZW50ZXJYICsgcC54ICogMC4yNCkgKiAwLjUsXG4gICAgICAgIGNlbnRlclggKyAzLjgsXG4gICAgICAgIHUsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KGxvb2tYLCBUSFJFRS5NYXRoVXRpbHMubGVycCgxLjAsIDEuNiwgdSksIFRIUkVFLk1hdGhVdGlscy5sZXJwKC0xNSwgLTYsIHUpKTtcblxuICAgICAgaWYgKHUgPj0gMSkge1xuICAgICAgICB0aGlzLnN0YXRlLmRpc3RhbmNlUmVtYWluaW5nID0gMDtcbiAgICAgICAgdGhpcy53b3JsZC5zZXRTY3JvbGxEaXN0YW5jZSh0aGlzLnN0YXRlLnRvdGFsRGlzdGFuY2UpO1xuICAgICAgICBwLnggPSBET0NLX01PT1JfWDtcbiAgICAgICAgcC52eCA9IDA7XG4gICAgICAgIHAuc3BlZWQgPSAwO1xuICAgICAgICB0aGlzLnN0YXRlLmRvY2tQaGFzZSA9ICdtb29yZWRfZ29hbCc7XG4gICAgICAgIGNvbnN0IHF1b3RhTWV0ID0gdGhpcy5zdGF0ZS5xdW90YU1ldDtcbiAgICAgICAgdGhpcy5maW5pc2hSdW4ocXVvdGFNZXQsIHF1b3RhTWV0ID8gJ25vbmUnIDogJ3F1b3RhX21pc3NlZCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbWF4TGF0U3BlZWQgPSAxNC41O1xuICAgIGxldCBzdGVlcklucHV0ID0gKHRoaXMua2V5cy5yaWdodCA/IDEgOiAwKSAtICh0aGlzLmtleXMubGVmdCA/IDEgOiAwKTtcbiAgICBpZiAoc3RlZXJJbnB1dCA9PT0gMCkge1xuICAgICAgc3RlZXJJbnB1dCA9IHRoaXMucG9sbEdhbWVwYWRBeGlzKCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuZG9ja1BoYXNlID09PSAnZGVwYXJ0aW5nJykge1xuICAgICAgdGhpcy5kZXBhcnRUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IHUgPSBNYXRoLm1pbigxLCB0aGlzLmRlcGFydFRpbWVyIC8gREVQQVJUX0RVUkFUSU9OKTtcbiAgICAgIGNvbnN0IHMgPSB1ICogdSAqICgzIC0gMiAqIHUpO1xuICAgICAgcC5zcGVlZCA9IGJhc2VTcGVlZCAqIHM7XG5cbiAgICAgIGNvbnN0IGRlc2lyZWRBdXRvWCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKERPQ0tfTU9PUl9YLCAxLjUsIHMpO1xuICAgICAgY29uc3QgYXV0b1Z4ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKChkZXNpcmVkQXV0b1ggLSBwLngpICogNC41LCAtOS41LCA0LjApO1xuXG4gICAgICBpZiAodSA+IDAuNDUgJiYgKHN0ZWVySW5wdXQgIT09IDAgfHwgKHRoaXMucG9pbnRlckFjdGl2ZSAmJiB0aGlzLnBvaW50ZXJUYXJnZXRYICE9PSBudWxsKSkpIHtcbiAgICAgICAgY29uc3QgcGxheWVyQmxlbmQgPSBNYXRoLm1pbigxLCAodSAtIDAuNDUpIC8gMC4zNSk7XG4gICAgICAgIGxldCBwbGF5ZXJWeCA9IDA7XG4gICAgICAgIGlmIChzdGVlcklucHV0ICE9PSAwKSB7XG4gICAgICAgICAgcGxheWVyVnggPSBzdGVlcklucHV0ICogbWF4TGF0U3BlZWQ7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5wb2ludGVyQWN0aXZlICYmIHRoaXMucG9pbnRlclRhcmdldFggIT09IG51bGwpIHtcbiAgICAgICAgICBwbGF5ZXJWeCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCgodGhpcy5wb2ludGVyVGFyZ2V0WCAtIHAueCkgKiA0LjIsIC1tYXhMYXRTcGVlZCwgbWF4TGF0U3BlZWQpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHRhcmdldFZ4ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoYXV0b1Z4LCBwbGF5ZXJWeCwgcGxheWVyQmxlbmQpO1xuICAgICAgICBwLnZ4ICs9ICh0YXJnZXRWeCAtIHAudngpICogTWF0aC5taW4oMSwgZHQgKiAxMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnZ4ICs9IChhdXRvVnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogOCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh1ID49IDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5kb2NrUGhhc2UgPSAnY3J1aXNpbmcnO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0YXJnZXRTcGVlZCA9IHRoaXMuc2xvd1RpbWVyID4gMCA/IFNMT1dFRF9TUEVFRCA6IGJhc2VTcGVlZDtcbiAgICAgIHAuc3BlZWQgKz0gKHRhcmdldFNwZWVkIC0gcC5zcGVlZCkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuXG4gICAgICBpZiAoc3RlZXJJbnB1dCAhPT0gMCkge1xuICAgICAgICBjb25zdCB0YXJnZXRWeCA9IHN0ZWVySW5wdXQgKiBtYXhMYXRTcGVlZDtcbiAgICAgICAgcC52eCArPSAodGFyZ2V0VnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogMTEpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBvaW50ZXJBY3RpdmUgJiYgdGhpcy5wb2ludGVyVGFyZ2V0WCAhPT0gbnVsbCkge1xuICAgICAgICBjb25zdCBkaWZmID0gdGhpcy5wb2ludGVyVGFyZ2V0WCAtIHAueDtcbiAgICAgICAgY29uc3QgZGVzaXJlZFZ4ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGRpZmYgKiA0LjIsIC1tYXhMYXRTcGVlZCwgbWF4TGF0U3BlZWQpO1xuICAgICAgICBwLnZ4ICs9IChkZXNpcmVkVnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogMTIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjAwMTIsIGR0KTtcbiAgICAgICAgaWYgKE1hdGguYWJzKHAudngpIDwgMC4wNSkgcC52eCA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbmVhclN0YXJ0RG9jayA9IHRoaXMud29ybGQuc3RhcnREb2NrT2JqPy52aXNpYmxlICYmIHRoaXMuc3RhcnREb2NrWiA+IC03LjUgJiYgdGhpcy5zdGFydERvY2taIDwgNy41O1xuICAgIGNvbnN0IG5lYXJHb2FsRG9jayA9IHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPCAzNjtcbiAgICBjb25zdCBtYXhSaWdodFggPSBuZWFyU3RhcnREb2NrIHx8IG5lYXJHb2FsRG9jayA/IERPQ0tfTU9PUl9YIDogUklWRVJfSEFMRl9XSURUSDtcbiAgICBwLnggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocC54ICsgcC52eCAqIGR0LCAtUklWRVJfSEFMRl9XSURUSCwgbWF4UmlnaHRYKTtcbiAgICBpZiAocC54IDw9IC1SSVZFUl9IQUxGX1dJRFRIICsgMC4wMSB8fCBwLnggPj0gbWF4UmlnaHRYIC0gMC4wMSkge1xuICAgICAgcC52eCAqPSAwLjQ7XG4gICAgfVxuXG4gICAgY29uc3QgZGlzdFN0ZXAgPSBwLnNwZWVkICogZHQ7XG4gICAgdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgLSBkaXN0U3RlcCk7XG5cbiAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCBwLnNwZWVkLCBwLngsIE1hdGgubWF4KDUuNSwgcC5zcGVlZCkpO1xuXG4gICAgaWYgKHRoaXMud29ybGQuc3RhcnREb2NrT2JqPy52aXNpYmxlKSB7XG4gICAgICB0aGlzLnN0YXJ0RG9ja1ogKz0gZGlzdFN0ZXA7XG4gICAgICBpZiAodGhpcy5zdGFydERvY2taID4gMjQpIHtcbiAgICAgICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0Wih0aGlzLndvcmxkLnN0YXJ0RG9ja09iaiwgdGhpcy5zdGFydERvY2taKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLm5leHRXYXZlRGlzdCAtPSBkaXN0U3RlcDtcbiAgICBpZiAodGhpcy5uZXh0V2F2ZURpc3QgPD0gMCkge1xuICAgICAgdGhpcy5zcGF3bk5leHRXYXZlKCk7XG4gICAgICB0aGlzLm5leHRXYXZlRGlzdCA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJyA/IDIyICsgTWF0aC5yYW5kb20oKSAqIDcgOiAyNSArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgIH1cblxuICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICBjb25zdCByaXZlcllhdyA9IHRoaXMud29ybGQuZ2V0Uml2ZXJZYXcoMCk7XG4gICAgY29uc3QgYm9hdFdvcmxkWCA9IGNlbnRlclggKyBwLng7XG4gICAgY29uc3QgYmFua1JhdGlvID0gcC52eCAvIG1heExhdFNwZWVkO1xuICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnBvc2l0aW9uLnNldChib2F0V29ybGRYLCBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjgpICogMC4wOSwgMCk7XG4gICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24uc2V0KFxuICAgICAgMC4wNCAqIChwLnNwZWVkIC8gYmFzZVNwZWVkKSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMSkgKiAwLjAyNSxcbiAgICAgIHJpdmVyWWF3IC0gYmFua1JhdGlvICogMC4yMixcbiAgICAgIC1iYW5rUmF0aW8gKiAwLjM0LFxuICAgICk7XG4gICAgdGhpcy53b3JsZC5zZXRCb2F0Rmxhc2gocC5pbnZ1bG4pO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPD0gMTQ1KSB7XG4gICAgICBjb25zdCBkb2NrID0gdGhpcy53b3JsZC5lbnN1cmVHb2FsRG9jaygpO1xuICAgICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooZG9jaywgLXRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYXNoTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgaXRlbSA9IHRoaXMudHJhc2hMaXN0W2ldO1xuICAgICAgaXRlbS56ICs9IGRpc3RTdGVwO1xuICAgICAgY29uc3Qgd29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoaXRlbS56KSArIGl0ZW0ueDtcbiAgICAgIGl0ZW0ubWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgIHdvcmxkWCxcbiAgICAgICAgMC4wOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuNiArIGl0ZW0uYm9iUGhhc2UpICogMC4wOSxcbiAgICAgICAgaXRlbS56LFxuICAgICAgKTtcbiAgICAgIGl0ZW0ubWVzaC5yb3RhdGlvbi55ICs9IGR0ICogMS4xO1xuXG4gICAgICBpZiAoIWl0ZW0uY29sbGVjdGVkICYmIE1hdGguYWJzKGl0ZW0ueiArIDEuMCkgPCAyLjIgJiYgTWF0aC5hYnMoaXRlbS54IC0gcC54KSA8IDIuMjUpIHtcbiAgICAgICAgaXRlbS5jb2xsZWN0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm9uQ29sbGVjdFRyYXNoKGl0ZW0pO1xuICAgICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZShpdGVtLm1lc2gpO1xuICAgICAgICB0aGlzLnRyYXNoTGlzdC5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXRlbS56ID4gMTYpIHtcbiAgICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUoaXRlbS5tZXNoKTtcbiAgICAgICAgdGhpcy50cmFzaExpc3Quc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLm9ic3RhY2xlTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgb2JzID0gdGhpcy5vYnN0YWNsZUxpc3RbaV07XG4gICAgICBvYnMueiArPSBkaXN0U3RlcDtcbiAgICAgIHRoaXMudXBkYXRlT2JzdGFjbGVUcmFuc2Zvcm0ob2JzKTtcblxuICAgICAgaWYgKCFvYnMuaGl0ICYmIHAuaW52dWxuIDw9IDAgJiYgTWF0aC5hYnMob2JzLnopIDwgb2JzLmhpdEhhbGZaICYmIE1hdGguYWJzKG9icy54IC0gcC54KSA8IG9icy5oaXRIYWxmWCkge1xuICAgICAgICBvYnMuaGl0ID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5vbkhpdE9ic3RhY2xlKG9icyk7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmR1cmFiaWxpdHkgPD0gMCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAob2JzLnogPiA1LjApIHtcbiAgICAgICAgY29uc3QgZmFkZSA9IE1hdGgubWF4KDAsIDEgLSAob2JzLnogLSA1LjApIC8gMy41KTtcbiAgICAgICAgb2JzLm1lc2guc2NhbGUuc2V0U2NhbGFyKGZhZGUpO1xuICAgICAgfVxuXG4gICAgICBpZiAob2JzLnogPiA4LjUpIHtcbiAgICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUob2JzLm1lc2gpO1xuICAgICAgICB0aGlzLm9ic3RhY2xlTGlzdC5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3Qgc2hha2VYID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNjUgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC40NSkgOiAwO1xuICAgIGNvbnN0IHNoYWtlWSA9IHRoaXMuc2hha2VUaW1lciA+IDAgPyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ1ICogKHRoaXMuc2hha2VUaW1lciAvIDAuNDUpIDogMDtcbiAgICBjb25zdCB0YXJnZXRDYW1BbmdsZSA9IE1hdGguYXRhbih0aGlzLndvcmxkLmdldFJpdmVyU2xvcGUoMCkpICogMC41ODtcbiAgICB0aGlzLmNhbUFuZ2xlICs9ICh0YXJnZXRDYW1BbmdsZSAtIHRoaXMuY2FtQW5nbGUpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgIGNvbnN0IGNhbVRhcmdldFggPSBjZW50ZXJYICsgcC54ICogMC40NCAtIE1hdGguc2luKHRoaXMuY2FtQW5nbGUpICogMTEuNDtcbiAgICBjb25zdCBjYW1UYXJnZXRaID0gTWF0aC5jb3ModGhpcy5jYW1BbmdsZSkgKiAxMS40O1xuICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnggKz0gKGNhbVRhcmdldFggLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi54KSAqIE1hdGgubWluKDEsIGR0ICogNyk7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueSArPSAoNi4zIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDUpICsgc2hha2VZO1xuICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnogKz0gKGNhbVRhcmdldFogLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi56KSAqIE1hdGgubWluKDEsIGR0ICogNyk7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueCArPSBzaGFrZVg7XG4gICAgY29uc3QgbG9va0FoZWFkWCA9IHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKC0yMikgKiAwLjUyICsgKGNlbnRlclggKyBwLnggKiAwLjI0KSAqIDAuNDg7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KGxvb2tBaGVhZFgsIDEuMCwgLTE2KTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmRpc3RhbmNlUmVtYWluaW5nIDw9IERPQ0tfQVBQUk9BQ0hfRElTVCkge1xuICAgICAgdGhpcy5iZWdpbkdvYWxEb2NraW5nKCk7XG4gICAgfVxuXG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU9ic3RhY2xlVHJhbnNmb3JtKG9iczogT2JzdGFjbGVFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBib2JZID1cbiAgICAgIG9icy5raW5kID09PSAncml2ZXJfYnVveSdcbiAgICAgICAgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjggKyBvYnMuZm9hbVBoYXNlKSAqIDAuMDhcbiAgICAgICAgOiBvYnMua2luZCA9PT0gJ21vb3JlZF9iYXJnZSdcbiAgICAgICAgICA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSArIG9icy5mb2FtUGhhc2UpICogMC4wNVxuICAgICAgICAgIDogMDtcbiAgICBvYnMubWVzaC5wb3NpdGlvbi5zZXQodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgob2JzLnopICsgb2JzLngsIGJvYlksIG9icy56KTtcbiAgICBvYnMubWVzaC5yb3RhdGlvbi55ID0gdGhpcy53b3JsZC5nZXRSaXZlcllhdyhvYnMueikgKyBvYnMueWF3T2Zmc2V0O1xuICAgIGlmIChvYnMua2luZCA9PT0gJ3JpdmVyX2J1b3knKSB7XG4gICAgICBvYnMubWVzaC5yb3RhdGlvbi56ID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4xICsgb2JzLmZvYW1QaGFzZSkgKiAwLjA5O1xuICAgICAgb2JzLm1lc2gucm90YXRpb24ueCA9IE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDEuNyArIG9icy5mb2FtUGhhc2UpICogMC4wNjtcbiAgICB9IGVsc2UgaWYgKG9icy5raW5kID09PSAnbW9vcmVkX2JhcmdlJykge1xuICAgICAgb2JzLm1lc2gucm90YXRpb24ueiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNiArIG9icy5mb2FtUGhhc2UpICogMC4wMzU7XG4gICAgICBvYnMubWVzaC5yb3RhdGlvbi54ID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMS4zICsgb2JzLmZvYW1QaGFzZSkgKiAwLjAyO1xuICAgIH1cbiAgICB0aGlzLmFuaW1hdGVPYnN0YWNsZUZvYW0ob2JzKTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZU9ic3RhY2xlRm9hbShvYnM6IE9ic3RhY2xlRW50aXR5KTogdm9pZCB7XG4gICAgY29uc3QgZm9hbVJpbmdzID0gb2JzLm1lc2gudXNlckRhdGEuZm9hbVJpbmdzIGFzXG4gICAgICB8IEFycmF5PHsgbWVzaDogVEhSRUUuTWVzaDsgYmFzZVNjYWxlWDogbnVtYmVyOyBiYXNlU2NhbGVZOiBudW1iZXIgfT5cbiAgICAgIHwgdW5kZWZpbmVkO1xuICAgIGlmICghZm9hbVJpbmdzKSByZXR1cm47XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBmb2FtUmluZ3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHJpbmcgPSBmb2FtUmluZ3NbaV07XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAoMy4yIC0gaSAqIDAuNykgKyBvYnMuZm9hbVBoYXNlICsgaSAqIDEuNCkgKiAoMC4wNDUgKyBpICogMC4wMik7XG4gICAgICByaW5nLm1lc2guc2NhbGUuc2V0KHJpbmcuYmFzZVNjYWxlWCAqIHB1bHNlLCByaW5nLmJhc2VTY2FsZVkgKiBwdWxzZSwgMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbkNvbGxlY3RUcmFzaChpdGVtOiBUcmFzaEVudGl0eSk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuY29tYm8gKz0gMTtcbiAgICB0aGlzLnN0YXRlLnRyYXNoQ29sbGVjdGVkW2l0ZW0ua2luZF0gKz0gMTtcbiAgICB0aGlzLnN0YXRlLnRyYXNoQ29sbGVjdGVkVG90YWwgKz0gMTtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IGl0ZW0ucG9pbnRzO1xuXG4gICAgY29uc3QganVzdE1ldFF1b3RhID0gIXRoaXMuc3RhdGUucXVvdGFNZXQgJiYgdGhpcy5zdGF0ZS50cmFzaENvbGxlY3RlZFRvdGFsID49IHRoaXMuc3RhdGUudHJhc2hRdW90YTtcbiAgICBpZiAoanVzdE1ldFF1b3RhKSB7XG4gICAgICB0aGlzLnN0YXRlLnF1b3RhTWV0ID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlQaWNrdXAoaXRlbS5raW5kLCB0aGlzLnN0YXRlLmNvbWJvKTtcbiAgICBjb25zdCBpdGVtV29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoaXRlbS56KSArIGl0ZW0ueDtcbiAgICBjb25zdCB3b3JsZFBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKGl0ZW1Xb3JsZFgsIDEuMiwgaXRlbS56KTtcbiAgICB0aGlzLndvcmxkLnNwYXduUGlja3VwQnVyc3Qod29ybGRQb3MsIGl0ZW0ua2luZCk7XG5cbiAgICBjb25zdCBib2F0V29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCkgKyB0aGlzLnN0YXRlLnBsYXllci54O1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMud29ybGQucHJvamVjdFRvU2NyZWVuKG5ldyBUSFJFRS5WZWN0b3IzKGJvYXRXb3JsZFgsIDIuMiwgLTAuNSkpO1xuICAgIHRoaXMudWkuc3Bhd25Qb3B1cCh7XG4gICAgICB0ZXh0OiBgKyR7aXRlbS5wb2ludHN9YCxcbiAgICAgIGtpbmQ6IGl0ZW0ua2luZCxcbiAgICAgIHNjcmVlblg6IHNjcmVlbi54LFxuICAgICAgc2NyZWVuWTogc2NyZWVuLnksXG4gICAgfSk7XG5cbiAgICBpZiAoanVzdE1ldFF1b3RhKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaWNrdXAoJ3RpcmUnLCA2KTtcbiAgICAgIHRoaXMudWkuc3Bhd25Qb3B1cCh7XG4gICAgICAgIHRleHQ6ICdcdTMwQ0VcdTMwRUJcdTMwREVcdTkwNTRcdTYyMTBcdUZGMDEnLFxuICAgICAgICBraW5kOiAncXVvdGEnLFxuICAgICAgICBzY3JlZW5YOiBzY3JlZW4ueCxcbiAgICAgICAgc2NyZWVuWTogTWF0aC5tYXgoOTYsIHNjcmVlbi55IC0gNDYpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbkhpdE9ic3RhY2xlKG9iczogT2JzdGFjbGVFbnRpdHkpOiB2b2lkIHtcbiAgICBjb25zdCBwID0gdGhpcy5zdGF0ZS5wbGF5ZXI7XG4gICAgcC5pbnZ1bG4gPSAxLjY1O1xuICAgIHRoaXMuc2xvd1RpbWVyID0gMS40NTtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwLjQ1O1xuICAgIHRoaXMuc3RhdGUuY29tYm8gPSAwO1xuICAgIHRoaXMuc3RhdGUuZHVyYWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZHVyYWJpbGl0eSAtIE9CU1RBQ0xFX0RBTUFHRSk7XG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9IE1hdGguY2VpbCh0aGlzLnN0YXRlLmR1cmFiaWxpdHkgLyBPQlNUQUNMRV9EQU1BR0UpO1xuXG4gICAgY29uc3QgcHVzaERpciA9IHAueCA+PSBvYnMueCA/IDEgOiAtMTtcbiAgICBwLnZ4ID0gcHVzaERpciAqIDExLjU7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlIaXQoKTtcbiAgICB0aGlzLnVpLmZsYXNoRHVyYWJpbGl0eURhbWFnZSgpO1xuICAgIGNvbnN0IGJvYXRXb3JsZFggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKSArIHAueDtcbiAgICB0aGlzLndvcmxkLnNwYXduU3BsYXNoQnVyc3QobmV3IFRIUkVFLlZlY3RvcjMoYm9hdFdvcmxkWCwgMC41LCAtMC42KSk7XG5cbiAgICBsZXQgaGl0VGV4dCA9IGBcdTMwQUNcdTMwQzRcdTMwRjNcdUZGMDEgXHU4MDEwXHU0RTQ1LSR7T0JTVEFDTEVfREFNQUdFfWA7XG4gICAgaWYgKG9icy5raW5kID09PSAnc2FuZGJhcicpIGhpdFRleHQgPSBgXHU1RUE3XHU3OTAxXHVGRjAxIFx1ODAxMFx1NEU0NS0ke09CU1RBQ0xFX0RBTUFHRX1gO1xuICAgIGVsc2UgaWYgKG9icy5raW5kID09PSAnYnJpZGdlX3BpZXInKSBoaXRUZXh0ID0gYFx1NkE0Qlx1ODExQVx1MzA2Qlx1ODg1RFx1N0E4MVx1RkYwMSBcdTgwMTBcdTRFNDUtJHtPQlNUQUNMRV9EQU1BR0V9YDtcbiAgICBlbHNlIGlmIChvYnMua2luZCA9PT0gJ3JpdmVyX2J1b3knKSBoaXRUZXh0ID0gYFx1MzBENlx1MzBBNFx1MzA2Qlx1ODg1RFx1N0E4MVx1RkYwMSBcdTgwMTBcdTRFNDUtJHtPQlNUQUNMRV9EQU1BR0V9YDtcbiAgICBlbHNlIGlmIChvYnMua2luZCA9PT0gJ21vb3JlZF9iYXJnZScpIGhpdFRleHQgPSBgXHU0RjVDXHU2OTZEXHU4MjM5XHUzMDZCXHU4ODVEXHU3QTgxXHVGRjAxIFx1ODAxMFx1NEU0NS0ke09CU1RBQ0xFX0RBTUFHRX1gO1xuXG4gICAgY29uc3Qgc2NyZWVuID0gdGhpcy53b3JsZC5wcm9qZWN0VG9TY3JlZW4obmV3IFRIUkVFLlZlY3RvcjMoYm9hdFdvcmxkWCwgMi41LCAwKSk7XG4gICAgdGhpcy51aS5zcGF3blBvcHVwKHtcbiAgICAgIHRleHQ6IGhpdFRleHQsXG4gICAgICBraW5kOiAnaGl0JyxcbiAgICAgIHNjcmVlblg6IHNjcmVlbi54LFxuICAgICAgc2NyZWVuWTogc2NyZWVuLnksXG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5kdXJhYmlsaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKGZhbHNlLCAnYm9hdF9kZXN0cm95ZWQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJ1bihjbGVhcmVkOiBib29sZWFuLCBmYWlsUmVhc29uOiBGYWlsUmVhc29uID0gJ25vbmUnKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc3RhdGUuY2xlYXJlZCA9IGNsZWFyZWQ7XG4gICAgdGhpcy5zdGF0ZS5mYWlsUmVhc29uID0gY2xlYXJlZCA/ICdub25lJyA6IGZhaWxSZWFzb247XG4gICAgdGhpcy53b3JsZC5zZXRCb2F0Rmxhc2goMCk7XG5cbiAgICBpZiAoY2xlYXJlZCkge1xuICAgICAgdGhpcy5zdGF0ZS5kb2NrUGhhc2UgPSAnbW9vcmVkX2dvYWwnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5R29hbCgpO1xuICAgICAgY29uc3QgZ29hbERvY2sgPSB0aGlzLndvcmxkLmVuc3VyZUdvYWxEb2NrKCk7XG4gICAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0Wihnb2FsRG9jaywgMCk7XG4gICAgICB0aGlzLndvcmxkLnNwYXduR29hbENvbmZldHRpKHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKDApICsgRE9DS19NT09SX1gpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAoZmFpbFJlYXNvbiA9PT0gJ3F1b3RhX21pc3NlZCcpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5kb2NrUGhhc2UgPSAnbW9vcmVkX2dvYWwnO1xuICAgICAgICBjb25zdCBnb2FsRG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICAgICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooZ29hbERvY2ssIDApO1xuICAgICAgfVxuICAgICAgdGhpcy5hdWRpby5wbGF5R2FtZU92ZXIoKTtcbiAgICB9XG5cbiAgICBjb25zdCBzdGFnZUlkID0gdGhpcy5zdGF0ZS5zdGFnZUlkO1xuICAgIGlmICh0aGlzLnN0YXRlLnNjb3JlID4gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzW3N0YWdlSWRdKSB7XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZXNbc3RhZ2VJZF0gPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgY29uc3Qga2V5ID1cbiAgICAgICAgc3RhZ2VJZCA9PT0gJ25hdHVyZSdcbiAgICAgICAgICA/ICdoaWdoX3Njb3JlJ1xuICAgICAgICAgIDogc3RhZ2VJZCA9PT0gJ3Jlc2lkZW50aWFsJ1xuICAgICAgICAgICAgPyAnaGlnaF9zY29yZV9yZXNpZGVudGlhbCdcbiAgICAgICAgICAgIDogJ2hpZ2hfc2NvcmVfdXJiYW4nO1xuICAgICAgdm9pZCBzYXZlU2V0dGluZyhrZXksIHRoaXMuc3RhdGUuc2NvcmUpO1xuICAgIH1cblxuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRzKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnRjMnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy51aS50b2dnbGVGcHNWaXNpYmxlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGUuY29kZSA9PT0gJ0tleUEnKSB7XG4gICAgICAgIHRoaXMua2V5cy5sZWZ0ID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZS5jb2RlID09PSAnS2V5RCcpIHtcbiAgICAgICAgdGhpcy5rZXlzLnJpZ2h0ID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSBpZiAoKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpICYmIHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpKCk7XG4gICAgICAgIHRoaXMuc3RhcnRSdW4oKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXl1cCcsIChlKSA9PiB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnQXJyb3dMZWZ0JyB8fCBlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICB0aGlzLmtleXMubGVmdCA9IGZhbHNlO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLmtleXMucmlnaHQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IHVwZGF0ZVBvaW50ZXJUYXJnZXQgPSAoY2xpZW50WDogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBub3JtID0gKGNsaWVudFggLyBNYXRoLm1heCgxLCB3aW5kb3cuaW5uZXJXaWR0aCkpICogMiAtIDE7XG4gICAgICB0aGlzLnBvaW50ZXJUYXJnZXRYID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKG5vcm0gKiAoUklWRVJfSEFMRl9XSURUSCArIDEuMiksIC1SSVZFUl9IQUxGX1dJRFRILCBSSVZFUl9IQUxGX1dJRFRIKTtcbiAgICB9O1xuXG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSB0cnVlO1xuICAgICAgdXBkYXRlUG9pbnRlclRhcmdldChlLmNsaWVudFgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5wb2ludGVyQWN0aXZlIHx8IHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHVwZGF0ZVBvaW50ZXJUYXJnZXQoZS5jbGllbnRYKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZFBvaW50ZXIgPSAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMucG9pbnRlclRhcmdldFggPSBudWxsO1xuICAgIH07XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZFBvaW50ZXIpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kUG9pbnRlcik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRMaWZlY3ljbGUoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLndvcmxkLnJlc2l6ZSgpKTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgfSk7XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRnBzQ291bnRlcihub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5mcHNJbml0aWFsaXplZCkge1xuICAgICAgdGhpcy5mcHNJbml0aWFsaXplZCA9IHRydWU7XG4gICAgICB0aGlzLmZwc1NhbXBsZVN0YXJ0ID0gbm93O1xuICAgICAgdGhpcy5mcHNGcmFtZUNvdW50ID0gMDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmZwc0ZyYW1lQ291bnQgKz0gMTtcbiAgICBjb25zdCBlbGFwc2VkTXMgPSBub3cgLSB0aGlzLmZwc1NhbXBsZVN0YXJ0O1xuICAgIGlmIChlbGFwc2VkTXMgPj0gMjUwKSB7XG4gICAgICBjb25zdCBmcHMgPSAodGhpcy5mcHNGcmFtZUNvdW50ICogMTAwMCkgLyBlbGFwc2VkTXM7XG4gICAgICB0aGlzLnVpLnVwZGF0ZUZwcyhmcHMpO1xuICAgICAgdGhpcy5mcHNTYW1wbGVTdGFydCA9IG5vdztcbiAgICAgIHRoaXMuZnBzRnJhbWVDb3VudCA9IDA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcpIHJldHVybjtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gICAgdGhpcy51cGRhdGVGcHNDb3VudGVyKG5vdyk7XG4gICAgdGhpcy50aW1lci51cGRhdGUobm93KTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHRoaXMudGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCAmJiBkdCA+IDApIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMud29ybGQucmVuZGVyKCk7XG4gIH07XG5cbiAgcHVibGljIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBIb3dsLCBIb3dsZXIgfSBmcm9tICdob3dsZXInO1xuaW1wb3J0IHR5cGUgeyBUcmFzaEtpbmQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEF1ZGlvTWFuYWdlciB7XG4gIHByaXZhdGUgYmdtOiBIb3dsO1xuICBwcml2YXRlIHJhaW5Mb29wOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDEwOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDIwOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDUwOiBIb3dsO1xuICBwcml2YXRlIHNmeEhpdDogSG93bDtcbiAgcHJpdmF0ZSBzZnhHb2FsOiBIb3dsO1xuICBwcml2YXRlIHNmeEdhbWVPdmVyOiBIb3dsO1xuICBwcml2YXRlIHNmeFVpOiBIb3dsO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWluQWN0aXZlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5iZ20gPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbV9yaXZlci5tcDMnXSxcbiAgICAgIGxvb3A6IHRydWUsXG4gICAgICB2b2x1bWU6IDAuMzQsXG4gICAgICBwcmVsb2FkOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMucmFpbkxvb3AgPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9yYWluX2xvb3Aud2F2J10sXG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjI2LFxuICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDEwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfMTAud2F2J10sIHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDIwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfMjAud2F2J10sIHZvbHVtZTogMC43MiB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDUwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfNTAud2F2J10sIHZvbHVtZTogMC44IH0pO1xuICAgIHRoaXMuc2Z4SGl0ID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9oaXQud2F2J10sIHZvbHVtZTogMC43OCB9KTtcbiAgICB0aGlzLnNmeEdvYWwgPSBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vc2Z4X2dvYWwud2F2J10sIHZvbHVtZTogMC44IH0pO1xuICAgIHRoaXMuc2Z4R2FtZU92ZXIgPSBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdiddLCB2b2x1bWU6IDAuNzUgfSk7XG4gICAgdGhpcy5zZnhVaSA9IG5ldyBIb3dsKHsgc3JjOiBbJ2Fzc2V0cy9hdWRpby9zZnhfdWkud2F2J10sIHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIGlmICghdGhpcy5tdXRlZCAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1JhaW5Mb29wKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmFpbkFtYmllbmNlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmFpbkFjdGl2ZSA9IGFjdGl2ZTtcbiAgICB0aGlzLnN5bmNSYWluTG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUmFpbkxvb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucmFpbkFjdGl2ZSAmJiB0aGlzLnVubG9ja2VkICYmICF0aGlzLm11dGVkKSB7XG4gICAgICBpZiAoIXRoaXMucmFpbkxvb3AucGxheWluZygpKSB7XG4gICAgICAgIHRoaXMucmFpbkxvb3AucGxheSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5yYWluTG9vcC5wbGF5aW5nKCkpIHtcbiAgICAgIHRoaXMucmFpbkxvb3Auc3RvcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZWQgPSBtdXRlZDtcbiAgICBIb3dsZXIubXV0ZSh0aGlzLm11dGVkKTtcbiAgICBpZiAoIXRoaXMubXV0ZWQgJiYgdGhpcy51bmxvY2tlZCAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1JhaW5Mb29wKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldE11dGVkKCF0aGlzLm11dGVkKTtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaWNrdXAoa2luZDogVHJhc2hLaW5kLCBjb21ibzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkIHx8IHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICBjb25zdCBob3dsID1cbiAgICAgIGtpbmQgPT09ICd0aXJlJ1xuICAgICAgICA/IHRoaXMuc2Z4UGlja3VwNTBcbiAgICAgICAgOiBraW5kID09PSAnY2FuJ1xuICAgICAgICAgID8gdGhpcy5zZnhQaWNrdXAyMFxuICAgICAgICAgIDogdGhpcy5zZnhQaWNrdXAxMDtcbiAgICBjb25zdCBpZCA9IGhvd2wucGxheSgpO1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjM2LCAxLjAgKyBNYXRoLm1heCgwLCBjb21ibyAtIDEpICogMC4wNDUpO1xuICAgIGhvd2wucmF0ZShyYXRlLCBpZCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUhpdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMuc2Z4SGl0LnBsYXkoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5R29hbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMuc2Z4R29hbC5wbGF5KCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgdGhpcy5zZnhHYW1lT3Zlci5wbGF5KCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgdGhpcy5zZnhVaS5wbGF5KCk7XG4gIH1cbn1cbiIsICJjb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5mdW5jdGlvbiBnZXRTdG9yYWdlQnJpZGdlKCkge1xuICByZXR1cm4gKHdpbmRvdyBhcyB1bmtub3duIGFzIHsgcGlsbG93Zm9ydD86IHsgc3RvcmFnZT86IHtcbiAgICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gICAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gICAgb25BdXRvU2F2ZT8oY2I6IChyZWFzb246IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB2b2lkLCBvcHRzPzogeyBpbnRlcnZhbE1zPzogbnVtYmVyIH0pOiAoKSA9PiB2b2lkO1xuICB9IH0gfSkucGlsbG93Zm9ydD8uc3RvcmFnZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTZXR0aW5nPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFN0b3JhZ2VCcmlkZ2UoKTtcbiAgaWYgKHN0b3JhZ2UpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgICBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKGRlZmF1bHRWYWx1ZSksIDgwMCkpLFxuICAgICAgXSk7XG4gICAgICByZXR1cm4gdmFsICE9PSBudWxsICYmIHZhbCAhPT0gdW5kZWZpbmVkID8gdmFsIDogZGVmYXVsdFZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oYHJpdmVyX2NydWlzZV8ke2tleX1gKTtcbiAgICBpZiAocmF3ICE9PSBudWxsKSByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgd2l0aG91dCBwaWxsb3dmb3J0IGJyaWRnZVxuICB9XG4gIHJldHVybiBtZW1vcnlGYWxsYmFjay5oYXMoa2V5KSA/IChtZW1vcnlGYWxsYmFjay5nZXQoa2V5KSBhcyBUKSA6IGRlZmF1bHRWYWx1ZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTZXR0aW5nPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8dm9pZD4ge1xuICBtZW1vcnlGYWxsYmFjay5zZXQoa2V5LCB2YWx1ZSk7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRTdG9yYWdlQnJpZGdlKCk7XG4gIGlmIChzdG9yYWdlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHRyYW5zaWVudCBzdG9yYWdlIGVycm9yc1xuICAgIH1cbiAgICByZXR1cm47XG4gIH1cbiAgdHJ5IHtcbiAgICB3aW5kb3cubG9jYWxTdG9yYWdlLnNldEl0ZW0oYHJpdmVyX2NydWlzZV8ke2tleX1gLCBKU09OLnN0cmluZ2lmeSh2YWx1ZSkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgc2FuZGJveCBTZWN1cml0eUVycm9yXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoZ2V0UGF5bG9hZDogKCkgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFN0b3JhZ2VCcmlkZ2UoKTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGdldFBheWxvYWQsIHsgaW50ZXJ2YWxNczogMTAwMDAgfSk7XG4gIH1cbiAgcmV0dXJuICgpID0+IHt9O1xufVxuIiwgImV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcblxuZXhwb3J0IHR5cGUgU3RhZ2VJZCA9ICduYXR1cmUnIHwgJ3Jlc2lkZW50aWFsJyB8ICd1cmJhbic7XG5cbmV4cG9ydCB0eXBlIFdlYXRoZXJJZCA9ICdzdW5ueScgfCAnc3Vuc2V0JyB8ICduaWdodCcgfCAncmFpbic7XG5cbmV4cG9ydCB0eXBlIERvY2tQaGFzZSA9ICdtb29yZWRfc3RhcnQnIHwgJ2RlcGFydGluZycgfCAnY3J1aXNpbmcnIHwgJ2RvY2tpbmcnIHwgJ21vb3JlZF9nb2FsJztcblxuZXhwb3J0IHR5cGUgVHJhc2hLaW5kID0gJ2JvdHRsZScgfCAnY2FuJyB8ICd0aXJlJztcblxuZXhwb3J0IHR5cGUgT2JzdGFjbGVLaW5kID0gJ3JvY2tfcmVlZicgfCAnc2FuZGJhcicgfCAnYnJpZGdlX3BpZXInIHwgJ3JpdmVyX2J1b3knIHwgJ21vb3JlZF9iYXJnZSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2VhdGhlckNvbmZpZyB7XG4gIGlkOiBXZWF0aGVySWQ7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGZ1bGxMYWJlbDogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgV0VBVEhFUl9JRFM6IHJlYWRvbmx5IFdlYXRoZXJJZFtdID0gWydzdW5ueScsICdzdW5zZXQnLCAnbmlnaHQnLCAncmFpbiddO1xuXG5leHBvcnQgY29uc3QgV0VBVEhFUlM6IFJlY29yZDxXZWF0aGVySWQsIFdlYXRoZXJDb25maWc+ID0ge1xuICBzdW5ueTogeyBpZDogJ3N1bm55JywgbGFiZWw6ICdcdTY2NzRcdTMwOEMnLCBmdWxsTGFiZWw6ICdcdTY2NzRcdTMwOENcdTMwRkJcdTY2M0MnIH0sXG4gIHN1bnNldDogeyBpZDogJ3N1bnNldCcsIGxhYmVsOiAnXHU1OTE1XHU2NkFFXHUzMDhDJywgZnVsbExhYmVsOiAnXHU1OTE1XHU2NkFFXHUzMDhDJyB9LFxuICBuaWdodDogeyBpZDogJ25pZ2h0JywgbGFiZWw6ICdcdTU5MUMnLCBmdWxsTGFiZWw6ICdcdTU5MUMnIH0sXG4gIHJhaW46IHsgaWQ6ICdyYWluJywgbGFiZWw6ICdcdTk2RTgnLCBmdWxsTGFiZWw6ICdcdTk2RTgnIH0sXG59O1xuXG5leHBvcnQgdHlwZSBGYWlsUmVhc29uID0gJ25vbmUnIHwgJ2JvYXRfZGVzdHJveWVkJyB8ICdxdW90YV9taXNzZWQnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0YWdlQ29uZmlnIHtcbiAgaWQ6IFN0YWdlSWQ7XG4gIGluZGV4OiBudW1iZXI7XG4gIG5hbWU6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgc2hvcnRMYWJlbDogc3RyaW5nO1xuICBzdWJ0aXRsZTogc3RyaW5nO1xuICBvYnN0YWNsZUxlZ2VuZDogc3RyaW5nO1xuICBjb3Vyc2VEaXN0YW5jZTogbnVtYmVyO1xuICBiYXNlU3BlZWQ6IG51bWJlcjtcbiAgbWluUXVvdGE6IG51bWJlcjtcbiAgbWF4UXVvdGE6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNvbnN0IFNUQUdFUzogUmVjb3JkPFN0YWdlSWQsIFN0YWdlQ29uZmlnPiA9IHtcbiAgbmF0dXJlOiB7XG4gICAgaWQ6ICduYXR1cmUnLFxuICAgIGluZGV4OiAxLFxuICAgIG5hbWU6ICdcdTgxRUFcdTcxMzZcdTMwNkVcdTVEREQnLFxuICAgIGxhYmVsOiAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4MVx1RkYxQVx1ODFFQVx1NzEzNlx1MzA2RVx1NURERCcsXG4gICAgc2hvcnRMYWJlbDogJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCODEnLFxuICAgIHN1YnRpdGxlOiAnXHUzMENFXHUzMEVCXHUzMERFXHU1MjA2XHUzMDZFXHUzMDU0XHUzMDdGXHUzMDkyXHU5NkM2XHUzMDgxXHUzMDZBXHUzMDRDXHUzMDg5XHUzMDAxXHU1Q0E5XHU1ODM0XHUzMDg0XHU0RTJEXHU2RDMyXHUzMDkyXHUzMDg4XHUzMDUxXHUzMDY2XHUzMEI0XHUzMEZDXHUzMEVCXHUzMDkyXHU3NkVFXHU2MzA3XHUzMDVEXHUzMDQ2XHVGRjAxJyxcbiAgICBvYnN0YWNsZUxlZ2VuZDogJ1x1NUNBOVx1NTgzNFx1MzBGQlx1NEUyRFx1NkQzMicsXG4gICAgY291cnNlRGlzdGFuY2U6IDEyMDAsXG4gICAgYmFzZVNwZWVkOiAyMi41LFxuICAgIG1pblF1b3RhOiAyMCxcbiAgICBtYXhRdW90YTogMzUsXG4gIH0sXG4gIHJlc2lkZW50aWFsOiB7XG4gICAgaWQ6ICdyZXNpZGVudGlhbCcsXG4gICAgaW5kZXg6IDIsXG4gICAgbmFtZTogJ1x1NEY0Rlx1NUI4NVx1ODg1N1x1MzA2RVx1NURERCcsXG4gICAgbGFiZWw6ICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjgyXHVGRjFBXHU0RjRGXHU1Qjg1XHU4ODU3XHUzMDZFXHU1REREJyxcbiAgICBzaG9ydExhYmVsOiAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4MicsXG4gICAgc3VidGl0bGU6ICdcdTRGNEZcdTVCODVcdTg4NTdcdTMwNkVcdTVERERcdTMwOTJcdTMwQUZcdTMwRUJcdTMwRkNcdTMwQkFcdUZGMDFcdTZBNEJcdTgxMUFcdTMwODRcdTMwRDZcdTMwQTRcdTMwOTJcdTMwODhcdTMwNTFcdTMwNjZcdTMwQ0VcdTMwRUJcdTMwREVcdTUyMDZcdTMwNkVcdTMwNTRcdTMwN0ZcdTMwOTJcdTU2REVcdTUzQ0VcdTMwNTdcdTMwODhcdTMwNDZcdUZGMDEnLFxuICAgIG9ic3RhY2xlTGVnZW5kOiAnXHU2QTRCXHU4MTFBXHUzMEZCXHUzMEQ2XHUzMEE0JyxcbiAgICBjb3Vyc2VEaXN0YW5jZTogMTM1MCxcbiAgICBiYXNlU3BlZWQ6IDI0LjAsXG4gICAgbWluUXVvdGE6IDI4LFxuICAgIG1heFF1b3RhOiA0NSxcbiAgfSxcbiAgdXJiYW46IHtcbiAgICBpZDogJ3VyYmFuJyxcbiAgICBpbmRleDogMyxcbiAgICBuYW1lOiAnXHU5MEZEXHU0RjFBXHUzMDZFXHU1REREJyxcbiAgICBsYWJlbDogJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCODNcdUZGMUFcdTkwRkRcdTRGMUFcdTMwNkVcdTVEREQnLFxuICAgIHNob3J0TGFiZWw6ICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjgzJyxcbiAgICBzdWJ0aXRsZTogJ1x1OEQ2NFx1MzBFQ1x1MzBGM1x1MzBBQ1x1MzA2RVx1OUFEOFx1NjdCNlx1MzA2OFx1OUFEOFx1NUM2NFx1MzBEM1x1MzBFQlx1MzA0Q1x1NEUyNlx1MzA3Nlx1OTBGRFx1NEYxQVx1MzA2RVx1NURERFx1RkYwMVx1MzBDRVx1MzBFQlx1MzBERVx1OTA1NFx1NjIxMFx1MzA1N1x1MzA2Nlx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA1N1x1MzA4OFx1MzA0Nlx1RkYwMScsXG4gICAgb2JzdGFjbGVMZWdlbmQ6ICdcdTZBNEJcdTgxMUFcdTMwRkJcdTRGNUNcdTY5NkRcdTgyMzknLFxuICAgIGNvdXJzZURpc3RhbmNlOiAxNTAwLFxuICAgIGJhc2VTcGVlZDogMjUuNSxcbiAgICBtaW5RdW90YTogMzUsXG4gICAgbWF4UXVvdGE6IDU1LFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBUcmFzaENvdW50cyB7XG4gIGJvdHRsZTogbnVtYmVyO1xuICBjYW46IG51bWJlcjtcbiAgdGlyZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFBvcHVwRXZlbnQge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGtpbmQ6IFRyYXNoS2luZCB8ICdoaXQnIHwgJ2RvY2snIHwgJ3F1b3RhJztcbiAgc2NyZWVuWDogbnVtYmVyO1xuICBzY3JlZW5ZOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZVN0YXRlIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBzdGFnZUlkOiBTdGFnZUlkO1xuICBzdGFnZUxhYmVsOiBzdHJpbmc7XG4gIHdlYXRoZXJJZDogV2VhdGhlcklkO1xuICB3ZWF0aGVyTGFiZWw6IHN0cmluZztcbiAgZG9ja1BoYXNlOiBEb2NrUGhhc2U7XG4gIGNsZWFyZWQ6IGJvb2xlYW47XG4gIGZhaWxSZWFzb246IEZhaWxSZWFzb247XG4gIHNjb3JlOiBudW1iZXI7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xuICBoaWdoU2NvcmVzOiBSZWNvcmQ8U3RhZ2VJZCwgbnVtYmVyPjtcbiAgZHVyYWJpbGl0eTogbnVtYmVyO1xuICBtYXhEdXJhYmlsaXR5OiBudW1iZXI7XG4gIGRpc3RhbmNlUmVtYWluaW5nOiBudW1iZXI7XG4gIHRvdGFsRGlzdGFuY2U6IG51bWJlcjtcbiAgY29tYm86IG51bWJlcjtcbiAgbGl2ZXM6IG51bWJlcjtcbiAgdHJhc2hDb2xsZWN0ZWQ6IFRyYXNoQ291bnRzO1xuICB0cmFzaENvbGxlY3RlZFRvdGFsOiBudW1iZXI7XG4gIHRyYXNoUXVvdGE6IG51bWJlcjtcbiAgcXVvdGFNZXQ6IGJvb2xlYW47XG4gIHBsYXllcjoge1xuICAgIHg6IG51bWJlcjtcbiAgICB6OiBudW1iZXI7XG4gICAgdng6IG51bWJlcjtcbiAgICBzcGVlZDogbnVtYmVyO1xuICAgIGludnVsbjogbnVtYmVyO1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlO1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHN0YXJ0R2FtZSgpOiB2b2lkO1xuICBzZWxlY3RTdGFnZShzdGFnZUlkOiBTdGFnZUlkKTogdm9pZDtcbiAgc2V0V2VhdGhlcih3ZWF0aGVySWQ6IFdlYXRoZXJJZCk6IHZvaWQ7XG4gIG1vdmVUb1RyYXNoKCk6IGJvb2xlYW47XG4gIG1vdmVUb09ic3RhY2xlKCk6IGJvb2xlYW47XG4gIG1vdmVUb0dvYWwoKTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNUQUdFUywgV0VBVEhFUlMsIHR5cGUgR2FtZVN0YXRlLCB0eXBlIFBvcHVwRXZlbnQsIHR5cGUgU3RhZ2VJZCwgdHlwZSBXZWF0aGVySWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJldHJ5OiAoKSA9PiB2b2lkO1xuICBvbk5leHRTdGFnZTogKCkgPT4gdm9pZDtcbiAgb25SZXR1cm5Ub1RpdGxlOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFN0YWdlOiAoc3RhZ2VJZDogU3RhZ2VJZCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBXRUFUSEVSX0lDT05TOiBSZWNvcmQ8V2VhdGhlcklkLCBzdHJpbmc+ID0ge1xuICBzdW5ueTpcbiAgICAnPHN2ZyB2aWV3Qm94PVwiMCAwIDE2IDE2XCIgZmlsbD1cIm5vbmVcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48Y2lyY2xlIGN4PVwiOFwiIGN5PVwiOFwiIHI9XCIzLjZcIiBmaWxsPVwiI2ZmZDk0YVwiLz48cGF0aCBkPVwiTTggMS4ydjJNOCAxMi44djJNMS4yIDhoMk0xMi44IDhoMk0zLjIgMy4ybDEuNCAxLjRNMTEuNCAxMS40bDEuNCAxLjRNMTIuOCAzLjJsLTEuNCAxLjRNNC42IDExLjRsLTEuNCAxLjRcIiBzdHJva2U9XCIjZmZkOTRhXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiLz48L3N2Zz4nLFxuICBzdW5zZXQ6XG4gICAgJzxzdmcgdmlld0JveD1cIjAgMCAxNiAxNlwiIGZpbGw9XCJub25lXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBhdGggZD1cIk0yIDExLjVoMTJcIiBzdHJva2U9XCIjZmZiODcwXCIgc3Ryb2tlLXdpZHRoPVwiMS41XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiLz48cGF0aCBkPVwiTTQuMiAxMS41YTMuOCAzLjggMCAwIDEgNy42IDBcIiBmaWxsPVwiI2ZmOGM0MlwiLz48cGF0aCBkPVwiTTggMy4ydjEuOE0zLjcgNS41bDEuMyAxLjNNMTIuMyA1LjVMMTEgNi44XCIgc3Ryb2tlPVwiI2ZmZDA4YVwiIHN0cm9rZS13aWR0aD1cIjEuNFwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+PC9zdmc+JyxcbiAgbmlnaHQ6XG4gICAgJzxzdmcgdmlld0JveD1cIjAgMCAxNiAxNlwiIGZpbGw9XCJub25lXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBhdGggZD1cIk0xMC44IDIuNGE1LjQgNS40IDAgMSAwIDIuOCA5LjggNC40IDQuNCAwIDAgMS0yLjgtOS44WlwiIGZpbGw9XCIjZmZlNjk0XCIvPjxjaXJjbGUgY3g9XCIxMi40XCIgY3k9XCI0LjJcIiByPVwiMC45XCIgZmlsbD1cIiNkOGVjZmZcIi8+PC9zdmc+JyxcbiAgcmFpbjpcbiAgICAnPHN2ZyB2aWV3Qm94PVwiMCAwIDE2IDE2XCIgZmlsbD1cIm5vbmVcIiBhcmlhLWhpZGRlbj1cInRydWVcIj48cGF0aCBkPVwiTTQuNCA5LjJoNy40YTIuNCAyLjQgMCAwIDAgLjMtNC43OEEzLjQgMy40IDAgMCAwIDUuNiAzLjdhMi42IDIuNiAwIDAgMC0xLjIgNS41WlwiIGZpbGw9XCIjYzhlOGY4XCIvPjxwYXRoIGQ9XCJNNS40IDExLjJsLS45IDIuNE04LjQgMTEuMmwtLjkgMi40TTExLjQgMTEuMmwtLjkgMi40XCIgc3Ryb2tlPVwiIzdmZTRmZlwiIHN0cm9rZS13aWR0aD1cIjEuNVwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+PC9zdmc+Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwcml2YXRlIGh1ZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdGFnZUxhYmVsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFdlYXRoZXJCYWRnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdW90YUNhcmRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcXVvdGFUZXh0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1b3RhRmlsbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21ib0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXN0YW5jZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9ncmVzc0ZpbGxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZHVyYWJpbGl0eUNhcmRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZHVyYWJpbGl0eVRleHRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZHVyYWJpbGl0eUZpbGxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9wdXBzTGF5ZXI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVTY3JlZW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlU3VidGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVnZW5kT2JzdGFjbGVOYW1lRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZU5hdHVyZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VSZXNpZGVudGlhbEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VVcmJhbkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZXN1bHRTY3JlZW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdEJhZGdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdFRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdFN1YnRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRRdW90YUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0RHVyYWJpbGl0eUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0Qm90dGxlc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0Q2Fuc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0VGlyZXNFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdFRvdGFsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRCZXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5leHRTdGFnZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmV0cnlCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlTXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZnBzRWw6IEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgcHJpdmF0ZSBmcHNWaXNpYmxlID0gdHJ1ZTtcbiAgcHJpdmF0ZSBsYXN0UmVuZGVyZWRGcHMgPSAtMTtcbiAgcHJpdmF0ZSBsYXN0UmVuZGVyZWRXZWF0aGVyOiBXZWF0aGVySWQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkYW1hZ2VGbGFzaFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihhY3Rpb25zOiBVSUFjdGlvbnMpIHtcbiAgICB0aGlzLmh1ZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpITtcbiAgICB0aGlzLmh1ZFN0YWdlTGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UtbGFiZWwnKSE7XG4gICAgdGhpcy5odWRXZWF0aGVyQmFkZ2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2VhdGhlci1iYWRnZScpITtcbiAgICB0aGlzLnNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMucXVvdGFDYXJkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVvdGEtY2FyZCcpITtcbiAgICB0aGlzLnF1b3RhVGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1xdW90YScpITtcbiAgICB0aGlzLnF1b3RhRmlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3F1b3RhLWZpbGwnKSE7XG4gICAgdGhpcy5jb21ib0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbWJvLWJhZGdlJykhO1xuICAgIHRoaXMuZGlzdGFuY2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGlzdGFuY2UnKSE7XG4gICAgdGhpcy5wcm9ncmVzc0ZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9ncmVzcy1maWxsJykhO1xuICAgIHRoaXMuZHVyYWJpbGl0eUNhcmRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkdXJhYmlsaXR5LWNhcmQnKSE7XG4gICAgdGhpcy5kdXJhYmlsaXR5VGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kdXJhYmlsaXR5JykhO1xuICAgIHRoaXMuZHVyYWJpbGl0eUZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkdXJhYmlsaXR5LWZpbGwnKSE7XG4gICAgdGhpcy5wb3B1cHNMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb3B1cHMtbGF5ZXInKSE7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgICB0aGlzLnRpdGxlU3VidGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zdWJ0aXRsZScpITtcbiAgICB0aGlzLmxlZ2VuZE9ic3RhY2xlTmFtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlZ2VuZC1vYnN0YWNsZS1uYW1lJykhO1xuICAgIHRoaXMudGl0bGVCZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdC1zY29yZScpITtcbiAgICB0aGlzLnN0YWdlTmF0dXJlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWJ0bi1uYXR1cmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnN0YWdlUmVzaWRlbnRpYWxCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtYnRuLXJlc2lkZW50aWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zdGFnZVVyYmFuQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWJ0bi11cmJhbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5yZXN1bHRTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXNjcmVlbicpITtcbiAgICB0aGlzLnJlc3VsdEJhZGdlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWJhZGdlJykhO1xuICAgIHRoaXMucmVzdWx0VGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGl0bGUnKSE7XG4gICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zdWJ0aXRsZScpITtcbiAgICB0aGlzLnN0YXRRdW90YUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtcXVvdGEnKSE7XG4gICAgdGhpcy5zdGF0RHVyYWJpbGl0eUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZHVyYWJpbGl0eScpITtcbiAgICB0aGlzLnN0YXRCb3R0bGVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1ib3R0bGVzJykhO1xuICAgIHRoaXMuc3RhdENhbnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWNhbnMnKSE7XG4gICAgdGhpcy5zdGF0VGlyZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXRpcmVzJykhO1xuICAgIHRoaXMuc3RhdFRvdGFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC10b3RhbCcpITtcbiAgICB0aGlzLnN0YXRCZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1iZXN0JykhO1xuXG4gICAgdGhpcy5uZXh0U3RhZ2VCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmV4dC1zdGFnZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJldHJ5QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JldHJ5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZnBzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZnBzLWNvdW50ZXInKTtcblxuICAgIGNvbnN0IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhY3Rpb25zLm9uU3RhcnQoKSk7XG4gICAgdGhpcy5yZXRyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25SZXRyeSgpKTtcbiAgICB0aGlzLm5leHRTdGFnZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25OZXh0U3RhZ2UoKSk7XG4gICAgdGhpcy50aXRsZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25SZXR1cm5Ub1RpdGxlKCkpO1xuICAgIHRoaXMuc3RhZ2VOYXR1cmVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhY3Rpb25zLm9uU2VsZWN0U3RhZ2UoJ25hdHVyZScpKTtcbiAgICB0aGlzLnN0YWdlUmVzaWRlbnRpYWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhY3Rpb25zLm9uU2VsZWN0U3RhZ2UoJ3Jlc2lkZW50aWFsJykpO1xuICAgIHRoaXMuc3RhZ2VVcmJhbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25TZWxlY3RTdGFnZSgndXJiYW4nKSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYWN0aW9ucy5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy50aXRsZU11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVGcHMoZnBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZnBzRWwpIHJldHVybjtcbiAgICBjb25zdCByb3VuZGVkID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZChmcHMpKTtcbiAgICBpZiAocm91bmRlZCA9PT0gdGhpcy5sYXN0UmVuZGVyZWRGcHMpIHJldHVybjtcbiAgICB0aGlzLmxhc3RSZW5kZXJlZEZwcyA9IHJvdW5kZWQ7XG4gICAgdGhpcy5mcHNFbC50ZXh0Q29udGVudCA9IGBGUFM6ICR7cm91bmRlZH1gO1xuICAgIHRoaXMuZnBzRWwuY2xhc3NMaXN0LnRvZ2dsZSgnZnBzLXdhcm4nLCByb3VuZGVkID49IDMwICYmIHJvdW5kZWQgPCA1MCk7XG4gICAgdGhpcy5mcHNFbC5jbGFzc0xpc3QudG9nZ2xlKCdmcHMtbG93Jywgcm91bmRlZCA8IDMwKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVGcHNWaXNpYmxlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuZnBzVmlzaWJsZSA9ICF0aGlzLmZwc1Zpc2libGU7XG4gICAgaWYgKHRoaXMuZnBzRWwpIHtcbiAgICAgIHRoaXMuZnBzRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXRoaXMuZnBzVmlzaWJsZSk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLmZwc1Zpc2libGU7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpY29uID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IGljb247XG4gICAgdGhpcy50aXRsZU11dGVCdG4udGV4dENvbnRlbnQgPSBpY29uO1xuICB9XG5cbiAgcHVibGljIGZsYXNoRHVyYWJpbGl0eURhbWFnZSgpOiB2b2lkIHtcbiAgICB0aGlzLmR1cmFiaWxpdHlDYXJkRWwuY2xhc3NMaXN0LnJlbW92ZSgnZGFtYWdlLWZsYXNoJyk7XG4gICAgdm9pZCB0aGlzLmR1cmFiaWxpdHlDYXJkRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5kdXJhYmlsaXR5Q2FyZEVsLmNsYXNzTGlzdC5hZGQoJ2RhbWFnZS1mbGFzaCcpO1xuICAgIGlmICh0aGlzLmRhbWFnZUZsYXNoVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5kYW1hZ2VGbGFzaFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy5kYW1hZ2VGbGFzaFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5kdXJhYmlsaXR5Q2FyZEVsLmNsYXNzTGlzdC5yZW1vdmUoJ2RhbWFnZS1mbGFzaCcpO1xuICAgICAgdGhpcy5kYW1hZ2VGbGFzaFRpbWVyID0gbnVsbDtcbiAgICB9LCA0MjApO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShzdGF0ZTogR2FtZVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc092ZXIgPSBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3Zlcic7XG4gICAgY29uc3QgY2ZnID0gU1RBR0VTW3N0YXRlLnN0YWdlSWRdO1xuICAgIGNvbnN0IHdlYXRoZXJDZmcgPSBXRUFUSEVSU1tzdGF0ZS53ZWF0aGVySWRdO1xuXG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLnJlc3VsdFNjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNPdmVyKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLnN0YWdlTmF0dXJlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnKTtcbiAgICAgIHRoaXMuc3RhZ2VSZXNpZGVudGlhbEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5zdGFnZUlkID09PSAncmVzaWRlbnRpYWwnKTtcbiAgICAgIHRoaXMuc3RhZ2VVcmJhbkJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5zdGFnZUlkID09PSAndXJiYW4nKTtcbiAgICAgIHRoaXMuc3RhZ2VOYXR1cmVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoc3RhdGUuc3RhZ2VJZCA9PT0gJ25hdHVyZScpKTtcbiAgICAgIHRoaXMuc3RhZ2VSZXNpZGVudGlhbEJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhzdGF0ZS5zdGFnZUlkID09PSAncmVzaWRlbnRpYWwnKSk7XG4gICAgICB0aGlzLnN0YWdlVXJiYW5CdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJykpO1xuICAgICAgdGhpcy50aXRsZVN1YnRpdGxlRWwudGV4dENvbnRlbnQgPSBjZmcuc3VidGl0bGU7XG4gICAgICB0aGlzLmxlZ2VuZE9ic3RhY2xlTmFtZUVsLnRleHRDb250ZW50ID0gY2ZnLm9ic3RhY2xlTGVnZW5kO1xuICAgICAgdGhpcy50aXRsZUJlc3RFbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLmhpZ2hTY29yZSA+IDAgPyBgJHtjZmcuc2hvcnRMYWJlbH0gXHUzMENGXHUzMEE0XHUzMEI5XHUzMEIzXHUzMEEyXHVGRjFBJHtzdGF0ZS5oaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gXHU3MEI5YCA6ICcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChpc1BsYXlpbmcpIHtcbiAgICAgIHRoaXMuaHVkU3RhZ2VMYWJlbEVsLnRleHRDb250ZW50ID0gY2ZnLmxhYmVsO1xuICAgICAgaWYgKHRoaXMubGFzdFJlbmRlcmVkV2VhdGhlciAhPT0gc3RhdGUud2VhdGhlcklkKSB7XG4gICAgICAgIHRoaXMubGFzdFJlbmRlcmVkV2VhdGhlciA9IHN0YXRlLndlYXRoZXJJZDtcbiAgICAgICAgdGhpcy5odWRXZWF0aGVyQmFkZ2VFbC5jbGFzc05hbWUgPSBgaHVkLXdlYXRoZXItcGlsbCB3ZWF0aGVyLSR7c3RhdGUud2VhdGhlcklkfWA7XG4gICAgICAgIHRoaXMuaHVkV2VhdGhlckJhZGdlRWwuaW5uZXJIVE1MID0gYCR7V0VBVEhFUl9JQ09OU1tzdGF0ZS53ZWF0aGVySWRdfTxzcGFuPiR7d2VhdGhlckNmZy5sYWJlbH08L3NwYW4+YDtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IHN0YXRlLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG5cbiAgICAgIHRoaXMucXVvdGFUZXh0RWwuaW5uZXJIVE1MID0gYCR7c3RhdGUudHJhc2hDb2xsZWN0ZWRUb3RhbH08c3BhbiBjbGFzcz1cImh1ZC11bml0XCI+IC8gJHtzdGF0ZS50cmFzaFF1b3RhfVx1NTAwQjwvc3Bhbj5gO1xuICAgICAgY29uc3QgcXVvdGFQY3QgPSBzdGF0ZS50cmFzaFF1b3RhID4gMFxuICAgICAgICA/IE1hdGgubWluKDEwMCwgTWF0aC5tYXgoMCwgKHN0YXRlLnRyYXNoQ29sbGVjdGVkVG90YWwgLyBzdGF0ZS50cmFzaFF1b3RhKSAqIDEwMCkpXG4gICAgICAgIDogMTAwO1xuICAgICAgdGhpcy5xdW90YUZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3F1b3RhUGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgICB0aGlzLnF1b3RhQ2FyZEVsLmNsYXNzTGlzdC50b2dnbGUoJ3F1b3RhLW1ldCcsIHN0YXRlLnF1b3RhTWV0KTtcblxuICAgICAgaWYgKHN0YXRlLmNvbWJvID49IDIpIHtcbiAgICAgICAgdGhpcy5jb21ib0VsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY29tYm99XHU5MDIzXHU3RDlBXHVGRjAxYDtcbiAgICAgICAgdGhpcy5jb21ib0VsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29tYm9FbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHJlbSA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzdGF0ZS5kaXN0YW5jZVJlbWFpbmluZykpO1xuICAgICAgdGhpcy5kaXN0YW5jZUVsLmlubmVySFRNTCA9IGAke3JlbX08c3BhbiBjbGFzcz1cImh1ZC11bml0XCI+bTwvc3Bhbj5gO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oXG4gICAgICAgIDEwMCxcbiAgICAgICAgTWF0aC5tYXgoMCwgKChzdGF0ZS50b3RhbERpc3RhbmNlIC0gc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpIC8gc3RhdGUudG90YWxEaXN0YW5jZSkgKiAxMDApLFxuICAgICAgKTtcbiAgICAgIHRoaXMucHJvZ3Jlc3NGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtwY3QudG9GaXhlZCgxKX0lYDtcblxuICAgICAgY29uc3QgaHAgPSBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHN0YXRlLmR1cmFiaWxpdHkpKTtcbiAgICAgIGNvbnN0IG1heEhwID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzdGF0ZS5tYXhEdXJhYmlsaXR5KSk7XG4gICAgICBjb25zdCBocFBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5tYXgoMCwgKGhwIC8gbWF4SHApICogMTAwKSk7XG4gICAgICB0aGlzLmR1cmFiaWxpdHlUZXh0RWwuaW5uZXJIVE1MID0gYCR7aHB9PHNwYW4gY2xhc3M9XCJodWQtdW5pdFwiPiAvICR7bWF4SHB9PC9zcGFuPmA7XG4gICAgICB0aGlzLmR1cmFiaWxpdHlGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtocFBjdC50b0ZpeGVkKDEpfSVgO1xuICAgICAgdGhpcy5kdXJhYmlsaXR5Q2FyZEVsLmNsYXNzTGlzdC50b2dnbGUoJ21pZC1kdXJhYmlsaXR5JywgaHBQY3QgPiAyNSAmJiBocFBjdCA8PSA1MCk7XG4gICAgICB0aGlzLmR1cmFiaWxpdHlDYXJkRWwuY2xhc3NMaXN0LnRvZ2dsZSgnbG93LWR1cmFiaWxpdHknLCBocFBjdCA8PSAyNSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlzT3Zlcikge1xuICAgICAgY29uc3QgY2FuQWR2YW5jZSA9IHN0YXRlLmNsZWFyZWQgJiYgc3RhdGUuc3RhZ2VJZCAhPT0gJ3VyYmFuJztcbiAgICAgIHRoaXMubmV4dFN0YWdlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFjYW5BZHZhbmNlKTtcbiAgICAgIHRoaXMucmV0cnlCdG4uY2xhc3NMaXN0LnRvZ2dsZSgncHJpbWFyeS1idG4nLCAhY2FuQWR2YW5jZSk7XG4gICAgICB0aGlzLnJldHJ5QnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlY29uZGFyeS1idG4nLCBjYW5BZHZhbmNlKTtcblxuICAgICAgaWYgKHN0YXRlLmNsZWFyZWQpIHtcbiAgICAgICAgdGhpcy5yZXN1bHRCYWRnZUVsLnRleHRDb250ZW50ID0gYCR7Y2ZnLmxhYmVsfVx1RkYwOCR7d2VhdGhlckNmZy5sYWJlbH1cdUZGMDkgXHUzMENFXHUzMEVCXHUzMERFXHU5MDU0XHU2MjEwXHVGRjAxYDtcbiAgICAgICAgdGhpcy5yZXN1bHRUaXRsZUVsLnRleHRDb250ZW50ID0gJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCOFx1MzBBRlx1MzBFQVx1MzBBMlx1RkYwMSc7XG4gICAgICAgIHRoaXMucmVzdWx0U3VidGl0bGVFbC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgc3RhdGUuc3RhZ2VJZCA9PT0gJ25hdHVyZSdcbiAgICAgICAgICAgID8gJ1x1MzBDRVx1MzBFQlx1MzBERVx1MzA5Mlx1OTA1NFx1NjIxMFx1MzA1N1x1MzA2Nlx1Nzc0MFx1NUNCOFx1RkYwMVx1NkIyMVx1MzA2Rlx1NEY0Rlx1NUI4NVx1ODg1N1x1MzA2RVx1NURERFx1MzA5Mlx1MzA0RFx1MzA4Q1x1MzA0NFx1MzA2Qlx1MzA1N1x1MzA4OFx1MzA0Nlx1RkYwMSdcbiAgICAgICAgICAgIDogc3RhdGUuc3RhZ2VJZCA9PT0gJ3Jlc2lkZW50aWFsJ1xuICAgICAgICAgICAgICA/ICdcdTMwQ0VcdTMwRUJcdTMwREVcdTMwOTJcdTkwNTRcdTYyMTBcdTMwNTdcdTMwNjZcdTc3NDBcdTVDQjhcdUZGMDFcdTZCMjFcdTMwNkZcdTkwRkRcdTRGMUFcdTMwNkVcdTVERERcdTMwOTJcdTMwNERcdTMwOENcdTMwNDRcdTMwNkJcdTMwNTdcdTMwODhcdTMwNDZcdUZGMDEnXG4gICAgICAgICAgICAgIDogJ1x1MzBDRVx1MzBFQlx1MzBERVx1MzA5Mlx1OTA1NFx1NjIxMFx1MzA1N1x1MzA2Nlx1Nzc0MFx1NUNCOFx1RkYwMVx1OTBGRFx1NEYxQVx1MzA2RVx1NURERFx1MzA4Mlx1MzBENFx1MzBBQlx1MzBENFx1MzBBQlx1MzA2Qlx1MzA2QVx1MzA4QVx1MzA3RVx1MzA1N1x1MzA1Rlx1RkYwMSc7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLmZhaWxSZWFzb24gPT09ICdxdW90YV9taXNzZWQnKSB7XG4gICAgICAgIGNvbnN0IHNob3J0YWdlID0gTWF0aC5tYXgoMSwgc3RhdGUudHJhc2hRdW90YSAtIHN0YXRlLnRyYXNoQ29sbGVjdGVkVG90YWwpO1xuICAgICAgICB0aGlzLnJlc3VsdEJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHtjZmcubGFiZWx9XHVGRjA4JHt3ZWF0aGVyQ2ZnLmxhYmVsfVx1RkYwOSBcdTMwQ0VcdTMwRUJcdTMwREVcdTY3MkFcdTkwNTRcdTYyMTBgO1xuICAgICAgICB0aGlzLnJlc3VsdFRpdGxlRWwudGV4dENvbnRlbnQgPSAnXHUzMENFXHUzMEVCXHUzMERFXHU2NzJBXHU5MDU0XHU2MjEwXHUyMDI2JztcbiAgICAgICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gYFx1ODIzOVx1Nzc0MFx1MzA0RFx1NTgzNFx1MzA2Qlx1NTIzMFx1Nzc0MFx1MzA1N1x1MzA3RVx1MzA1N1x1MzA1Rlx1MzA0Q1x1MzAwMVx1MzA1NFx1MzA3Rlx1MzA0QyBcdTMwNDJcdTMwNjggJHtzaG9ydGFnZX0gXHU1MDBCIFx1OERCM1x1MzA4QVx1MzA3RVx1MzA1Qlx1MzA5M1x1MzA2N1x1MzA1N1x1MzA1Rlx1RkYwMWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlc3VsdEJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHtjZmcubGFiZWx9XHVGRjA4JHt3ZWF0aGVyQ2ZnLmxhYmVsfVx1RkYwOSBcdTMwQjJcdTMwRkNcdTMwRTBcdTMwQUFcdTMwRkNcdTMwRDBcdTMwRkNgO1xuICAgICAgICB0aGlzLnJlc3VsdFRpdGxlRWwudGV4dENvbnRlbnQgPSAnXHU4MjM5XHUzMDRDXHU3ODM0XHU2NDBEXHUzMDU3XHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxJztcbiAgICAgICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gYFx1ODAxMFx1NEU0NVx1NTAyNFx1MzA0QyAwIFx1MzA2Qlx1MzA2QVx1MzA4QVx1MzA3RVx1MzA1N1x1MzA1Rlx1RkYwOFx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA3RVx1MzA2N1x1MzA0Mlx1MzA2OCAke01hdGguY2VpbChzdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyl9bVx1RkYwOWA7XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRRdW90YUVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUudHJhc2hDb2xsZWN0ZWRUb3RhbH0gLyAke3N0YXRlLnRyYXNoUXVvdGF9IFx1NTAwQlx1RkYwOCR7c3RhdGUucXVvdGFNZXQgPyAnXHU5MDU0XHU2MjEwJyA6ICdcdTY3MkFcdTkwNTRcdTYyMTAnfVx1RkYwOWA7XG4gICAgICB0aGlzLnN0YXRRdW90YUVsLmNsYXNzTGlzdC50b2dnbGUoJ3F1b3RhLW9rJywgc3RhdGUucXVvdGFNZXQpO1xuICAgICAgdGhpcy5zdGF0UXVvdGFFbC5jbGFzc0xpc3QudG9nZ2xlKCdxdW90YS1uZycsICFzdGF0ZS5xdW90YU1ldCk7XG4gICAgICB0aGlzLnN0YXREdXJhYmlsaXR5RWwudGV4dENvbnRlbnQgPSBgJHtNYXRoLm1heCgwLCBNYXRoLnJvdW5kKHN0YXRlLmR1cmFiaWxpdHkpKX0gLyAke01hdGgucm91bmQoc3RhdGUubWF4RHVyYWJpbGl0eSl9YDtcbiAgICAgIHRoaXMuc3RhdER1cmFiaWxpdHlFbC5jbGFzc0xpc3QudG9nZ2xlKCdxdW90YS1vaycsIHN0YXRlLmR1cmFiaWxpdHkgPiA1MCk7XG4gICAgICB0aGlzLnN0YXREdXJhYmlsaXR5RWwuY2xhc3NMaXN0LnRvZ2dsZSgncXVvdGEtbmcnLCBzdGF0ZS5kdXJhYmlsaXR5IDw9IDApO1xuICAgICAgdGhpcy5zdGF0Qm90dGxlc0VsLnRleHRDb250ZW50ID0gYCR7c3RhdGUudHJhc2hDb2xsZWN0ZWQuYm90dGxlfSBcdTUwMEJgO1xuICAgICAgdGhpcy5zdGF0Q2Fuc0VsLnRleHRDb250ZW50ID0gYCR7c3RhdGUudHJhc2hDb2xsZWN0ZWQuY2FufSBcdTUwMEJgO1xuICAgICAgdGhpcy5zdGF0VGlyZXNFbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLnRyYXNoQ29sbGVjdGVkLnRpcmV9IFx1NTAwQmA7XG4gICAgICB0aGlzLnN0YXRUb3RhbEVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gXHU3MEI5YDtcbiAgICAgIHRoaXMuc3RhdEJlc3RFbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfSBcdTcwQjlgO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3blBvcHVwKGV2dDogUG9wdXBFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZWwuY2xhc3NOYW1lID0gYHNjb3JlLXBvcHVwICR7ZXZ0LmtpbmR9YDtcbiAgICBlbC50ZXh0Q29udGVudCA9IGV2dC50ZXh0O1xuICAgIGNvbnN0IG1hcmdpbiA9IE1hdGgubWluKDEzMCwgd2luZG93LmlubmVyV2lkdGggKiAwLjIyKTtcbiAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWF4KG1hcmdpbiwgTWF0aC5taW4od2luZG93LmlubmVyV2lkdGggLSBtYXJnaW4sIE1hdGgucm91bmQoZXZ0LnNjcmVlblgpKSk7XG4gICAgZWwuc3R5bGUubGVmdCA9IGAke2NsYW1wZWRYfXB4YDtcbiAgICBlbC5zdHlsZS50b3AgPSBgJHtNYXRoLnJvdW5kKGV2dC5zY3JlZW5ZKX1weGA7XG4gICAgdGhpcy5wb3B1cHNMYXllci5hcHBlbmRDaGlsZChlbCk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgZWwucmVtb3ZlKCk7XG4gICAgfSwgOTAwKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB7IG1lcmdlR2VvbWV0cmllcyB9IGZyb20gJ3RocmVlL2FkZG9ucy91dGlscy9CdWZmZXJHZW9tZXRyeVV0aWxzLmpzJztcbmltcG9ydCB7IFNUQUdFUywgdHlwZSBPYnN0YWNsZUtpbmQsIHR5cGUgU3RhZ2VJZCwgdHlwZSBUcmFzaEtpbmQsIHR5cGUgV2VhdGhlcklkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTG9hZGVkTW9kZWxzIHtcbiAgYm9hdDogVEhSRUUuR3JvdXA7XG4gIGJvdHRsZTogVEhSRUUuR3JvdXA7XG4gIGNhbjogVEhSRUUuR3JvdXA7XG4gIHRpcmU6IFRIUkVFLkdyb3VwO1xuICByb2NrUmVlZjogVEhSRUUuR3JvdXA7XG4gIHNhbmRiYXI6IFRIUkVFLkdyb3VwO1xuICBicmlkZ2VQaWVyOiBUSFJFRS5Hcm91cDtcbiAgcml2ZXJCdW95OiBUSFJFRS5Hcm91cDtcbiAgbW9vcmVkQmFyZ2U6IFRIUkVFLkdyb3VwO1xuICBzdGFydERvY2s6IFRIUkVFLkdyb3VwO1xuICBnb2FsRG9jazogVEhSRUUuR3JvdXA7XG4gIHRyZWU6IFRIUkVFLkdyb3VwO1xuICByb2NrOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VBOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VCOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VDOiBUSFJFRS5Hcm91cDtcbiAgYXBhcnRtZW50OiBUSFJFRS5Hcm91cDtcbiAgc3RyZWV0bGFtcDogVEhSRUUuR3JvdXA7XG4gIHVyYmFuVHJlZTogVEhSRUUuR3JvdXA7XG4gIGhlZGdlRmVuY2U6IFRIUkVFLkdyb3VwO1xuICBiYW5rU3RhaXJzOiBUSFJFRS5Hcm91cDtcbiAgYnJpY2tWaWFkdWN0QmF5OiBUSFJFRS5Hcm91cDtcbiAgc2t5c2NyYXBlckdsYXNzOiBUSFJFRS5Hcm91cDtcbiAgc2t5c2NyYXBlck9mZmljZTogVEhSRUUuR3JvdXA7XG4gIHVyYmFuTWlkcmlzZTogVEhSRUUuR3JvdXA7XG59XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZ6OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBncmF2aXR5OiBudW1iZXI7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2NlbmVyeVByb3Age1xuICBvYmo6IFRIUkVFLk9iamVjdDNEO1xuICBzaWRlOiAtMSB8IDE7XG4gIGxhbmVYOiBudW1iZXI7XG4gIGFsaWduVG9SaXZlcj86IGJvb2xlYW47XG4gIGJhc2VZYXc/OiBudW1iZXI7XG4gIGhpZGVOZWFyRG9jaz86IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBJbnN0YW5jZWRQcm9wSXRlbSB7XG4gIHk6IG51bWJlcjtcbiAgejogbnVtYmVyO1xuICBzY2FsZVg6IG51bWJlcjtcbiAgc2NhbGVZOiBudW1iZXI7XG4gIHNjYWxlWjogbnVtYmVyO1xuICBzaWRlOiAtMSB8IDE7XG4gIGxhbmVYOiBudW1iZXI7XG4gIGFsaWduVG9SaXZlcjogYm9vbGVhbjtcbiAgYmFzZVlhdzogbnVtYmVyO1xuICBoaWRlTmVhckRvY2s6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBJbnN0YW5jZWRQcm9wQmF0Y2gge1xuICBtZXNoZXM6IFRIUkVFLkluc3RhbmNlZE1lc2hbXTtcbiAgaXRlbXM6IEluc3RhbmNlZFByb3BJdGVtW107XG4gIGhhbG9NZXNoPzogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgaGFsb09mZnNldFk/OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGb2FtU3RyZWFrIHtcbiAgejogbnVtYmVyO1xuICBsYW5lWDogbnVtYmVyO1xuICBzY2FsZVg6IG51bWJlcjtcbiAgc2NhbGVZOiBudW1iZXI7XG4gIHNwZWVkTXVsdDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ3VydmVkUmliYm9uIHtcbiAgbWVzaDogVEhSRUUuTWVzaDtcbiAgYmFzZVg6IEZsb2F0MzJBcnJheTtcbiAgYmFzZVo6IEZsb2F0MzJBcnJheTtcbiAgcmVjb21wdXRlTm9ybWFsczogYm9vbGVhbjtcbiAgc3RhZ2U/OiBTdGFnZUlkO1xufVxuXG5pbnRlcmZhY2UgUmFpbkRyb3Age1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgejogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBsZW46IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFJhaW5SaXBwbGUge1xuICB6OiBudW1iZXI7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbiAgbWF4U2NhbGU6IG51bWJlcjtcbiAgbGFuZVg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFJpdmVyV29ybGQge1xuICBwdWJsaWMgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwdWJsaWMgcmVhZG9ubHkgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcbiAgcHVibGljIHJlYWRvbmx5IHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwdWJsaWMgYm9hdEdyb3VwOiBUSFJFRS5Hcm91cDtcbiAgcHVibGljIHN0YXJ0RG9ja09iajogVEhSRUUuR3JvdXAgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIGdvYWxEb2NrT2JqOiBUSFJFRS5Hcm91cCB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgbW9kZWxzITogTG9hZGVkTW9kZWxzO1xuICBwdWJsaWMgc2Nyb2xsRGlzdGFuY2UgPSAwO1xuICBwdWJsaWMgY3VycmVudFN0YWdlOiBTdGFnZUlkID0gJ25hdHVyZSc7XG4gIHB1YmxpYyBjdXJyZW50V2VhdGhlcjogV2VhdGhlcklkID0gJ3N1bm55JztcblxuICBwcml2YXRlIHdhdGVyVGV4ITogVEhSRUUuVGV4dHVyZTtcbiAgcHJpdmF0ZSBncmFzc1RleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgZW1iYW5rbWVudFRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgd2Fsa3dheVRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgdXJiYW5Db25jcmV0ZVRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgcmVkQnJpY2tUZXghOiBUSFJFRS5UZXh0dXJlO1xuICBwcml2YXRlIHJpdmVyTWF0ITogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIHByaXZhdGUgZm9hbVN0cmVha01hdCE6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIGZvYW1TdHJlYWtNZXNoITogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgcHJpdmF0ZSBoZW1pTGlnaHQhOiBUSFJFRS5IZW1pc3BoZXJlTGlnaHQ7XG4gIHByaXZhdGUgc3VuITogVEhSRUUuRGlyZWN0aW9uYWxMaWdodDtcbiAgcHJpdmF0ZSBzdW5CYXNlT2Zmc2V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoMTgsIDMyLCAxNik7XG4gIHByaXZhdGUgaG9yaXpvbkdyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgbmF0dXJlSG9yaXpvbkdyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgcmVzaWRlbnRpYWxIb3Jpem9uR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSB1cmJhbkhvcml6b25Hcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIG5hdHVyZUJhbmtHcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHJlc2lkZW50aWFsQmFua0dyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgdXJiYW5CYW5rR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSBuYXR1cmVTY2VuZXJ5R3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSByZXNpZGVudGlhbFNjZW5lcnlHcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHVyYmFuU2NlbmVyeUdyb3VwITogVEhSRUUuR3JvdXA7XG5cbiAgLy8gV2VhdGhlciAmIHRpbWUtb2YtZGF5IHZpc3VhbHNcbiAgcHJpdmF0ZSBza3lEb21lITogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBza3lVbmlmb3JtcyE6IHtcbiAgICB1VG9wQ29sb3I6IHsgdmFsdWU6IFRIUkVFLkNvbG9yIH07XG4gICAgdU1pZENvbG9yOiB7IHZhbHVlOiBUSFJFRS5Db2xvciB9O1xuICAgIHVIb3Jpem9uQ29sb3I6IHsgdmFsdWU6IFRIUkVFLkNvbG9yIH07XG4gICAgdVN1bkRpcjogeyB2YWx1ZTogVEhSRUUuVmVjdG9yMyB9O1xuICAgIHVTdW5Db2xvcjogeyB2YWx1ZTogVEhSRUUuQ29sb3IgfTtcbiAgICB1U3VuR2xvdzogeyB2YWx1ZTogbnVtYmVyIH07XG4gIH07XG4gIHByaXZhdGUgc3RhcnNQb2ludHMhOiBUSFJFRS5Qb2ludHM7XG4gIHByaXZhdGUgbW9vbkdyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgY2xvdWRNYXQhOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcHJpdmF0ZSBob3Jpem9uU2t5bGluZU1hdHM6IEFycmF5PHsgbWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDsgYmFzZUNvbG9yOiBudW1iZXIgfT4gPSBbXTtcblxuICAvLyBCb2F0ICYgZG9jayBsaWdodGluZ1xuICBwcml2YXRlIGJvYXRIZWFkbGlnaHQhOiBUSFJFRS5TcG90TGlnaHQ7XG4gIHByaXZhdGUgYm9hdERlY2tMaWdodCE6IFRIUkVFLlBvaW50TGlnaHQ7XG4gIHByaXZhdGUgYm9hdExhbXBNZXNoITogVEhSRUUuTWVzaDtcbiAgcHJpdmF0ZSBib2F0QmVhbU1lc2ghOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHN0YXJ0RG9ja0xpZ2h0OiBUSFJFRS5Qb2ludExpZ2h0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZ29hbERvY2tMaWdodDogVEhSRUUuUG9pbnRMaWdodCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEVtaXNzaXZlIG1hdGVyaWFsIHJlZ2lzdHJpZXMgZm9yIGR1c2svbmlnaHQvcmFpbiBnbG93XG4gIHByaXZhdGUgZW1pc3NpdmVMYW1wTWF0czogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxbXSA9IFtdO1xuICBwcml2YXRlIGVtaXNzaXZlV2luZG93V2FybU1hdHM6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBlbWlzc2l2ZVdpbmRvd0Nvb2xNYXRzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG4gIHByaXZhdGUgZW1pc3NpdmVIYXphcmRNYXRzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG4gIHByaXZhdGUgdHJhc2hHbG93TWF0czogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxbXSA9IFtdO1xuICBwcml2YXRlIHN0cmVldGxhbXBIYWxvczogVEhSRUUuTWVzaFtdID0gW107XG4gIHByaXZhdGUgc3RyZWV0bGFtcEhhbG9NYXQhOiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgcHJpdmF0ZSB1cmJhblN0cmVldGxhbXBIYWxvTWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFJhaW4gM0Qgc3RyZWFrcyAmIHJpdmVyIHN1cmZhY2UgcmlwcGxlc1xuICBwcml2YXRlIHJhaW5MaW5lcyE6IFRIUkVFLkxpbmVTZWdtZW50cztcbiAgcHJpdmF0ZSByYWluUG9zaXRpb25zITogRmxvYXQzMkFycmF5O1xuICBwcml2YXRlIHJhaW5Ecm9wczogUmFpbkRyb3BbXSA9IFtdO1xuICBwcml2YXRlIHJhaW5SaXBwbGVzOiBSYWluUmlwcGxlW10gPSBbXTtcbiAgcHJpdmF0ZSByYWluUmlwcGxlTWVzaCE6IFRIUkVFLkluc3RhbmNlZE1lc2g7XG5cbiAgcHJpdmF0ZSBjdXJ2ZWRSaWJib25zOiBDdXJ2ZWRSaWJib25bXSA9IFtdO1xuICBwcml2YXRlIG5hdHVyZVByb3BzOiBTY2VuZXJ5UHJvcFtdID0gW107XG4gIHByaXZhdGUgcmVzaWRlbnRpYWxQcm9wczogU2NlbmVyeVByb3BbXSA9IFtdO1xuICBwcml2YXRlIHVyYmFuUHJvcHM6IFNjZW5lcnlQcm9wW10gPSBbXTtcbiAgcHJpdmF0ZSB1cmJhbkluc3RhbmNlZEJhdGNoZXM6IEluc3RhbmNlZFByb3BCYXRjaFtdID0gW107XG4gIHByaXZhdGUgZm9hbVN0cmVha3M6IEZvYW1TdHJlYWtbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlR2VvOiBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5O1xuICBwcml2YXRlIHBhcnRpY2xlTWF0Q2FjaGUgPSBuZXcgTWFwPG51bWJlciwgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw+KCk7XG4gIHByaXZhdGUgd2FrZU1hdCE6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIHdha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgd2F0ZXJUaW1lID0gMDtcbiAgcHJpdmF0ZSBib2F0TWF0ZXJpYWxzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG5cbiAgLy8gUmV1c2FibGUgc2NyYXRjaCBvYmplY3RzIHRvIGF2b2lkIHBlci1mcmFtZSBhbGxvY2F0aW9uc1xuICBwcml2YXRlIHJlYWRvbmx5IF9kdW1teVBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2R1bW15UXVhdCA9IG5ldyBUSFJFRS5RdWF0ZXJuaW9uKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2R1bW15U2NhbGUgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9kdW1teU1hdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX2R1bW15RXVsZXIgPSBuZXcgVEhSRUUuRXVsZXIoMCwgMCwgMCwgJ1lYWicpO1xuICBwcml2YXRlIHJlYWRvbmx5IF9kdW1teUNvbG9yID0gbmV3IFRIUkVFLkNvbG9yKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgX3lBeGlzID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCk7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuc2NlbmUgPSBuZXcgVEhSRUUuU2NlbmUoKTtcbiAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHg3ZGQ4ZmYpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZygweDliZTZmZiwgNTgsIDE1Mik7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSg1NCwgd2luZG93LmlubmVyV2lkdGggLyB3aW5kb3cuaW5uZXJIZWlnaHQsIDAuMiwgMjMwKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMCwgNi40LCAxMS40KTtcbiAgICB0aGlzLmNhbWVyYS5sb29rQXQoMCwgMS4wLCAtMTQpO1xuXG4gICAgdGhpcy5yZW5kZXJlciA9IG5ldyBUSFJFRS5XZWJHTFJlbmRlcmVyKHsgY2FudmFzLCBhbnRpYWxpYXM6IHRydWUsIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnIH0pO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0UGl4ZWxSYXRpbyhNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKSk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRTaXplKHdpbmRvdy5pbm5lcldpZHRoLCB3aW5kb3cuaW5uZXJIZWlnaHQsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlcmVyLm91dHB1dENvbG9yU3BhY2UgPSBUSFJFRS5TUkdCQ29sb3JTcGFjZTtcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nID0gVEhSRUUuQUNFU0ZpbG1pY1RvbmVNYXBwaW5nO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDY7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAuZW5hYmxlZCA9IHRydWU7XG4gICAgdGhpcy5yZW5kZXJlci5zaGFkb3dNYXAudHlwZSA9IFRIUkVFLlBDRlNoYWRvd01hcDtcblxuICAgIHRoaXMuYm9hdEdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5ib2F0R3JvdXAucm90YXRpb24ub3JkZXIgPSAnWVhaJztcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmJvYXRHcm91cCk7XG5cbiAgICB0aGlzLm5hdHVyZUJhbmtHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMucmVzaWRlbnRpYWxCYW5rR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnVyYmFuQmFua0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5uYXR1cmVTY2VuZXJ5R3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy51cmJhblNjZW5lcnlHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMubmF0dXJlQmFua0dyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnVyYmFuQmFua0dyb3VwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLm5hdHVyZVNjZW5lcnlHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5yZXNpZGVudGlhbFNjZW5lcnlHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy51cmJhblNjZW5lcnlHcm91cCk7XG5cbiAgICB0aGlzLnBhcnRpY2xlR2VvID0gbmV3IFRIUkVFLkljb3NhaGVkcm9uR2VvbWV0cnkoMC4xOCwgMCk7XG4gICAgdGhpcy53YWtlTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGU4ZmNmZixcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC43MixcbiAgICB9KTtcbiAgICB0aGlzLnN0cmVldGxhbXBIYWxvTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGZmZTA5YSxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC40OCxcbiAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG5cbiAgICB0aGlzLnNldHVwTGlnaHRpbmcoKTtcbiAgICB0aGlzLnNldHVwU2t5QW5kSG9yaXpvbigpO1xuICAgIHRoaXMuc2V0dXBCb2F0TGlnaHRpbmcoKTtcbiAgICB0aGlzLnNldHVwUmFpblN5c3RlbSgpO1xuICB9XG5cbiAgcHVibGljIHNldFN0YWdlKHN0YWdlSWQ6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRTdGFnZSA9IHN0YWdlSWQ7XG4gICAgY29uc3QgaXNOYXR1cmUgPSBzdGFnZUlkID09PSAnbmF0dXJlJztcbiAgICBjb25zdCBpc1Jlc2lkZW50aWFsID0gc3RhZ2VJZCA9PT0gJ3Jlc2lkZW50aWFsJztcbiAgICBjb25zdCBpc1VyYmFuID0gc3RhZ2VJZCA9PT0gJ3VyYmFuJztcblxuICAgIHRoaXMubmF0dXJlQmFua0dyb3VwLnZpc2libGUgPSBpc05hdHVyZTtcbiAgICB0aGlzLm5hdHVyZVNjZW5lcnlHcm91cC52aXNpYmxlID0gaXNOYXR1cmU7XG4gICAgdGhpcy5uYXR1cmVIb3Jpem9uR3JvdXAudmlzaWJsZSA9IGlzTmF0dXJlO1xuXG4gICAgdGhpcy5yZXNpZGVudGlhbEJhbmtHcm91cC52aXNpYmxlID0gaXNSZXNpZGVudGlhbDtcbiAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLnZpc2libGUgPSBpc1Jlc2lkZW50aWFsO1xuICAgIHRoaXMucmVzaWRlbnRpYWxIb3Jpem9uR3JvdXAudmlzaWJsZSA9IGlzUmVzaWRlbnRpYWw7XG5cbiAgICB0aGlzLnVyYmFuQmFua0dyb3VwLnZpc2libGUgPSBpc1VyYmFuO1xuICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAudmlzaWJsZSA9IGlzVXJiYW47XG4gICAgdGhpcy51cmJhbkhvcml6b25Hcm91cC52aXNpYmxlID0gaXNVcmJhbjtcblxuICAgIHRoaXMuYXBwbHlBdG1vc3BoZXJlKCk7XG4gICAgdGhpcy51cGRhdGVDdXJ2ZWRHZW9tZXRyeSgpO1xuICAgIHRoaXMuc3luY1NjZW5lcnlUcmFuc2Zvcm1zKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0V2VhdGhlcih3ZWF0aGVySWQ6IFdlYXRoZXJJZCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFdlYXRoZXIgPSB3ZWF0aGVySWQ7XG4gICAgdGhpcy5hcHBseUF0bW9zcGhlcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlBdG1vc3BoZXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGlzTmF0dXJlID0gdGhpcy5jdXJyZW50U3RhZ2UgPT09ICduYXR1cmUnO1xuICAgIGNvbnN0IGlzUmVzaWRlbnRpYWwgPSB0aGlzLmN1cnJlbnRTdGFnZSA9PT0gJ3Jlc2lkZW50aWFsJztcbiAgICBjb25zdCBpc1VyYmFuID0gdGhpcy5jdXJyZW50U3RhZ2UgPT09ICd1cmJhbic7XG4gICAgY29uc3Qgd2VhdGhlciA9IHRoaXMuY3VycmVudFdlYXRoZXI7XG4gICAgY29uc3QgZm9nID0gdGhpcy5zY2VuZS5mb2cgYXMgVEhSRUUuRm9nO1xuXG4gICAgaWYgKHdlYXRoZXIgPT09ICdzdW5ueScpIHtcbiAgICAgIHRoaXMuc3VuQmFzZU9mZnNldC5zZXQoMTgsIDMyLCAxNik7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5EaXIudmFsdWUuc2V0KDAuMzIsIDAuNTgsIC0wLjc1KS5ub3JtYWxpemUoKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkNvbG9yLnZhbHVlLnNldEhleCgweGZmZjZkNik7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5HbG93LnZhbHVlID0gaXNVcmJhbiA/IDAuMzUgOiAwLjY1O1xuICAgICAgdGhpcy5zdGFyc1BvaW50cy52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLm1vb25Hcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmNsb3VkTWF0LmNvbG9yLnNldEhleCgweGZmZmZmZik7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlLnNldEhleCgweDAwMDAwMCk7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMDtcbiAgICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMDY7XG5cbiAgICAgIGlmIChpc05hdHVyZSkge1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVUb3BDb2xvci52YWx1ZS5zZXRIZXgoMHgzYmE4ZjIpO1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVNaWRDb2xvci52YWx1ZS5zZXRIZXgoMHg3NGQyZmYpO1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVIb3Jpem9uQ29sb3IudmFsdWUuc2V0SGV4KDB4YjJlY2ZmKTtcbiAgICAgICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4N2RkOGZmKTtcbiAgICAgICAgZm9nLmNvbG9yLnNldEhleCgweDliZTZmZik7XG4gICAgICAgIGZvZy5uZWFyID0gNTg7XG4gICAgICAgIGZvZy5mYXIgPSAxNTI7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0LmNvbG9yLnNldEhleCgweGRmZjdmZik7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0Lmdyb3VuZENvbG9yLnNldEhleCgweDNhN2Q0YSk7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuNTtcbiAgICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4ZmZmNWRjKTtcbiAgICAgICAgdGhpcy5zdW4uaW50ZW5zaXR5ID0gMi41O1xuICAgICAgICBpZiAodGhpcy5yaXZlck1hdCkge1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQuY29sb3Iuc2V0SGV4KDB4M2FkNmVlKTtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMjQ7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5tZXRhbG5lc3MgPSAwLjA4O1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQuY29sb3Iuc2V0SGV4KDB4ZTZmYmZmKTtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQub3BhY2l0eSA9IDAuNDI7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoaXNSZXNpZGVudGlhbCkge1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVUb3BDb2xvci52YWx1ZS5zZXRIZXgoMHg0NmIwZjUpO1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVNaWRDb2xvci52YWx1ZS5zZXRIZXgoMHg4NGQ4ZmYpO1xuICAgICAgICB0aGlzLnNreVVuaWZvcm1zLnVIb3Jpem9uQ29sb3IudmFsdWUuc2V0SGV4KDB4YzJmMGZmKTtcbiAgICAgICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4ODhkY2ZmKTtcbiAgICAgICAgZm9nLmNvbG9yLnNldEhleCgweGI0ZWNmZik7XG4gICAgICAgIGZvZy5uZWFyID0gNTg7XG4gICAgICAgIGZvZy5mYXIgPSAxNTI7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0LmNvbG9yLnNldEhleCgweGRmZjdmZik7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0Lmdyb3VuZENvbG9yLnNldEhleCgweDRiN2M1OCk7XG4gICAgICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuNTtcbiAgICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4ZmZmNWRjKTtcbiAgICAgICAgdGhpcy5zdW4uaW50ZW5zaXR5ID0gMi41O1xuICAgICAgICBpZiAodGhpcy5yaXZlck1hdCkge1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQuY29sb3Iuc2V0SGV4KDB4MzJjOGU0KTtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMjQ7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5tZXRhbG5lc3MgPSAwLjA4O1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQuY29sb3Iuc2V0SGV4KDB4ZTZmYmZmKTtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQub3BhY2l0eSA9IDAuNDI7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleCgweDZkYTRjNCk7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudU1pZENvbG9yLnZhbHVlLnNldEhleCgweGEyYzhkZSk7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudUhvcml6b25Db2xvci52YWx1ZS5zZXRIZXgoMHhjOGRmZWIpO1xuICAgICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHhhNmNiZTApO1xuICAgICAgICBmb2cuY29sb3Iuc2V0SGV4KDB4YzRkY2U4KTtcbiAgICAgICAgZm9nLm5lYXIgPSA2NDtcbiAgICAgICAgZm9nLmZhciA9IDE3MjtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4ZTJmMGY4KTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuZ3JvdW5kQ29sb3Iuc2V0SGV4KDB4M2U0ZDU0KTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS42NTtcbiAgICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4ZmZmN2VhKTtcbiAgICAgICAgdGhpcy5zdW4uaW50ZW5zaXR5ID0gMi4zNTtcbiAgICAgICAgaWYgKHRoaXMucml2ZXJNYXQpIHtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0LmNvbG9yLnNldEhleCgweDJjODY4YSk7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5yb3VnaG5lc3MgPSAwLjE4O1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQubWV0YWxuZXNzID0gMC4xNjtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5mb2FtU3RyZWFrTWF0KSB7XG4gICAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0LmNvbG9yLnNldEhleCgweGRjZjVmNSk7XG4gICAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0Lm9wYWNpdHkgPSAwLjI0O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh3ZWF0aGVyID09PSAnc3Vuc2V0Jykge1xuICAgICAgLy8gR29sZGVuIGhvdXIgLyBkdXNrIHdpdGggd2FybSBvcmFuZ2UtcGluay1wdXJwbGUgc2t5IGdyYWRpZW50XG4gICAgICB0aGlzLnN1bkJhc2VPZmZzZXQuc2V0KC0yMiwgMTMsIC0xOCk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVUb3BDb2xvci52YWx1ZS5zZXRIZXgoaXNVcmJhbiA/IDB4M2IyZDVjIDogMHg0YjM0NmUpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51TWlkQ29sb3IudmFsdWUuc2V0SGV4KGlzVXJiYW4gPyAweGM3Njg2ZSA6IDB4ZGU2ZTY4KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudUhvcml6b25Db2xvci52YWx1ZS5zZXRIZXgoaXNVcmJhbiA/IDB4ZjJhNTZiIDogMHhmZmIzNjYpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuRGlyLnZhbHVlLnNldCgtMC4yNiwgMC4xNiwgLTAuOTUpLm5vcm1hbGl6ZSgpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuQ29sb3IudmFsdWUuc2V0SGV4KDB4ZmZkMjdkKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkdsb3cudmFsdWUgPSAxLjI1O1xuICAgICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4ZjU5ZjZhKTtcbiAgICAgIGZvZy5jb2xvci5zZXRIZXgoaXNVcmJhbiA/IDB4ZTA5NjcwIDogMHhmNGE0NzIpO1xuICAgICAgZm9nLm5lYXIgPSA1MjtcbiAgICAgIGZvZy5mYXIgPSBpc1VyYmFuID8gMTY0IDogMTUwO1xuICAgICAgdGhpcy5zdGFyc1BvaW50cy52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLm1vb25Hcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmNsb3VkTWF0LmNvbG9yLnNldEhleCgweGZmYzlhMyk7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlLnNldEhleCgweDZlMmQxYSk7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC4zNTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0LmNvbG9yLnNldEhleCgweGZmYmU4Yyk7XG4gICAgICB0aGlzLmhlbWlMaWdodC5ncm91bmRDb2xvci5zZXRIZXgoaXNVcmJhbiA/IDB4M2EyYTNlIDogMHg0YzMwNDQpO1xuICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS4zMjtcbiAgICAgIHRoaXMuc3VuLmNvbG9yLnNldEhleCgweGZmOWI0YSk7XG4gICAgICB0aGlzLnN1bi5pbnRlbnNpdHkgPSAyLjY1O1xuICAgICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wNTtcbiAgICAgIGlmICh0aGlzLnJpdmVyTWF0KSB7XG4gICAgICAgIHRoaXMucml2ZXJNYXQuY29sb3Iuc2V0SGV4KGlzVXJiYW4gPyAweDM0NmY3YSA6IGlzUmVzaWRlbnRpYWwgPyAweDJmOGZhOCA6IDB4MzQ5YmIzKTtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5yb3VnaG5lc3MgPSAwLjE2O1xuICAgICAgICB0aGlzLnJpdmVyTWF0Lm1ldGFsbmVzcyA9IDAuMjI7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5mb2FtU3RyZWFrTWF0KSB7XG4gICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5jb2xvci5zZXRIZXgoMHhmZmRmYmYpO1xuICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQub3BhY2l0eSA9IGlzVXJiYW4gPyAwLjI4IDogMC40MjtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHdlYXRoZXIgPT09ICduaWdodCcpIHtcbiAgICAgIC8vIERlZXAgbmF2eS1pbmRpZ28gbmlnaHQgc2t5IHdpdGggc3RhcnMsIG1vb24sIGNvb2wgbW9vbmxpZ2h0LCBhbmQgd2FybSBnbG93aW5nIGxpZ2h0c1xuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnNldCgxNiwgMjgsIDEyKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleCgweDA3MTAyNCk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVNaWRDb2xvci52YWx1ZS5zZXRIZXgoMHgxMTIyNDcpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51SG9yaXpvbkNvbG9yLnZhbHVlLnNldEhleCgweDIyM2E2OSk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5EaXIudmFsdWUuc2V0KDAuMzIsIDAuMzgsIC0wLjg2KS5ub3JtYWxpemUoKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkNvbG9yLnZhbHVlLnNldEhleCgweGM4ZGVmZik7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5HbG93LnZhbHVlID0gMC4zODtcbiAgICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcigweDE2Mjc0YSk7XG4gICAgICBmb2cuY29sb3Iuc2V0SGV4KDB4MWMzMTU5KTtcbiAgICAgIGZvZy5uZWFyID0gNTA7XG4gICAgICBmb2cuZmFyID0gaXNVcmJhbiA/IDE2OCA6IDE1MjtcbiAgICAgIHRoaXMuc3RhcnNQb2ludHMudmlzaWJsZSA9IHRydWU7XG4gICAgICB0aGlzLm1vb25Hcm91cC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuY29sb3Iuc2V0SGV4KDB4MzY0YjcwKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmUuc2V0SGV4KDB4MTIyMDNiKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjI1O1xuICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4NWI4MmM0KTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0Lmdyb3VuZENvbG9yLnNldEhleCgweDFjMmM0Nyk7XG4gICAgICB0aGlzLmhlbWlMaWdodC5pbnRlbnNpdHkgPSAxLjE4O1xuICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4YThjY2ZmKTtcbiAgICAgIHRoaXMuc3VuLmludGVuc2l0eSA9IDEuMzg7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjEyO1xuICAgICAgaWYgKHRoaXMucml2ZXJNYXQpIHtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5jb2xvci5zZXRIZXgoaXNVcmJhbiA/IDB4MWE1MDY2IDogaXNSZXNpZGVudGlhbCA/IDB4MWQ2Mjg1IDogMHgyMDZkOTEpO1xuICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMTU7XG4gICAgICAgIHRoaXMucml2ZXJNYXQubWV0YWxuZXNzID0gMC4yNTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0LmNvbG9yLnNldEhleCgweDllZDRmNSk7XG4gICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5vcGFjaXR5ID0gaXNVcmJhbiA/IDAuMjggOiAwLjM4O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSYWluOiBvdmVyY2FzdCBncmV5LWJsdWUgc2t5LCBtaXN0eSBmb2csIG1vb2R5IHdhdGVyLCAzRCByYWluIHN0cmVha3MgJiBzdXJmYWNlIHJpcHBsZXNcbiAgICAgIHRoaXMuc3VuQmFzZU9mZnNldC5zZXQoMTIsIDMwLCAxNCk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVUb3BDb2xvci52YWx1ZS5zZXRIZXgoMHg0NzVjNmUpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51TWlkQ29sb3IudmFsdWUuc2V0SGV4KDB4Njg3ZjkxKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudUhvcml6b25Db2xvci52YWx1ZS5zZXRIZXgoMHg4ZmE0YjUpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuRGlyLnZhbHVlLnNldCgwLjIsIDAuNywgLTAuNjgpLm5vcm1hbGl6ZSgpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuQ29sb3IudmFsdWUuc2V0SGV4KDB4ZDhlNmYwKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkdsb3cudmFsdWUgPSAwLjE1O1xuICAgICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4N2Q5M2E2KTtcbiAgICAgIGZvZy5jb2xvci5zZXRIZXgoMHg4YWEwYjIpO1xuICAgICAgZm9nLm5lYXIgPSA0MjtcbiAgICAgIGZvZy5mYXIgPSBpc1VyYmFuID8gMTQ4IDogMTM2O1xuICAgICAgdGhpcy5zdGFyc1BvaW50cy52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLm1vb25Hcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICB0aGlzLmNsb3VkTWF0LmNvbG9yLnNldEhleCgweDdjOGY5ZSk7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlLnNldEhleCgweDI4MzY0Mik7XG4gICAgICB0aGlzLmNsb3VkTWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC4xODtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0LmNvbG9yLnNldEhleCgweGI4Y2NkOSk7XG4gICAgICB0aGlzLmhlbWlMaWdodC5ncm91bmRDb2xvci5zZXRIZXgoMHgzNjRhNTQpO1xuICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS40ODtcbiAgICAgIHRoaXMuc3VuLmNvbG9yLnNldEhleCgweGRiZThmMik7XG4gICAgICB0aGlzLnN1bi5pbnRlbnNpdHkgPSAxLjQ1O1xuICAgICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wMjtcbiAgICAgIGlmICh0aGlzLnJpdmVyTWF0KSB7XG4gICAgICAgIHRoaXMucml2ZXJNYXQuY29sb3Iuc2V0SGV4KGlzVXJiYW4gPyAweDFmNWY2YiA6IGlzUmVzaWRlbnRpYWwgPyAweDI0Nzc4YyA6IDB4Mjc4Mzk5KTtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5yb3VnaG5lc3MgPSAwLjE2O1xuICAgICAgICB0aGlzLnJpdmVyTWF0Lm1ldGFsbmVzcyA9IDAuMjI7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5mb2FtU3RyZWFrTWF0KSB7XG4gICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5jb2xvci5zZXRIZXgoMHhjYmU4ZjUpO1xuICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQub3BhY2l0eSA9IDAuMzY7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdW4ucG9zaXRpb24uc2V0KFxuICAgICAgdGhpcy5nZXRSaXZlckNlbnRlclgoMCkgKyB0aGlzLnN1bkJhc2VPZmZzZXQueCxcbiAgICAgIHRoaXMuc3VuQmFzZU9mZnNldC55LFxuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnosXG4gICAgKTtcblxuICAgIC8vIFJhaW4gcGFydGljbGVzICYgcmlwcGxlcyB2aXNpYmlsaXR5XG4gICAgY29uc3QgaXNSYWluID0gd2VhdGhlciA9PT0gJ3JhaW4nO1xuICAgIHRoaXMucmFpbkxpbmVzLnZpc2libGUgPSBpc1JhaW47XG4gICAgdGhpcy5yYWluUmlwcGxlTWVzaC52aXNpYmxlID0gaXNSYWluO1xuXG4gICAgLy8gQm9hdCBoZWFkbGlnaHQsIGJlYW0gJiBkZWNrIGxhbnRlcm5cbiAgICBjb25zdCBpc05pZ2h0ID0gd2VhdGhlciA9PT0gJ25pZ2h0JztcbiAgICBjb25zdCBpc1N1bnNldCA9IHdlYXRoZXIgPT09ICdzdW5zZXQnO1xuICAgIHRoaXMuYm9hdEhlYWRsaWdodC5pbnRlbnNpdHkgPSBpc05pZ2h0ID8gNTYgOiBpc1N1bnNldCA/IDIyIDogaXNSYWluID8gMTggOiAwO1xuICAgIHRoaXMuYm9hdERlY2tMaWdodC5pbnRlbnNpdHkgPSBpc05pZ2h0ID8gOS41IDogaXNTdW5zZXQgPyAzLjUgOiBpc1JhaW4gPyAyLjUgOiAwO1xuICAgIHRoaXMuYm9hdExhbXBNZXNoLnZpc2libGUgPSBpc05pZ2h0IHx8IGlzU3Vuc2V0IHx8IGlzUmFpbjtcbiAgICB0aGlzLmJvYXRCZWFtTWVzaC52aXNpYmxlID0gaXNOaWdodCB8fCBpc1N1bnNldDtcbiAgICBjb25zdCBiZWFtTWF0ID0gdGhpcy5ib2F0QmVhbU1lc2gubWF0ZXJpYWwgYXMgVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gICAgYmVhbU1hdC51bmlmb3Jtcy51T3BhY2l0eS52YWx1ZSA9IGlzTmlnaHQgPyAwLjI0IDogMC4xMjtcblxuICAgIC8vIERvY2sgcG9pbnQgbGlnaHRzXG4gICAgY29uc3QgZG9ja0xpZ2h0SW50ZW5zaXR5ID0gaXNOaWdodCA/IDE4IDogaXNTdW5zZXQgPyA4IDogaXNSYWluID8gNSA6IDA7XG4gICAgaWYgKHRoaXMuc3RhcnREb2NrTGlnaHQpIHRoaXMuc3RhcnREb2NrTGlnaHQuaW50ZW5zaXR5ID0gZG9ja0xpZ2h0SW50ZW5zaXR5O1xuICAgIGlmICh0aGlzLmdvYWxEb2NrTGlnaHQpIHRoaXMuZ29hbERvY2tMaWdodC5pbnRlbnNpdHkgPSBkb2NrTGlnaHRJbnRlbnNpdHkgKiAxLjI7XG5cbiAgICAvLyBTdHJlZXRsYW1wIGdsb3cgaGFsb3NcbiAgICBjb25zdCBzaG93SGFsb3MgPSBpc05pZ2h0IHx8IGlzU3Vuc2V0IHx8IGlzUmFpbjtcbiAgICB0aGlzLnN0cmVldGxhbXBIYWxvTWF0Lm9wYWNpdHkgPSBpc05pZ2h0ID8gMC41NiA6IGlzU3Vuc2V0ID8gMC4zNCA6IDAuMjI7XG4gICAgZm9yIChjb25zdCBoYWxvIG9mIHRoaXMuc3RyZWV0bGFtcEhhbG9zKSB7XG4gICAgICBoYWxvLnZpc2libGUgPSBzaG93SGFsb3M7XG4gICAgfVxuICAgIGlmICh0aGlzLnVyYmFuU3RyZWV0bGFtcEhhbG9NZXNoKSB7XG4gICAgICB0aGlzLnVyYmFuU3RyZWV0bGFtcEhhbG9NZXNoLnZpc2libGUgPSBzaG93SGFsb3M7XG4gICAgfVxuXG4gICAgLy8gRW1pc3NpdmUgbWF0ZXJpYWwgaW50ZW5zaXR5IHVwZGF0ZXMgYWNyb3NzIGFsbCBzdGFnZXNcbiAgICBjb25zdCBsYW1wSW50ZW5zaXR5ID0gaXNOaWdodCA/IDIuOCA6IGlzU3Vuc2V0ID8gMS41IDogaXNSYWluID8gMS4xNSA6IDAuNDU7XG4gICAgZm9yIChjb25zdCBtYXQgb2YgdGhpcy5lbWlzc2l2ZUxhbXBNYXRzKSB7XG4gICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSBsYW1wSW50ZW5zaXR5O1xuICAgIH1cblxuICAgIGNvbnN0IHdhcm1XaW5JbnRlbnNpdHkgPSBpc05pZ2h0ID8gMS44NSA6IGlzU3Vuc2V0ID8gMC44NSA6IGlzUmFpbiA/IDAuNDIgOiAwLjA7XG4gICAgZm9yIChjb25zdCBtYXQgb2YgdGhpcy5lbWlzc2l2ZVdpbmRvd1dhcm1NYXRzKSB7XG4gICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4ZmZjZjc1KTtcbiAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IHdhcm1XaW5JbnRlbnNpdHk7XG4gICAgfVxuXG4gICAgY29uc3QgY29vbFdpbkludGVuc2l0eSA9IGlzTmlnaHQgPyAxLjI1IDogaXNTdW5zZXQgPyAwLjQ4IDogaXNSYWluID8gMC4yOCA6IDAuMDtcbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLmVtaXNzaXZlV2luZG93Q29vbE1hdHMpIHtcbiAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoaXNTdW5zZXQgPyAweGZmYjg3YSA6IDB4OWNkOGZmKTtcbiAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IGNvb2xXaW5JbnRlbnNpdHk7XG4gICAgfVxuXG4gICAgY29uc3QgaGF6YXJkSW50ZW5zaXR5ID0gaXNOaWdodCA/IDAuNTUgOiBpc1JhaW4gPyAwLjIyIDogMC4wO1xuICAgIGZvciAoY29uc3QgbWF0IG9mIHRoaXMuZW1pc3NpdmVIYXphcmRNYXRzKSB7XG4gICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4ZmZjOTMzKTtcbiAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IGhhemFyZEludGVuc2l0eTtcbiAgICB9XG5cbiAgICBjb25zdCB0cmFzaEdsb3cgPSBpc05pZ2h0ID8gMC4zNiA6IGlzUmFpbiA/IDAuMTQgOiAwLjA7XG4gICAgZm9yIChjb25zdCBtYXQgb2YgdGhpcy50cmFzaEdsb3dNYXRzKSB7XG4gICAgICBtYXQuZW1pc3NpdmUuY29weShtYXQuY29sb3IpO1xuICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gdHJhc2hHbG93O1xuICAgIH1cblxuICAgIC8vIERpc3RhbnQgaG9yaXpvbiBza3lsaW5lIHN1YnRsZSBnbG93IGF0IG5pZ2h0XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMuaG9yaXpvblNreWxpbmVNYXRzKSB7XG4gICAgICBpZiAoaXNOaWdodCkge1xuICAgICAgICBpdGVtLm1hdC5jb2xvci5zZXRIZXgoMHgxZjMwNTIpO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgyYTNiNWMpO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuNDU7XG4gICAgICB9IGVsc2UgaWYgKGlzU3Vuc2V0KSB7XG4gICAgICAgIGl0ZW0ubWF0LmNvbG9yLnNldEhleChpdGVtLmJhc2VDb2xvcikubGVycChuZXcgVEhSRUUuQ29sb3IoMHhjOTdlNzUpLCAwLjM1KTtcbiAgICAgICAgaXRlbS5tYXQuZW1pc3NpdmUuc2V0SGV4KDB4M2EyMDI4KTtcbiAgICAgICAgaXRlbS5tYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpdGVtLm1hdC5jb2xvci5zZXRIZXgoaXRlbS5iYXNlQ29sb3IpO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgwMDAwMDApO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zZXRCb2F0Rmxhc2goMCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXRpYyBzbW9vdGhlcnN0ZXAodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgdCkpO1xuICAgIHJldHVybiBjICogYyAqIGMgKiAoYyAqIChjICogNiAtIDE1KSArIDEwKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJ2ZVhBdERpc3RhbmNlKHM6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3Qgc3RhcnRTdHJhaWdodCA9IDQ4O1xuICAgIGNvbnN0IHN0YXJ0UmFtcCA9IDYwO1xuICAgIGNvbnN0IGdvYWxTdHJhaWdodCA9IDU1O1xuICAgIGNvbnN0IGdvYWxSYW1wID0gNzA7XG4gICAgY29uc3QgY291cnNlTGVuZ3RoID0gU1RBR0VTW3RoaXMuY3VycmVudFN0YWdlXS5jb3Vyc2VEaXN0YW5jZTtcbiAgICBjb25zdCBnb2FsU3RyYWlnaHRTdGFydCA9IGNvdXJzZUxlbmd0aCAtIGdvYWxTdHJhaWdodDtcblxuICAgIGlmIChzIDw9IHN0YXJ0U3RyYWlnaHQgfHwgcyA+PSBnb2FsU3RyYWlnaHRTdGFydCkge1xuICAgICAgcmV0dXJuIDA7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhcnRFbnYgPVxuICAgICAgcyA8IHN0YXJ0U3RyYWlnaHQgKyBzdGFydFJhbXBcbiAgICAgICAgPyBSaXZlcldvcmxkLnNtb290aGVyc3RlcCgocyAtIHN0YXJ0U3RyYWlnaHQpIC8gc3RhcnRSYW1wKVxuICAgICAgICA6IDE7XG4gICAgY29uc3QgZ29hbEVudiA9XG4gICAgICBzID4gZ29hbFN0cmFpZ2h0U3RhcnQgLSBnb2FsUmFtcFxuICAgICAgICA/IFJpdmVyV29ybGQuc21vb3RoZXJzdGVwKChnb2FsU3RyYWlnaHRTdGFydCAtIHMpIC8gZ29hbFJhbXApXG4gICAgICAgIDogMTtcbiAgICBjb25zdCBlbnZlbG9wZSA9IHN0YXJ0RW52ICogZ29hbEVudjtcblxuICAgIGNvbnN0IHUgPSBzIC0gc3RhcnRTdHJhaWdodDtcbiAgICBpZiAodGhpcy5jdXJyZW50U3RhZ2UgPT09ICd1cmJhbicpIHtcbiAgICAgIHJldHVybiBlbnZlbG9wZSAqICgxNC4wICogTWF0aC5zaW4odSAqIDAuMDI4KSArIDUuOCAqIE1hdGguc2luKHUgKiAwLjA2MSkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJyZW50U3RhZ2UgPT09ICdyZXNpZGVudGlhbCcpIHtcbiAgICAgIHJldHVybiBlbnZlbG9wZSAqICgxMy4wICogTWF0aC5zaW4odSAqIDAuMDI2KSAtIDUuNSAqIE1hdGguc2luKHUgKiAwLjA1NCkpO1xuICAgIH1cbiAgICByZXR1cm4gZW52ZWxvcGUgKiAoMTUuMCAqIE1hdGguc2luKHUgKiAwLjAyMykgKyA2LjAgKiBNYXRoLnNpbih1ICogMC4wNDkpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJ2ZVNsb3BlQXREaXN0YW5jZShzOiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGVwcyA9IDAuMjU7XG4gICAgcmV0dXJuICh0aGlzLmdldEN1cnZlWEF0RGlzdGFuY2UocyArIGVwcykgLSB0aGlzLmdldEN1cnZlWEF0RGlzdGFuY2UocyAtIGVwcykpIC8gKDIgKiBlcHMpO1xuICB9XG5cbiAgcHVibGljIGdldFJpdmVyQ2VudGVyWCh6OiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmdldEN1cnZlWEF0RGlzdGFuY2UodGhpcy5zY3JvbGxEaXN0YW5jZSAtIHopO1xuICB9XG5cbiAgcHVibGljIGdldFJpdmVyU2xvcGUoejogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5nZXRDdXJ2ZVNsb3BlQXREaXN0YW5jZSh0aGlzLnNjcm9sbERpc3RhbmNlIC0geik7XG4gIH1cblxuICBwdWJsaWMgZ2V0Uml2ZXJZYXcoejogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gLU1hdGguYXRhbih0aGlzLmdldFJpdmVyU2xvcGUoeikpO1xuICB9XG5cbiAgcHVibGljIHNldFNjcm9sbERpc3RhbmNlKGRpc3Q6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2Nyb2xsRGlzdGFuY2UgPSBkaXN0O1xuICAgIHRoaXMudXBkYXRlQ3VydmVkR2VvbWV0cnkoKTtcbiAgICB0aGlzLnN5bmNTY2VuZXJ5VHJhbnNmb3JtcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cExpZ2h0aW5nKCk6IHZvaWQge1xuICAgIGNvbnN0IGhlbWkgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KDB4ZGZmN2ZmLCAweDNhN2Q0YSwgMS41KTtcbiAgICB0aGlzLnNjZW5lLmFkZChoZW1pKTtcbiAgICB0aGlzLmhlbWlMaWdodCA9IGhlbWk7XG5cbiAgICBjb25zdCBzdW4gPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgweGZmZjVkYywgMi41KTtcbiAgICBzdW4ucG9zaXRpb24uc2V0KDE4LCAzMiwgMTYpO1xuICAgIHN1bi5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBzdW4uc2hhZG93Lm1hcFNpemUuc2V0KDEwMjQsIDEwMjQpO1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLm5lYXIgPSAyO1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLmZhciA9IDk1O1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtMjg7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEucmlnaHQgPSAyODtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS50b3AgPSAzNDtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtMjI7XG4gICAgc3VuLnNoYWRvdy5iaWFzID0gLTAuMDAwNTtcbiAgICB0aGlzLnNjZW5lLmFkZChzdW4pO1xuICAgIHRoaXMuc2NlbmUuYWRkKHN1bi50YXJnZXQpO1xuICAgIHRoaXMuc3VuID0gc3VuO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFNreUFuZEhvcml6b24oKTogdm9pZCB7XG4gICAgLy8gR3JhZGllbnQgc2t5IGRvbWUgKHplbml0aCAtPiBtaWQgLT4gaG9yaXpvbiArIHNvZnQgc3VuL21vb24gZ2xvdylcbiAgICB0aGlzLnNreVVuaWZvcm1zID0ge1xuICAgICAgdVRvcENvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHgzYmE4ZjIpIH0sXG4gICAgICB1TWlkQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweDc0ZDJmZikgfSxcbiAgICAgIHVIb3Jpem9uQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGIyZWNmZikgfSxcbiAgICAgIHVTdW5EaXI6IHsgdmFsdWU6IG5ldyBUSFJFRS5WZWN0b3IzKDAuMzIsIDAuNTgsIC0wLjc1KS5ub3JtYWxpemUoKSB9LFxuICAgICAgdVN1bkNvbG9yOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoMHhmZmY2ZDYpIH0sXG4gICAgICB1U3VuR2xvdzogeyB2YWx1ZTogMC42NSB9LFxuICAgIH07XG4gICAgY29uc3Qgc2t5R2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDIwNSwgMjQsIDE2KTtcbiAgICBjb25zdCBza3lNYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdW5pZm9ybXM6IHRoaXMuc2t5VW5pZm9ybXMsXG4gICAgICBzaWRlOiBUSFJFRS5CYWNrU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgZm9nOiBmYWxzZSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkRGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdldvcmxkRGlyID0gbm9ybWFsaXplKHBvc2l0aW9uKTtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVUb3BDb2xvcjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVNaWRDb2xvcjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVIb3Jpem9uQ29sb3I7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1U3VuRGlyO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdVN1bkNvbG9yO1xuICAgICAgICB1bmlmb3JtIGZsb2F0IHVTdW5HbG93O1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdldvcmxkRGlyO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdmVjMyBkaXIgPSBub3JtYWxpemUodldvcmxkRGlyKTtcbiAgICAgICAgICBmbG9hdCBoID0gY2xhbXAoZGlyLnksIDAuMCwgMS4wKTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IG1peCh1SG9yaXpvbkNvbG9yLCB1TWlkQ29sb3IsIHNtb290aHN0ZXAoMC4wLCAwLjI4LCBoKSk7XG4gICAgICAgICAgY29sID0gbWl4KGNvbCwgdVRvcENvbG9yLCBzbW9vdGhzdGVwKDAuMjQsIDAuODUsIGgpKTtcbiAgICAgICAgICBmbG9hdCBzdW5Eb3QgPSBtYXgoZG90KGRpciwgbm9ybWFsaXplKHVTdW5EaXIpKSwgMC4wKTtcbiAgICAgICAgICBmbG9hdCBoYWxvID0gcG93KHN1bkRvdCwgMTIuMCkgKiAwLjM1ICsgcG93KHN1bkRvdCwgMTIwLjApICogMC45O1xuICAgICAgICAgIGNvbCArPSB1U3VuQ29sb3IgKiBoYWxvICogdVN1bkdsb3c7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgdGhpcy5za3lEb21lID0gbmV3IFRIUkVFLk1lc2goc2t5R2VvLCBza3lNYXQpO1xuICAgIHRoaXMuc2t5RG9tZS5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5za3lEb21lKTtcblxuICAgIC8vIE5pZ2h0IHN0YXJmaWVsZCBpbiB0aGUgdXBwZXIgc2t5IGRvbWVcbiAgICBjb25zdCBzdGFyQ291bnQgPSAyNDA7XG4gICAgY29uc3Qgc3RhclBvcyA9IG5ldyBGbG9hdDMyQXJyYXkoc3RhckNvdW50ICogMyk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGFyQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdGhldGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBwaGkgPSBNYXRoLmFjb3MoMC4xNCArIE1hdGgucmFuZG9tKCkgKiAwLjg0KTtcbiAgICAgIGNvbnN0IHIgPSAxODU7XG4gICAgICBzdGFyUG9zW2kgKiAzXSA9IHIgKiBNYXRoLnNpbihwaGkpICogTWF0aC5jb3ModGhldGEpO1xuICAgICAgc3RhclBvc1tpICogMyArIDFdID0gciAqIE1hdGguY29zKHBoaSk7XG4gICAgICBzdGFyUG9zW2kgKiAzICsgMl0gPSByICogTWF0aC5zaW4ocGhpKSAqIE1hdGguc2luKHRoZXRhKTtcbiAgICB9XG4gICAgY29uc3Qgc3RhckdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIHN0YXJHZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUoc3RhclBvcywgMykpO1xuICAgIGNvbnN0IHN0YXJNYXQgPSBuZXcgVEhSRUUuUG9pbnRzTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZWFmNGZmLFxuICAgICAgc2l6ZTogMS41LFxuICAgICAgc2l6ZUF0dGVudWF0aW9uOiB0cnVlLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjksXG4gICAgICBmb2c6IGZhbHNlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5zdGFyc1BvaW50cyA9IG5ldyBUSFJFRS5Qb2ludHMoc3Rhckdlbywgc3Rhck1hdCk7XG4gICAgdGhpcy5zdGFyc1BvaW50cy52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5zdGFyc1BvaW50cy5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdGFyc1BvaW50cyk7XG5cbiAgICAvLyBHbG93aW5nIG5pZ2h0IG1vb24gd2l0aCBzb2Z0IG91dGVyIGhhbG9cbiAgICB0aGlzLm1vb25Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGNvbnN0IG1vb25EaXNjID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoNS44LCAxNiwgMTIpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmOGRjLCBmb2c6IGZhbHNlIH0pLFxuICAgICk7XG4gICAgY29uc3QgbW9vbkhhbG8gPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgxMC41LCAxNiwgMTIpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IDB4YWFkMGZmLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC4yMixcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgICBmb2c6IGZhbHNlLFxuICAgICAgfSksXG4gICAgKTtcbiAgICB0aGlzLm1vb25Hcm91cC5hZGQobW9vbkRpc2MpO1xuICAgIHRoaXMubW9vbkdyb3VwLmFkZChtb29uSGFsbyk7XG4gICAgdGhpcy5tb29uR3JvdXAucG9zaXRpb24uc2V0KDY2LCAzOSwgLTE0OCk7XG4gICAgdGhpcy5tb29uR3JvdXAudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMubW9vbkdyb3VwKTtcblxuICAgIHRoaXMuaG9yaXpvbkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5ob3Jpem9uR3JvdXApO1xuXG4gICAgdGhpcy5uYXR1cmVIb3Jpem9uR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnJlc2lkZW50aWFsSG9yaXpvbkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy51cmJhbkhvcml6b25Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuaG9yaXpvbkdyb3VwLmFkZCh0aGlzLm5hdHVyZUhvcml6b25Hcm91cCk7XG4gICAgdGhpcy5ob3Jpem9uR3JvdXAuYWRkKHRoaXMucmVzaWRlbnRpYWxIb3Jpem9uR3JvdXApO1xuICAgIHRoaXMuaG9yaXpvbkdyb3VwLmFkZCh0aGlzLnVyYmFuSG9yaXpvbkdyb3VwKTtcblxuICAgIC8vIFN0YWdlIDE6IERpc3RhbnQgbG93LXBvbHkgc3VubGl0IG1vdW50YWluIHJhbmdlXG4gICAgY29uc3QgaGlsbE1hdEZhciA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg1YWI4ODUsXG4gICAgICByb3VnaG5lc3M6IDAuOSxcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuICAgIGNvbnN0IGhpbGxNYXRNaWQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4M2ZhMzYyLFxuICAgICAgcm91Z2huZXNzOiAwLjg4LFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgfSk7XG5cbiAgICBjb25zdCBoaWxsQ29uZmlncyA9IFtcbiAgICAgIHsgeDogLTkyLCB6OiAtMTM1LCByOiAzNCwgaDogMjgsIG1hdDogaGlsbE1hdEZhciB9LFxuICAgICAgeyB4OiAtNTgsIHo6IC0xMzgsIHI6IDMyLCBoOiAyNSwgbWF0OiBoaWxsTWF0RmFyIH0sXG4gICAgICB7IHg6IC0yMiwgejogLTE0MiwgcjogMjgsIGg6IDIyLCBtYXQ6IGhpbGxNYXRGYXIgfSxcbiAgICAgIHsgeDogMjQsIHo6IC0xNDAsIHI6IDMwLCBoOiAyNSwgbWF0OiBoaWxsTWF0RmFyIH0sXG4gICAgICB7IHg6IDYwLCB6OiAtMTM0LCByOiAzNiwgaDogMzAsIG1hdDogaGlsbE1hdEZhciB9LFxuICAgICAgeyB4OiA5NiwgejogLTEzMiwgcjogMzQsIGg6IDI3LCBtYXQ6IGhpbGxNYXRGYXIgfSxcbiAgICAgIHsgeDogLTQyLCB6OiAtMTIyLCByOiAyMiwgaDogMTYsIG1hdDogaGlsbE1hdE1pZCB9LFxuICAgICAgeyB4OiA0NiwgejogLTEyMCwgcjogMjQsIGg6IDE3LCBtYXQ6IGhpbGxNYXRNaWQgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgaGMgb2YgaGlsbENvbmZpZ3MpIHtcbiAgICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoaGMuciwgaGMuaCwgNik7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBoYy5tYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5zZXQoaGMueCwgaGMuaCAqIDAuNDIgLSAxLCBoYy56KTtcbiAgICAgIHRoaXMubmF0dXJlSG9yaXpvbkdyb3VwLmFkZChtZXNoKTtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSAyOiBTb2Z0IGRpc3RhbnQgc3VidXJiYW4gaGlsbHMgKyBzdHlsaXplZCB0b3duIHNreWxpbmUgc2lsaG91ZXR0ZXNcbiAgICBjb25zdCB1cmJhbkhpbGxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4N2JjMmE4LFxuICAgICAgcm91Z2huZXNzOiAwLjkyLFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgfSk7XG4gICAgZm9yIChjb25zdCBoYyBvZiBbXG4gICAgICB7IHg6IC04NiwgejogLTE0NiwgcjogMzgsIGg6IDIwIH0sXG4gICAgICB7IHg6IC0zNCwgejogLTE0OCwgcjogMzQsIGg6IDE3IH0sXG4gICAgICB7IHg6IDI4LCB6OiAtMTQ4LCByOiAzNiwgaDogMTggfSxcbiAgICAgIHsgeDogODQsIHo6IC0xNDQsIHI6IDM4LCBoOiAyMSB9LFxuICAgIF0pIHtcbiAgICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KGhjLnIsIGhjLmgsIDYpLCB1cmJhbkhpbGxNYXQpO1xuICAgICAgbWVzaC5wb3NpdGlvbi5zZXQoaGMueCwgaGMuaCAqIDAuNDIgLSAxLCBoYy56KTtcbiAgICAgIHRoaXMucmVzaWRlbnRpYWxIb3Jpem9uR3JvdXAuYWRkKG1lc2gpO1xuICAgIH1cblxuICAgIGNvbnN0IHNreWxpbmVDb2xvcnMgPSBbMHhiNGQ0ZTYsIDB4YzhkY2U4LCAweGQ5ZDNjN107XG4gICAgY29uc3Qgc2t5bGluZU1hdHMgPSBza3lsaW5lQ29sb3JzLm1hcCgoY29sKSA9PiB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogY29sLCByb3VnaG5lc3M6IDAuODUsIGZsYXRTaGFkaW5nOiB0cnVlIH0pO1xuICAgICAgdGhpcy5ob3Jpem9uU2t5bGluZU1hdHMucHVzaCh7IG1hdCwgYmFzZUNvbG9yOiBjb2wgfSk7XG4gICAgICByZXR1cm4gbWF0O1xuICAgIH0pO1xuICAgIGNvbnN0IHNreWxpbmVTcGVjcyA9IFtcbiAgICAgIFstOTIsIDEyLCAxOCwgMTBdLCBbLTc2LCAxNCwgMTQsIDEwXSwgWy02MCwgMTEsIDIyLCAxMF0sIFstNDYsIDE1LCAxNiwgMTBdLFxuICAgICAgWy0zMiwgMTAsIDEyLCA5XSwgWzMwLCAxMiwgMTUsIDEwXSwgWzQ0LCAxNCwgMjEsIDEwXSwgWzYwLCAxMSwgMTQsIDldLFxuICAgICAgWzc0LCAxNSwgMTksIDEwXSwgWzkwLCAxMywgMTUsIDEwXSxcbiAgICBdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2t5bGluZVNwZWNzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBbYngsIGJ3LCBiaCwgYmRdID0gc2t5bGluZVNwZWNzW2ldO1xuICAgICAgY29uc3QgYmxkZyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoYncsIGJoLCBiZCksXG4gICAgICAgIHNreWxpbmVNYXRzW2kgJSBza3lsaW5lTWF0cy5sZW5ndGhdLFxuICAgICAgKTtcbiAgICAgIGJsZGcucG9zaXRpb24uc2V0KGJ4LCBiaCAqIDAuNSAtIDEsIC0xMzQgLSAoaSAlIDMpICogNCk7XG4gICAgICB0aGlzLnJlc2lkZW50aWFsSG9yaXpvbkdyb3VwLmFkZChibGRnKTtcbiAgICB9XG5cbiAgICAvLyBTdGFnZSAzOiBEZW5zZSBkaXN0YW50IG1ldHJvcG9saXRhbiBza3lzY3JhcGVyIHNreWxpbmVcbiAgICBjb25zdCBtZXRyb1NwZWNzQ29sb3JzOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgICAgIFsweDg5YWVjMiwgMC42NV0sXG4gICAgICBbMHhhNGMwZDAsIDAuNzJdLFxuICAgICAgWzB4YmVkMGRiLCAwLjc4XSxcbiAgICAgIFsweDc0OWRiMiwgMC42MF0sXG4gICAgXTtcbiAgICBjb25zdCBtZXRyb01hdHMgPSBtZXRyb1NwZWNzQ29sb3JzLm1hcCgoW2NvbCwgcm91Z2hdKSA9PiB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogY29sLCByb3VnaG5lc3M6IHJvdWdoLCBmbGF0U2hhZGluZzogdHJ1ZSB9KTtcbiAgICAgIHRoaXMuaG9yaXpvblNreWxpbmVNYXRzLnB1c2goeyBtYXQsIGJhc2VDb2xvcjogY29sIH0pO1xuICAgICAgcmV0dXJuIG1hdDtcbiAgICB9KTtcbiAgICBjb25zdCBtZXRyb1NwZWNzID0gW1xuICAgICAgWy05OCwgMTYsIDQ4LCAxNF0sIFstODAsIDE0LCA1OCwgMTNdLCBbLTY0LCAxOCwgNDIsIDE0XSwgWy00NiwgMTUsIDY0LCAxNF0sXG4gICAgICBbLTMwLCAxMywgNDYsIDEyXSwgWy0xNCwgMTQsIDU0LCAxMl0sIFsyLCAxNiwgNDAsIDEyXSwgWzE4LCAxNSwgNjIsIDE0XSxcbiAgICAgIFszNCwgMTQsIDQ4LCAxMl0sIFs1MCwgMTgsIDU2LCAxNF0sIFs2OCwgMTUsIDQ0LCAxM10sIFs4NiwgMTYsIDUyLCAxNF0sXG4gICAgXTtcbiAgICBjb25zdCBtZXRyb0dlb0J1Y2tldHM6IFRIUkVFLkJ1ZmZlckdlb21ldHJ5W11bXSA9IG1ldHJvTWF0cy5tYXAoKCkgPT4gW10pO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbWV0cm9TcGVjcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgW2J4LCBidywgYmgsIGJkXSA9IG1ldHJvU3BlY3NbaV07XG4gICAgICBjb25zdCBnID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KGJ3LCBiaCwgYmQpO1xuICAgICAgZy50cmFuc2xhdGUoYngsIGJoICogMC41IC0gMSwgLTE1MiAtIChpICUgMykgKiA2KTtcbiAgICAgIG1ldHJvR2VvQnVja2V0c1tpICUgbWV0cm9NYXRzLmxlbmd0aF0ucHVzaChnKTtcbiAgICB9XG4gICAgZm9yIChsZXQgbSA9IDA7IG0gPCBtZXRyb01hdHMubGVuZ3RoOyBtKyspIHtcbiAgICAgIGNvbnN0IGJ1Y2tldCA9IG1ldHJvR2VvQnVja2V0c1ttXTtcbiAgICAgIGlmIChidWNrZXQubGVuZ3RoID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IG1lcmdlZCA9IG1lcmdlR2VvbWV0cmllcyhidWNrZXQsIGZhbHNlKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBidWNrZXQpIGcuZGlzcG9zZSgpO1xuICAgICAgaWYgKG1lcmdlZCkge1xuICAgICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2gobWVyZ2VkLCBtZXRyb01hdHNbbV0pO1xuICAgICAgICBtZXNoLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gZmFsc2U7XG4gICAgICAgIHRoaXMudXJiYW5Ib3Jpem9uR3JvdXAuYWRkKG1lc2gpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNoYXJlZCBzdHlsaXplZCBwdWZmeSBsb3ctcG9seSBjbG91ZHMgaGlnaCBpbiB0aGUgc2t5IChzaW5nbGUgSW5zdGFuY2VkTWVzaClcbiAgICBjb25zdCBjbG91ZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICByb3VnaG5lc3M6IDAuODUsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmNsb3VkTWF0ID0gY2xvdWRNYXQ7XG4gICAgY29uc3QgY2xvdWRTcG90cyA9IFtcbiAgICAgIFstNTUsIDI1LCAtODgsIDEuM10sXG4gICAgICBbLTI4LCAyNiwgLTg1LCAxLjRdLFxuICAgICAgWzE4LCAzMCwgLTEwNSwgMS44XSxcbiAgICAgIFs0OCwgMjQsIC03NSwgMS4zXSxcbiAgICAgIFstMTAsIDI5LCAtMTE4LCAxLjZdLFxuICAgICAgWzc1LCAyNywgLTk1LCAxLjVdLFxuICAgIF07XG4gICAgY29uc3QgY2xvdWRPZmZzZXRzID0gW1xuICAgICAgWzAsIDAsIDAsIDMuMl0sXG4gICAgICBbLTIuOCwgLTAuNCwgMC40LCAyLjNdLFxuICAgICAgWzIuNywgLTAuMywgLTAuMywgMi40XSxcbiAgICAgIFswLjQsIDEuMSwgMC4yLCAyLjFdLFxuICAgIF07XG4gICAgY29uc3QgY2xvdWRHZW8gPSBuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeSgxLCAxKTtcbiAgICBjb25zdCBjbG91ZEluc3RhbmNlZCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKFxuICAgICAgY2xvdWRHZW8sXG4gICAgICBjbG91ZE1hdCxcbiAgICAgIGNsb3VkU3BvdHMubGVuZ3RoICogY2xvdWRPZmZzZXRzLmxlbmd0aCxcbiAgICApO1xuICAgIGNsb3VkSW5zdGFuY2VkLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICBjbG91ZEluc3RhbmNlZC5yZWNlaXZlU2hhZG93ID0gZmFsc2U7XG4gICAgY2xvdWRJbnN0YW5jZWQuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIGxldCBjSWR4ID0gMDtcbiAgICBmb3IgKGNvbnN0IFtjeCwgY3ksIGN6LCBzY10gb2YgY2xvdWRTcG90cykge1xuICAgICAgZm9yIChjb25zdCBbb3gsIG95LCBveiwgcmFkXSBvZiBjbG91ZE9mZnNldHMpIHtcbiAgICAgICAgdGhpcy5fZHVtbXlQb3Muc2V0KGN4ICsgb3ggKiBzYywgY3kgKyBveSAqIHNjLCBjeiArIG96ICogc2MpO1xuICAgICAgICB0aGlzLl9kdW1teVF1YXQuaWRlbnRpdHkoKTtcbiAgICAgICAgdGhpcy5fZHVtbXlTY2FsZS5zZXQoMS4yICogcmFkICogc2MsIDAuNjUgKiByYWQgKiBzYywgMC45ICogcmFkICogc2MpO1xuICAgICAgICB0aGlzLl9kdW1teU1hdC5jb21wb3NlKHRoaXMuX2R1bW15UG9zLCB0aGlzLl9kdW1teVF1YXQsIHRoaXMuX2R1bW15U2NhbGUpO1xuICAgICAgICBjbG91ZEluc3RhbmNlZC5zZXRNYXRyaXhBdChjSWR4KyssIHRoaXMuX2R1bW15TWF0KTtcbiAgICAgIH1cbiAgICB9XG4gICAgY2xvdWRJbnN0YW5jZWQuaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIHRoaXMuaG9yaXpvbkdyb3VwLmFkZChjbG91ZEluc3RhbmNlZCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwQm9hdExpZ2h0aW5nKCk6IHZvaWQge1xuICAgIC8vIEZvcndhcmQgYm93IGhlYWRsaWdodCBzcG90bGlnaHQgaWxsdW1pbmF0aW5nIHRoZSByaXZlciBhaGVhZCBhdCBuaWdodC9kdXNrL3JhaW5cbiAgICB0aGlzLmJvYXRIZWFkbGlnaHQgPSBuZXcgVEhSRUUuU3BvdExpZ2h0KDB4ZmZmMWM0LCAwLCA0MCwgTWF0aC5QSSAvIDQuMiwgMC41NSwgMS40KTtcbiAgICB0aGlzLmJvYXRIZWFkbGlnaHQucG9zaXRpb24uc2V0KDAsIDEuNjUsIC0xLjYpO1xuICAgIGNvbnN0IHRhcmdldCA9IG5ldyBUSFJFRS5PYmplY3QzRCgpO1xuICAgIHRhcmdldC5wb3NpdGlvbi5zZXQoMCwgMC4wLCAtMTUuMCk7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRhcmdldCk7XG4gICAgdGhpcy5ib2F0SGVhZGxpZ2h0LnRhcmdldCA9IHRhcmdldDtcbiAgICB0aGlzLmJvYXRHcm91cC5hZGQodGhpcy5ib2F0SGVhZGxpZ2h0KTtcblxuICAgIC8vIFdhcm0gZGVjay9jYWJpbiBsYW50ZXJuIHBvaW50IGxpZ2h0IHNvIHRoZSBib2F0IGl0c2VsZiBzdGF5cyBjcmlzcCAmIGNvenkgYXQgbmlnaHRcbiAgICB0aGlzLmJvYXREZWNrTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmZDI3ZCwgMCwgMTQsIDEuNyk7XG4gICAgdGhpcy5ib2F0RGVja0xpZ2h0LnBvc2l0aW9uLnNldCgwLCAyLjE1LCAwLjIpO1xuICAgIHRoaXMuYm9hdEdyb3VwLmFkZCh0aGlzLmJvYXREZWNrTGlnaHQpO1xuXG4gICAgLy8gR2xvd2luZyBib3cgaGVhZGxhbXAgYnVsYlxuICAgIHRoaXMuYm9hdExhbXBNZXNoID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoMC4xOCwgMTAsIDgpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmN2Q2IH0pLFxuICAgICk7XG4gICAgdGhpcy5ib2F0TGFtcE1lc2gucG9zaXRpb24uc2V0KDAsIDEuNDUsIC0xLjg1KTtcbiAgICB0aGlzLmJvYXRMYW1wTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRoaXMuYm9hdExhbXBNZXNoKTtcblxuICAgIC8vIFN1YnRsZSB2b2x1bWV0cmljLXN0eWxlIGhlYWRsaWdodCBiZWFtIGNvbmUgZmFkaW5nIHNtb290aGx5IGFoZWFkIG9mIHRoZSBib3dcbiAgICBjb25zdCBiZWFtR2VvID0gbmV3IFRIUkVFLkNvbmVHZW9tZXRyeSgzLjQsIDEzLjUsIDIwLCAxLCB0cnVlKTtcbiAgICBiZWFtR2VvLnRyYW5zbGF0ZSgwLCAtNi43NSwgMCk7XG4gICAgYmVhbUdlby5yb3RhdGVYKE1hdGguUEkgLyAyIC0gMC4xMik7XG4gICAgY29uc3QgYmVhbU1hdCA9IG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB1bmlmb3Jtczoge1xuICAgICAgICB1Q29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGZmZWViMCkgfSxcbiAgICAgICAgdU9wYWNpdHk6IHsgdmFsdWU6IDAuMjIgfSxcbiAgICAgIH0sXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvcjtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IGZhZGUgPSBwb3coY2xhbXAodlV2LnksIDAuMCwgMS4wKSwgMS44NSk7XG4gICAgICAgICAgZmxvYXQgdGlwU29mdCA9IHNtb290aHN0ZXAoMS4wLCAwLjg4LCB2VXYueSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNCh1Q29sb3IsIGZhZGUgKiB0aXBTb2Z0ICogdU9wYWNpdHkpO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuICAgIHRoaXMuYm9hdEJlYW1NZXNoID0gbmV3IFRIUkVFLk1lc2goYmVhbUdlbywgYmVhbU1hdCk7XG4gICAgdGhpcy5ib2F0QmVhbU1lc2gucG9zaXRpb24uc2V0KDAsIDEuNDIsIC0xLjg1KTtcbiAgICB0aGlzLmJvYXRCZWFtTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRoaXMuYm9hdEJlYW1NZXNoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBSYWluU3lzdGVtKCk6IHZvaWQge1xuICAgIGNvbnN0IGRyb3BDb3VudCA9IDI2MDtcbiAgICB0aGlzLnJhaW5Qb3NpdGlvbnMgPSBuZXcgRmxvYXQzMkFycmF5KGRyb3BDb3VudCAqIDIgKiAzKTtcbiAgICB0aGlzLnJhaW5Ecm9wcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZHJvcENvdW50OyBpKyspIHtcbiAgICAgIHRoaXMucmFpbkRyb3BzLnB1c2goe1xuICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA1NCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIDI0LFxuICAgICAgICB6OiAtNjIgKyBNYXRoLnJhbmRvbSgpICogNzgsXG4gICAgICAgIHNwZWVkOiAzMiArIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgbGVuOiAxLjA1ICsgTWF0aC5yYW5kb20oKSAqIDAuNzUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgY29uc3QgcmFpbkdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIHJhaW5HZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUodGhpcy5yYWluUG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgcmFpbk1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhkY2YyZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNDQsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnJhaW5MaW5lcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMocmFpbkdlbywgcmFpbk1hdCk7XG4gICAgdGhpcy5yYWluTGluZXMudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMucmFpbkxpbmVzLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnJhaW5MaW5lcyk7XG5cbiAgICAvLyBFeHBhbmRpbmcgcml2ZXIgc3VyZmFjZSByYWluIHJpcHBsZXMgKHNpbmdsZSBJbnN0YW5jZWRNZXNoKVxuICAgIGNvbnN0IHJpcHBsZUNvdW50ID0gMjY7XG4gICAgY29uc3QgcmlwcGxlR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjE0LCAwLjI0LCAxMik7XG4gICAgcmlwcGxlR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCByaXBwbGVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmZmZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjQ4LFxuICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5yYWluUmlwcGxlTWVzaCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHJpcHBsZUdlbywgcmlwcGxlTWF0LCByaXBwbGVDb3VudCk7XG4gICAgdGhpcy5yYWluUmlwcGxlTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5yYWluUmlwcGxlTWVzaC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5yYWluUmlwcGxlTWVzaCk7XG4gICAgdGhpcy5yYWluUmlwcGxlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmlwcGxlQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgbWF4QWdlID0gMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjI1O1xuICAgICAgY29uc3QgeiA9IC0xMCAtIE1hdGgucmFuZG9tKCkgKiA0MjtcbiAgICAgIHRoaXMucmFpblJpcHBsZXMucHVzaCh7XG4gICAgICAgIHosXG4gICAgICAgIGFnZTogTWF0aC5yYW5kb20oKSAqIG1heEFnZSxcbiAgICAgICAgbWF4QWdlLFxuICAgICAgICBtYXhTY2FsZTogMS41ICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgbGFuZVg6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE5LjAsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuX2R1bW15UG9zLnNldCgwLCAwLjA0NSwgeik7XG4gICAgICB0aGlzLl9kdW1teVF1YXQuaWRlbnRpdHkoKTtcbiAgICAgIHRoaXMuX2R1bW15U2NhbGUuc2V0U2NhbGFyKDAuMDAxKTtcbiAgICAgIHRoaXMuX2R1bW15TWF0LmNvbXBvc2UodGhpcy5fZHVtbXlQb3MsIHRoaXMuX2R1bW15UXVhdCwgdGhpcy5fZHVtbXlTY2FsZSk7XG4gICAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuX2R1bW15TWF0KTtcbiAgICAgIHRoaXMuX2R1bW15Q29sb3Iuc2V0UkdCKDAsIDAsIDApO1xuICAgICAgdGhpcy5yYWluUmlwcGxlTWVzaC5zZXRDb2xvckF0KGksIHRoaXMuX2R1bW15Q29sb3IpO1xuICAgIH1cbiAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICBpZiAodGhpcy5yYWluUmlwcGxlTWVzaC5pbnN0YW5jZUNvbG9yKSB7XG4gICAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkQXNzZXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHRleExvYWRlciA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCk7XG4gICAgY29uc3QgbG9hZFRleCA9ICh1cmw6IHN0cmluZywgcng6IG51bWJlciwgcnk6IG51bWJlcik6IFByb21pc2U8VEhSRUUuVGV4dHVyZT4gPT5cbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiB7XG4gICAgICAgIHRleExvYWRlci5sb2FkKFxuICAgICAgICAgIHVybCxcbiAgICAgICAgICAodCkgPT4ge1xuICAgICAgICAgICAgdC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgICAgICAgICB0LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgICB0LndyYXBUID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgICB0LnJlcGVhdC5zZXQocngsIHJ5KTtcbiAgICAgICAgICAgIHJlc29sdmUodCk7XG4gICAgICAgICAgfSxcbiAgICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgICAgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgZmFsbGJhY2sgPSBuZXcgVEhSRUUuRGF0YVRleHR1cmUobmV3IFVpbnQ4QXJyYXkoWzE4MCwgMTg1LCAxOTAsIDI1NV0pLCAxLCAxKTtcbiAgICAgICAgICAgIGZhbGxiYWNrLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUoZmFsbGJhY2spO1xuICAgICAgICAgIH0sXG4gICAgICAgICk7XG4gICAgICB9KTtcblxuICAgIFtcbiAgICAgIHRoaXMud2F0ZXJUZXgsXG4gICAgICB0aGlzLmdyYXNzVGV4LFxuICAgICAgdGhpcy5lbWJhbmttZW50VGV4LFxuICAgICAgdGhpcy53YWxrd2F5VGV4LFxuICAgICAgdGhpcy51cmJhbkNvbmNyZXRlVGV4LFxuICAgICAgdGhpcy5yZWRCcmlja1RleCxcbiAgICBdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3dhdGVyX2RpZmZ1c2UucG5nJywgMywgMjIpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2JhbmtfZ3Jhc3MucG5nJywgMywgMTgpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL2NvbmNyZXRlX2VtYmFua21lbnQucG5nJywgMS40LCA0MiksXG4gICAgICBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvd2Fsa3dheV9wYXZpbmcucG5nJywgMS42LCAzNiksXG4gICAgICBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvdXJiYW5fY29uY3JldGUucG5nJywgMS4xLCAzNCksXG4gICAgICBsb2FkVGV4KCdhc3NldHMvdGV4dHVyZXMvcmVkX2JyaWNrLnBuZycsIDEuNSwgMS41KSxcbiAgICBdKTtcblxuICAgIHRoaXMuYnVpbGRSaXZlckFuZEJhbmtzKCk7XG5cbiAgICBjb25zdCBnbHRmTG9hZGVyID0gbmV3IEdMVEZMb2FkZXIoKTtcbiAgICBjb25zdCBsb2FkR2xiID0gYXN5bmMgKHVybDogc3RyaW5nLCBzY2FsZSA9IDEuMCk6IFByb21pc2U8VEhSRUUuR3JvdXA+ID0+IHtcbiAgICAgIGNvbnN0IGdsdGYgPSBhd2FpdCBnbHRmTG9hZGVyLmxvYWRBc3luYyh1cmwpO1xuICAgICAgY29uc3Qgcm9vdCA9IGdsdGYuc2NlbmU7XG4gICAgICByb290LnNjYWxlLnNldFNjYWxhcihzY2FsZSk7XG4gICAgICByb290LnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgICBpZiAoKGNoaWxkIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgICAgIGNvbnN0IG0gPSBjaGlsZCBhcyBUSFJFRS5NZXNoO1xuICAgICAgICAgIG0uY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgbS5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICByZXR1cm4gcm9vdDtcbiAgICB9O1xuXG4gICAgY29uc3QgW1xuICAgICAgYm9hdCxcbiAgICAgIGJvdHRsZSxcbiAgICAgIGNhbixcbiAgICAgIHRpcmUsXG4gICAgICByb2NrUmVlZixcbiAgICAgIHNhbmRiYXIsXG4gICAgICBicmlkZ2VQaWVyLFxuICAgICAgcml2ZXJCdW95LFxuICAgICAgbW9vcmVkQmFyZ2UsXG4gICAgICBzdGFydERvY2ssXG4gICAgICBnb2FsRG9jayxcbiAgICAgIHRyZWUsXG4gICAgICByb2NrLFxuICAgICAgaG91c2VBLFxuICAgICAgaG91c2VCLFxuICAgICAgaG91c2VDLFxuICAgICAgYXBhcnRtZW50LFxuICAgICAgc3RyZWV0bGFtcCxcbiAgICAgIHVyYmFuVHJlZSxcbiAgICAgIGhlZGdlRmVuY2UsXG4gICAgICBiYW5rU3RhaXJzLFxuICAgICAgYnJpY2tWaWFkdWN0QmF5LFxuICAgICAgc2t5c2NyYXBlckdsYXNzLFxuICAgICAgc2t5c2NyYXBlck9mZmljZSxcbiAgICAgIHVyYmFuTWlkcmlzZSxcbiAgICBdID0gYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9ib2F0LmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3RyYXNoX2JvdHRsZS5nbGInLCAxLjM1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvdHJhc2hfY2FuLmdsYicsIDEuMzUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy90cmFzaF90aXJlLmdsYicsIDEuMjUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9yb2NrX3JlZWYuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvc2FuZGJhci5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9icmlkZ2VfcGllci5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9yaXZlcl9idW95LmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL21vb3JlZF9iYXJnZS5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9zdGFydF9kb2NrLmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL2dvYWxfZG9jay5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy90cmVlLmdsYicsIDEuMTUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9yb2NrLmdsYicsIDEuMSksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL2hvdXNlX2EuZ2xiJywgMS4wNSksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL2hvdXNlX2IuZ2xiJywgMS4wNSksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL2hvdXNlX2MuZ2xiJywgMS4wNSksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL2FwYXJ0bWVudC5nbGInLCAxLjAyKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvc3RyZWV0bGFtcC5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy91cmJhbl90cmVlLmdsYicsIDEuMDUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9oZWRnZV9mZW5jZS5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9iYW5rX3N0YWlycy5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9icmlja192aWFkdWN0X2JheS5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9za3lzY3JhcGVyX2dsYXNzLmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3NreXNjcmFwZXJfb2ZmaWNlLmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3VyYmFuX21pZHJpc2UuZ2xiJywgMS4wKSxcbiAgICBdKTtcblxuICAgIC8vIEFwcGx5IHRpbGVkIHJlZC1icmljayB0ZXh0dXJlIGNsZWFubHkgb250byB0aGUgdmlhZHVjdCdzIGJyaWNrIG1hdGVyaWFsXG4gICAgYnJpY2tWaWFkdWN0QmF5LnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgaWYgKChjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgY29uc3QgbWVzaCA9IGNoaWxkIGFzIFRIUkVFLk1lc2g7XG4gICAgICAgIGNvbnN0IG1hdCA9IG1lc2gubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChtYXQgJiYgbWF0Lm5hbWUuaW5jbHVkZXMoJ1ZpYWR1Y3RCcmljaycpKSB7XG4gICAgICAgICAgbWF0Lm1hcCA9IHRoaXMucmVkQnJpY2tUZXg7XG4gICAgICAgICAgbWF0LmNvbG9yLnNldEhleCgweGVlOWY4OCk7XG4gICAgICAgICAgbWF0LnJvdWdobmVzcyA9IDAuODA7XG4gICAgICAgICAgbWF0Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQXR0YWNoIGNyaXNwIEphcGFuZXNlIHNpZ25ib2FyZHMgb250byB0aGUgZG9jayBtb2RlbHNcbiAgICBjb25zdCBzdGFydFNpZ24gPSB0aGlzLmNyZWF0ZURvY2tTaWduTWVzaCgnXHUzMEI5XHUzMEJGXHUzMEZDXHUzMEM4JywgJ1x1ODIzOVx1Nzc0MFx1MzA0RFx1NTgzNCcsICcjMGI1YzdhJywgJyM3NGYyZmYnLCAnI2ZmZmZmZicsIDIuMjIsIDAuODYpO1xuICAgIHN0YXJ0U2lnbi5wb3NpdGlvbi5zZXQoMTAuNTUsIDIuNDUsIC0zLjUxKTtcbiAgICBzdGFydERvY2suYWRkKHN0YXJ0U2lnbik7XG5cbiAgICBjb25zdCBnb2FsU2lnbiA9IHRoaXMuY3JlYXRlRG9ja1NpZ25NZXNoKCdcdTMwQjRcdTMwRkNcdTMwRUInLCAnXHU4MjM5XHU3NzQwXHUzMDREXHU1ODM0JywgJyNkOTI2MjYnLCAnI2ZmZDEzYicsICcjZmZmZmZmJywgNC40NSwgMS4xNCk7XG4gICAgZ29hbFNpZ24ucG9zaXRpb24uc2V0KDEwLjMwLCA1Ljg1LCA0LjgwKTtcbiAgICBnb2FsRG9jay5hZGQoZ29hbFNpZ24pO1xuXG4gICAgdGhpcy5tb2RlbHMgPSB7XG4gICAgICBib2F0LFxuICAgICAgYm90dGxlLFxuICAgICAgY2FuLFxuICAgICAgdGlyZSxcbiAgICAgIHJvY2tSZWVmLFxuICAgICAgc2FuZGJhcixcbiAgICAgIGJyaWRnZVBpZXIsXG4gICAgICByaXZlckJ1b3ksXG4gICAgICBtb29yZWRCYXJnZSxcbiAgICAgIHN0YXJ0RG9jayxcbiAgICAgIGdvYWxEb2NrLFxuICAgICAgdHJlZSxcbiAgICAgIHJvY2ssXG4gICAgICBob3VzZUEsXG4gICAgICBob3VzZUIsXG4gICAgICBob3VzZUMsXG4gICAgICBhcGFydG1lbnQsXG4gICAgICBzdHJlZXRsYW1wLFxuICAgICAgdXJiYW5UcmVlLFxuICAgICAgaGVkZ2VGZW5jZSxcbiAgICAgIGJhbmtTdGFpcnMsXG4gICAgICBicmlja1ZpYWR1Y3RCYXksXG4gICAgICBza3lzY3JhcGVyR2xhc3MsXG4gICAgICBza3lzY3JhcGVyT2ZmaWNlLFxuICAgICAgdXJiYW5NaWRyaXNlLFxuICAgIH07XG5cbiAgICAvLyBNb3VudCBib2F0IGludG8gYm9hdEdyb3VwXG4gICAgY29uc3QgYm9hdEluc3RhbmNlID0gdGhpcy5tb2RlbHMuYm9hdC5jbG9uZSh0cnVlKTtcbiAgICB0aGlzLmJvYXRNYXRlcmlhbHMgPSBbXTtcbiAgICBib2F0SW5zdGFuY2UudHJhdmVyc2UoKGNoaWxkKSA9PiB7XG4gICAgICBpZiAoKGNoaWxkIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkge1xuICAgICAgICBjb25zdCBtZXNoID0gY2hpbGQgYXMgVEhSRUUuTWVzaDtcbiAgICAgICAgaWYgKG1lc2gubWF0ZXJpYWwpIHtcbiAgICAgICAgICBjb25zdCBjbG9uZWRNYXQgPSAobWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCkuY2xvbmUoKTtcbiAgICAgICAgICBtZXNoLm1hdGVyaWFsID0gY2xvbmVkTWF0O1xuICAgICAgICAgIHRoaXMuYm9hdE1hdGVyaWFscy5wdXNoKGNsb25lZE1hdCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLmJvYXRHcm91cC5hZGQoYm9hdEluc3RhbmNlKTtcblxuICAgIHRoaXMucmVnaXN0ZXJFbWlzc2l2ZU1hdGVyaWFscygpO1xuICAgIHRoaXMucG9wdWxhdGVOYXR1cmVTY2VuZXJ5KCk7XG4gICAgdGhpcy5wb3B1bGF0ZVJlc2lkZW50aWFsU2NlbmVyeSgpO1xuICAgIHRoaXMucG9wdWxhdGVVcmJhblNjZW5lcnkoKTtcbiAgICB0aGlzLnNldFN0YWdlKHRoaXMuY3VycmVudFN0YWdlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJFbWlzc2l2ZU1hdGVyaWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBzZWVuID0gbmV3IFNldDxUSFJFRS5NYXRlcmlhbD4oKTtcbiAgICBjb25zdCBsYW1wTmFtZXMgPSBbJ0xhbXBHbG9iZScsICdEb2NrTGFudGVybicsICdHb2FsTGFudGVybicsICdCdW95QmVhY29uJywgJ0JhcmdlQmVhY29uJywgJ0Vjb0JlYWNvbiddO1xuICAgIGNvbnN0IHdhcm1XaW5OYW1lcyA9IFsnSG91c2VBV2luJywgJ0hvdXNlQldpbicsICdIb3VzZUNXaW4nLCAnQXB0V2luJywgJ01pZFdpbicsICdCYXJnZVdpbicsICdWaWFkdWN0R2xhc3MnXTtcbiAgICBjb25zdCBjb29sV2luTmFtZXMgPSBbJ09mZldpbicsICdTa3lHbGFzcycsICdTa3lHbGFzc0RhcmsnXTtcbiAgICBjb25zdCBoYXphcmROYW1lcyA9IFsnUGllckhhemFyZFllbGxvdyddO1xuXG4gICAgY29uc3Qgc2Nhbkdyb3VwID0gKHJvb3Q6IFRIUkVFLk9iamVjdDNELCBpc1RyYXNoID0gZmFsc2UpID0+IHtcbiAgICAgIHJvb3QudHJhdmVyc2UoKGNoaWxkKSA9PiB7XG4gICAgICAgIGlmICghKGNoaWxkIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBtYXQgPSAoY2hpbGQgYXMgVEhSRUUuTWVzaCkubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICghbWF0IHx8ICFtYXQuaXNNZXNoU3RhbmRhcmRNYXRlcmlhbCB8fCBzZWVuLmhhcyhtYXQpKSByZXR1cm47XG4gICAgICAgIHNlZW4uYWRkKG1hdCk7XG4gICAgICAgIGlmIChpc1RyYXNoKSB7XG4gICAgICAgICAgdGhpcy50cmFzaEdsb3dNYXRzLnB1c2gobWF0KTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbmFtZSA9IG1hdC5uYW1lIHx8ICcnO1xuICAgICAgICBpZiAobGFtcE5hbWVzLnNvbWUoKG4pID0+IG5hbWUuaW5jbHVkZXMobikpKSB7XG4gICAgICAgICAgaWYgKG1hdC5lbWlzc2l2ZS5nZXRIZXgoKSA9PT0gMHgwMDAwMDApIHtcbiAgICAgICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHhmZmQyNzUpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLmVtaXNzaXZlTGFtcE1hdHMucHVzaChtYXQpO1xuICAgICAgICB9IGVsc2UgaWYgKHdhcm1XaW5OYW1lcy5zb21lKChuKSA9PiBuYW1lLmluY2x1ZGVzKG4pKSkge1xuICAgICAgICAgIHRoaXMuZW1pc3NpdmVXaW5kb3dXYXJtTWF0cy5wdXNoKG1hdCk7XG4gICAgICAgIH0gZWxzZSBpZiAoY29vbFdpbk5hbWVzLnNvbWUoKG4pID0+IG5hbWUuaW5jbHVkZXMobikpKSB7XG4gICAgICAgICAgdGhpcy5lbWlzc2l2ZVdpbmRvd0Nvb2xNYXRzLnB1c2gobWF0KTtcbiAgICAgICAgfSBlbHNlIGlmIChoYXphcmROYW1lcy5zb21lKChuKSA9PiBuYW1lLmluY2x1ZGVzKG4pKSkge1xuICAgICAgICAgIHRoaXMuZW1pc3NpdmVIYXphcmRNYXRzLnB1c2gobWF0KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIHNjYW5Hcm91cCh0aGlzLm1vZGVscy5ib3R0bGUsIHRydWUpO1xuICAgIHNjYW5Hcm91cCh0aGlzLm1vZGVscy5jYW4sIHRydWUpO1xuICAgIHNjYW5Hcm91cCh0aGlzLm1vZGVscy50aXJlLCB0cnVlKTtcblxuICAgIGZvciAoY29uc3QgbW9kZWwgb2YgW1xuICAgICAgdGhpcy5tb2RlbHMuc3RyZWV0bGFtcCxcbiAgICAgIHRoaXMubW9kZWxzLnN0YXJ0RG9jayxcbiAgICAgIHRoaXMubW9kZWxzLmdvYWxEb2NrLFxuICAgICAgdGhpcy5tb2RlbHMucml2ZXJCdW95LFxuICAgICAgdGhpcy5tb2RlbHMubW9vcmVkQmFyZ2UsXG4gICAgICB0aGlzLm1vZGVscy5icmlkZ2VQaWVyLFxuICAgICAgdGhpcy5tb2RlbHMuaG91c2VBLFxuICAgICAgdGhpcy5tb2RlbHMuaG91c2VCLFxuICAgICAgdGhpcy5tb2RlbHMuaG91c2VDLFxuICAgICAgdGhpcy5tb2RlbHMuYXBhcnRtZW50LFxuICAgICAgdGhpcy5tb2RlbHMuYnJpY2tWaWFkdWN0QmF5LFxuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzLFxuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlck9mZmljZSxcbiAgICAgIHRoaXMubW9kZWxzLnVyYmFuTWlkcmlzZSxcbiAgICBdKSB7XG4gICAgICBzY2FuR3JvdXAobW9kZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXR0YWNoU3RyZWV0bGFtcEhhbG8obGFtcDogVEhSRUUuR3JvdXApOiB2b2lkIHtcbiAgICBjb25zdCBoYWxvID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDAuNzUsIDEwLCA4KSwgdGhpcy5zdHJlZXRsYW1wSGFsb01hdCk7XG4gICAgaGFsby5wb3NpdGlvbi5zZXQoMCwgNC4zNSwgMCk7XG4gICAgaGFsby52aXNpYmxlID0gZmFsc2U7XG4gICAgbGFtcC5hZGQoaGFsbyk7XG4gICAgdGhpcy5zdHJlZXRsYW1wSGFsb3MucHVzaChoYWxvKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJDdXJ2ZWRSaWJib24oXG4gICAgZ2VvOiBUSFJFRS5CdWZmZXJHZW9tZXRyeSxcbiAgICBtYXQ6IFRIUkVFLk1hdGVyaWFsLFxuICAgIHJlY2VpdmVTaGFkb3c6IGJvb2xlYW4sXG4gICAgcmVjb21wdXRlTm9ybWFsczogYm9vbGVhbixcbiAgICBwYXJlbnQ6IFRIUkVFLk9iamVjdDNEID0gdGhpcy5zY2VuZSxcbiAgICBzdGFnZT86IFN0YWdlSWQsXG4gICk6IFRIUkVFLk1lc2gge1xuICAgIGNvbnN0IHBvcyA9IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICBjb25zdCBjb3VudCA9IHBvcy5jb3VudDtcbiAgICBjb25zdCBiYXNlWCA9IG5ldyBGbG9hdDMyQXJyYXkoY291bnQpO1xuICAgIGNvbnN0IGJhc2VaID0gbmV3IEZsb2F0MzJBcnJheShjb3VudCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBiYXNlWFtpXSA9IHBvcy5nZXRYKGkpO1xuICAgICAgYmFzZVpbaV0gPSBwb3MuZ2V0WihpKTtcbiAgICB9XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgbWF0KTtcbiAgICBtZXNoLnJlY2VpdmVTaGFkb3cgPSByZWNlaXZlU2hhZG93O1xuICAgIG1lc2guZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgIHBhcmVudC5hZGQobWVzaCk7XG4gICAgdGhpcy5jdXJ2ZWRSaWJib25zLnB1c2goeyBtZXNoLCBiYXNlWCwgYmFzZVosIHJlY29tcHV0ZU5vcm1hbHMsIHN0YWdlIH0pO1xuICAgIHJldHVybiBtZXNoO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDdXJ2ZWRHZW9tZXRyeSgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHJpYmJvbiBvZiB0aGlzLmN1cnZlZFJpYmJvbnMpIHtcbiAgICAgIGlmIChyaWJib24uc3RhZ2UgJiYgcmliYm9uLnN0YWdlICE9PSB0aGlzLmN1cnJlbnRTdGFnZSkgY29udGludWU7XG4gICAgICBjb25zdCBnZW8gPSByaWJib24ubWVzaC5nZW9tZXRyeTtcbiAgICAgIGNvbnN0IHBvcyA9IGdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGNvbnN0IHsgYmFzZVgsIGJhc2VaIH0gPSByaWJib247XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgICAgIHBvcy5zZXRYKGksIGJhc2VYW2ldICsgdGhpcy5nZXRSaXZlckNlbnRlclgoYmFzZVpbaV0pKTtcbiAgICAgIH1cbiAgICAgIHBvcy5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICBpZiAocmliYm9uLnJlY29tcHV0ZU5vcm1hbHMpIHtcbiAgICAgICAgZ2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFJpdmVyQW5kQmFua3MoKTogdm9pZCB7XG4gICAgY29uc3QgelNlZ3MgPSA3NjtcbiAgICBjb25zdCByaXZlckxlbmd0aCA9IDE5MDtcbiAgICBjb25zdCBjZW50ZXJaID0gLTY4O1xuXG4gICAgLy8gU2hhcmVkIHZpYnJhbnQgc3R5bGl6ZWQgcml2ZXIgc3VyZmFjZVxuICAgIGNvbnN0IHJpdmVyR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMjUsIHJpdmVyTGVuZ3RoLCAyLCB6U2Vncyk7XG4gICAgcml2ZXJHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHJpdmVyR2VvLnRyYW5zbGF0ZSgwLCAwLCBjZW50ZXJaKTtcbiAgICB0aGlzLnJpdmVyTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy53YXRlclRleCxcbiAgICAgIGNvbG9yOiAweDNhZDZlZSxcbiAgICAgIHJvdWdobmVzczogMC4yNCxcbiAgICAgIG1ldGFsbmVzczogMC4wOCxcbiAgICB9KTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpdmVyR2VvLCB0aGlzLnJpdmVyTWF0LCB0cnVlLCBmYWxzZSk7XG5cbiAgICAvLyBTaGFyZWQgYW5pbWF0ZWQgZmxvd2luZyBmb2FtIHN0cmVha3Mgb24gdGhlIHJpdmVyIHN1cmZhY2UgKHNpbmdsZSBJbnN0YW5jZWRNZXNoKVxuICAgIGNvbnN0IHN0cmVha0NvdW50ID0gMzQ7XG4gICAgY29uc3Qgc3RyZWFrR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC4yNCwgNS4yKTtcbiAgICBzdHJlYWtHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGNvbnN0IHN0cmVha01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhlNmZiZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNDIsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLmZvYW1TdHJlYWtNYXQgPSBzdHJlYWtNYXQ7XG4gICAgdGhpcy5mb2FtU3RyZWFrTWVzaCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHN0cmVha0dlbywgc3RyZWFrTWF0LCBzdHJlYWtDb3VudCk7XG4gICAgdGhpcy5mb2FtU3RyZWFrTWVzaC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5mb2FtU3RyZWFrTWVzaCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdHJlYWtDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBsYW5lWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE5LjU7XG4gICAgICBjb25zdCB6ID0gLTEzNSArIE1hdGgucmFuZG9tKCkgKiAxNTU7XG4gICAgICBjb25zdCBzY2FsZVggPSAwLjYgKyBNYXRoLnJhbmRvbSgpICogMC45O1xuICAgICAgY29uc3Qgc2NhbGVZID0gMC43ICsgTWF0aC5yYW5kb20oKSAqIDEuMTtcbiAgICAgIHRoaXMuZm9hbVN0cmVha3MucHVzaCh7XG4gICAgICAgIHosXG4gICAgICAgIGxhbmVYLFxuICAgICAgICBzY2FsZVgsXG4gICAgICAgIHNjYWxlWSxcbiAgICAgICAgc3BlZWRNdWx0OiAxLjA1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuX2R1bW15UG9zLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh6KSArIGxhbmVYLCAwLjAzLCB6KTtcbiAgICAgIHRoaXMuX2R1bW15UXVhdC5zZXRGcm9tQXhpc0FuZ2xlKHRoaXMuX3lBeGlzLCB0aGlzLmdldFJpdmVyWWF3KHopKTtcbiAgICAgIHRoaXMuX2R1bW15U2NhbGUuc2V0KHNjYWxlWCwgMSwgc2NhbGVZKTtcbiAgICAgIHRoaXMuX2R1bW15TWF0LmNvbXBvc2UodGhpcy5fZHVtbXlQb3MsIHRoaXMuX2R1bW15UXVhdCwgdGhpcy5fZHVtbXlTY2FsZSk7XG4gICAgICB0aGlzLmZvYW1TdHJlYWtNZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuX2R1bW15TWF0KTtcbiAgICB9XG4gICAgdGhpcy5mb2FtU3RyZWFrTWVzaC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICBjb25zdCBzaG9yZUZvYW1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZThmZGZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjU1LFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG5cbiAgICAvLyAtLS0gU3RhZ2UgMSAoTmF0dXJlKTogU2xvcGVkIGVhcnRoeSAmIGdyYXNzeSByaXZlcmJhbmtzIC0tLVxuICAgIGNvbnN0IGJhbmtNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0aGlzLmdyYXNzVGV4LFxuICAgICAgY29sb3I6IDB4NzZjYzVhLFxuICAgICAgcm91Z2huZXNzOiAwLjg1LFxuICAgIH0pO1xuICAgIGNvbnN0IGVkZ2VTb2lsTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGI2OGQ1OCxcbiAgICAgIHJvdWdobmVzczogMC45MixcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBzaWRlIG9mIFstMSwgMV0gYXMgY29uc3QpIHtcbiAgICAgIGNvbnN0IGZvYW1HZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjYsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICBmb2FtR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGZvYW1HZW8udHJhbnNsYXRlKHNpZGUgKiAxMC42NSwgMC4wNCwgY2VudGVyWik7XG4gICAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGZvYW1HZW8sIHNob3JlRm9hbU1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLm5hdHVyZUJhbmtHcm91cCwgJ25hdHVyZScpO1xuXG4gICAgICBjb25zdCBzbG9wZUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDMuMjUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICBzbG9wZUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgICBzbG9wZUdlby5yb3RhdGVaKHNpZGUgKiAwLjU3KTtcbiAgICAgIHNsb3BlR2VvLnRyYW5zbGF0ZShzaWRlICogMTEuNjUsIDAuNTIsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihzbG9wZUdlbywgZWRnZVNvaWxNYXQsIHRydWUsIHRydWUsIHRoaXMubmF0dXJlQmFua0dyb3VwLCAnbmF0dXJlJyk7XG5cbiAgICAgIGNvbnN0IHRlcnJhY2VHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSg1NCwgcml2ZXJMZW5ndGgsIDEsIHpTZWdzKTtcbiAgICAgIHRlcnJhY2VHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgICAgdGVycmFjZUdlby50cmFuc2xhdGUoc2lkZSAqIDM5LjgsIDEuMzUsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbih0ZXJyYWNlR2VvLCBiYW5rTWF0LCB0cnVlLCBmYWxzZSwgdGhpcy5uYXR1cmVCYW5rR3JvdXAsICduYXR1cmUnKTtcbiAgICB9XG5cbiAgICAvLyAtLS0gU3RhZ2UgMiAoUmVzaWRlbnRpYWwpOiBDb25jcmV0ZSBlbWJhbmttZW50cyAoXHU4Qjc3XHU1Q0I4KSwgY29waW5nLCBwYXZlZCB3YWxrd2F5cyAmIHJlc2lkZW50aWFsIGdyb3VuZCAtLS1cbiAgICBjb25zdCBlbWJhbmttZW50TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy5lbWJhbmttZW50VGV4LFxuICAgICAgY29sb3I6IDB4ZGNlMmU2LFxuICAgICAgcm91Z2huZXNzOiAwLjg0LFxuICAgIH0pO1xuICAgIGNvbnN0IGNvcGluZ01hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhlZGYxZjQsXG4gICAgICByb3VnaG5lc3M6IDAuNzIsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcbiAgICBjb25zdCB3YWxrd2F5TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy53YWxrd2F5VGV4LFxuICAgICAgY29sb3I6IDB4ZjRlZWUyLFxuICAgICAgcm91Z2huZXNzOiAwLjgyLFxuICAgIH0pO1xuICAgIGNvbnN0IHJlc2lkZW50aWFsR3JvdW5kTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy5ncmFzc1RleCxcbiAgICAgIGNvbG9yOiAweDhjZDA3NCxcbiAgICAgIHJvdWdobmVzczogMC44NixcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3Qgc2lkZSBvZiBbLTEsIDFdIGFzIGNvbnN0KSB7XG4gICAgICAvLyBXYXRlcmxpbmUgZm9hbSBzdHJpcCBhZ2FpbnN0IGNvbmNyZXRlIHJldmV0bWVudFxuICAgICAgY29uc3QgZm9hbUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuNTUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICBmb2FtR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGZvYW1HZW8udHJhbnNsYXRlKHNpZGUgKiAxMC41NSwgMC4wNCwgY2VudGVyWik7XG4gICAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGZvYW1HZW8sIHNob3JlRm9hbU1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLCAncmVzaWRlbnRpYWwnKTtcblxuICAgICAgLy8gU2xvcGVkIGNvbmNyZXRlIGVtYmFua21lbnQgd2FsbCAoXHU4Qjc3XHU1Q0I4KSByaXNpbmcgZnJvbSB3YXRlciAoeT0tMC4zNSkgdG8gd2Fsa3dheSBlZGdlICh5PTEuNDApXG4gICAgICBjb25zdCBlbWJHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgzLjE1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgZW1iR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGVtYkdlby5yb3RhdGVaKHNpZGUgKiAwLjYwKTtcbiAgICAgIGVtYkdlby50cmFuc2xhdGUoc2lkZSAqIDExLjY1LCAwLjU0LCBjZW50ZXJaKTtcbiAgICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24oZW1iR2VvLCBlbWJhbmttZW50TWF0LCB0cnVlLCB0cnVlLCB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLCAncmVzaWRlbnRpYWwnKTtcblxuICAgICAgLy8gQ2xlYW4gdG9wIGNvbmNyZXRlIGNvcGluZyBjdXJiIGFsb25nIHRoZSBlbWJhbmttZW50IGVkZ2VcbiAgICAgIGNvbnN0IGNvcGluZ0dlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuNTIsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICBjb3BpbmdHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgICAgY29waW5nR2VvLnRyYW5zbGF0ZShzaWRlICogMTMuMDUsIDEuNDMsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihjb3BpbmdHZW8sIGNvcGluZ01hdCwgdHJ1ZSwgZmFsc2UsIHRoaXMucmVzaWRlbnRpYWxCYW5rR3JvdXAsICdyZXNpZGVudGlhbCcpO1xuXG4gICAgICAvLyBQYXZlZCByaXZlcnNpZGUgcGVkZXN0cmlhbiB3YWxrd2F5IC8gcHJvbWVuYWRlIChcdTkwNEFcdTZCNjlcdTkwNTMsIHggPSAxMy4zLi4xNy43LCB5ID0gMS40MClcbiAgICAgIGNvbnN0IHdhbGtHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSg0LjUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICB3YWxrR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIHdhbGtHZW8udHJhbnNsYXRlKHNpZGUgKiAxNS41LCAxLjQwLCBjZW50ZXJaKTtcbiAgICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24od2Fsa0dlbywgd2Fsa3dheU1hdCwgdHJ1ZSwgZmFsc2UsIHRoaXMucmVzaWRlbnRpYWxCYW5rR3JvdXAsICdyZXNpZGVudGlhbCcpO1xuXG4gICAgICAvLyBSZXNpZGVudGlhbCBuZWlnaGJvcmhvb2QgZ3JvdW5kIC8geWFyZHMgZXh0ZW5kaW5nIHdpZGUgb3V0d2FyZFxuICAgICAgY29uc3QgZ3JvdW5kR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoNTIsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICBncm91bmRHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgICAgZ3JvdW5kR2VvLnRyYW5zbGF0ZShzaWRlICogNDMuNywgMS4zOCwgY2VudGVyWik7XG4gICAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGdyb3VuZEdlbywgcmVzaWRlbnRpYWxHcm91bmRNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLCAncmVzaWRlbnRpYWwnKTtcbiAgICB9XG5cbiAgICAvLyAtLS0gU3RhZ2UgMyAoVXJiYW4pOiBEZWVwIHZlcnRpY2FsIGNvbmNyZXRlIGNhbmFsIHdhbGxzLCBkYW1wIHdhdGVybGluZSwgbGVkZ2VzICYgdXJiYW4gcGxhemFzIC0tLVxuICAgIGNvbnN0IHVyYmFuV2FsbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMudXJiYW5Db25jcmV0ZVRleCxcbiAgICAgIGNvbG9yOiAweGFkYjRiOCxcbiAgICAgIHJvdWdobmVzczogMC44NixcbiAgICB9KTtcbiAgICBjb25zdCB1cmJhbkRhbXBCYXNlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDU3NjY2MSxcbiAgICAgIHJvdWdobmVzczogMC43OCxcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuICAgIGNvbnN0IHVyYmFuTGVkZ2VNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0aGlzLndhbGt3YXlUZXgsXG4gICAgICBjb2xvcjogMHhjMmM3Y2EsXG4gICAgICByb3VnaG5lc3M6IDAuODQsXG4gICAgfSk7XG4gICAgY29uc3QgdXJiYW5Db3BpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4NzY3ZDgyLFxuICAgICAgcm91Z2huZXNzOiAwLjc4LFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgfSk7XG4gICAgY29uc3QgdXJiYW5Hcm91bmRNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4OGQ5NTliLFxuICAgICAgcm91Z2huZXNzOiAwLjg4LFxuICAgIH0pO1xuICAgIGNvbnN0IHVyYmFuRm9hbU1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhjOGVjZWMsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzIsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIC8vIExlZnQgYmFuayAoLTEpOiBEZWVwIGNvbmNyZXRlIHJldGFpbmluZyB3YWxsIHN1cHBvcnRpbmcgdGhlIHJlZC1icmljayBhcmNoIHZpYWR1Y3RcbiAgICBjb25zdCB1cmJhblpTZWdzID0gNDg7XG4gICAgY29uc3QgbGVmdEZvYW1HZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjQ1LCByaXZlckxlbmd0aCwgMSwgdXJiYW5aU2Vncyk7XG4gICAgbGVmdEZvYW1HZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGxlZnRGb2FtR2VvLnRyYW5zbGF0ZSgtMTAuNDUsIDAuMDQsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdEZvYW1HZW8sIHVyYmFuRm9hbU1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IGxlZnREYW1wR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMS4xNSwgcml2ZXJMZW5ndGgsIDEsIHVyYmFuWlNlZ3MpO1xuICAgIGxlZnREYW1wR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBsZWZ0RGFtcEdlby5yb3RhdGVaKC0xLjEyKTtcbiAgICBsZWZ0RGFtcEdlby50cmFuc2xhdGUoLTEwLjcyLCAwLjE0LCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGxlZnREYW1wR2VvLCB1cmJhbkRhbXBCYXNlTWF0LCBmYWxzZSwgZmFsc2UsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgY29uc3QgbGVmdFdhbGxHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjI1LCByaXZlckxlbmd0aCwgMSwgdXJiYW5aU2Vncyk7XG4gICAgbGVmdFdhbGxHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGxlZnRXYWxsR2VvLnJvdGF0ZVooLTEuMjYpO1xuICAgIGxlZnRXYWxsR2VvLnRyYW5zbGF0ZSgtMTEuMjQsIDEuNTAsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdFdhbGxHZW8sIHVyYmFuV2FsbE1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IGxlZnRMZWRnZUdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDQuMiwgcml2ZXJMZW5ndGgsIDEsIHVyYmFuWlNlZ3MpO1xuICAgIGxlZnRMZWRnZUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgbGVmdExlZGdlR2VvLnRyYW5zbGF0ZSgtMTMuNTUsIDIuNTAsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdExlZGdlR2VvLCB1cmJhbkxlZGdlTWF0LCBmYWxzZSwgZmFsc2UsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgY29uc3QgbGVmdENpdHlHcm91bmRHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSg2MCwgcml2ZXJMZW5ndGgsIDEsIHVyYmFuWlNlZ3MpO1xuICAgIGxlZnRDaXR5R3JvdW5kR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBsZWZ0Q2l0eUdyb3VuZEdlby50cmFuc2xhdGUoLTQ1LjUsIDIuNDgsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdENpdHlHcm91bmRHZW8sIHVyYmFuR3JvdW5kTWF0LCBmYWxzZSwgZmFsc2UsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgLy8gUmlnaHQgYmFuayAoKzEpOiBMb3dlciBkb2NrLWNvbXBhdGlibGUgY29uY3JldGUgd2FsbCArIHdhbGt3YXkgbGVkZ2UgKyB1cHBlciBkZWVwIHJldGFpbmluZyB3YWxsXG4gICAgY29uc3QgcmlnaHRGb2FtR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC40NSwgcml2ZXJMZW5ndGgsIDEsIHVyYmFuWlNlZ3MpO1xuICAgIHJpZ2h0Rm9hbUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRGb2FtR2VvLnRyYW5zbGF0ZSgxMC40NSwgMC4wNCwgY2VudGVyWik7XG4gICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihyaWdodEZvYW1HZW8sIHVyYmFuRm9hbU1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0TG93V2FsbEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDIuMTUsIHJpdmVyTGVuZ3RoLCAxLCB1cmJhblpTZWdzKTtcbiAgICByaWdodExvd1dhbGxHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHJpZ2h0TG93V2FsbEdlby5yb3RhdGVaKDEuMDgpO1xuICAgIHJpZ2h0TG93V2FsbEdlby50cmFuc2xhdGUoMTEuMDIsIDAuNTYsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24ocmlnaHRMb3dXYWxsR2VvLCB1cmJhbldhbGxNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0TGVkZ2VHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjU1LCByaXZlckxlbmd0aCwgMSwgdXJiYW5aU2Vncyk7XG4gICAgcmlnaHRMZWRnZUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRMZWRnZUdlby50cmFuc2xhdGUoMTIuNzIsIDEuNDQsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24ocmlnaHRMZWRnZUdlbywgdXJiYW5MZWRnZU1hdCwgdHJ1ZSwgZmFsc2UsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgY29uc3QgcmlnaHRVcHBlcldhbGxHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgxLjg1LCByaXZlckxlbmd0aCwgMSwgdXJiYW5aU2Vncyk7XG4gICAgcmlnaHRVcHBlcldhbGxHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHJpZ2h0VXBwZXJXYWxsR2VvLnJvdGF0ZVooMS4yOCk7XG4gICAgcmlnaHRVcHBlcldhbGxHZW8udHJhbnNsYXRlKDE0LjEyLCAyLjMwLCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpZ2h0VXBwZXJXYWxsR2VvLCB1cmJhbldhbGxNYXQsIGZhbHNlLCBmYWxzZSwgdGhpcy51cmJhbkJhbmtHcm91cCwgJ3VyYmFuJyk7XG5cbiAgICBjb25zdCByaWdodENvcGluZ0dlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuODUsIHJpdmVyTGVuZ3RoLCAxLCB1cmJhblpTZWdzKTtcbiAgICByaWdodENvcGluZ0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRDb3BpbmdHZW8udHJhbnNsYXRlKDE0Ljc4LCAzLjE2LCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpZ2h0Q29waW5nR2VvLCB1cmJhbkNvcGluZ01hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0Q2l0eUdyb3VuZEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDYwLCByaXZlckxlbmd0aCwgMSwgdXJiYW5aU2Vncyk7XG4gICAgcmlnaHRDaXR5R3JvdW5kR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICByaWdodENpdHlHcm91bmRHZW8udHJhbnNsYXRlKDQ1LjEsIDMuMTIsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24ocmlnaHRDaXR5R3JvdW5kR2VvLCB1cmJhbkdyb3VuZE1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIHRoaXMudXBkYXRlQ3VydmVkR2VvbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlR3VhcmRyYWlsU2VnbWVudCgpOiBUSFJFRS5Hcm91cCB7XG4gICAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBjb25zdCBwb3N0TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZWFmMGY0LCByb3VnaG5lc3M6IDAuNDUsIG1ldGFsbmVzczogMC4yNSB9KTtcbiAgICBjb25zdCByYWlsTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZjdmYWZjLCByb3VnaG5lc3M6IDAuMzUsIG1ldGFsbmVzczogMC4zIH0pO1xuICAgIGNvbnN0IHN0cmlwZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDFjYzVkYywgcm91Z2huZXNzOiAwLjQgfSk7XG5cbiAgICAvLyBUb3AgJiBtaWQgcmFpbHMgc3Bhbm5pbmcgfjYuOG0gYWxvbmcgWlxuICAgIGNvbnN0IHRvcFJhaWwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4xMSwgMC4xNCwgNi44NSksIHJhaWxNYXQpO1xuICAgIHRvcFJhaWwucG9zaXRpb24uc2V0KDAsIDAuOTQsIDApO1xuICAgIHRvcFJhaWwuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgdG9wUmFpbC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICBncm91cC5hZGQodG9wUmFpbCk7XG5cbiAgICBjb25zdCBtaWRSYWlsID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMDgsIDAuMDgsIDYuODUpLCByYWlsTWF0KTtcbiAgICBtaWRSYWlsLnBvc2l0aW9uLnNldCgwLCAwLjU0LCAwKTtcbiAgICBtaWRSYWlsLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGdyb3VwLmFkZChtaWRSYWlsKTtcblxuICAgIC8vIFN1YnRsZSB0ZWFsIHJlZmxlY3RvciBhY2NlbnQgYmFyIG9uIHRvcCByYWlsXG4gICAgY29uc3QgYWNjZW50ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMTMsIDAuMDYsIDAuOSksIHN0cmlwZU1hdCk7XG4gICAgYWNjZW50LnBvc2l0aW9uLnNldCgwLCAwLjk0LCAwKTtcbiAgICBncm91cC5hZGQoYWNjZW50KTtcblxuICAgIC8vIFZlcnRpY2FsIHBvc3RzXG4gICAgZm9yIChjb25zdCBweiBvZiBbLTIuMywgMCwgMi4zXSkge1xuICAgICAgY29uc3QgcG9zdCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjEyLCAxLjAsIDAuMTIpLCBwb3N0TWF0KTtcbiAgICAgIHBvc3QucG9zaXRpb24uc2V0KDAsIDAuNSwgcHopO1xuICAgICAgcG9zdC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIHBvc3QucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBncm91cC5hZGQocG9zdCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGdyb3VwO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZU5hdHVyZVNjZW5lcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbnVtUm93cyA9IDI0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbnVtUm93czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gbnVtUm93cykgKiAxNjU7XG4gICAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSBhcyBjb25zdCkge1xuICAgICAgICBjb25zdCB0cmVlID0gdGhpcy5tb2RlbHMudHJlZS5jbG9uZSh0cnVlKTtcbiAgICAgICAgY29uc3QgbGFuZVggPSBzaWRlICogKDE0LjUgKyAoKGkgKiA3ICsgKHNpZGUgPiAwID8gMyA6IDApKSAlIDkpICogMS42KTtcbiAgICAgICAgY29uc3QgdHogPSB6ICsgKHNpZGUgPiAwID8gMy41IDogMCk7XG4gICAgICAgIGNvbnN0IHNjID0gMC44NSArICgoaSAqIDEzICsgKHNpZGUgPiAwID8gNSA6IDEpKSAlIDcpICogMC4xO1xuICAgICAgICB0cmVlLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh0eikgKyBsYW5lWCwgMS4yNSwgdHopO1xuICAgICAgICB0cmVlLnJvdGF0aW9uLnkgPSAoaSAqIDEuNyArIHNpZGUpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgICAgdHJlZS5zY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgICB0aGlzLm5hdHVyZVNjZW5lcnlHcm91cC5hZGQodHJlZSk7XG4gICAgICAgIHRoaXMubmF0dXJlUHJvcHMucHVzaCh7IG9iajogdHJlZSwgc2lkZSwgbGFuZVgsIGhpZGVOZWFyRG9jazogdHJ1ZSB9KTtcblxuICAgICAgICBpZiAoaSAlIDIgPT09IDApIHtcbiAgICAgICAgICBjb25zdCByb2NrID0gdGhpcy5tb2RlbHMucm9jay5jbG9uZSh0cnVlKTtcbiAgICAgICAgICBjb25zdCByTGFuZVggPSBzaWRlICogKDEyLjIgKyAoKGkgKiAzKSAlIDQpICogMC42KTtcbiAgICAgICAgICBjb25zdCByeiA9IHogKyAyLjI7XG4gICAgICAgICAgcm9jay5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgocnopICsgckxhbmVYLCAwLjc1LCByeik7XG4gICAgICAgICAgcm9jay5yb3RhdGlvbi55ID0gaSAqIDIuMTtcbiAgICAgICAgICByb2NrLnNjYWxlLnNldFNjYWxhcigwLjc1ICsgKGkgJSAzKSAqIDAuMjgpO1xuICAgICAgICAgIHRoaXMubmF0dXJlU2NlbmVyeUdyb3VwLmFkZChyb2NrKTtcbiAgICAgICAgICB0aGlzLm5hdHVyZVByb3BzLnB1c2goeyBvYmo6IHJvY2ssIHNpZGUsIGxhbmVYOiByTGFuZVgsIGhpZGVOZWFyRG9jazogdHJ1ZSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVSZXNpZGVudGlhbFNjZW5lcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbnVtUm93cyA9IDI0O1xuICAgIGNvbnN0IHNwYW4gPSAxNjU7XG4gICAgY29uc3QgYnVpbGRpbmdUZW1wbGF0ZXMgPSBbXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUEsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUIsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUMsXG4gICAgICB0aGlzLm1vZGVscy5hcGFydG1lbnQsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUIsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUEsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUMsXG4gICAgXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbnVtUm93czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gbnVtUm93cykgKiBzcGFuO1xuXG4gICAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSBhcyBjb25zdCkge1xuICAgICAgICBjb25zdCBmYWNlUml2ZXJZYXcgPSBzaWRlID09PSAxID8gMCA6IE1hdGguUEk7XG4gICAgICAgIGNvbnN0IGhhc1N0YWlycyA9IChpICUgNiA9PT0gMiAmJiBzaWRlID09PSAtMSkgfHwgKGkgJSA2ID09PSA1ICYmIHNpZGUgPT09IDEpO1xuXG4gICAgICAgIC8vIDEuIFJpdmVyc2lkZSBHdWFyZHJhaWwgYWxvbmcgZW1iYW5rbWVudCBlZGdlIChvbWl0dGVkIGF0IHN0YWlyd2F5cyAmIGRvY2tzKVxuICAgICAgICBpZiAoIWhhc1N0YWlycykge1xuICAgICAgICAgIGNvbnN0IHJhaWwgPSB0aGlzLmNyZWF0ZUd1YXJkcmFpbFNlZ21lbnQoKTtcbiAgICAgICAgICBjb25zdCByYWlsTGFuZVggPSBzaWRlICogMTMuMTU7XG4gICAgICAgICAgcmFpbC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgoeikgKyByYWlsTGFuZVgsIDEuNDAsIHopO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXAuYWRkKHJhaWwpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxQcm9wcy5wdXNoKHtcbiAgICAgICAgICAgIG9iajogcmFpbCxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogcmFpbExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogMCxcbiAgICAgICAgICAgIGhpZGVOZWFyRG9jazogdHJ1ZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBPY2Nhc2lvbmFsIGNvbmNyZXRlIHN0YWlycyBkZXNjZW5kaW5nIHRoZSBlbWJhbmttZW50IHRvIHRoZSByaXZlclxuICAgICAgICAgIGNvbnN0IHN0YWlycyA9IHRoaXMubW9kZWxzLmJhbmtTdGFpcnMuY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3Qgc0xhbmVYID0gc2lkZSAqIDExLjc7XG4gICAgICAgICAgc3RhaXJzLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh6KSArIHNMYW5lWCwgMC4wLCB6KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChzdGFpcnMpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxQcm9wcy5wdXNoKHtcbiAgICAgICAgICAgIG9iajogc3RhaXJzLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBzTGFuZVgsXG4gICAgICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgICAgICBiYXNlWWF3OiBmYWNlUml2ZXJZYXcsXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyAyLiBTdHJlZXRsYW1wcyBsaW5pbmcgdGhlIG91dGVyIGVkZ2Ugb2YgdGhlIHJpdmVyc2lkZSB3YWxrd2F5XG4gICAgICAgIGlmIChpICUgMyA9PT0gKHNpZGUgPT09IDEgPyAxIDogMCkpIHtcbiAgICAgICAgICBjb25zdCBsYW1wID0gdGhpcy5tb2RlbHMuc3RyZWV0bGFtcC5jbG9uZSh0cnVlKTtcbiAgICAgICAgICB0aGlzLmF0dGFjaFN0cmVldGxhbXBIYWxvKGxhbXApO1xuICAgICAgICAgIGNvbnN0IGxhbXBMYW5lWCA9IHNpZGUgKiAxNi45NTtcbiAgICAgICAgICBjb25zdCBseiA9IHogKyAxLjI7XG4gICAgICAgICAgbGFtcC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgobHopICsgbGFtcExhbmVYLCAxLjQwLCBseik7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFNjZW5lcnlHcm91cC5hZGQobGFtcCk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiBsYW1wLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBsYW1wTGFuZVgsXG4gICAgICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgICAgICBiYXNlWWF3OiBmYWNlUml2ZXJZYXcsXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyAzLiBIZWRnZXMsIGZlbmNlcywgYW5kIHN0cmVldCB0cmVlcyBhbG9uZyB0aGUgcmVzaWRlbnRpYWwgcHJvcGVydHkgbGluZVxuICAgICAgICBpZiAoaSAlIDIgPT09IDApIHtcbiAgICAgICAgICBjb25zdCBoZWRnZSA9IHRoaXMubW9kZWxzLmhlZGdlRmVuY2UuY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3QgaExhbmVYID0gc2lkZSAqIDE4LjI7XG4gICAgICAgICAgaGVkZ2UucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgaExhbmVYLCAxLjM4LCB6KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChoZWRnZSk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiBoZWRnZSxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogaExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogZmFjZVJpdmVyWWF3LFxuICAgICAgICAgICAgaGlkZU5lYXJEb2NrOiB0cnVlLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHVUcmVlID0gdGhpcy5tb2RlbHMudXJiYW5UcmVlLmNsb25lKHRydWUpO1xuICAgICAgICAgIGNvbnN0IHRMYW5lWCA9IHNpZGUgKiAxOC4wO1xuICAgICAgICAgIGNvbnN0IHR6ID0geiArIChzaWRlID4gMCA/IDAuOCA6IC0wLjYpO1xuICAgICAgICAgIHVUcmVlLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh0eikgKyB0TGFuZVgsIDEuMzgsIHR6KTtcbiAgICAgICAgICB1VHJlZS5zY2FsZS5zZXRTY2FsYXIoMC44OCArICgoaSAqIDUgKyAoc2lkZSA+IDAgPyAyIDogMCkpICUgNCkgKiAwLjA4KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZCh1VHJlZSk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiB1VHJlZSxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogdExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiBmYWxzZSxcbiAgICAgICAgICAgIGJhc2VZYXc6IChpICogMS4zKSAlIChNYXRoLlBJICogMiksXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyA0LiBGcm9udC1yb3cgcmVzaWRlbnRpYWwgaG91c2VzICYgc21hbGwgYXBhcnRtZW50cyAoZXZlcnkgMm5kIHJvdyA9IH4xMy43NW0gc3BhY2luZylcbiAgICAgICAgaWYgKGkgJSAyID09PSAoc2lkZSA9PT0gMSA/IDAgOiAxKSkge1xuICAgICAgICAgIGNvbnN0IGJJZHggPSAoaSAqIDMgKyAoc2lkZSA+IDAgPyAwIDogMikpICUgYnVpbGRpbmdUZW1wbGF0ZXMubGVuZ3RoO1xuICAgICAgICAgIGNvbnN0IGJsZGcgPSBidWlsZGluZ1RlbXBsYXRlc1tiSWR4XS5jbG9uZSh0cnVlKTtcbiAgICAgICAgICBjb25zdCBpc0FwdCA9IGJJZHggPT09IDM7XG4gICAgICAgICAgY29uc3QgYkxhbmVYID0gc2lkZSAqIChpc0FwdCA/IDIzLjYgOiAyMi42ICsgKChpICogNykgJSAzKSAqIDAuNzUpO1xuICAgICAgICAgIGNvbnN0IGJ6ID0geiArIChzaWRlID4gMCA/IDEuMCA6IC0xLjApO1xuICAgICAgICAgIGJsZGcucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKGJ6KSArIGJMYW5lWCwgMS4zOCwgYnopO1xuICAgICAgICAgIGNvbnN0IHNjID0gaXNBcHQgPyAxLjAgOiAwLjk0ICsgKChpICogMTEgKyAoc2lkZSA+IDAgPyAxIDogMykpICUgNCkgKiAwLjA1O1xuICAgICAgICAgIGJsZGcuc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChibGRnKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsUHJvcHMucHVzaCh7XG4gICAgICAgICAgICBvYmo6IGJsZGcsXG4gICAgICAgICAgICBzaWRlLFxuICAgICAgICAgICAgbGFuZVg6IGJMYW5lWCxcbiAgICAgICAgICAgIGFsaWduVG9SaXZlcjogdHJ1ZSxcbiAgICAgICAgICAgIGJhc2VZYXc6IGZhY2VSaXZlcllhdyxcbiAgICAgICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyA1LiBTZWNvbmQtcm93IGJhY2tncm91bmQgaG91c2VzICYgYXBhcnRtZW50cyBmb3IgcmljaCBuZWlnaGJvcmhvb2QgZGVwdGhcbiAgICAgICAgaWYgKGkgJSAyID09PSAoc2lkZSA9PT0gMSA/IDEgOiAwKSkge1xuICAgICAgICAgIGNvbnN0IGJJZHggPSAoaSAqIDUgKyAoc2lkZSA+IDAgPyAzIDogMSkpICUgYnVpbGRpbmdUZW1wbGF0ZXMubGVuZ3RoO1xuICAgICAgICAgIGNvbnN0IGJsZGcyID0gYnVpbGRpbmdUZW1wbGF0ZXNbYklkeF0uY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3QgYkxhbmVYMiA9IHNpZGUgKiAoMzIuOCArICgoaSAqIDMpICUgNCkgKiAxLjQpO1xuICAgICAgICAgIGNvbnN0IGJ6MiA9IHogKyAyLjQ7XG4gICAgICAgICAgYmxkZzIucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKGJ6MikgKyBiTGFuZVgyLCAxLjM4LCBiejIpO1xuICAgICAgICAgIGJsZGcyLnNjYWxlLnNldFNjYWxhcigwLjk1ICsgKChpICogNykgJSAzKSAqIDAuMDgpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXAuYWRkKGJsZGcyKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsUHJvcHMucHVzaCh7XG4gICAgICAgICAgICBvYmo6IGJsZGcyLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBiTGFuZVgyLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogZmFjZVJpdmVyWWF3LFxuICAgICAgICAgICAgaGlkZU5lYXJEb2NrOiBmYWxzZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXh0cmFjdE1lcmdlZFBhcnRzKFxuICAgIHJvb3Q6IFRIUkVFLk9iamVjdDNELFxuICApOiBBcnJheTx7IGdlb21ldHJ5OiBUSFJFRS5CdWZmZXJHZW9tZXRyeTsgbWF0ZXJpYWw6IFRIUkVFLk1hdGVyaWFsIH0+IHtcbiAgICByb290LnVwZGF0ZU1hdHJpeFdvcmxkKHRydWUpO1xuICAgIGNvbnN0IGJ5TWF0ZXJpYWwgPSBuZXcgTWFwPFRIUkVFLk1hdGVyaWFsLCBUSFJFRS5CdWZmZXJHZW9tZXRyeVtdPigpO1xuXG4gICAgcm9vdC50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICAgIGlmICghKGNoaWxkIGFzIFRIUkVFLk1lc2gpLmlzTWVzaCkgcmV0dXJuO1xuICAgICAgY29uc3QgbWVzaCA9IGNoaWxkIGFzIFRIUkVFLk1lc2g7XG4gICAgICBjb25zdCBtYXQgPSBBcnJheS5pc0FycmF5KG1lc2gubWF0ZXJpYWwpID8gbWVzaC5tYXRlcmlhbFswXSA6IG1lc2gubWF0ZXJpYWw7XG4gICAgICBpZiAoIW1hdCB8fCAhbWVzaC5nZW9tZXRyeSkgcmV0dXJuO1xuXG4gICAgICBjb25zdCBnZW8gPSBtZXNoLmdlb21ldHJ5LmluZGV4ID8gbWVzaC5nZW9tZXRyeS50b05vbkluZGV4ZWQoKSA6IG1lc2guZ2VvbWV0cnkuY2xvbmUoKTtcbiAgICAgIGdlby5hcHBseU1hdHJpeDQobWVzaC5tYXRyaXhXb3JsZCk7XG4gICAgICBsZXQgbGlzdCA9IGJ5TWF0ZXJpYWwuZ2V0KG1hdCk7XG4gICAgICBpZiAoIWxpc3QpIHtcbiAgICAgICAgbGlzdCA9IFtdO1xuICAgICAgICBieU1hdGVyaWFsLnNldChtYXQsIGxpc3QpO1xuICAgICAgfVxuICAgICAgbGlzdC5wdXNoKGdlbyk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBwYXJ0czogQXJyYXk8eyBnZW9tZXRyeTogVEhSRUUuQnVmZmVyR2VvbWV0cnk7IG1hdGVyaWFsOiBUSFJFRS5NYXRlcmlhbCB9PiA9IFtdO1xuICAgIGZvciAoY29uc3QgW21hdGVyaWFsLCBnZW9zXSBvZiBieU1hdGVyaWFsLmVudHJpZXMoKSkge1xuICAgICAgaWYgKGdlb3MubGVuZ3RoID09PSAwKSBjb250aW51ZTtcbiAgICAgIGlmIChnZW9zLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBwYXJ0cy5wdXNoKHsgZ2VvbWV0cnk6IGdlb3NbMF0sIG1hdGVyaWFsIH0pO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIC8vIEVuc3VyZSBhbGwgZ2VvbWV0cmllcyBpbiB0aGUgYnVja2V0IHNoYXJlIHRoZSBleGFjdCBzYW1lIGF0dHJpYnV0ZSBrZXlzXG4gICAgICBjb25zdCBjb21tb25LZXlzID0gT2JqZWN0LmtleXMoZ2Vvc1swXS5hdHRyaWJ1dGVzKS5maWx0ZXIoKGtleSkgPT5cbiAgICAgICAgZ2Vvcy5ldmVyeSgoZykgPT4gQm9vbGVhbihnLmF0dHJpYnV0ZXNba2V5XSkpLFxuICAgICAgKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiBnZW9zKSB7XG4gICAgICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKGcuYXR0cmlidXRlcykpIHtcbiAgICAgICAgICBpZiAoIWNvbW1vbktleXMuaW5jbHVkZXMoa2V5KSkge1xuICAgICAgICAgICAgZy5kZWxldGVBdHRyaWJ1dGUoa2V5KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGNvbnN0IG1lcmdlZCA9IG1lcmdlR2VvbWV0cmllcyhnZW9zLCBmYWxzZSk7XG4gICAgICBmb3IgKGNvbnN0IGcgb2YgZ2VvcykgZy5kaXNwb3NlKCk7XG4gICAgICBpZiAobWVyZ2VkKSB7XG4gICAgICAgIHBhcnRzLnB1c2goeyBnZW9tZXRyeTogbWVyZ2VkLCBtYXRlcmlhbCB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHBhcnRzO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbnN0YW5jZWRCYXRjaChcbiAgICB0ZW1wbGF0ZTogVEhSRUUuT2JqZWN0M0QsXG4gICAgaXRlbXM6IEluc3RhbmNlZFByb3BJdGVtW10sXG4gICAgcGFyZW50OiBUSFJFRS5PYmplY3QzRCxcbiAgICBvcHRpb25zPzoge1xuICAgICAgY2FzdFNoYWRvdz86IGJvb2xlYW47XG4gICAgICByZWNlaXZlU2hhZG93PzogYm9vbGVhbjtcbiAgICAgIGhhbG9PZmZzZXRZPzogbnVtYmVyO1xuICAgIH0sXG4gICk6IEluc3RhbmNlZFByb3BCYXRjaCB7XG4gICAgY29uc3QgcGFydHMgPSB0aGlzLmV4dHJhY3RNZXJnZWRQYXJ0cyh0ZW1wbGF0ZSk7XG4gICAgY29uc3QgbWVzaGVzOiBUSFJFRS5JbnN0YW5jZWRNZXNoW10gPSBbXTtcbiAgICBjb25zdCBjYXN0U2hhZG93ID0gb3B0aW9ucz8uY2FzdFNoYWRvdyA/PyBmYWxzZTtcbiAgICBjb25zdCByZWNlaXZlU2hhZG93ID0gb3B0aW9ucz8ucmVjZWl2ZVNoYWRvdyA/PyBmYWxzZTtcblxuICAgIGZvciAoY29uc3QgcGFydCBvZiBwYXJ0cykge1xuICAgICAgY29uc3QgaW5zdCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKHBhcnQuZ2VvbWV0cnksIHBhcnQubWF0ZXJpYWwsIGl0ZW1zLmxlbmd0aCk7XG4gICAgICBpbnN0LmNhc3RTaGFkb3cgPSBjYXN0U2hhZG93O1xuICAgICAgaW5zdC5yZWNlaXZlU2hhZG93ID0gcmVjZWl2ZVNoYWRvdztcbiAgICAgIGluc3QuZnJ1c3R1bUN1bGxlZCA9IGZhbHNlO1xuICAgICAgcGFyZW50LmFkZChpbnN0KTtcbiAgICAgIG1lc2hlcy5wdXNoKGluc3QpO1xuICAgIH1cblxuICAgIGxldCBoYWxvTWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaCB8IHVuZGVmaW5lZDtcbiAgICBpZiAob3B0aW9ucz8uaGFsb09mZnNldFkgIT09IHVuZGVmaW5lZCkge1xuICAgICAgY29uc3QgaGFsb0dlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjc1LCAxMCwgOCk7XG4gICAgICBoYWxvTWVzaCA9IG5ldyBUSFJFRS5JbnN0YW5jZWRNZXNoKGhhbG9HZW8sIHRoaXMuc3RyZWV0bGFtcEhhbG9NYXQsIGl0ZW1zLmxlbmd0aCk7XG4gICAgICBoYWxvTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgICBoYWxvTWVzaC5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICBwYXJlbnQuYWRkKGhhbG9NZXNoKTtcbiAgICB9XG5cbiAgICByZXR1cm4geyBtZXNoZXMsIGl0ZW1zLCBoYWxvTWVzaCwgaGFsb09mZnNldFk6IG9wdGlvbnM/LmhhbG9PZmZzZXRZIH07XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVVyYmFuUmFpbGluZ1NlZ21lbnQobGVuZ3RoWiA9IDguNCk6IFRIUkVFLkdyb3VwIHtcbiAgICBjb25zdCBncm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGNvbnN0IHBvc3RNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHgyYTMxMzcsIHJvdWdobmVzczogMC40OCwgbWV0YWxuZXNzOiAwLjU1IH0pO1xuICAgIGNvbnN0IHJhaWxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHgzNTNlNDYsIHJvdWdobmVzczogMC40MiwgbWV0YWxuZXNzOiAwLjYgfSk7XG5cbiAgICBjb25zdCB0b3BSYWlsID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMTAsIDAuMTAsIGxlbmd0aFopLCByYWlsTWF0KTtcbiAgICB0b3BSYWlsLnBvc2l0aW9uLnNldCgwLCAwLjk2LCAwKTtcbiAgICBncm91cC5hZGQodG9wUmFpbCk7XG5cbiAgICBjb25zdCBtaWRSYWlsID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMDcsIDAuMDcsIGxlbmd0aFopLCByYWlsTWF0KTtcbiAgICBtaWRSYWlsLnBvc2l0aW9uLnNldCgwLCAwLjUyLCAwKTtcbiAgICBncm91cC5hZGQobWlkUmFpbCk7XG5cbiAgICBjb25zdCBoYWxmID0gbGVuZ3RoWiAqIDAuNDI7XG4gICAgZm9yIChjb25zdCBweiBvZiBbLWhhbGYsIC1oYWxmICogMC4zMywgaGFsZiAqIDAuMzMsIGhhbGZdKSB7XG4gICAgICBjb25zdCBwb3N0ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMDksIDEuMCwgMC4wOSksIHBvc3RNYXQpO1xuICAgICAgcG9zdC5wb3NpdGlvbi5zZXQoMCwgMC41LCBweik7XG4gICAgICBncm91cC5hZGQocG9zdCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGdyb3VwO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZVVyYmFuU2NlbmVyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBzcGFuID0gMTY1O1xuICAgIHRoaXMudXJiYW5JbnN0YW5jZWRCYXRjaGVzID0gW107XG5cbiAgICAvLyAxLiBMZWZ0IGJhbmsgKC0xKTogQ29udGludW91cyAyMC1iYXkgUmVkLUJyaWNrIEVsZXZhdGVkIEFyY2ggVmlhZHVjdCByaWdodCBhdG9wIHRoZSBkZWVwIGNvbmNyZXRlIHdhbGxcbiAgICBjb25zdCB2aWFkdWN0QmF5cyA9IDIwO1xuICAgIGNvbnN0IHZpYWR1Y3RJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmlhZHVjdEJheXM7IGkrKykge1xuICAgICAgY29uc3QgeiA9IC0xNDAgKyAoaSAvIHZpYWR1Y3RCYXlzKSAqIHNwYW47XG4gICAgICB2aWFkdWN0SXRlbXMucHVzaCh7XG4gICAgICAgIHk6IDIuNDgsXG4gICAgICAgIHosXG4gICAgICAgIHNjYWxlWDogMSxcbiAgICAgICAgc2NhbGVZOiAxLFxuICAgICAgICBzY2FsZVo6IDEsXG4gICAgICAgIHNpZGU6IC0xLFxuICAgICAgICBsYW5lWDogLTE1LjA1LFxuICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgIGJhc2VZYXc6IE1hdGguUEksXG4gICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy51cmJhbkluc3RhbmNlZEJhdGNoZXMucHVzaChcbiAgICAgIHRoaXMuY3JlYXRlSW5zdGFuY2VkQmF0Y2godGhpcy5tb2RlbHMuYnJpY2tWaWFkdWN0QmF5LCB2aWFkdWN0SXRlbXMsIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXApLFxuICAgICk7XG5cbiAgICAvLyAyLiBSaWdodCBiYW5rICgrMSk6IERhcmsgc3RlZWwgdXJiYW4gcmFpbGluZ3MsIHN0cmVldGxhbXBzLCBhbmQgb3ZlcmhhbmdpbmcgdHJlZXNcbiAgICBjb25zdCByYWlsUm93cyA9IDIwO1xuICAgIGNvbnN0IHJhaWxJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuICAgIGNvbnN0IGxhbXBJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuICAgIGNvbnN0IHRyZWVJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCByYWlsUm93czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gcmFpbFJvd3MpICogc3BhbjtcblxuICAgICAgcmFpbEl0ZW1zLnB1c2goe1xuICAgICAgICB5OiAzLjE2LFxuICAgICAgICB6LFxuICAgICAgICBzY2FsZVg6IDEsXG4gICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgc2NhbGVaOiAxLFxuICAgICAgICBzaWRlOiAxLFxuICAgICAgICBsYW5lWDogMTQuMzUsXG4gICAgICAgIGFsaWduVG9SaXZlcjogdHJ1ZSxcbiAgICAgICAgYmFzZVlhdzogMCxcbiAgICAgICAgaGlkZU5lYXJEb2NrOiBmYWxzZSxcbiAgICAgIH0pO1xuXG4gICAgICByYWlsSXRlbXMucHVzaCh7XG4gICAgICAgIHk6IDEuNDQsXG4gICAgICAgIHosXG4gICAgICAgIHNjYWxlWDogMSxcbiAgICAgICAgc2NhbGVZOiAxLFxuICAgICAgICBzY2FsZVo6IDEsXG4gICAgICAgIHNpZGU6IDEsXG4gICAgICAgIGxhbmVYOiAxMS42MixcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiAwLFxuICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICB9KTtcblxuICAgICAgaWYgKGkgJSAzID09PSAxKSB7XG4gICAgICAgIGxhbXBJdGVtcy5wdXNoKHtcbiAgICAgICAgICB5OiAzLjEyLFxuICAgICAgICAgIHosXG4gICAgICAgICAgc2NhbGVYOiAxLFxuICAgICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgICBzY2FsZVo6IDEsXG4gICAgICAgICAgc2lkZTogMSxcbiAgICAgICAgICBsYW5lWDogMTUuMjUsXG4gICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgIGJhc2VZYXc6IDAsXG4gICAgICAgICAgaGlkZU5lYXJEb2NrOiBmYWxzZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBpZiAoaSAlIDMgPT09IDApIHtcbiAgICAgICAgY29uc3Qgc2MgPSAxLjMyICsgKGkgJSAzKSAqIDAuMTQ7XG4gICAgICAgIHRyZWVJdGVtcy5wdXNoKHtcbiAgICAgICAgICB5OiAzLjEwLFxuICAgICAgICAgIHo6IHogKyAxLjgsXG4gICAgICAgICAgc2NhbGVYOiBzYyxcbiAgICAgICAgICBzY2FsZVk6IHNjLFxuICAgICAgICAgIHNjYWxlWjogc2MsXG4gICAgICAgICAgc2lkZTogMSxcbiAgICAgICAgICBsYW5lWDogMTUuNjUsXG4gICAgICAgICAgYWxpZ25Ub1JpdmVyOiBmYWxzZSxcbiAgICAgICAgICBiYXNlWWF3OiAoaSAqIDEuOSkgJSAoTWF0aC5QSSAqIDIpLFxuICAgICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJhaWxUZW1wbGF0ZSA9IHRoaXMuY3JlYXRlVXJiYW5SYWlsaW5nU2VnbWVudCg4LjQ1KTtcbiAgICB0aGlzLnVyYmFuSW5zdGFuY2VkQmF0Y2hlcy5wdXNoKFxuICAgICAgdGhpcy5jcmVhdGVJbnN0YW5jZWRCYXRjaChyYWlsVGVtcGxhdGUsIHJhaWxJdGVtcywgdGhpcy51cmJhblNjZW5lcnlHcm91cCksXG4gICAgKTtcblxuICAgIGNvbnN0IGxhbXBCYXRjaCA9IHRoaXMuY3JlYXRlSW5zdGFuY2VkQmF0Y2goXG4gICAgICB0aGlzLm1vZGVscy5zdHJlZXRsYW1wLFxuICAgICAgbGFtcEl0ZW1zLFxuICAgICAgdGhpcy51cmJhblNjZW5lcnlHcm91cCxcbiAgICAgIHsgaGFsb09mZnNldFk6IDQuMzUgfSxcbiAgICApO1xuICAgIHRoaXMudXJiYW5TdHJlZXRsYW1wSGFsb01lc2ggPSBsYW1wQmF0Y2guaGFsb01lc2ggPz8gbnVsbDtcbiAgICB0aGlzLnVyYmFuSW5zdGFuY2VkQmF0Y2hlcy5wdXNoKGxhbXBCYXRjaCk7XG5cbiAgICB0aGlzLnVyYmFuSW5zdGFuY2VkQmF0Y2hlcy5wdXNoKFxuICAgICAgdGhpcy5jcmVhdGVJbnN0YW5jZWRCYXRjaCh0aGlzLm1vZGVscy51cmJhblRyZWUsIHRyZWVJdGVtcywgdGhpcy51cmJhblNjZW5lcnlHcm91cCksXG4gICAgKTtcblxuICAgIC8vIDMuIFRvd2VyaW5nIE1vZGVybiBTa3lzY3JhcGVycyAmIE1pZC1SaXNlIFVyYmFuIE9mZmljZSBCdWlsZGluZ3Mgb24gYm90aCBzaWRlcyBvZiB0aGUgcml2ZXJcbiAgICBjb25zdCBsZWZ0RnJvbnRUZW1wbGF0ZXMgPSBbXG4gICAgICB0aGlzLm1vZGVscy5za3lzY3JhcGVyR2xhc3MsXG4gICAgICB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2UsXG4gICAgICB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlLFxuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzLFxuICAgIF07XG4gICAgY29uc3QgcmlnaHRGcm9udFRlbXBsYXRlcyA9IFtcbiAgICAgIHRoaXMubW9kZWxzLnVyYmFuTWlkcmlzZSxcbiAgICAgIHRoaXMubW9kZWxzLnNreXNjcmFwZXJPZmZpY2UsXG4gICAgICB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2UsXG4gICAgICB0aGlzLm1vZGVscy5za3lzY3JhcGVyR2xhc3MsXG4gICAgXTtcblxuICAgIGNvbnN0IGdsYXNzSXRlbXM6IEluc3RhbmNlZFByb3BJdGVtW10gPSBbXTtcbiAgICBjb25zdCBvZmZpY2VJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuICAgIGNvbnN0IG1pZHJpc2VJdGVtczogSW5zdGFuY2VkUHJvcEl0ZW1bXSA9IFtdO1xuICAgIGNvbnN0IHB1c2hUb3dlciA9ICh0cGw6IFRIUkVFLkdyb3VwLCBpdGVtOiBJbnN0YW5jZWRQcm9wSXRlbSkgPT4ge1xuICAgICAgaWYgKHRwbCA9PT0gdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzKSB7XG4gICAgICAgIGdsYXNzSXRlbXMucHVzaChpdGVtKTtcbiAgICAgIH0gZWxzZSBpZiAodHBsID09PSB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlKSB7XG4gICAgICAgIG9mZmljZUl0ZW1zLnB1c2goaXRlbSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtaWRyaXNlSXRlbXMucHVzaChpdGVtKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3QgdG93ZXJSb3dzID0gMTA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3dlclJvd3M7IGkrKykge1xuICAgICAgY29uc3QgeiA9IC0xNDAgKyAoaSAvIHRvd2VyUm93cykgKiBzcGFuO1xuXG4gICAgICAvLyBMZWZ0IGJhbmsgZnJvbnQgc2t5bGluZSByaXNpbmcgZGlyZWN0bHkgYmVoaW5kIHRoZSByZWQtYnJpY2sgdmlhZHVjdFxuICAgICAgY29uc3QgbFRwbCA9IGxlZnRGcm9udFRlbXBsYXRlc1tpICUgbGVmdEZyb250VGVtcGxhdGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBsSXNNaWQgPSBsVHBsID09PSB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2U7XG4gICAgICBjb25zdCBsTGFuZVggPSAtKGxJc01pZCA/IDI0LjAgOiAyNS44ICsgKGkgJSAyKSAqIDEuNik7XG4gICAgICBjb25zdCBsSGVpZ2h0U2NhbGUgPSAwLjkyICsgKChpICogNykgJSA0KSAqIDAuMTA7XG4gICAgICBwdXNoVG93ZXIobFRwbCwge1xuICAgICAgICB5OiAyLjQ4LFxuICAgICAgICB6LFxuICAgICAgICBzY2FsZVg6IDEuMCxcbiAgICAgICAgc2NhbGVZOiBsSGVpZ2h0U2NhbGUsXG4gICAgICAgIHNjYWxlWjogMS4wLFxuICAgICAgICBzaWRlOiAtMSxcbiAgICAgICAgbGFuZVg6IGxMYW5lWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiBNYXRoLlBJLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIExlZnQgYmFuayBkZWVwIHNlY29uZC1yb3cgaGlnaC1yaXNlcyBmb3IgZGVuc2UgbWV0cm9wb2xpdGFuIHNreWxpbmUgZGVwdGhcbiAgICAgIGNvbnN0IGxCYWNrVHBsID0gaSAlIDIgPT09IDAgPyB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlIDogdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzO1xuICAgICAgcHVzaFRvd2VyKGxCYWNrVHBsLCB7XG4gICAgICAgIHk6IDIuNDgsXG4gICAgICAgIHo6IHogKyA3LjUsXG4gICAgICAgIHNjYWxlWDogMS4wOCxcbiAgICAgICAgc2NhbGVZOiAxLjA4ICsgKGkgJSAzKSAqIDAuMTIsXG4gICAgICAgIHNjYWxlWjogMS4wOCxcbiAgICAgICAgc2lkZTogLTEsXG4gICAgICAgIGxhbmVYOiAtKDQxLjUgKyAoaSAlIDMpICogMi41KSxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiBNYXRoLlBJLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIFJpZ2h0IGJhbmsgZnJvbnQgdXJiYW4gb2ZmaWNlIHRvd2VycyAmIG1pZC1yaXNlIGJ1aWxkaW5nc1xuICAgICAgY29uc3QgclRwbCA9IHJpZ2h0RnJvbnRUZW1wbGF0ZXNbKGkgKyAxKSAlIHJpZ2h0RnJvbnRUZW1wbGF0ZXMubGVuZ3RoXTtcbiAgICAgIGNvbnN0IHJJc01pZCA9IHJUcGwgPT09IHRoaXMubW9kZWxzLnVyYmFuTWlkcmlzZTtcbiAgICAgIGNvbnN0IHJMYW5lWCA9IHJJc01pZCA/IDIyLjggOiAyNC44ICsgKGkgJSAyKSAqIDEuNTtcbiAgICAgIHB1c2hUb3dlcihyVHBsLCB7XG4gICAgICAgIHk6IDMuMTIsXG4gICAgICAgIHo6IHogKyA0LjUsXG4gICAgICAgIHNjYWxlWDogMS4wLFxuICAgICAgICBzY2FsZVk6IDAuOTAgKyAoKGkgKiA1KSAlIDQpICogMC4wOSxcbiAgICAgICAgc2NhbGVaOiAxLjAsXG4gICAgICAgIHNpZGU6IDEsXG4gICAgICAgIGxhbmVYOiByTGFuZVgsXG4gICAgICAgIGFsaWduVG9SaXZlcjogdHJ1ZSxcbiAgICAgICAgYmFzZVlhdzogMCxcbiAgICAgICAgaGlkZU5lYXJEb2NrOiBmYWxzZSxcbiAgICAgIH0pO1xuXG4gICAgICAvLyBSaWdodCBiYW5rIHNlY29uZC1yb3cgc2t5c2NyYXBlcnNcbiAgICAgIGNvbnN0IHJCYWNrVHBsID0gaSAlIDIgPT09IDAgPyB0aGlzLm1vZGVscy5za3lzY3JhcGVyR2xhc3MgOiB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlO1xuICAgICAgcHVzaFRvd2VyKHJCYWNrVHBsLCB7XG4gICAgICAgIHk6IDMuMTIsXG4gICAgICAgIHo6IHogKyAxMS4wLFxuICAgICAgICBzY2FsZVg6IDEuMDUsXG4gICAgICAgIHNjYWxlWTogMS4wNSArIChpICUgMykgKiAwLjEwLFxuICAgICAgICBzY2FsZVo6IDEuMDUsXG4gICAgICAgIHNpZGU6IDEsXG4gICAgICAgIGxhbmVYOiAzOS41ICsgKGkgJSAzKSAqIDIuMixcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiAwLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKGdsYXNzSXRlbXMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy51cmJhbkluc3RhbmNlZEJhdGNoZXMucHVzaChcbiAgICAgICAgdGhpcy5jcmVhdGVJbnN0YW5jZWRCYXRjaCh0aGlzLm1vZGVscy5za3lzY3JhcGVyR2xhc3MsIGdsYXNzSXRlbXMsIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXApLFxuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKG9mZmljZUl0ZW1zLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMudXJiYW5JbnN0YW5jZWRCYXRjaGVzLnB1c2goXG4gICAgICAgIHRoaXMuY3JlYXRlSW5zdGFuY2VkQmF0Y2godGhpcy5tb2RlbHMuc2t5c2NyYXBlck9mZmljZSwgb2ZmaWNlSXRlbXMsIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXApLFxuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKG1pZHJpc2VJdGVtcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnVyYmFuSW5zdGFuY2VkQmF0Y2hlcy5wdXNoKFxuICAgICAgICB0aGlzLmNyZWF0ZUluc3RhbmNlZEJhdGNoKHRoaXMubW9kZWxzLnVyYmFuTWlkcmlzZSwgbWlkcmlzZUl0ZW1zLCB0aGlzLnVyYmFuU2NlbmVyeUdyb3VwKSxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVTY2VuZXJ5UHJvcHMoKTogU2NlbmVyeVByb3BbXSB7XG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAnbmF0dXJlJykgcmV0dXJuIHRoaXMubmF0dXJlUHJvcHM7XG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAncmVzaWRlbnRpYWwnKSByZXR1cm4gdGhpcy5yZXNpZGVudGlhbFByb3BzO1xuICAgIHJldHVybiB0aGlzLnVyYmFuUHJvcHM7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2VuZXJ5VHJhbnNmb3JtcygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydERvY2tWaXNpYmxlID0gQm9vbGVhbih0aGlzLnN0YXJ0RG9ja09iaj8udmlzaWJsZSk7XG4gICAgY29uc3Qgc3RhcnREb2NrWiA9IHRoaXMuc3RhcnREb2NrT2JqPy5wb3NpdGlvbi56ID8/IDk5OTk7XG4gICAgY29uc3QgZ29hbERvY2tWaXNpYmxlID0gQm9vbGVhbih0aGlzLmdvYWxEb2NrT2JqPy52aXNpYmxlKTtcbiAgICBjb25zdCBnb2FsRG9ja1ogPSB0aGlzLmdvYWxEb2NrT2JqPy5wb3NpdGlvbi56ID8/IDk5OTk7XG5cbiAgICBpZiAodGhpcy5jdXJyZW50U3RhZ2UgPT09ICd1cmJhbicpIHtcbiAgICAgIGZvciAoY29uc3QgYmF0Y2ggb2YgdGhpcy51cmJhbkluc3RhbmNlZEJhdGNoZXMpIHtcbiAgICAgICAgY29uc3QgeyBtZXNoZXMsIGl0ZW1zLCBoYWxvTWVzaCwgaGFsb09mZnNldFkgfSA9IGJhdGNoO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGl0ZW1zLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgaXRlbSA9IGl0ZW1zW2ldO1xuICAgICAgICAgIGxldCBoaWRkZW4gPSBmYWxzZTtcbiAgICAgICAgICBpZiAoaXRlbS5oaWRlTmVhckRvY2sgJiYgaXRlbS5zaWRlID09PSAxICYmIGl0ZW0ubGFuZVggPCAxOS4wKSB7XG4gICAgICAgICAgICBjb25zdCBibG9ja3NTdGFydCA9IHN0YXJ0RG9ja1Zpc2libGUgJiYgTWF0aC5hYnMoaXRlbS56IC0gc3RhcnREb2NrWikgPCAxMS41O1xuICAgICAgICAgICAgY29uc3QgYmxvY2tzR29hbCA9IGdvYWxEb2NrVmlzaWJsZSAmJiBNYXRoLmFicyhpdGVtLnogLSBnb2FsRG9ja1opIDwgMTIuNTtcbiAgICAgICAgICAgIGhpZGRlbiA9IGJsb2Nrc1N0YXJ0IHx8IGJsb2Nrc0dvYWw7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKGhpZGRlbikge1xuICAgICAgICAgICAgdGhpcy5fZHVtbXlQb3Muc2V0KDAsIC0xMDAsIGl0ZW0ueik7XG4gICAgICAgICAgICB0aGlzLl9kdW1teVF1YXQuaWRlbnRpdHkoKTtcbiAgICAgICAgICAgIHRoaXMuX2R1bW15U2NhbGUuc2V0KDAsIDAsIDApO1xuICAgICAgICAgICAgdGhpcy5fZHVtbXlNYXQuY29tcG9zZSh0aGlzLl9kdW1teVBvcywgdGhpcy5fZHVtbXlRdWF0LCB0aGlzLl9kdW1teVNjYWxlKTtcbiAgICAgICAgICAgIGZvciAobGV0IG0gPSAwOyBtIDwgbWVzaGVzLmxlbmd0aDsgbSsrKSB7XG4gICAgICAgICAgICAgIG1lc2hlc1ttXS5zZXRNYXRyaXhBdChpLCB0aGlzLl9kdW1teU1hdCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoaGFsb01lc2gpIHtcbiAgICAgICAgICAgICAgaGFsb01lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5fZHVtbXlNYXQpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgY29uc3Qgd3ggPSB0aGlzLmdldFJpdmVyQ2VudGVyWChpdGVtLnopICsgaXRlbS5sYW5lWDtcbiAgICAgICAgICBjb25zdCB5YXcgPSBpdGVtLmFsaWduVG9SaXZlciA/IHRoaXMuZ2V0Uml2ZXJZYXcoaXRlbS56KSArIGl0ZW0uYmFzZVlhdyA6IGl0ZW0uYmFzZVlhdztcbiAgICAgICAgICB0aGlzLl9kdW1teVBvcy5zZXQod3gsIGl0ZW0ueSwgaXRlbS56KTtcbiAgICAgICAgICB0aGlzLl9kdW1teVF1YXQuc2V0RnJvbUF4aXNBbmdsZSh0aGlzLl95QXhpcywgeWF3KTtcbiAgICAgICAgICB0aGlzLl9kdW1teVNjYWxlLnNldChpdGVtLnNjYWxlWCwgaXRlbS5zY2FsZVksIGl0ZW0uc2NhbGVaKTtcbiAgICAgICAgICB0aGlzLl9kdW1teU1hdC5jb21wb3NlKHRoaXMuX2R1bW15UG9zLCB0aGlzLl9kdW1teVF1YXQsIHRoaXMuX2R1bW15U2NhbGUpO1xuICAgICAgICAgIGZvciAobGV0IG0gPSAwOyBtIDwgbWVzaGVzLmxlbmd0aDsgbSsrKSB7XG4gICAgICAgICAgICBtZXNoZXNbbV0uc2V0TWF0cml4QXQoaSwgdGhpcy5fZHVtbXlNYXQpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBpZiAoaGFsb01lc2gpIHtcbiAgICAgICAgICAgIHRoaXMuX2R1bW15UG9zLnNldCh3eCwgaXRlbS55ICsgKGhhbG9PZmZzZXRZID8/IDQuMzUpLCBpdGVtLnopO1xuICAgICAgICAgICAgdGhpcy5fZHVtbXlRdWF0LmlkZW50aXR5KCk7XG4gICAgICAgICAgICB0aGlzLl9kdW1teVNjYWxlLnNldCgxLCAxLCAxKTtcbiAgICAgICAgICAgIHRoaXMuX2R1bW15TWF0LmNvbXBvc2UodGhpcy5fZHVtbXlQb3MsIHRoaXMuX2R1bW15UXVhdCwgdGhpcy5fZHVtbXlTY2FsZSk7XG4gICAgICAgICAgICBoYWxvTWVzaC5zZXRNYXRyaXhBdChpLCB0aGlzLl9kdW1teU1hdCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGZvciAobGV0IG0gPSAwOyBtIDwgbWVzaGVzLmxlbmd0aDsgbSsrKSB7XG4gICAgICAgICAgbWVzaGVzW21dLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoaGFsb01lc2gpIHtcbiAgICAgICAgICBoYWxvTWVzaC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmVQcm9wcyA9IHRoaXMuZ2V0QWN0aXZlU2NlbmVyeVByb3BzKCk7XG4gICAgZm9yIChjb25zdCBzcCBvZiBhY3RpdmVQcm9wcykge1xuICAgICAgY29uc3QgcHogPSBzcC5vYmoucG9zaXRpb24uejtcbiAgICAgIHNwLm9iai5wb3NpdGlvbi54ID0gdGhpcy5nZXRSaXZlckNlbnRlclgocHopICsgc3AubGFuZVg7XG4gICAgICBpZiAoc3AuYWxpZ25Ub1JpdmVyKSB7XG4gICAgICAgIHNwLm9iai5yb3RhdGlvbi55ID0gdGhpcy5nZXRSaXZlcllhdyhweikgKyAoc3AuYmFzZVlhdyA/PyAwKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHNwLmhpZGVOZWFyRG9jayAmJiBzcC5zaWRlID09PSAxICYmIHNwLmxhbmVYIDwgMTkuMCkge1xuICAgICAgICBjb25zdCBibG9ja3NTdGFydCA9IHN0YXJ0RG9ja1Zpc2libGUgJiYgTWF0aC5hYnMocHogLSBzdGFydERvY2taKSA8IDExLjU7XG4gICAgICAgIGNvbnN0IGJsb2Nrc0dvYWwgPSBnb2FsRG9ja1Zpc2libGUgJiYgTWF0aC5hYnMocHogLSBnb2FsRG9ja1opIDwgMTIuNTtcbiAgICAgICAgc3Aub2JqLnZpc2libGUgPSAhKGJsb2Nrc1N0YXJ0IHx8IGJsb2Nrc0dvYWwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3Aub2JqLnZpc2libGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGVUcmFzaE1lc2goa2luZDogVHJhc2hLaW5kKTogVEhSRUUuR3JvdXAge1xuICAgIGNvbnN0IHdyYXBwZXIgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBjb25zdCBiYXNlID1cbiAgICAgIGtpbmQgPT09ICd0aXJlJ1xuICAgICAgICA/IHRoaXMubW9kZWxzLnRpcmUuY2xvbmUodHJ1ZSlcbiAgICAgICAgOiBraW5kID09PSAnY2FuJ1xuICAgICAgICAgID8gdGhpcy5tb2RlbHMuY2FuLmNsb25lKHRydWUpXG4gICAgICAgICAgOiB0aGlzLm1vZGVscy5ib3R0bGUuY2xvbmUodHJ1ZSk7XG4gICAgd3JhcHBlci5hZGQoYmFzZSk7XG5cbiAgICBjb25zdCByaW5nQ29sb3IgPSBraW5kID09PSAndGlyZScgPyAweGZmZTA0NyA6IGtpbmQgPT09ICdjYW4nID8gMHhmZjkyNzggOiAweDhlZjdmZjtcbiAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjYyLCAwLjg4LCAxNik7XG4gICAgY29uc3QgcmluZ01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogcmluZ0NvbG9yLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjYyLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIGNvbnN0IHJpbmcgPSBuZXcgVEhSRUUuTWVzaChyaW5nR2VvLCByaW5nTWF0KTtcbiAgICByaW5nLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgcmluZy5wb3NpdGlvbi55ID0gMC4wNTtcbiAgICB3cmFwcGVyLmFkZChyaW5nKTtcblxuICAgIHRoaXMuc2NlbmUuYWRkKHdyYXBwZXIpO1xuICAgIHJldHVybiB3cmFwcGVyO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZU9ic3RhY2xlTWVzaChraW5kOiBPYnN0YWNsZUtpbmQpOiBUSFJFRS5Hcm91cCB7XG4gICAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGNvbnN0IGJhc2UgPVxuICAgICAga2luZCA9PT0gJ3NhbmRiYXInXG4gICAgICAgID8gdGhpcy5tb2RlbHMuc2FuZGJhci5jbG9uZSh0cnVlKVxuICAgICAgICA6IGtpbmQgPT09ICdicmlkZ2VfcGllcidcbiAgICAgICAgICA/IHRoaXMubW9kZWxzLmJyaWRnZVBpZXIuY2xvbmUodHJ1ZSlcbiAgICAgICAgICA6IGtpbmQgPT09ICdyaXZlcl9idW95J1xuICAgICAgICAgICAgPyB0aGlzLm1vZGVscy5yaXZlckJ1b3kuY2xvbmUodHJ1ZSlcbiAgICAgICAgICAgIDoga2luZCA9PT0gJ21vb3JlZF9iYXJnZSdcbiAgICAgICAgICAgICAgPyB0aGlzLm1vZGVscy5tb29yZWRCYXJnZS5jbG9uZSh0cnVlKVxuICAgICAgICAgICAgICA6IHRoaXMubW9kZWxzLnJvY2tSZWVmLmNsb25lKHRydWUpO1xuICAgIHdyYXBwZXIuYWRkKGJhc2UpO1xuXG4gICAgY29uc3QgZm9hbVJpbmdzOiBBcnJheTx7IG1lc2g6IFRIUkVFLk1lc2g7IGJhc2VTY2FsZVg6IG51bWJlcjsgYmFzZVNjYWxlWTogbnVtYmVyIH0+ID0gW107XG5cbiAgICBpZiAoa2luZCA9PT0gJ3JvY2tfcmVlZicpIHtcbiAgICAgIGNvbnN0IGlubmVyR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgxLjM4LCAxLjk4LCAxNik7XG4gICAgICBjb25zdCBpbm5lck1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNzIsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBpbm5lciA9IG5ldyBUSFJFRS5NZXNoKGlubmVyR2VvLCBpbm5lck1hdCk7XG4gICAgICBpbm5lci5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgICAgaW5uZXIucG9zaXRpb24ueSA9IDAuMDU1O1xuICAgICAgaW5uZXIuc2NhbGUuc2V0KDEuMDgsIDEuMjQsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZChpbm5lcik7XG4gICAgICBmb2FtUmluZ3MucHVzaCh7IG1lc2g6IGlubmVyLCBiYXNlU2NhbGVYOiAxLjA4LCBiYXNlU2NhbGVZOiAxLjI0IH0pO1xuXG4gICAgICBjb25zdCBvdXRlckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS44NiwgMi4zOCwgMTYpO1xuICAgICAgY29uc3Qgb3V0ZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhkOGZhZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjM2LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3Qgb3V0ZXIgPSBuZXcgVEhSRUUuTWVzaChvdXRlckdlbywgb3V0ZXJNYXQpO1xuICAgICAgb3V0ZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIG91dGVyLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIG91dGVyLnNjYWxlLnNldCgxLjEyLCAxLjI4LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQob3V0ZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBvdXRlciwgYmFzZVNjYWxlWDogMS4xMiwgYmFzZVNjYWxlWTogMS4yOCB9KTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgY29uc3Qgc2hvYWxHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KDEuNTgsIDIuMzIsIDIwKTtcbiAgICAgIGNvbnN0IHNob2FsTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IDB4N2VmMmY4LFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC40MixcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IHNob2FsID0gbmV3IFRIUkVFLk1lc2goc2hvYWxHZW8sIHNob2FsTWF0KTtcbiAgICAgIHNob2FsLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICBzaG9hbC5wb3NpdGlvbi55ID0gMC4wNDtcbiAgICAgIHNob2FsLnNjYWxlLnNldCgxLjA0LCAxLjQ0LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoc2hvYWwpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBzaG9hbCwgYmFzZVNjYWxlWDogMS4wNCwgYmFzZVNjYWxlWTogMS40NCB9KTtcblxuICAgICAgY29uc3QgcmlwcGxlR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgxLjU2LCAxLjk0LCAyMCk7XG4gICAgICBjb25zdCByaXBwbGVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmMGZlZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjYyLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgcmlwcGxlID0gbmV3IFRIUkVFLk1lc2gocmlwcGxlR2VvLCByaXBwbGVNYXQpO1xuICAgICAgcmlwcGxlLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICByaXBwbGUucG9zaXRpb24ueSA9IDAuMDU1O1xuICAgICAgcmlwcGxlLnNjYWxlLnNldCgxLjA1LCAxLjQ0LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQocmlwcGxlKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogcmlwcGxlLCBiYXNlU2NhbGVYOiAxLjA1LCBiYXNlU2NhbGVZOiAxLjQ0IH0pO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2JyaWRnZV9waWVyJykge1xuICAgICAgLy8gQ3Jpc3Agd2hpdGV3YXRlciBjdXJyZW50IGNvbGxhciArIHllbGxvdyBoYXphcmQgdGVsZWdyYXBoIHJpbmcgYXJvdW5kIGNvbmNyZXRlIGJyaWRnZSBwaWVyXG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS40MiwgMS45NiwgMTYpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjcyLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIGlubmVyLnNjYWxlLnNldCgxLjAyLCAxLjQyLCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoaW5uZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBpbm5lciwgYmFzZVNjYWxlWDogMS4wMiwgYmFzZVNjYWxlWTogMS40MiB9KTtcblxuICAgICAgY29uc3Qgd2FybkdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS44OCwgMi4yOCwgMTYpO1xuICAgICAgY29uc3Qgd2Fybk1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmZTA2NixcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNDIsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB3YXJuID0gbmV3IFRIUkVFLk1lc2god2Fybkdlbywgd2Fybk1hdCk7XG4gICAgICB3YXJuLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICB3YXJuLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdhcm4uc2NhbGUuc2V0KDEuMDQsIDEuNDQsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZCh3YXJuKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogd2FybiwgYmFzZVNjYWxlWDogMS4wNCwgYmFzZVNjYWxlWTogMS40NCB9KTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdtb29yZWRfYmFyZ2UnKSB7XG4gICAgICAvLyBFbG9uZ2F0ZWQgd2F0ZXIgcmlwcGxlICsgYW1iZXIgaGF6YXJkIHJpbmcgYXJvdW5kIG1vb3JlZCB3b3JrIGJhcmdlXG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS41NiwgMi4wMiwgMTgpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjY4LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIGlubmVyLnNjYWxlLnNldCgxLjA1LCAxLjU2LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoaW5uZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBpbm5lciwgYmFzZVNjYWxlWDogMS4wNSwgYmFzZVNjYWxlWTogMS41NiB9KTtcblxuICAgICAgY29uc3Qgd2FybkdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS45NiwgMi4zNCwgMTgpO1xuICAgICAgY29uc3Qgd2Fybk1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmYTg0YyxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNDQsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB3YXJuID0gbmV3IFRIUkVFLk1lc2god2Fybkdlbywgd2Fybk1hdCk7XG4gICAgICB3YXJuLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICB3YXJuLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdhcm4uc2NhbGUuc2V0KDEuMDgsIDEuNjAsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZCh3YXJuKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogd2FybiwgYmFzZVNjYWxlWDogMS4wOCwgYmFzZVNjYWxlWTogMS42MCB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQnJpZ2h0IGNvbmNlbnRyaWMgd2FybmluZyByaXBwbGVzIGFyb3VuZCBmbG9hdGluZyByaXZlciBidW95XG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS4xOCwgMS41NiwgMTgpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjc0LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIHdyYXBwZXIuYWRkKGlubmVyKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogaW5uZXIsIGJhc2VTY2FsZVg6IDEuMCwgYmFzZVNjYWxlWTogMS4wIH0pO1xuXG4gICAgICBjb25zdCBvdXRlckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS41MiwgMS45MiwgMTgpO1xuICAgICAgY29uc3Qgb3V0ZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmIzNjYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjQ0LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3Qgb3V0ZXIgPSBuZXcgVEhSRUUuTWVzaChvdXRlckdlbywgb3V0ZXJNYXQpO1xuICAgICAgb3V0ZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIG91dGVyLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdyYXBwZXIuYWRkKG91dGVyKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogb3V0ZXIsIGJhc2VTY2FsZVg6IDEuMCwgYmFzZVNjYWxlWTogMS4wIH0pO1xuICAgIH1cblxuICAgIHdyYXBwZXIudXNlckRhdGEuZm9hbVJpbmdzID0gZm9hbVJpbmdzO1xuICAgIHRoaXMuc2NlbmUuYWRkKHdyYXBwZXIpO1xuICAgIHJldHVybiB3cmFwcGVyO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVEb2NrU2lnbk1lc2goXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBzdWJ0aXRsZTogc3RyaW5nLFxuICAgIGJnQ29sb3I6IHN0cmluZyxcbiAgICBib3JkZXJDb2xvcjogc3RyaW5nLFxuICAgIHRleHRDb2xvcjogc3RyaW5nLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgaGVpZ2h0OiBudW1iZXIsXG4gICk6IFRIUkVFLk1lc2gge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIGNhbnZhcy53aWR0aCA9IDUxMjtcbiAgICBjYW52YXMuaGVpZ2h0ID0gMTkyO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0NvbG9yO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCBjYW52YXMud2lkdGgsIGNhbnZhcy5oZWlnaHQpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYm9yZGVyQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE0O1xuICAgIGN0eC5zdHJva2VSZWN0KDEwLCAxMCwgY2FudmFzLndpZHRoIC0gMjAsIGNhbnZhcy5oZWlnaHQgLSAyMCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gdGV4dENvbG9yO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZvbnQgPSAnOTAwIDcycHggXCJIaXJhZ2lubyBNYXJ1IEdvdGhpYyBQcm9OXCIsIFwiWXUgR290aGljIFVJXCIsIFwiTWVpcnlvXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCh0aXRsZSwgY2FudmFzLndpZHRoIC8gMiwgNzQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGJvcmRlckNvbG9yO1xuICAgIGN0eC5mb250ID0gJzgwMCA0MnB4IFwiSGlyYWdpbm8gTWFydSBHb3RoaWMgUHJvTlwiLCBcIll1IEdvdGhpYyBVSVwiLCBcIk1laXJ5b1wiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoc3VidGl0bGUsIGNhbnZhcy53aWR0aCAvIDIsIDE0NCk7XG5cbiAgICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgbWFwOiB0ZXggfSk7XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KHdpZHRoLCBoZWlnaHQpLCBtYXQpO1xuICAgIHJldHVybiBtZXNoO1xuICB9XG5cbiAgcHVibGljIGVuc3VyZVN0YXJ0RG9jaygpOiBUSFJFRS5Hcm91cCB7XG4gICAgaWYgKCF0aGlzLnN0YXJ0RG9ja09iaikge1xuICAgICAgdGhpcy5zdGFydERvY2tPYmogPSB0aGlzLm1vZGVscy5zdGFydERvY2suY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCBpc05pZ2h0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ25pZ2h0JztcbiAgICAgIGNvbnN0IGlzU3Vuc2V0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ3N1bnNldCc7XG4gICAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG4gICAgICB0aGlzLnN0YXJ0RG9ja0xpZ2h0ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoXG4gICAgICAgIDB4ZmZjZTczLFxuICAgICAgICBpc05pZ2h0ID8gMTggOiBpc1N1bnNldCA/IDggOiBpc1JhaW4gPyA1IDogMCxcbiAgICAgICAgMjQsXG4gICAgICAgIDEuNixcbiAgICAgICk7XG4gICAgICB0aGlzLnN0YXJ0RG9ja0xpZ2h0LnBvc2l0aW9uLnNldCg5LjQsIDMuNiwgLTEuNSk7XG4gICAgICB0aGlzLnN0YXJ0RG9ja09iai5hZGQodGhpcy5zdGFydERvY2tMaWdodCk7XG4gICAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN0YXJ0RG9ja09iaik7XG4gICAgfVxuICAgIHRoaXMuc3RhcnREb2NrT2JqLnZpc2libGUgPSB0cnVlO1xuICAgIHJldHVybiB0aGlzLnN0YXJ0RG9ja09iajtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlU3RhcnREb2NrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXJ0RG9ja09iaikge1xuICAgICAgdGhpcy5zdGFydERvY2tPYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBlbnN1cmVHb2FsRG9jaygpOiBUSFJFRS5Hcm91cCB7XG4gICAgaWYgKCF0aGlzLmdvYWxEb2NrT2JqKSB7XG4gICAgICB0aGlzLmdvYWxEb2NrT2JqID0gdGhpcy5tb2RlbHMuZ29hbERvY2suY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCBpc05pZ2h0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ25pZ2h0JztcbiAgICAgIGNvbnN0IGlzU3Vuc2V0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ3N1bnNldCc7XG4gICAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG4gICAgICB0aGlzLmdvYWxEb2NrTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodChcbiAgICAgICAgMHhmZmQ0NzgsXG4gICAgICAgIChpc05pZ2h0ID8gMTggOiBpc1N1bnNldCA/IDggOiBpc1JhaW4gPyA1IDogMCkgKiAxLjIsXG4gICAgICAgIDI4LFxuICAgICAgICAxLjUsXG4gICAgICApO1xuICAgICAgdGhpcy5nb2FsRG9ja0xpZ2h0LnBvc2l0aW9uLnNldCg5LjYsIDQuNCwgMS41KTtcbiAgICAgIHRoaXMuZ29hbERvY2tPYmouYWRkKHRoaXMuZ29hbERvY2tMaWdodCk7XG4gICAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmdvYWxEb2NrT2JqKTtcbiAgICB9XG4gICAgdGhpcy5nb2FsRG9ja09iai52aXNpYmxlID0gdHJ1ZTtcbiAgICByZXR1cm4gdGhpcy5nb2FsRG9ja09iajtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlR29hbERvY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ29hbERvY2tPYmopIHtcbiAgICAgIHRoaXMuZ29hbERvY2tPYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGFjZURvY2tBdFooZG9jazogVEhSRUUuR3JvdXAsIHo6IG51bWJlcik6IHZvaWQge1xuICAgIGRvY2sucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopLCAwLCB6KTtcbiAgICBkb2NrLnJvdGF0aW9uLnkgPSB0aGlzLmdldFJpdmVyWWF3KHopO1xuICB9XG5cbiAgcHVibGljIHNldEJvYXRGbGFzaChpbnZ1bG5UaW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmbGFzaGluZyA9IGludnVsblRpbWUgPiAwICYmIE1hdGguZmxvb3IoaW52dWxuVGltZSAqIDE0KSAlIDIgPT09IDA7XG4gICAgY29uc3QgaXNOaWdodCA9IHRoaXMuY3VycmVudFdlYXRoZXIgPT09ICduaWdodCc7XG4gICAgY29uc3QgaXNTdW5zZXQgPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAnc3Vuc2V0JztcbiAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG5cbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLmJvYXRNYXRlcmlhbHMpIHtcbiAgICAgIGlmIChmbGFzaGluZykge1xuICAgICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4ZmYzYjMwKTtcbiAgICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC42NTtcbiAgICAgIH0gZWxzZSBpZiAobWF0Lm5hbWUuaW5jbHVkZXMoJ0Vjb0JlYWNvbicpKSB7XG4gICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgzM2YyYTYpO1xuICAgICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSBpc05pZ2h0ID8gMi40IDogaXNTdW5zZXQgPyAxLjYgOiBpc1JhaW4gPyAxLjQgOiAxLjA7XG4gICAgICB9IGVsc2UgaWYgKG1hdC5uYW1lLmluY2x1ZGVzKCdDYWJpbkdsYXNzJykpIHtcbiAgICAgICAgbWF0LmVtaXNzaXZlLnNldEhleCgweGZmZDQ3OCk7XG4gICAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IGlzTmlnaHQgPyAxLjE1IDogaXNTdW5zZXQgPyAwLjU1IDogaXNSYWluID8gMC4zMiA6IDAuMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgwMDAwMDApO1xuICAgICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGFydGljbGVNYXRlcmlhbChjb2xvcjogbnVtYmVyKTogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwge1xuICAgIGxldCBtYXQgPSB0aGlzLnBhcnRpY2xlTWF0Q2FjaGUuZ2V0KGNvbG9yKTtcbiAgICBpZiAoIW1hdCkge1xuICAgICAgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3IgfSk7XG4gICAgICB0aGlzLnBhcnRpY2xlTWF0Q2FjaGUuc2V0KGNvbG9yLCBtYXQpO1xuICAgIH1cbiAgICByZXR1cm4gbWF0O1xuICB9XG5cbiAgcHVibGljIHNwYXduUGlja3VwQnVyc3QocG9zOiBUSFJFRS5WZWN0b3IzLCBraW5kOiBUcmFzaEtpbmQpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvciA9IGtpbmQgPT09ICd0aXJlJyA/IDB4ZmZlMDQ3IDoga2luZCA9PT0gJ2NhbicgPyAweGZmN2U2NyA6IDB4NzRmMmZmO1xuICAgIGNvbnN0IGNvdW50ID0ga2luZCA9PT0gJ3RpcmUnID8gMTYgOiAxMTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG1hdCA9IHRoaXMuZ2V0UGFydGljbGVNYXRlcmlhbChpICUgMyA9PT0gMCA/IDB4ZmZmZmZmIDogY29sb3IpO1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKHRoaXMucGFydGljbGVHZW8sIG1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChwb3MueCwgcG9zLnkgKyAwLjQ1LCBwb3Mueik7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BkID0gMi44ICsgTWF0aC5yYW5kb20oKSAqIDMuODtcbiAgICAgIHRoaXMuc2NlbmUuYWRkKG1lc2gpO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIG1lc2gsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGQsXG4gICAgICAgIHZ5OiAzLjYgKyBNYXRoLnJhbmRvbSgpICogMy40LFxuICAgICAgICB2ejogTWF0aC5zaW4oYW5nbGUpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIGdyYXZpdHk6IDExLjUsXG4gICAgICAgIGJhc2VTY2FsZToga2luZCA9PT0gJ3RpcmUnID8gMS4zNSA6IDEuMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3blNwbGFzaEJ1cnN0KHBvczogVEhSRUUuVmVjdG9yMyk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTY7IGkrKykge1xuICAgICAgY29uc3QgbWF0ID0gdGhpcy5nZXRQYXJ0aWNsZU1hdGVyaWFsKGkgJSAyID09PSAwID8gMHhmZmZmZmYgOiAweDk5ZjNmZik7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5wYXJ0aWNsZUdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uc2V0KHBvcy54LCAwLjM1LCBwb3Mueik7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDIuNSArIE1hdGgucmFuZG9tKCkgKiA1LjA7XG4gICAgICB0aGlzLnNjZW5lLmFkZChtZXNoKTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BkLFxuICAgICAgICB2eTogNC4wICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgdno6IE1hdGguc2luKGFuZ2xlKSAqIHNwZCArIDIuNSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuMixcbiAgICAgICAgZ3Jhdml0eTogMTMuMCxcbiAgICAgICAgYmFzZVNjYWxlOiAxLjIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3Bhd25Hb2FsQ29uZmV0dGkoYm9hdFg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhbGV0dGUgPSBbMHhmZjRkNGYsIDB4ZmZkMTNiLCAweDFjYzVkYywgMHgyY2M3NmYsIDB4ZmY4YzI0XTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIGNvbnN0IG1hdCA9IHRoaXMuZ2V0UGFydGljbGVNYXRlcmlhbChwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0pO1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKHRoaXMucGFydGljbGVHZW8sIG1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChib2F0WCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDcsIDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsIC0xLjUpO1xuICAgICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgbWVzaCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICAgIHZ5OiA0LjUgKyBNYXRoLnJhbmRvbSgpICogNS41LFxuICAgICAgICB2ejogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS4yICsgTWF0aC5yYW5kb20oKSAqIDAuNixcbiAgICAgICAgZ3Jhdml0eTogNi41LFxuICAgICAgICBiYXNlU2NhbGU6IDEuMyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVFbnZpcm9ubWVudChcbiAgICBkdDogbnVtYmVyLFxuICAgIHNjcm9sbFNwZWVkOiBudW1iZXIsXG4gICAgYm9hdExhbmVYOiBudW1iZXIsXG4gICAgd2F0ZXJGbG93U3BlZWQ/OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIHRoaXMud2F0ZXJUaW1lICs9IGR0O1xuICAgIGNvbnN0IGRpc3REZWx0YSA9IHNjcm9sbFNwZWVkICogZHQ7XG4gICAgY29uc3QgZmxvd0RlbHRhID0gKHdhdGVyRmxvd1NwZWVkID8/IHNjcm9sbFNwZWVkKSAqIGR0O1xuICAgIHRoaXMuc2Nyb2xsRGlzdGFuY2UgKz0gZGlzdERlbHRhO1xuXG4gICAgdGhpcy51cGRhdGVDdXJ2ZWRHZW9tZXRyeSgpO1xuXG4gICAgY29uc3QgYm9hdENlbnRlclggPSB0aGlzLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICBjb25zdCBib2F0V29ybGRYID0gYm9hdENlbnRlclggKyBib2F0TGFuZVg7XG4gICAgY29uc3QgYm9hdFlhdyA9IHRoaXMuZ2V0Uml2ZXJZYXcoMCk7XG5cbiAgICB0aGlzLnN1bi5wb3NpdGlvbi5zZXQoXG4gICAgICBib2F0Q2VudGVyWCArIHRoaXMuc3VuQmFzZU9mZnNldC54LFxuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnksXG4gICAgICB0aGlzLnN1bkJhc2VPZmZzZXQueixcbiAgICApO1xuICAgIHRoaXMuc3VuLnRhcmdldC5wb3NpdGlvbi5zZXQoYm9hdENlbnRlclgsIDAsIC0xOCk7XG4gICAgdGhpcy5zdW4udGFyZ2V0LnVwZGF0ZU1hdHJpeFdvcmxkKCk7XG4gICAgdGhpcy5ob3Jpem9uR3JvdXAucG9zaXRpb24ueCA9IGJvYXRDZW50ZXJYICogMC4zNTtcbiAgICB0aGlzLnNreURvbWUucG9zaXRpb24ueCA9IGJvYXRDZW50ZXJYO1xuICAgIHRoaXMuc3RhcnNQb2ludHMucG9zaXRpb24ueCA9IGJvYXRDZW50ZXJYO1xuICAgIHRoaXMubW9vbkdyb3VwLnBvc2l0aW9uLnggPSBib2F0Q2VudGVyWCArIDYyO1xuXG4gICAgLy8gU2Nyb2xsIHdhdGVyICYgcml2ZXJiYW5rIHRleHR1cmVzIHRvd2FyZCB0aGUgYm9hdCAoK1opXG4gICAgdGhpcy53YXRlclRleC5vZmZzZXQueSArPSBmbG93RGVsdGEgKiAwLjExNTtcbiAgICB0aGlzLndhdGVyVGV4Lm9mZnNldC54ID0gTWF0aC5zaW4odGhpcy53YXRlclRpbWUgKiAwLjkpICogMC4wNDtcbiAgICB0aGlzLmdyYXNzVGV4Lm9mZnNldC55ICs9IGRpc3REZWx0YSAqIDAuMDk1O1xuICAgIHRoaXMuZW1iYW5rbWVudFRleC5vZmZzZXQueSArPSBkaXN0RGVsdGEgKiAwLjIyO1xuICAgIHRoaXMud2Fsa3dheVRleC5vZmZzZXQueSArPSBkaXN0RGVsdGEgKiAwLjE5O1xuICAgIHRoaXMudXJiYW5Db25jcmV0ZVRleC5vZmZzZXQueSArPSBkaXN0RGVsdGEgKiAwLjE4O1xuXG4gICAgLy8gU2Nyb2xsIHdhdGVyIGZvYW0gc3RyZWFrcyBhbG9uZyB0aGUgY3VydmVkIHJpdmVyIChzaW5nbGUgSW5zdGFuY2VkTWVzaClcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZm9hbVN0cmVha3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHN0ID0gdGhpcy5mb2FtU3RyZWFrc1tpXTtcbiAgICAgIHN0LnogKz0gZmxvd0RlbHRhICogc3Quc3BlZWRNdWx0O1xuICAgICAgaWYgKHN0LnogPiAyMikge1xuICAgICAgICBzdC56ID0gLTE0MCAtIE1hdGgucmFuZG9tKCkgKiAxNTtcbiAgICAgICAgc3QubGFuZVggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOS41O1xuICAgICAgfVxuICAgICAgdGhpcy5fZHVtbXlQb3Muc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHN0LnopICsgc3QubGFuZVgsIDAuMDMsIHN0LnopO1xuICAgICAgdGhpcy5fZHVtbXlRdWF0LnNldEZyb21BeGlzQW5nbGUodGhpcy5feUF4aXMsIHRoaXMuZ2V0Uml2ZXJZYXcoc3QueikpO1xuICAgICAgdGhpcy5fZHVtbXlTY2FsZS5zZXQoc3Quc2NhbGVYLCAxLCBzdC5zY2FsZVkpO1xuICAgICAgdGhpcy5fZHVtbXlNYXQuY29tcG9zZSh0aGlzLl9kdW1teVBvcywgdGhpcy5fZHVtbXlRdWF0LCB0aGlzLl9kdW1teVNjYWxlKTtcbiAgICAgIHRoaXMuZm9hbVN0cmVha01lc2guc2V0TWF0cml4QXQoaSwgdGhpcy5fZHVtbXlNYXQpO1xuICAgIH1cbiAgICB0aGlzLmZvYW1TdHJlYWtNZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcblxuICAgIC8vIFVwZGF0ZSAzRCBmYWxsaW5nIHJhaW4gc3RyZWFrcyAmIHJpdmVyIHN1cmZhY2UgcmFpbiByaXBwbGVzIHdoZW4gcmFpbmluZ1xuICAgIGlmICh0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbicpIHtcbiAgICAgIGNvbnN0IHBvc0F0dHIgPSB0aGlzLnJhaW5MaW5lcy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGNvbnN0IHdpbmRYID0gLTMuNjtcbiAgICAgIGNvbnN0IHdpbmRTbGFudFggPSAtMC4xNDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5yYWluRHJvcHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgZCA9IHRoaXMucmFpbkRyb3BzW2ldO1xuICAgICAgICBkLnkgLT0gZC5zcGVlZCAqIGR0O1xuICAgICAgICBkLnggKz0gd2luZFggKiBkdDtcbiAgICAgICAgZC56ICs9IGZsb3dEZWx0YSAqIDAuNDU7XG4gICAgICAgIGlmIChkLnkgPCAwLjAgfHwgZC56ID4gMTgpIHtcbiAgICAgICAgICBkLnkgPSAxOCArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgICAgICAgIGQueCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDU0O1xuICAgICAgICAgIGQueiA9IC02MiArIE1hdGgucmFuZG9tKCkgKiA3NjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB3eCA9IGJvYXRDZW50ZXJYICsgZC54O1xuICAgICAgICBjb25zdCBpZHggPSBpICogNjtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeF0gPSB3eDtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeCArIDFdID0gZC55O1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgMl0gPSBkLno7XG4gICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpZHggKyAzXSA9IHd4IC0gd2luZFNsYW50WCAqIGQubGVuO1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgNF0gPSBkLnkgKyBkLmxlbjtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeCArIDVdID0gZC56O1xuICAgICAgfVxuICAgICAgcG9zQXR0ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5yYWluUmlwcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBycCA9IHRoaXMucmFpblJpcHBsZXNbaV07XG4gICAgICAgIHJwLmFnZSArPSBkdDtcbiAgICAgICAgcnAueiArPSBmbG93RGVsdGEgKiAwLjg1O1xuICAgICAgICBpZiAocnAuYWdlID49IHJwLm1heEFnZSB8fCBycC56ID4gMTQpIHtcbiAgICAgICAgICBycC5hZ2UgPSAwO1xuICAgICAgICAgIHJwLm1heEFnZSA9IDAuMzQgKyBNYXRoLnJhbmRvbSgpICogMC4yNDtcbiAgICAgICAgICBycC5tYXhTY2FsZSA9IDEuNCArIE1hdGgucmFuZG9tKCkgKiAxLjU7XG4gICAgICAgICAgcnAubGFuZVggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOC44O1xuICAgICAgICAgIHJwLnogPSAtNTIgKyBNYXRoLnJhbmRvbSgpICogNjI7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdSA9IHJwLmFnZSAvIHJwLm1heEFnZTtcbiAgICAgICAgY29uc3Qgc2MgPSAwLjM1ICsgdSAqIHJwLm1heFNjYWxlO1xuICAgICAgICB0aGlzLl9kdW1teVBvcy5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgocnAueikgKyBycC5sYW5lWCwgMC4wNDUsIHJwLnopO1xuICAgICAgICB0aGlzLl9kdW1teVF1YXQuaWRlbnRpdHkoKTtcbiAgICAgICAgdGhpcy5fZHVtbXlTY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgICB0aGlzLl9kdW1teU1hdC5jb21wb3NlKHRoaXMuX2R1bW15UG9zLCB0aGlzLl9kdW1teVF1YXQsIHRoaXMuX2R1bW15U2NhbGUpO1xuICAgICAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLnNldE1hdHJpeEF0KGksIHRoaXMuX2R1bW15TWF0KTtcblxuICAgICAgICBjb25zdCBmYWRlID0gTWF0aC5tYXgoMCwgMSAtIHUpO1xuICAgICAgICB0aGlzLl9kdW1teUNvbG9yLnNldFJHQigwLjg1ICogZmFkZSwgMC45NiAqIGZhZGUsIDEuMCAqIGZhZGUpO1xuICAgICAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLnNldENvbG9yQXQoaSwgdGhpcy5fZHVtbXlDb2xvcik7XG4gICAgICB9XG4gICAgICB0aGlzLnJhaW5SaXBwbGVNZXNoLmluc3RhbmNlTWF0cml4Lm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLnJhaW5SaXBwbGVNZXNoLmluc3RhbmNlQ29sb3IpIHtcbiAgICAgICAgdGhpcy5yYWluUmlwcGxlTWVzaC5pbnN0YW5jZUNvbG9yLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTY3JvbGwgYWN0aXZlIHN0YWdlJ3Mgcml2ZXJzaWRlIHNjZW5lcnkgcHJvcHMgYWxvbmcgdGhlIGN1cnZlZCByaXZlcmJhbmtzXG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAndXJiYW4nKSB7XG4gICAgICBmb3IgKGNvbnN0IGJhdGNoIG9mIHRoaXMudXJiYW5JbnN0YW5jZWRCYXRjaGVzKSB7XG4gICAgICAgIGZvciAoY29uc3QgaXRlbSBvZiBiYXRjaC5pdGVtcykge1xuICAgICAgICAgIGl0ZW0ueiArPSBkaXN0RGVsdGE7XG4gICAgICAgICAgaWYgKGl0ZW0ueiA+IDI2KSB7XG4gICAgICAgICAgICBpdGVtLnogLT0gMTY1O1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBhY3RpdmVQcm9wcyA9IHRoaXMuZ2V0QWN0aXZlU2NlbmVyeVByb3BzKCk7XG4gICAgICBmb3IgKGNvbnN0IHNwIG9mIGFjdGl2ZVByb3BzKSB7XG4gICAgICAgIHNwLm9iai5wb3NpdGlvbi56ICs9IGRpc3REZWx0YTtcbiAgICAgICAgaWYgKHNwLm9iai5wb3NpdGlvbi56ID4gMjYpIHtcbiAgICAgICAgICBzcC5vYmoucG9zaXRpb24ueiAtPSAxNjU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jU2NlbmVyeVRyYW5zZm9ybXMoKTtcblxuICAgIC8vIEJvYXQgc3Rlcm4gd2FrZSBidWJibGVzIGVtaXR0ZWQgZnJvbSB0aGUgYm9hdCdzIHJvdGF0ZWQgc3Rlcm4gd2hlbiB1bmRlcndheVxuICAgIHRoaXMud2FrZVRpbWVyICs9IGR0O1xuICAgIGlmICh0aGlzLndha2VUaW1lciA+PSAwLjA0NSAmJiBzY3JvbGxTcGVlZCA+IDMuNSkge1xuICAgICAgdGhpcy53YWtlVGltZXIgPSAwO1xuICAgICAgY29uc3QgY29zWSA9IE1hdGguY29zKGJvYXRZYXcpO1xuICAgICAgY29uc3Qgc2luWSA9IE1hdGguc2luKGJvYXRZYXcpO1xuICAgICAgZm9yIChjb25zdCBzaWRlIG9mIFstMSwgMV0pIHtcbiAgICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKHRoaXMucGFydGljbGVHZW8sIHRoaXMud2FrZU1hdCk7XG4gICAgICAgIGNvbnN0IGx4ID0gc2lkZSAqIDAuNzU7XG4gICAgICAgIGNvbnN0IGx6ID0gMS44NTtcbiAgICAgICAgbWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgYm9hdFdvcmxkWCArIGx4ICogY29zWSArIGx6ICogc2luWSxcbiAgICAgICAgICAwLjEyLFxuICAgICAgICAgIC1seCAqIHNpblkgKyBseiAqIGNvc1ksXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuc2NlbmUuYWRkKG1lc2gpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICBtZXNoLFxuICAgICAgICAgIHZ4OiBzaWRlICogKDEuMiArIE1hdGgucmFuZG9tKCkgKiAwLjgpICsgc2luWSAqIHNjcm9sbFNwZWVkICogMC4zNSxcbiAgICAgICAgICB2eTogMC40ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgICAgICB2ejogc2Nyb2xsU3BlZWQgKiAwLjQ4LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC40MixcbiAgICAgICAgICBncmF2aXR5OiAyLjIsXG4gICAgICAgICAgYmFzZVNjYWxlOiAwLjg1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNjZW5lLnJlbW92ZShwLm1lc2gpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52eSAtPSBwLmdyYXZpdHkgKiBkdDtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi54ICs9IHAudnggKiBkdDtcbiAgICAgIHAubWVzaC5wb3NpdGlvbi55ID0gTWF0aC5tYXgoMC4wNSwgcC5tZXNoLnBvc2l0aW9uLnkgKyBwLnZ5ICogZHQpO1xuICAgICAgcC5tZXNoLnBvc2l0aW9uLnogKz0gcC52eiAqIGR0O1xuICAgICAgY29uc3QgdCA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICBwLm1lc2guc2NhbGUuc2V0U2NhbGFyKHAuYmFzZVNjYWxlICogdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHByb2plY3RUb1NjcmVlbih3b3JsZFBvczogVEhSRUUuVmVjdG9yMyk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgdiA9IHdvcmxkUG9zLmNsb25lKCkucHJvamVjdCh0aGlzLmNhbWVyYSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6ICh2LnggKiAwLjUgKyAwLjUpICogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICB5OiAoLXYueSAqIDAuNSArIDAuNSkgKiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIE1hdGgubWF4KDEsIGgpO1xuICAgIHRoaXMuY2FtZXJhLmZvdiA9IHcgPCBoID8gNjggOiA1NDtcbiAgICB0aGlzLmNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gICAgdGhpcy5yZW5kZXJlci5zZXRQaXhlbFJhdGlvKE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih0aGlzLnNjZW5lLCB0aGlzLmNhbWVyYSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBSaXZlckdhbWUgfSBmcm9tICcuL2dhbWUnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2dhbWUtY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUml2ZXJHYW1lKGNhbnZhcyk7XG4gIHdpbmRvdy5nYW1lID0gZ2FtZS5nZXRIYW5kbGUoKTtcblxuICB0cnkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cz8ucmVhZHkgPz8gUHJvbWlzZS5yZXNvbHZlKCksXG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgICBdKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnRzIEFQSSBpcyB1bmF2YWlsYWJsZVxuICB9XG5cbiAgYXdhaXQgZ2FtZS5pbml0KCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQVVBLEtBQUMsV0FBVztBQUVWO0FBU0EsVUFBSUEsZ0JBQWUsV0FBVztBQUM1QixhQUFLLEtBQUs7QUFBQSxNQUNaO0FBQ0EsTUFBQUEsY0FBYSxZQUFZO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQUt2QixNQUFNLFdBQVc7QUFDZixjQUFJLE9BQU8sUUFBUUM7QUFHbkIsZUFBSyxXQUFXO0FBR2hCLGVBQUssa0JBQWtCLENBQUM7QUFDeEIsZUFBSyxnQkFBZ0I7QUFHckIsZUFBSyxVQUFVLENBQUM7QUFDaEIsZUFBSyxTQUFTLENBQUM7QUFDZixlQUFLLFNBQVM7QUFDZCxlQUFLLFVBQVU7QUFDZixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGFBQWMsT0FBTyxXQUFXLGVBQWUsT0FBTyxZQUFhLE9BQU8sWUFBWTtBQUczRixlQUFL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QUFZLE1BQU0sS0FBSztBQUM3QixRQUFJLGFBQWEsS0FBSztBQUNwQixZQUFNLE1BQU8sS0FBSyxnQkFBZ0IsTUFBUTtBQUMxQyxXQUFLLEdBQUcsVUFBVSxHQUFHO0FBQ3JCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxFQUNGO0FBQUEsRUFFUSxPQUFPLENBQUMsUUFBc0I7QUFDcEMsUUFBSSxDQUFDLEtBQUssUUFBUztBQUNuQixTQUFLLFFBQVEsc0JBQXNCLEtBQUssSUFBSTtBQUM1QyxTQUFLLGlCQUFpQixHQUFHO0FBQ3pCLFNBQUssTUFBTSxPQUFPLEdBQUc7QUFDckIsVUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDL0MsUUFBSSxDQUFDLEtBQUssVUFBVSxLQUFLLEdBQUc7QUFDMUIsV0FBSyxLQUFLLEVBQUU7QUFBQSxJQUNkO0FBQ0EsU0FBSyxNQUFNLE9BQU87QUFBQSxFQUNwQjtBQUFBLEVBRU8sVUFBZ0I7QUFDckIsU0FBSyxVQUFVO0FBQ2YseUJBQXFCLEtBQUssS0FBSztBQUFBLEVBQ2pDO0FBQ0Y7OztBTWpxQ0EsZUFBZSxZQUEyQjtBQUN4QyxRQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsTUFBSSxDQUFDLFFBQVE7QUFDWCxVQUFNLElBQUksTUFBTSw4QkFBOEI7QUFBQSxFQUNoRDtBQUVBLFFBQU0sT0FBTyxJQUFJLFVBQVUsTUFBTTtBQUNqQyxTQUFPLE9BQU8sS0FBSyxVQUFVO0FBRTdCLE1BQUk7QUFDRixVQUFNLFFBQVEsS0FBSztBQUFBLE1BQ2pCLFNBQVMsT0FBTyxTQUFTLFFBQVEsUUFBUTtBQUFBLE1BQ3pDLElBQUksUUFBUSxDQUFDLFlBQVksV0FBVyxTQUFTLEdBQUcsQ0FBQztBQUFBLElBQ25ELENBQUM7QUFBQSxFQUNILFFBQVE7QUFBQSxFQUVSO0FBRUEsUUFBTSxLQUFLLEtBQUs7QUFDbEI7QUFFQSxLQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkhvd2xlckdsb2JhbCIsICJIb3dsZXIiLCAiZSIsICJpIiwgIkhvd2wiLCAiU291bmQiLCAiVEhSRUUiLCAiY2VudGVyWCIsICJyaXZlcllhdyIsICJ0YXJnZXRBbmdsZSIsICJjYW1UYXJnZXRYIiwgImNhbVRhcmdldFoiLCAiZGlzdFN0ZXAiLCAiYm9hdFdvcmxkWCIsICJ0YXJnZXRDYW1BbmdsZSJdCn0K
