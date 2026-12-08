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
    subtitle: "\u5DDD\u306B\u6D6E\u304B\u3076\u3054\u307F\u3092\u96C6\u3081\u306A\u304C\u3089\u3001\u5CA9\u5834\u3084\u4E2D\u6D32\u3092\u3088\u3051\u3066\u30B4\u30FC\u30EB\u3092\u76EE\u6307\u305D\u3046\uFF01",
    obstacleLegend: "\u5CA9\u5834\u30FB\u4E2D\u6D32",
    courseDistance: 1200,
    timeLimit: 75,
    baseSpeed: 22.5
  },
  residential: {
    id: "residential",
    index: 2,
    name: "\u4F4F\u5B85\u8857\u306E\u5DDD",
    label: "\u30B9\u30C6\u30FC\u30B82\uFF1A\u4F4F\u5B85\u8857\u306E\u5DDD",
    shortLabel: "\u30B9\u30C6\u30FC\u30B82",
    subtitle: "\u4F4F\u5B85\u8857\u3092\u6D41\u308C\u308B\u5DDD\u3092\u30AF\u30EB\u30FC\u30BA\uFF01\u6A4B\u811A\u3084\u30D6\u30A4\u3092\u3088\u3051\u3066\u3054\u307F\u3092\u56DE\u53CE\u3057\u3088\u3046\uFF01",
    obstacleLegend: "\u6A4B\u811A\u30FB\u30D6\u30A4",
    courseDistance: 1350,
    timeLimit: 78,
    baseSpeed: 24
  },
  urban: {
    id: "urban",
    index: 3,
    name: "\u90FD\u4F1A\u306E\u5DDD",
    label: "\u30B9\u30C6\u30FC\u30B83\uFF1A\u90FD\u4F1A\u306E\u5DDD",
    shortLabel: "\u30B9\u30C6\u30FC\u30B83",
    subtitle: "\u8D64\u30EC\u30F3\u30AC\u306E\u9AD8\u67B6\u3068\u9AD8\u5C64\u30D3\u30EB\u304C\u4E26\u3076\u90FD\u4F1A\u306E\u5DDD\uFF01\u6A4B\u811A\u3084\u4F5C\u696D\u8239\u3092\u3088\u3051\u3066\u3054\u307F\u3092\u56DE\u53CE\u3057\u3088\u3046\uFF01",
    obstacleLegend: "\u6A4B\u811A\u30FB\u4F5C\u696D\u8239",
    courseDistance: 1500,
    timeLimit: 80,
    baseSpeed: 25.5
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
  comboEl;
  distanceEl;
  progressFillEl;
  timeCardEl;
  timeEl;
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
  statBottlesEl;
  statCansEl;
  statTiresEl;
  rowTimeBonusEl;
  statBonusEl;
  statTotalEl;
  statBestEl;
  nextStageBtn;
  retryBtn;
  titleBtn;
  muteBtn;
  titleMuteBtn;
  lastRenderedWeather = null;
  constructor(actions) {
    this.hudEl = document.getElementById("hud");
    this.hudStageLabelEl = document.getElementById("hud-stage-label");
    this.hudWeatherBadgeEl = document.getElementById("hud-weather-badge");
    this.scoreEl = document.getElementById("hud-score");
    this.comboEl = document.getElementById("combo-badge");
    this.distanceEl = document.getElementById("hud-distance");
    this.progressFillEl = document.getElementById("progress-fill");
    this.timeCardEl = document.getElementById("time-card");
    this.timeEl = document.getElementById("hud-time");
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
    this.statBottlesEl = document.getElementById("stat-bottles");
    this.statCansEl = document.getElementById("stat-cans");
    this.statTiresEl = document.getElementById("stat-tires");
    this.rowTimeBonusEl = document.getElementById("row-time-bonus");
    this.statBonusEl = document.getElementById("stat-bonus");
    this.statTotalEl = document.getElementById("stat-total");
    this.statBestEl = document.getElementById("stat-best");
    this.nextStageBtn = document.getElementById("next-stage-btn");
    this.retryBtn = document.getElementById("retry-btn");
    this.titleBtn = document.getElementById("title-btn");
    this.muteBtn = document.getElementById("mute-btn");
    this.titleMuteBtn = document.getElementById("title-mute-btn");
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
  setMuted(muted) {
    const icon = muted ? "\u{1F507}" : "\u{1F50A}";
    this.muteBtn.textContent = icon;
    this.titleMuteBtn.textContent = icon;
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
      const t = Math.max(0, state.timeLeft);
      this.timeEl.innerHTML = `${t.toFixed(1)}<span class="hud-unit">\u79D2</span>`;
      this.timeCardEl.classList.toggle("low-time", t <= 15);
      return;
    }
    if (isOver) {
      const canAdvance = state.cleared && state.stageId !== "urban";
      this.nextStageBtn.classList.toggle("hidden", !canAdvance);
      this.retryBtn.classList.toggle("primary-btn", !canAdvance);
      this.retryBtn.classList.toggle("secondary-btn", canAdvance);
      if (state.cleared) {
        this.resultBadgeEl.textContent = `${cfg.label}\uFF08${weatherCfg.label}\uFF09 \u30AF\u30EA\u30FC\u30F3\u9054\u6210\uFF01`;
        this.resultTitleEl.textContent = "\u30B9\u30C6\u30FC\u30B8\u30AF\u30EA\u30A2\uFF01";
        this.resultSubtitleEl.textContent = state.stageId === "nature" ? "\u8239\u7740\u304D\u5834\u306B\u5230\u7740\uFF01\u6B21\u306F\u4F4F\u5B85\u8857\u306E\u5DDD\u3092\u304D\u308C\u3044\u306B\u3057\u3088\u3046\uFF01" : state.stageId === "residential" ? "\u8239\u7740\u304D\u5834\u306B\u5230\u7740\uFF01\u6B21\u306F\u90FD\u4F1A\u306E\u5DDD\u3092\u304D\u308C\u3044\u306B\u3057\u3088\u3046\uFF01" : "\u8239\u7740\u304D\u5834\u306B\u5230\u7740\uFF01\u90FD\u4F1A\u306E\u5DDD\u3082\u30D4\u30AB\u30D4\u30AB\u306B\u306A\u308A\u307E\u3057\u305F\uFF01";
        this.rowTimeBonusEl.style.display = "flex";
        this.statBonusEl.textContent = `+${state.timeBonus.toLocaleString()}`;
      } else {
        this.resultBadgeEl.textContent = `${cfg.label}\uFF08${weatherCfg.label}\uFF09 \u30AF\u30EB\u30FC\u30BA\u7D42\u4E86`;
        this.resultTitleEl.textContent = "\u30BF\u30A4\u30E0\u30A2\u30C3\u30D7";
        this.resultSubtitleEl.textContent = `\u30B4\u30FC\u30EB\u307E\u3067\u3042\u3068 ${Math.ceil(state.distanceRemaining)}m \u3067\u3057\u305F\uFF01`;
        this.rowTimeBonusEl.style.display = "none";
      }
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
    el.style.left = `${Math.round(evt.screenX)}px`;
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
  // Rain 3D streaks & river surface ripples
  rainLines;
  rainPositions;
  rainDrops = [];
  rainRipples = [];
  curvedRibbons = [];
  natureProps = [];
  residentialProps = [];
  urbanProps = [];
  foamStreaks = [];
  particles = [];
  particleGeo;
  wakeTimer = 0;
  waterTime = 0;
  boatMaterials = [];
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
    for (const rp of this.rainRipples) {
      rp.mesh.visible = isRain;
    }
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
    for (let i = 0; i < metroSpecs.length; i++) {
      const [bx, bw, bh, bd] = metroSpecs[i];
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        metroMats[i % metroMats.length]
      );
      tower.position.set(bx, bh * 0.5 - 1, -152 - i % 3 * 6);
      this.urbanHorizonGroup.add(tower);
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
    for (const [cx, cy, cz, sc] of cloudSpots) {
      const g = new THREE.Group();
      const offsets = [
        [0, 0, 0, 3.2],
        [-2.8, -0.4, 0.4, 2.3],
        [2.7, -0.3, -0.3, 2.4],
        [0.4, 1.1, 0.2, 2.1]
      ];
      for (const [ox, oy, oz, rad] of offsets) {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), cloudMat);
        puff.position.set(ox, oy, oz);
        puff.scale.set(1.2, 0.65, 0.9);
        g.add(puff);
      }
      g.position.set(cx, cy, cz);
      g.scale.setScalar(sc);
      this.horizonGroup.add(g);
    }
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
    const rippleGeo = new THREE.RingGeometry(0.14, 0.24, 14);
    rippleGeo.rotateX(-Math.PI / 2);
    this.rainRipples = [];
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 14218495,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(0, 0.045, -10 - Math.random() * 42);
      mesh.visible = false;
      this.scene.add(mesh);
      const maxAge = 0.35 + Math.random() * 0.25;
      this.rainRipples.push({
        mesh,
        mat,
        age: Math.random() * maxAge,
        maxAge,
        maxScale: 1.5 + Math.random() * 1.4,
        laneX: (Math.random() - 0.5) * 19
      });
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
    const streakGeo = new THREE.PlaneGeometry(0.24, 5.2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 15137791,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.foamStreakMat = streakMat;
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(streakGeo, streakMat);
      m.rotation.order = "YXZ";
      m.rotation.x = -Math.PI / 2;
      const laneX = (Math.random() - 0.5) * 19.5;
      const z = -135 + Math.random() * 155;
      m.position.set(this.getRiverCenterX(z) + laneX, 0.03, z);
      m.rotation.y = this.getRiverYaw(z);
      m.scale.set(0.6 + Math.random() * 0.9, 0.7 + Math.random() * 1.1, 1);
      this.scene.add(m);
      this.foamStreaks.push({ mesh: m, laneX, speedMult: 1.05 + Math.random() * 0.25 });
    }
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
    const leftFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, zSegs);
    leftFoamGeo.rotateX(-Math.PI / 2);
    leftFoamGeo.translate(-10.45, 0.04, centerZ);
    this.registerCurvedRibbon(leftFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, "urban");
    const leftDampGeo = new THREE.PlaneGeometry(1.15, riverLength, 1, zSegs);
    leftDampGeo.rotateX(-Math.PI / 2);
    leftDampGeo.rotateZ(-1.12);
    leftDampGeo.translate(-10.72, 0.14, centerZ);
    this.registerCurvedRibbon(leftDampGeo, urbanDampBaseMat, true, true, this.urbanBankGroup, "urban");
    const leftWallGeo = new THREE.PlaneGeometry(2.25, riverLength, 1, zSegs);
    leftWallGeo.rotateX(-Math.PI / 2);
    leftWallGeo.rotateZ(-1.26);
    leftWallGeo.translate(-11.24, 1.5, centerZ);
    this.registerCurvedRibbon(leftWallGeo, urbanWallMat, true, true, this.urbanBankGroup, "urban");
    const leftLedgeGeo = new THREE.PlaneGeometry(4.2, riverLength, 1, zSegs);
    leftLedgeGeo.rotateX(-Math.PI / 2);
    leftLedgeGeo.translate(-13.55, 2.5, centerZ);
    this.registerCurvedRibbon(leftLedgeGeo, urbanLedgeMat, true, false, this.urbanBankGroup, "urban");
    const leftCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, zSegs);
    leftCityGroundGeo.rotateX(-Math.PI / 2);
    leftCityGroundGeo.translate(-45.5, 2.48, centerZ);
    this.registerCurvedRibbon(leftCityGroundGeo, urbanGroundMat, true, false, this.urbanBankGroup, "urban");
    const rightFoamGeo = new THREE.PlaneGeometry(0.45, riverLength, 1, zSegs);
    rightFoamGeo.rotateX(-Math.PI / 2);
    rightFoamGeo.translate(10.45, 0.04, centerZ);
    this.registerCurvedRibbon(rightFoamGeo, urbanFoamMat, false, false, this.urbanBankGroup, "urban");
    const rightLowWallGeo = new THREE.PlaneGeometry(2.15, riverLength, 1, zSegs);
    rightLowWallGeo.rotateX(-Math.PI / 2);
    rightLowWallGeo.rotateZ(1.08);
    rightLowWallGeo.translate(11.02, 0.56, centerZ);
    this.registerCurvedRibbon(rightLowWallGeo, urbanWallMat, true, true, this.urbanBankGroup, "urban");
    const rightLedgeGeo = new THREE.PlaneGeometry(2.55, riverLength, 1, zSegs);
    rightLedgeGeo.rotateX(-Math.PI / 2);
    rightLedgeGeo.translate(12.72, 1.44, centerZ);
    this.registerCurvedRibbon(rightLedgeGeo, urbanLedgeMat, true, false, this.urbanBankGroup, "urban");
    const rightUpperWallGeo = new THREE.PlaneGeometry(1.85, riverLength, 1, zSegs);
    rightUpperWallGeo.rotateX(-Math.PI / 2);
    rightUpperWallGeo.rotateZ(1.28);
    rightUpperWallGeo.translate(14.12, 2.3, centerZ);
    this.registerCurvedRibbon(rightUpperWallGeo, urbanWallMat, true, true, this.urbanBankGroup, "urban");
    const rightCopingGeo = new THREE.PlaneGeometry(0.85, riverLength, 1, zSegs);
    rightCopingGeo.rotateX(-Math.PI / 2);
    rightCopingGeo.translate(14.78, 3.16, centerZ);
    this.registerCurvedRibbon(rightCopingGeo, urbanCopingMat, true, false, this.urbanBankGroup, "urban");
    const rightCityGroundGeo = new THREE.PlaneGeometry(60, riverLength, 1, zSegs);
    rightCityGroundGeo.rotateX(-Math.PI / 2);
    rightCityGroundGeo.translate(45.1, 3.12, centerZ);
    this.registerCurvedRibbon(rightCityGroundGeo, urbanGroundMat, true, false, this.urbanBankGroup, "urban");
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
  createUrbanRailingSegment(lengthZ = 8.4) {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 2765111, roughness: 0.48, metalness: 0.55 });
    const railMat = new THREE.MeshStandardMaterial({ color: 3489350, roughness: 0.42, metalness: 0.6 });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, lengthZ), railMat);
    topRail.position.set(0, 0.96, 0);
    topRail.castShadow = true;
    group.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, lengthZ), railMat);
    midRail.position.set(0, 0.52, 0);
    midRail.castShadow = true;
    group.add(midRail);
    const half = lengthZ * 0.42;
    for (const pz of [-half, -half * 0.33, half * 0.33, half]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1, 0.09), postMat);
      post.position.set(0, 0.5, pz);
      post.castShadow = true;
      group.add(post);
    }
    return group;
  }
  populateUrbanScenery() {
    const span = 165;
    const viaductBays = 20;
    for (let i = 0; i < viaductBays; i++) {
      const z = -140 + i / viaductBays * span;
      const bay = this.models.brickViaductBay.clone(true);
      const laneX = -15.05;
      bay.position.set(this.getRiverCenterX(z) + laneX, 2.48, z);
      this.urbanSceneryGroup.add(bay);
      this.urbanProps.push({
        obj: bay,
        side: -1,
        laneX,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
    }
    const railRows = 20;
    for (let i = 0; i < railRows; i++) {
      const z = -140 + i / railRows * span;
      const upperRail = this.createUrbanRailingSegment(8.45);
      const upperRailX = 14.35;
      upperRail.position.set(this.getRiverCenterX(z) + upperRailX, 3.16, z);
      this.urbanSceneryGroup.add(upperRail);
      this.urbanProps.push({
        obj: upperRail,
        side: 1,
        laneX: upperRailX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
      const lowerRail = this.createUrbanRailingSegment(8.45);
      const lowerRailX = 11.62;
      lowerRail.position.set(this.getRiverCenterX(z) + lowerRailX, 1.44, z);
      this.urbanSceneryGroup.add(lowerRail);
      this.urbanProps.push({
        obj: lowerRail,
        side: 1,
        laneX: lowerRailX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: true
      });
      if (i % 3 === 1) {
        const lamp = this.models.streetlamp.clone(true);
        this.attachStreetlampHalo(lamp);
        const lampX = 15.25;
        lamp.position.set(this.getRiverCenterX(z) + lampX, 3.12, z);
        this.urbanSceneryGroup.add(lamp);
        this.urbanProps.push({
          obj: lamp,
          side: 1,
          laneX: lampX,
          alignToRiver: true,
          baseYaw: 0,
          hideNearDock: false
        });
      }
      if (i % 3 === 0) {
        const tree = this.models.urbanTree.clone(true);
        const treeX = 15.65;
        const tz = z + 1.8;
        tree.position.set(this.getRiverCenterX(tz) + treeX, 3.1, tz);
        tree.scale.setScalar(1.32 + i % 3 * 0.14);
        this.urbanSceneryGroup.add(tree);
        this.urbanProps.push({
          obj: tree,
          side: 1,
          laneX: treeX,
          alignToRiver: false,
          baseYaw: i * 1.9 % (Math.PI * 2),
          hideNearDock: false
        });
      }
    }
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
    const towerRows = 10;
    for (let i = 0; i < towerRows; i++) {
      const z = -140 + i / towerRows * span;
      const lTpl = leftFrontTemplates[i % leftFrontTemplates.length];
      const lBldg = lTpl.clone(true);
      const lIsMid = lTpl === this.models.urbanMidrise;
      const lLaneX = -(lIsMid ? 24 : 25.8 + i % 2 * 1.6);
      lBldg.position.set(this.getRiverCenterX(z) + lLaneX, 2.48, z);
      const lHeightScale = 0.92 + i * 7 % 4 * 0.1;
      lBldg.scale.set(1, lHeightScale, 1);
      this.urbanSceneryGroup.add(lBldg);
      this.urbanProps.push({
        obj: lBldg,
        side: -1,
        laneX: lLaneX,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
      const lBackTpl = i % 2 === 0 ? this.models.skyscraperOffice : this.models.skyscraperGlass;
      const lBack = lBackTpl.clone(true);
      const lBackX = -(41.5 + i % 3 * 2.5);
      const lbz = z + 7.5;
      lBack.position.set(this.getRiverCenterX(lbz) + lBackX, 2.48, lbz);
      lBack.scale.set(1.08, 1.08 + i % 3 * 0.12, 1.08);
      this.urbanSceneryGroup.add(lBack);
      this.urbanProps.push({
        obj: lBack,
        side: -1,
        laneX: lBackX,
        alignToRiver: true,
        baseYaw: Math.PI,
        hideNearDock: false
      });
      const rTpl = rightFrontTemplates[(i + 1) % rightFrontTemplates.length];
      const rBldg = rTpl.clone(true);
      const rIsMid = rTpl === this.models.urbanMidrise;
      const rLaneX = rIsMid ? 22.8 : 24.8 + i % 2 * 1.5;
      const rbz = z + 4.5;
      rBldg.position.set(this.getRiverCenterX(rbz) + rLaneX, 3.12, rbz);
      rBldg.scale.set(1, 0.9 + i * 5 % 4 * 0.09, 1);
      this.urbanSceneryGroup.add(rBldg);
      this.urbanProps.push({
        obj: rBldg,
        side: 1,
        laneX: rLaneX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
      const rBackTpl = i % 2 === 0 ? this.models.skyscraperGlass : this.models.skyscraperOffice;
      const rBack = rBackTpl.clone(true);
      const rBackX = 39.5 + i % 3 * 2.2;
      const rbz2 = z + 11;
      rBack.position.set(this.getRiverCenterX(rbz2) + rBackX, 3.12, rbz2);
      rBack.scale.set(1.05, 1.05 + i % 3 * 0.1, 1.05);
      this.urbanSceneryGroup.add(rBack);
      this.urbanProps.push({
        obj: rBack,
        side: 1,
        laneX: rBackX,
        alignToRiver: true,
        baseYaw: 0,
        hideNearDock: false
      });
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
  spawnPickupBurst(pos, kind) {
    const color = kind === "tire" ? 16769095 : kind === "can" ? 16744039 : 7664383;
    const count = kind === "tire" ? 16 : 11;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 16777215 : color
      });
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
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 16777215 : 10089471
      });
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
      const mat = new THREE.MeshBasicMaterial({ color: palette[i % palette.length] });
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
    for (const st of this.foamStreaks) {
      st.mesh.position.z += flowDelta * st.speedMult;
      if (st.mesh.position.z > 22) {
        st.mesh.position.z = -140 - Math.random() * 15;
        st.laneX = (Math.random() - 0.5) * 19.5;
      }
      const z = st.mesh.position.z;
      st.mesh.position.x = this.getRiverCenterX(z) + st.laneX;
      st.mesh.rotation.y = this.getRiverYaw(z);
    }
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
      for (const rp of this.rainRipples) {
        rp.age += dt;
        rp.mesh.position.z += flowDelta * 0.85;
        if (rp.age >= rp.maxAge || rp.mesh.position.z > 14) {
          rp.age = 0;
          rp.maxAge = 0.34 + Math.random() * 0.24;
          rp.maxScale = 1.4 + Math.random() * 1.5;
          rp.laneX = (Math.random() - 0.5) * 18.8;
          rp.mesh.position.z = -52 + Math.random() * 62;
        }
        const z = rp.mesh.position.z;
        rp.mesh.position.x = this.getRiverCenterX(z) + rp.laneX;
        const u = rp.age / rp.maxAge;
        const sc = 0.35 + u * rp.maxScale;
        rp.mesh.scale.setScalar(sc);
        rp.mat.opacity = (1 - u) * 0.48;
      }
    }
    const activeProps = this.getActiveSceneryProps();
    for (const sp of activeProps) {
      sp.obj.position.z += distDelta;
      if (sp.obj.position.z > 26) {
        sp.obj.position.z -= 165;
      }
    }
    this.syncSceneryTransforms();
    this.wakeTimer += dt;
    if (this.wakeTimer >= 0.045 && scrollSpeed > 3.5) {
      this.wakeTimer = 0;
      const cosY = Math.cos(boatYaw);
      const sinY = Math.sin(boatYaw);
      for (const side of [-1, 1]) {
        const mat = new THREE.MeshBasicMaterial({
          color: 15269119,
          transparent: true,
          opacity: 0.72
        });
        const mesh = new THREE.Mesh(this.particleGeo, mat);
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
        p.mesh.material.dispose();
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
      score: 0,
      highScore: 0,
      highScores: { nature: 0, residential: 0, urban: 0 },
      timeBonus: 0,
      timeLeft: initialStage.timeLimit,
      distanceRemaining: initialStage.courseDistance,
      totalDistance: initialStage.courseDistance,
      combo: 0,
      lives: 3,
      trashCollected: { bottle: 0, can: 0, tire: 0 },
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
    this.state.screen = "playing";
    this.state.dockPhase = "departing";
    this.state.cleared = false;
    this.state.score = 0;
    this.state.highScore = this.state.highScores[this.state.stageId];
    this.state.timeBonus = 0;
    this.state.timeLeft = cfg.timeLimit;
    this.state.distanceRemaining = cfg.courseDistance;
    this.state.totalDistance = cfg.courseDistance;
    this.state.combo = 0;
    this.state.lives = 3;
    this.state.trashCollected = { bottle: 0, can: 0, tire: 0 };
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
      text: "\u8239\u7740\u304D\u5834\u3078\u7740\u5CB8\uFF01",
      kind: "dock",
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
      if (this.state.cleared) {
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
      this.world.boatGroup.position.set(
        centerX2 + this.state.player.x,
        Math.sin(this.elapsed * 2.4) * 0.08,
        0
      );
      this.world.boatGroup.rotation.z *= 0.92;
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
        this.finishRun(true);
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
    if (this.state.dockPhase === "cruising") {
      this.state.timeLeft = Math.max(0, this.state.timeLeft - dt);
    }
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
    } else if (this.state.timeLeft <= 0) {
      this.finishRun(false);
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
    this.state.score += item.points;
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
  }
  onHitObstacle(obs) {
    const p = this.state.player;
    p.invuln = 1.65;
    this.slowTimer = 1.45;
    this.shakeTimer = 0.45;
    this.state.combo = 0;
    this.state.timeLeft = Math.max(0, this.state.timeLeft - 3);
    const pushDir = p.x >= obs.x ? 1 : -1;
    p.vx = pushDir * 11.5;
    this.audio.playHit();
    const boatWorldX = this.world.getRiverCenterX(0) + p.x;
    this.world.spawnSplashBurst(new THREE2.Vector3(boatWorldX, 0.5, -0.6));
    let hitText = "\u30AC\u30C4\u30F3\uFF01 -3\u79D2";
    if (obs.kind === "sandbar") hitText = "\u5EA7\u7901\uFF01 -3\u79D2";
    else if (obs.kind === "bridge_pier") hitText = "\u6A4B\u811A\u306B\u885D\u7A81\uFF01 -3\u79D2";
    else if (obs.kind === "river_buoy") hitText = "\u30D6\u30A4\u306B\u885D\u7A81\uFF01 -3\u79D2";
    else if (obs.kind === "moored_barge") hitText = "\u4F5C\u696D\u8239\u306B\u885D\u7A81\uFF01 -3\u79D2";
    const screen = this.world.projectToScreen(new THREE2.Vector3(boatWorldX, 2.5, 0));
    this.ui.spawnPopup({
      text: hitText,
      kind: "hit",
      screenX: screen.x,
      screenY: screen.y
    });
  }
  finishRun(cleared) {
    this.state.screen = "gameover";
    this.state.cleared = cleared;
    this.world.setBoatFlash(0);
    if (cleared) {
      this.state.dockPhase = "moored_goal";
      this.state.timeBonus = Math.round(this.state.timeLeft) * 10;
      this.state.score += this.state.timeBonus;
      this.audio.playGoal();
      const goalDock = this.world.ensureGoalDock();
      this.world.placeDockAtZ(goalDock, 0);
      this.world.spawnGoalConfetti(this.world.getRiverCenterX(0) + DOCK_MOOR_X);
    } else {
      this.state.timeBonus = 0;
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
  loop = (now) => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL2dhbWUudHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9wbGF0Zm9ybS50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL3VpLnRzIiwgIi4uL3NyYy93b3JsZC50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyohXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvKiogR2xvYmFsIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuIEFsbCBjb250YWluZWQgbWV0aG9kcyBhbmQgcHJvcGVydGllcyBhcHBseVxuICAgKiB0byBhbGwgc291bmRzIHRoYXQgYXJlIGN1cnJlbnRseSBwbGF5aW5nIG9yIHdpbGwgYmUgaW4gdGhlIGZ1dHVyZS5cbiAgICovXG4gIHZhciBIb3dsZXJHbG9iYWwgPSBmdW5jdGlvbigpIHtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIHRoZSBnbG9iYWwgSG93bGVyIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgaW5pdDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBDcmVhdGUgYSBnbG9iYWwgSUQgY291bnRlci5cbiAgICAgIHNlbGYuX2NvdW50ZXIgPSAxMDAwO1xuXG4gICAgICAvLyBQb29sIG9mIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdHMuXG4gICAgICBzZWxmLl9odG1sNUF1ZGlvUG9vbCA9IFtdO1xuICAgICAgc2VsZi5odG1sNVBvb2xTaXplID0gMTA7XG5cbiAgICAgIC8vIEludGVybmFsIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7fTtcbiAgICAgIHNlbGYuX2hvd2xzID0gW107XG4gICAgICBzZWxmLl9tdXRlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5fdm9sdW1lID0gMTtcbiAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5dGhyb3VnaCc7XG4gICAgICBzZWxmLl9uYXZpZ2F0b3IgPSAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgd2luZG93Lm5hdmlnYXRvcikgPyB3aW5kb3cubmF2aWdhdG9yIDogbnVsbDtcblxuICAgICAgLy8gUHVibGljIHByb3BlcnRpZXMuXG4gICAgICBzZWxmLm1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgc2VsZi5ub0F1ZGlvID0gZmFsc2U7XG4gICAgICBzZWxmLnVzaW5nV2ViQXVkaW8gPSB0cnVlO1xuICAgICAgc2VsZi5hdXRvU3VzcGVuZCA9IHRydWU7XG4gICAgICBzZWxmLmN0eCA9IG51bGw7XG5cbiAgICAgIC8vIFNldCB0byBmYWxzZSB0byBkaXNhYmxlIHRoZSBhdXRvIGF1ZGlvIHVubG9ja2VyLlxuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gdHJ1ZTtcblxuICAgICAgLy8gU2V0dXAgdGhlIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICBzZWxmLl9zZXR1cCgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgZ2xvYmFsIHZvbHVtZSBmb3IgYWxsIHNvdW5kcy5cbiAgICAgKiBAcGFyYW0gIHtGbG9hdH0gdm9sIFZvbHVtZSBmcm9tIDAuMCB0byAxLjAuXG4gICAgICogQHJldHVybiB7SG93bGVyL0Zsb2F0fSAgICAgUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24odm9sKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdm9sID0gcGFyc2VGbG9hdCh2b2wpO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAvLyBEb24ndCB1cGRhdGUgYW55IG9mIHRoZSBub2RlcyBpZiB3ZSBhcmUgbXV0ZWQuXG4gICAgICAgIGlmIChzZWxmLl9tdXRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB1c2luZyBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBhZGp1c3QgdGhlIG1hc3RlciBnYWluLlxuICAgICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbmQgY2hhbmdlIHZvbHVtZSBmb3IgYWxsIEhUTUw1IGF1ZGlvIG5vZGVzLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGNoYW5nZSB0aGUgdm9sdW1lcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiB2b2w7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIG11dGluZyBhbmQgdW5tdXRpbmcgZ2xvYmFsbHkuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gbXV0ZWQgSXMgbXV0ZWQgb3Igbm90LlxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFuIEF1ZGlvQ29udGV4dCBjcmVhdGVkIHlldCwgcnVuIHRoZSBzZXR1cC5cbiAgICAgIGlmICghc2VsZi5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgLy8gV2l0aCBXZWIgQXVkaW8sIHdlIGp1c3QgbmVlZCB0byBtdXRlIHRoZSBtYXN0ZXIgZ2Fpbi5cbiAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgc2VsZi5tYXN0ZXJHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc2VsZi5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBtdXRlIGFsbCBIVE1MNSBBdWRpbyBub2Rlcy5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIEdldCBhbGwgb2YgdGhlIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIG1hcmsgdGhlIGF1ZGlvIG5vZGUgYXMgbXV0ZWQuXG4gICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSAobXV0ZWQpID8gdHJ1ZSA6IHNvdW5kLl9tdXRlZDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhhbmRsZSBzdG9wcGluZyBhbGwgc291bmRzIGdsb2JhbGx5LlxuICAgICAqL1xuICAgIHN0b3A6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgc3RvcCB0aGVtLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHNlbGYuX2hvd2xzW2ldLnN0b3AoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSBhbGwgY3VycmVudGx5IGxvYWRlZCBIb3dsIG9iamVjdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICBmb3IgKHZhciBpPXNlbGYuX2hvd2xzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0udW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgdG8gbWFrZSBzdXJlIGl0IGlzIGZ1bGx5IHJlc2V0LlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbyAmJiBzZWxmLmN0eCAmJiB0eXBlb2Ygc2VsZi5jdHguY2xvc2UgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LmNsb3NlKCk7XG4gICAgICAgIHNlbGYuY3R4ID0gbnVsbDtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBjb2RlYyBzdXBwb3J0IG9mIHNwZWNpZmljIGV4dGVuc2lvbi5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV4dCBBdWRpbyBmaWxlIGV4dGVudGlvbi5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufVxuICAgICAqL1xuICAgIGNvZGVjczogZnVuY3Rpb24oZXh0KSB7XG4gICAgICByZXR1cm4gKHRoaXMgfHwgSG93bGVyKS5fY29kZWNzW2V4dC5yZXBsYWNlKC9eeC0vLCAnJyldO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTZXR1cCB2YXJpb3VzIHN0YXRlIHZhbHVlcyBmb3IgZ2xvYmFsIHRyYWNraW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfc2V0dXA6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gS2VlcHMgdHJhY2sgb2YgdGhlIHN1c3BlbmQvcmVzdW1lIHN0YXRlIG9mIHRoZSBBdWRpb0NvbnRleHQuXG4gICAgICBzZWxmLnN0YXRlID0gc2VsZi5jdHggPyBzZWxmLmN0eC5zdGF0ZSB8fCAnc3VzcGVuZGVkJyA6ICdzdXNwZW5kZWQnO1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IGJlZ2luIHRoZSAzMC1zZWNvbmQgc3VzcGVuZCBwcm9jZXNzXG4gICAgICBzZWxmLl9hdXRvU3VzcGVuZCgpO1xuXG4gICAgICAvLyBDaGVjayBpZiBhdWRpbyBpcyBhdmFpbGFibGUuXG4gICAgICBpZiAoIXNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICAvLyBObyBhdWRpbyBpcyBhdmFpbGFibGUgb24gdGhpcyBzeXN0ZW0gaWYgbm9BdWRpbyBpcyBzZXQgdG8gdHJ1ZS5cbiAgICAgICAgaWYgKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlIGNhbnBsYXl0aHJvdWdoIGV2ZW50IGlzIGF2YWlsYWJsZS5cbiAgICAgICAgICAgIGlmICh0eXBlb2YgdGVzdC5vbmNhbnBsYXl0aHJvdWdoID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzZWxmLl9jYW5QbGF5RXZlbnQgPSAnY2FucGxheSc7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFRlc3QgdG8gbWFrZSBzdXJlIGF1ZGlvIGlzbid0IGRpc2FibGVkIGluIEludGVybmV0IEV4cGxvcmVyLlxuICAgICAgdHJ5IHtcbiAgICAgICAgdmFyIHRlc3QgPSBuZXcgQXVkaW8oKTtcbiAgICAgICAgaWYgKHRlc3QubXV0ZWQpIHtcbiAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9IGNhdGNoIChlKSB7fVxuXG4gICAgICAvLyBDaGVjayBmb3Igc3VwcG9ydGVkIGNvZGVjcy5cbiAgICAgIGlmICghc2VsZi5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX3NldHVwQ29kZWNzKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDaGVjayBmb3IgYnJvd3NlciBzdXBwb3J0IGZvciB2YXJpb3VzIGNvZGVjcyBhbmQgY2FjaGUgdGhlIHJlc3VsdHMuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cENvZGVjczogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuICAgICAgdmFyIGF1ZGlvVGVzdCA9IG51bGw7XG5cbiAgICAgIC8vIE11c3Qgd3JhcCBpbiBhIHRyeS9jYXRjaCBiZWNhdXNlIElFMTEgaW4gc2VydmVyIG1vZGUgdGhyb3dzIGFuIGVycm9yLlxuICAgICAgdHJ5IHtcbiAgICAgICAgYXVkaW9UZXN0ID0gKHR5cGVvZiBBdWRpbyAhPT0gJ3VuZGVmaW5lZCcpID8gbmV3IEF1ZGlvKCkgOiBudWxsO1xuICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoIWF1ZGlvVGVzdCB8fCB0eXBlb2YgYXVkaW9UZXN0LmNhblBsYXlUeXBlICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICB2YXIgbXBlZ1Rlc3QgPSBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wZWc7JykucmVwbGFjZSgvXm5vJC8sICcnKTtcblxuICAgICAgLy8gT3BlcmEgdmVyc2lvbiA8MzMgaGFzIG1peGVkIE1QMyBzdXBwb3J0LCBzbyB3ZSBuZWVkIHRvIGNoZWNrIGZvciBhbmQgYmxvY2sgaXQuXG4gICAgICB2YXIgdWEgPSBzZWxmLl9uYXZpZ2F0b3IgPyBzZWxmLl9uYXZpZ2F0b3IudXNlckFnZW50IDogJyc7XG4gICAgICB2YXIgY2hlY2tPcGVyYSA9IHVhLm1hdGNoKC9PUFJcXC8oXFxkKykvZyk7XG4gICAgICB2YXIgaXNPbGRPcGVyYSA9IChjaGVja09wZXJhICYmIHBhcnNlSW50KGNoZWNrT3BlcmFbMF0uc3BsaXQoJy8nKVsxXSwgMTApIDwgMzMpO1xuICAgICAgdmFyIGNoZWNrU2FmYXJpID0gdWEuaW5kZXhPZignU2FmYXJpJykgIT09IC0xICYmIHVhLmluZGV4T2YoJ0Nocm9tZScpID09PSAtMTtcbiAgICAgIHZhciBzYWZhcmlWZXJzaW9uID0gdWEubWF0Y2goL1ZlcnNpb25cXC8oLio/KSAvKTtcbiAgICAgIHZhciBpc09sZFNhZmFyaSA9IChjaGVja1NhZmFyaSAmJiBzYWZhcmlWZXJzaW9uICYmIHBhcnNlSW50KHNhZmFyaVZlcnNpb25bMV0sIDEwKSA8IDE1KTtcblxuICAgICAgc2VsZi5fY29kZWNzID0ge1xuICAgICAgICBtcDM6ICEhKCFpc09sZE9wZXJhICYmIChtcGVnVGVzdCB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wMzsnKS5yZXBsYWNlKC9ebm8kLywgJycpKSksXG4gICAgICAgIG1wZWc6ICEhbXBlZ1Rlc3QsXG4gICAgICAgIG9wdXM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cIm9wdXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nZzogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBvZ2E6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9vZ2c7IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2F2OiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdjsgY29kZWNzPVwiMVwiJykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby93YXYnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgYWFjOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGNhZjogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtY2FmOycpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG00YTogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW00YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL200YTsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRiOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRiOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtcDQ6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIHdlYmE6ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIHdlYm06ICEhKCFpc09sZFNhZmFyaSAmJiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dlYm07IGNvZGVjcz1cInZvcmJpc1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSksXG4gICAgICAgIGRvbGJ5OiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXA0OyBjb2RlY3M9XCJlYy0zXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBmbGFjOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtZmxhYzsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2ZsYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJylcbiAgICAgIH07XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTb21lIGJyb3dzZXJzL2RldmljZXMgd2lsbCBvbmx5IGFsbG93IGF1ZGlvIHRvIGJlIHBsYXllZCBhZnRlciBhIHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICogQXR0ZW1wdCB0byBhdXRvbWF0aWNhbGx5IHVubG9jayBhdWRpbyBvbiB0aGUgZmlyc3QgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBDb25jZXB0IGZyb206IGh0dHA6Ly9wYXVsYmFrYXVzLmNvbS90dXRvcmlhbHMvaHRtbDUvd2ViLWF1ZGlvLW9uLWlvcy9cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3VubG9ja0F1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIE9ubHkgcnVuIHRoaXMgaWYgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZCBhbmQgaXQgaGFzbid0IGFscmVhZHkgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChzZWxmLl9hdWRpb1VubG9ja2VkIHx8ICFzZWxmLmN0eCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgICAgIHNlbGYuYXV0b1VubG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTb21lIG1vYmlsZSBkZXZpY2VzL3BsYXRmb3JtcyBoYXZlIGRpc3RvcnRpb24gaXNzdWVzIHdoZW4gb3BlbmluZy9jbG9zaW5nIHRhYnMgYW5kL29yIHdlYiB2aWV3cy5cbiAgICAgIC8vIEJ1Z3MgaW4gdGhlIGJyb3dzZXIgKGVzcGVjaWFsbHkgTW9iaWxlIFNhZmFyaSkgY2FuIGNhdXNlIHRoZSBzYW1wbGVSYXRlIHRvIGNoYW5nZSBmcm9tIDQ0MTAwIHRvIDQ4MDAwLlxuICAgICAgLy8gQnkgY2FsbGluZyBIb3dsZXIudW5sb2FkKCksIHdlIGNyZWF0ZSBhIG5ldyBBdWRpb0NvbnRleHQgd2l0aCB0aGUgY29ycmVjdCBzYW1wbGVSYXRlLlxuICAgICAgaWYgKCFzZWxmLl9tb2JpbGVVbmxvYWRlZCAmJiBzZWxmLmN0eC5zYW1wbGVSYXRlICE9PSA0NDEwMCkge1xuICAgICAgICBzZWxmLl9tb2JpbGVVbmxvYWRlZCA9IHRydWU7XG4gICAgICAgIHNlbGYudW5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNjcmF0Y2ggYnVmZmVyIGZvciBlbmFibGluZyBpT1MgdG8gZGlzcG9zZSBvZiB3ZWIgYXVkaW8gYnVmZmVycyBjb3JyZWN0bHksIGFzIHBlcjpcbiAgICAgIC8vIGh0dHA6Ly9zdGFja292ZXJmbG93LmNvbS9xdWVzdGlvbnMvMjQxMTk2ODRcbiAgICAgIHNlbGYuX3NjcmF0Y2hCdWZmZXIgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXIoMSwgMSwgMjIwNTApO1xuXG4gICAgICAvLyBDYWxsIHRoaXMgbWV0aG9kIG9uIHRvdWNoIHN0YXJ0IHRvIGNyZWF0ZSBhbmQgcGxheSBhIGJ1ZmZlcixcbiAgICAgIC8vIHRoZW4gY2hlY2sgaWYgdGhlIGF1ZGlvIGFjdHVhbGx5IHBsYXllZCB0byBkZXRlcm1pbmUgaWZcbiAgICAgIC8vIGF1ZGlvIGhhcyBub3cgYmVlbiB1bmxvY2tlZCBvbiBpT1MsIEFuZHJvaWQsIGV0Yy5cbiAgICAgIHZhciB1bmxvY2sgPSBmdW5jdGlvbihlKSB7XG4gICAgICAgIC8vIENyZWF0ZSBhIHBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cyB0aGF0IGNhblxuICAgICAgICAvLyBiZSB1c2VkIGZvciBwbGF5aW5nIHNvdW5kcyB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uIEhUTUw1XG4gICAgICAgIC8vIEF1ZGlvIG9iamVjdHMgbXVzdCBiZSBpbmRpdmlkdWFsbHkgdW5sb2NrZWQsIGFzIG9wcG9zZWRcbiAgICAgICAgLy8gdG8gdGhlIFdlYkF1ZGlvIEFQSSB3aGljaCBvbmx5IG5lZWRzIGEgc2luZ2xlIGFjdGl2YXRpb24uXG4gICAgICAgIC8vIFRoaXMgbXVzdCBvY2N1ciBiZWZvcmUgV2ViQXVkaW8gc2V0dXAgb3IgdGhlIHNvdXJjZS5vbmVuZGVkXG4gICAgICAgIC8vIGV2ZW50IHdpbGwgbm90IGZpcmUuXG4gICAgICAgIHdoaWxlIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGggPCBzZWxmLmh0bWw1UG9vbFNpemUpIHtcbiAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgdmFyIGF1ZGlvTm9kZSA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBNYXJrIHRoaXMgQXVkaW8gb2JqZWN0IGFzIHVubG9ja2VkIHRvIGVuc3VyZSBpdCBjYW4gZ2V0IHJldHVybmVkXG4gICAgICAgICAgICAvLyB0byB0aGUgdW5sb2NrZWQgcG9vbCB3aGVuIHJlbGVhc2VkLlxuICAgICAgICAgICAgYXVkaW9Ob2RlLl91bmxvY2tlZCA9IHRydWU7XG5cbiAgICAgICAgICAgIC8vIEFkZCB0aGUgYXVkaW8gbm9kZSB0byB0aGUgcG9vbC5cbiAgICAgICAgICAgIHNlbGYuX3JlbGVhc2VIdG1sNUF1ZGlvKGF1ZGlvTm9kZSk7XG4gICAgICAgICAgfSBjYXRjaCAoZSkge1xuICAgICAgICAgICAgc2VsZi5ub0F1ZGlvID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvb3AgdGhyb3VnaCBhbnkgYXNzaWduZWQgYXVkaW8gbm9kZXMgYW5kIHVubG9jayB0aGVtLlxuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICAgIHZhciBpZHMgPSBzZWxmLl9ob3dsc1tpXS5fZ2V0U291bmRJZHMoKTtcblxuICAgICAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIHVubG9jayB0aGUgYXVkaW8gbm9kZXMuXG4gICAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX2hvd2xzW2ldLl9zb3VuZEJ5SWQoaWRzW2pdKTtcblxuICAgICAgICAgICAgICBpZiAoc291bmQgJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLl91bmxvY2tlZCkge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLl91bmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUubG9hZCgpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRml4IEFuZHJvaWQgY2FuIG5vdCBwbGF5IGluIHN1c3BlbmQgc3RhdGUuXG4gICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcblxuICAgICAgICAvLyBDcmVhdGUgYW4gZW1wdHkgYnVmZmVyLlxuICAgICAgICB2YXIgc291cmNlID0gc2VsZi5jdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBzZWxmLl9zY3JhdGNoQnVmZmVyO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChzZWxmLmN0eC5kZXN0aW5hdGlvbik7XG5cbiAgICAgICAgLy8gUGxheSB0aGUgZW1wdHkgYnVmZmVyLlxuICAgICAgICBpZiAodHlwZW9mIHNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBzb3VyY2Uubm90ZU9uKDApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNvdXJjZS5zdGFydCgwKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENhbGxpbmcgcmVzdW1lKCkgb24gYSBzdGFjayBpbml0aWF0ZWQgYnkgdXNlciBnZXN0dXJlIGlzIHdoYXQgYWN0dWFsbHkgdW5sb2NrcyB0aGUgYXVkaW8gb24gQW5kcm9pZCBDaHJvbWUgPj0gNTUuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgc2VsZi5jdHgucmVzdW1lKCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXR1cCBhIHRpbWVvdXQgdG8gY2hlY2sgdGhhdCB3ZSBhcmUgdW5sb2NrZWQgb24gdGhlIG5leHQgZXZlbnQgbG9vcC5cbiAgICAgICAgc291cmNlLm9uZW5kZWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzb3VyY2UuZGlzY29ubmVjdCgwKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgdW5sb2NrZWQgc3RhdGUgYW5kIHByZXZlbnQgdGhpcyBjaGVjayBmcm9tIGhhcHBlbmluZyBhZ2Fpbi5cbiAgICAgICAgICBzZWxmLl9hdWRpb1VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFJlbW92ZSB0aGUgdG91Y2ggc3RhcnQgbGlzdGVuZXIuXG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigndG91Y2hlbmQnLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgICAgIC8vIExldCBhbGwgc291bmRzIGtub3cgdGhhdCBhdWRpbyBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIHNlbGYuX2hvd2xzW2ldLl9lbWl0KCd1bmxvY2snKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhIHRvdWNoIHN0YXJ0IGxpc3RlbmVyIHRvIGF0dGVtcHQgYW4gdW5sb2NrIGluLlxuICAgICAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndG91Y2hzdGFydCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIHVubG9jaywgdHJ1ZSk7XG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrLCB0cnVlKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC4gSWYgbm9uZSBhcmUgbGVmdCxcbiAgICAgKiByZXR1cm4gYSBuZXcgQXVkaW8gb2JqZWN0IGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICogQHJldHVybiB7QXVkaW99IEhUTUw1IEF1ZGlvIG9iamVjdC5cbiAgICAgKi9cbiAgICBfb2J0YWluSHRtbDVBdWRpbzogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBSZXR1cm4gdGhlIG5leHQgb2JqZWN0IGZyb20gdGhlIHBvb2wgaWYgb25lIGV4aXN0cy5cbiAgICAgIGlmIChzZWxmLl9odG1sNUF1ZGlvUG9vbC5sZW5ndGgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnBvcCgpO1xuICAgICAgfVxuXG4gICAgICAvLy5DaGVjayBpZiB0aGUgYXVkaW8gaXMgbG9ja2VkIGFuZCB0aHJvdyBhIHdhcm5pbmcuXG4gICAgICB2YXIgdGVzdFBsYXkgPSBuZXcgQXVkaW8oKS5wbGF5KCk7XG4gICAgICBpZiAodGVzdFBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmICh0ZXN0UGxheSBpbnN0YW5jZW9mIFByb21pc2UgfHwgdHlwZW9mIHRlc3RQbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgIHRlc3RQbGF5LmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgIGNvbnNvbGUud2FybignSFRNTDUgQXVkaW8gcG9vbCBleGhhdXN0ZWQsIHJldHVybmluZyBwb3RlbnRpYWxseSBsb2NrZWQgYXVkaW8gb2JqZWN0LicpO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG5ldyBBdWRpbygpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gYW4gYWN0aXZhdGVkIEhUTUw1IEF1ZGlvIG9iamVjdCB0byB0aGUgcG9vbC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3JlbGVhc2VIdG1sNUF1ZGlvOiBmdW5jdGlvbihhdWRpbykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gRG9uJ3QgYWRkIGF1ZGlvIHRvIHRoZSBwb29sIGlmIHdlIGRvbid0IGtub3cgaWYgaXQgaGFzIGJlZW4gdW5sb2NrZWQuXG4gICAgICBpZiAoYXVkaW8uX3VubG9ja2VkKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sLnB1c2goYXVkaW8pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSBzdXNwZW5kIHRoZSBXZWIgQXVkaW8gQXVkaW9Db250ZXh0IGFmdGVyIG5vIHNvdW5kIGhhcyBwbGF5ZWQgZm9yIDMwIHNlY29uZHMuXG4gICAgICogVGhpcyBzYXZlcyBwcm9jZXNzaW5nL2VuZXJneSBhbmQgZml4ZXMgdmFyaW91cyBicm93c2VyLXNwZWNpZmljIGJ1Z3Mgd2l0aCBhdWRpbyBnZXR0aW5nIHN0dWNrLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfYXV0b1N1c3BlbmQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuYXV0b1N1c3BlbmQgfHwgIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5zdXNwZW5kID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBpZiBhbnkgc291bmRzIGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9ob3dsc1tpXS5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8c2VsZi5faG93bHNbaV0uX3NvdW5kcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgaWYgKCFzZWxmLl9ob3dsc1tpXS5fc291bmRzW2pdLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLl9zdXNwZW5kVGltZXIpIHtcbiAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIHNvdW5kIGhhcyBwbGF5ZWQgYWZ0ZXIgMzAgc2Vjb25kcywgc3VzcGVuZCB0aGUgY29udGV4dC5cbiAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuXG4gICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGluZyc7XG5cbiAgICAgICAgLy8gSGFuZGxlIHVwZGF0aW5nIHRoZSBzdGF0ZSBvZiB0aGUgYXVkaW8gY29udGV4dCBhZnRlciBzdXNwZW5kaW5nLlxuICAgICAgICB2YXIgaGFuZGxlU3VzcGVuc2lvbiA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuc3RhdGUgPSAnc3VzcGVuZGVkJztcblxuICAgICAgICAgIGlmIChzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQpIHtcbiAgICAgICAgICAgIGRlbGV0ZSBzZWxmLl9yZXN1bWVBZnRlclN1c3BlbmQ7XG4gICAgICAgICAgICBzZWxmLl9hdXRvUmVzdW1lKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIEVpdGhlciB0aGUgc3RhdGUgZ2V0cyBzdXNwZW5kZWQgb3IgaXQgaXMgaW50ZXJydXB0ZWQuXG4gICAgICAgIC8vIEVpdGhlciB3YXksIHdlIG5lZWQgdG8gdXBkYXRlIHRoZSBzdGF0ZSB0byBzdXNwZW5kZWQuXG4gICAgICAgIHNlbGYuY3R4LnN1c3BlbmQoKS50aGVuKGhhbmRsZVN1c3BlbnNpb24sIGhhbmRsZVN1c3BlbnNpb24pO1xuICAgICAgfSwgMzAwMDApO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQXV0b21hdGljYWxseSByZXN1bWUgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgd2hlbiBhIG5ldyBzb3VuZCBpcyBwbGF5ZWQuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvUmVzdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKCFzZWxmLmN0eCB8fCB0eXBlb2Ygc2VsZi5jdHgucmVzdW1lID09PSAndW5kZWZpbmVkJyB8fCAhSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnICYmIHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgc2VsZi5zdGF0ZSA9PT0gJ3J1bm5pbmcnICYmIHNlbGYuY3R4LnN0YXRlID09PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4LnJlc3VtZSgpLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdydW5uaW5nJztcblxuICAgICAgICAgIC8vIEVtaXQgdG8gYWxsIEhvd2xzIHRoYXQgdGhlIGF1ZGlvIGhhcyByZXN1bWVkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3Jlc3VtZScpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICAgIHNlbGYuX3N1c3BlbmRUaW1lciA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5zdGF0ZSA9PT0gJ3N1c3BlbmRpbmcnKSB7XG4gICAgICAgIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cbiAgfTtcblxuICAvLyBTZXR1cCB0aGUgZ2xvYmFsIGF1ZGlvIGNvbnRyb2xsZXIuXG4gIHZhciBIb3dsZXIgPSBuZXcgSG93bGVyR2xvYmFsKCk7XG5cbiAgLyoqIEdyb3VwIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhbiBhdWRpbyBncm91cCBjb250cm9sbGVyLlxuICAgKiBAcGFyYW0ge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICovXG4gIHZhciBIb3dsID0gZnVuY3Rpb24obykge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFRocm93IGFuIGVycm9yIGlmIG5vIHNvdXJjZSBpcyBwcm92aWRlZC5cbiAgICBpZiAoIW8uc3JjIHx8IG8uc3JjLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc29sZS5lcnJvcignQW4gYXJyYXkgb2Ygc291cmNlIGZpbGVzIG11c3QgYmUgcGFzc2VkIHdpdGggYW55IG5ldyBIb3dsLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHNlbGYuaW5pdChvKTtcbiAgfTtcbiAgSG93bC5wcm90b3R5cGUgPSB7XG4gICAgLyoqXG4gICAgICogSW5pdGlhbGl6ZSBhIG5ldyBIb3dsIGdyb3VwIG9iamVjdC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG8gUGFzc2VkIGluIHByb3BlcnRpZXMgZm9yIHRoaXMgZ3JvdXAuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbihvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICAgIHNldHVwQXVkaW9Db250ZXh0KCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9hdXRvcGxheSA9IG8uYXV0b3BsYXkgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9mb3JtYXQgPSAodHlwZW9mIG8uZm9ybWF0ICE9PSAnc3RyaW5nJykgPyBvLmZvcm1hdCA6IFtvLmZvcm1hdF07XG4gICAgICBzZWxmLl9odG1sNSA9IG8uaHRtbDUgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9tdXRlZCA9IG8ubXV0ZSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2xvb3AgPSBvLmxvb3AgfHwgZmFsc2U7XG4gICAgICBzZWxmLl9wb29sID0gby5wb29sIHx8IDU7XG4gICAgICBzZWxmLl9wcmVsb2FkID0gKHR5cGVvZiBvLnByZWxvYWQgPT09ICdib29sZWFuJyB8fCBvLnByZWxvYWQgPT09ICdtZXRhZGF0YScpID8gby5wcmVsb2FkIDogdHJ1ZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBvLnJhdGUgfHwgMTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IG8uc3ByaXRlIHx8IHt9O1xuICAgICAgc2VsZi5fc3JjID0gKHR5cGVvZiBvLnNyYyAhPT0gJ3N0cmluZycpID8gby5zcmMgOiBbby5zcmNdO1xuICAgICAgc2VsZi5fdm9sdW1lID0gby52b2x1bWUgIT09IHVuZGVmaW5lZCA/IG8udm9sdW1lIDogMTtcbiAgICAgIHNlbGYuX3hociA9IHtcbiAgICAgICAgbWV0aG9kOiBvLnhociAmJiBvLnhoci5tZXRob2QgPyBvLnhoci5tZXRob2QgOiAnR0VUJyxcbiAgICAgICAgaGVhZGVyczogby54aHIgJiYgby54aHIuaGVhZGVycyA/IG8ueGhyLmhlYWRlcnMgOiBudWxsLFxuICAgICAgICB3aXRoQ3JlZGVudGlhbHM6IG8ueGhyICYmIG8ueGhyLndpdGhDcmVkZW50aWFscyA/IG8ueGhyLndpdGhDcmVkZW50aWFscyA6IGZhbHNlLFxuICAgICAgfTtcblxuICAgICAgLy8gU2V0dXAgYWxsIG90aGVyIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gMDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ3VubG9hZGVkJztcbiAgICAgIHNlbGYuX3NvdW5kcyA9IFtdO1xuICAgICAgc2VsZi5fZW5kVGltZXJzID0ge307XG4gICAgICBzZWxmLl9xdWV1ZSA9IFtdO1xuICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcblxuICAgICAgLy8gU2V0dXAgZXZlbnQgbGlzdGVuZXJzLlxuICAgICAgc2VsZi5fb25lbmQgPSBvLm9uZW5kID8gW3tmbjogby5vbmVuZH1dIDogW107XG4gICAgICBzZWxmLl9vbmZhZGUgPSBvLm9uZmFkZSA/IFt7Zm46IG8ub25mYWRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubG9hZCA9IG8ub25sb2FkID8gW3tmbjogby5vbmxvYWR9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkZXJyb3IgPSBvLm9ubG9hZGVycm9yID8gW3tmbjogby5vbmxvYWRlcnJvcn1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXllcnJvciA9IG8ub25wbGF5ZXJyb3IgPyBbe2ZuOiBvLm9ucGxheWVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGF1c2UgPSBvLm9ucGF1c2UgPyBbe2ZuOiBvLm9ucGF1c2V9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wbGF5ID0gby5vbnBsYXkgPyBbe2ZuOiBvLm9ucGxheX1dIDogW107XG4gICAgICBzZWxmLl9vbnN0b3AgPSBvLm9uc3RvcCA/IFt7Zm46IG8ub25zdG9wfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ubXV0ZSA9IG8ub25tdXRlID8gW3tmbjogby5vbm11dGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb252b2x1bWUgPSBvLm9udm9sdW1lID8gW3tmbjogby5vbnZvbHVtZX1dIDogW107XG4gICAgICBzZWxmLl9vbnJhdGUgPSBvLm9ucmF0ZSA/IFt7Zm46IG8ub25yYXRlfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc2VlayA9IG8ub25zZWVrID8gW3tmbjogby5vbnNlZWt9XSA6IFtdO1xuICAgICAgc2VsZi5fb251bmxvY2sgPSBvLm9udW5sb2NrID8gW3tmbjogby5vbnVubG9ja31dIDogW107XG4gICAgICBzZWxmLl9vbnJlc3VtZSA9IFtdO1xuXG4gICAgICAvLyBXZWIgQXVkaW8gb3IgSFRNTDUgQXVkaW8/XG4gICAgICBzZWxmLl93ZWJBdWRpbyA9IEhvd2xlci51c2luZ1dlYkF1ZGlvICYmICFzZWxmLl9odG1sNTtcblxuICAgICAgLy8gQXV0b21hdGljYWxseSB0cnkgdG8gZW5hYmxlIGF1ZGlvLlxuICAgICAgaWYgKHR5cGVvZiBIb3dsZXIuY3R4ICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4ICYmIEhvd2xlci5hdXRvVW5sb2NrKSB7XG4gICAgICAgIEhvd2xlci5fdW5sb2NrQXVkaW8oKTtcbiAgICAgIH1cblxuICAgICAgLy8gS2VlcCB0cmFjayBvZiB0aGlzIEhvd2wgZ3JvdXAgaW4gdGhlIGdsb2JhbCBjb250cm9sbGVyLlxuICAgICAgSG93bGVyLl9ob3dscy5wdXNoKHNlbGYpO1xuXG4gICAgICAvLyBJZiB0aGV5IHNlbGVjdGVkIGF1dG9wbGF5LCBhZGQgYSBwbGF5IGV2ZW50IHRvIHRoZSBsb2FkIHF1ZXVlLlxuICAgICAgaWYgKHNlbGYuX2F1dG9wbGF5KSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExvYWQgdGhlIHNvdXJjZSBmaWxlIHVubGVzcyBvdGhlcndpc2Ugc3BlY2lmaWVkLlxuICAgICAgaWYgKHNlbGYuX3ByZWxvYWQgJiYgc2VsZi5fcHJlbG9hZCAhPT0gJ25vbmUnKSB7XG4gICAgICAgIHNlbGYubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgYXVkaW8gZmlsZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgbG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgdXJsID0gbnVsbDtcblxuICAgICAgLy8gSWYgbm8gYXVkaW8gaXMgYXZhaWxhYmxlLCBxdWl0IGltbWVkaWF0ZWx5LlxuICAgICAgaWYgKEhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBhdWRpbyBzdXBwb3J0LicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSBvdXIgc291cmNlIGlzIGluIGFuIGFycmF5LlxuICAgICAgaWYgKHR5cGVvZiBzZWxmLl9zcmMgPT09ICdzdHJpbmcnKSB7XG4gICAgICAgIHNlbGYuX3NyYyA9IFtzZWxmLl9zcmNdO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggdGhlIHNvdXJjZXMgYW5kIHBpY2sgdGhlIGZpcnN0IG9uZSB0aGF0IGlzIGNvbXBhdGlibGUuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc3JjLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIHZhciBleHQsIHN0cjtcblxuICAgICAgICBpZiAoc2VsZi5fZm9ybWF0ICYmIHNlbGYuX2Zvcm1hdFtpXSkge1xuICAgICAgICAgIC8vIElmIGFuIGV4dGVuc2lvbiB3YXMgc3BlY2lmaWVkLCB1c2UgdGhhdCBpbnN0ZWFkLlxuICAgICAgICAgIGV4dCA9IHNlbGYuX2Zvcm1hdFtpXTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdXJjZSBpcyBhIHN0cmluZy5cbiAgICAgICAgICBzdHIgPSBzZWxmLl9zcmNbaV07XG4gICAgICAgICAgaWYgKHR5cGVvZiBzdHIgIT09ICdzdHJpbmcnKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm9uLXN0cmluZyBmb3VuZCBpbiBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzIC0gaWdub3JpbmcuJyk7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBFeHRyYWN0IHRoZSBmaWxlIGV4dGVuc2lvbiBmcm9tIHRoZSBVUkwgb3IgYmFzZTY0IGRhdGEgVVJJLlxuICAgICAgICAgIGV4dCA9IC9eZGF0YTphdWRpb1xcLyhbXjssXSspOy9pLmV4ZWMoc3RyKTtcbiAgICAgICAgICBpZiAoIWV4dCkge1xuICAgICAgICAgICAgZXh0ID0gL1xcLihbXi5dKykkLy5leGVjKHN0ci5zcGxpdCgnPycsIDEpWzBdKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoZXh0KSB7XG4gICAgICAgICAgICBleHQgPSBleHRbMV0udG9Mb3dlckNhc2UoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBMb2cgYSB3YXJuaW5nIGlmIG5vIGV4dGVuc2lvbiB3YXMgZm91bmQuXG4gICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdObyBmaWxlIGV4dGVuc2lvbiB3YXMgZm91bmQuIENvbnNpZGVyIHVzaW5nIHRoZSBcImZvcm1hdFwiIHByb3BlcnR5IG9yIHNwZWNpZnkgYW4gZXh0ZW5zaW9uLicpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhpcyBleHRlbnNpb24gaXMgYXZhaWxhYmxlLlxuICAgICAgICBpZiAoZXh0ICYmIEhvd2xlci5jb2RlY3MoZXh0KSkge1xuICAgICAgICAgIHVybCA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIXVybCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdsb2FkZXJyb3InLCBudWxsLCAnTm8gY29kZWMgc3VwcG9ydCBmb3Igc2VsZWN0ZWQgYXVkaW8gc291cmNlcy4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9zcmMgPSB1cmw7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgLy8gSWYgdGhlIGhvc3RpbmcgcGFnZSBpcyBIVFRQUyBhbmQgdGhlIHNvdXJjZSBpc24ndCxcbiAgICAgIC8vIGRyb3AgZG93biB0byBIVE1MNSBBdWRpbyB0byBhdm9pZCBNaXhlZCBDb250ZW50IGVycm9ycy5cbiAgICAgIGlmICh3aW5kb3cubG9jYXRpb24ucHJvdG9jb2wgPT09ICdodHRwczonICYmIHVybC5zbGljZSgwLCA1KSA9PT0gJ2h0dHA6Jykge1xuICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG5cbiAgICAgIC8vIENyZWF0ZSBhIG5ldyBzb3VuZCBvYmplY3QgYW5kIGFkZCBpdCB0byB0aGUgcG9vbC5cbiAgICAgIG5ldyBTb3VuZChzZWxmKTtcblxuICAgICAgLy8gTG9hZCBhbmQgZGVjb2RlIHRoZSBhdWRpbyBkYXRhIGZvciBwbGF5YmFjay5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBsb2FkQnVmZmVyKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUGxheSBhIHNvdW5kIG9yIHJlc3VtZSBwcmV2aW91cyBwbGF5YmFjay5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmcvTnVtYmVyfSBzcHJpdGUgICBTcHJpdGUgbmFtZSBmb3Igc3ByaXRlIHBsYXliYWNrIG9yIHNvdW5kIGlkIHRvIGNvbnRpbnVlIHByZXZpb3VzLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7TnVtYmVyfSAgICAgICAgICBTb3VuZCBJRC5cbiAgICAgKi9cbiAgICBwbGF5OiBmdW5jdGlvbihzcHJpdGUsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaWQgPSBudWxsO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgaWYgYSBzcHJpdGUsIHNvdW5kIGlkIG9yIG5vdGhpbmcgd2FzIHBhc3NlZFxuICAgICAgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIGlkID0gc3ByaXRlO1xuICAgICAgICBzcHJpdGUgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAnc3RyaW5nJyAmJiBzZWxmLl9zdGF0ZSA9PT0gJ2xvYWRlZCcgJiYgIXNlbGYuX3Nwcml0ZVtzcHJpdGVdKSB7XG4gICAgICAgIC8vIElmIHRoZSBwYXNzZWQgc3ByaXRlIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygc3ByaXRlID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBVc2UgdGhlIGRlZmF1bHQgc291bmQgc3ByaXRlIChwbGF5cyB0aGUgZnVsbCBhdWRpbyBsZW5ndGgpLlxuICAgICAgICBzcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHNpbmdsZSBwYXVzZWQgc291bmQgdGhhdCBpc24ndCBlbmRlZC5cbiAgICAgICAgLy8gSWYgdGhlcmUgaXMsIHBsYXkgdGhhdCBzb3VuZC4gSWYgbm90LCBjb250aW51ZSBhcyB1c3VhbC5cbiAgICAgICAgaWYgKCFzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHZhciBudW0gPSAwO1xuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX3BhdXNlZCAmJiAhc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgICAgICBudW0rKztcbiAgICAgICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbaV0uX2lkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChudW0gPT09IDEpIHtcbiAgICAgICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlkID0gbnVsbDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzZWxlY3RlZCBub2RlLCBvciBnZXQgb25lIGZyb20gdGhlIHBvb2wuXG4gICAgICB2YXIgc291bmQgPSBpZCA/IHNlbGYuX3NvdW5kQnlJZChpZCkgOiBzZWxmLl9pbmFjdGl2ZVNvdW5kKCk7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBkb2Vzbid0IGV4aXN0LCBkbyBub3RoaW5nLlxuICAgICAgaWYgKCFzb3VuZCkge1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH1cblxuICAgICAgLy8gU2VsZWN0IHRoZSBzcHJpdGUgZGVmaW5pdGlvbi5cbiAgICAgIGlmIChpZCAmJiAhc3ByaXRlKSB7XG4gICAgICAgIHNwcml0ZSA9IHNvdW5kLl9zcHJpdGUgfHwgJ19fZGVmYXVsdCc7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCB3ZSBtdXN0IHdhaXQgdG8gZ2V0IHRoZSBhdWRpbydzIGR1cmF0aW9uLlxuICAgICAgLy8gV2UgYWxzbyBuZWVkIHRvIHdhaXQgdG8gbWFrZSBzdXJlIHdlIGRvbid0IHJ1biBpbnRvIHJhY2UgY29uZGl0aW9ucyB3aXRoXG4gICAgICAvLyB0aGUgb3JkZXIgb2YgZnVuY3Rpb24gY2FsbHMuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICAgIC8vIFNldCB0aGUgc3ByaXRlIHZhbHVlIG9uIHRoaXMgc291bmQuXG4gICAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgICAgLy8gTWFyayB0aGlzIHNvdW5kIGFzIG5vdCBlbmRlZCBpbiBjYXNlIGFub3RoZXIgc291bmQgaXMgcGxheWVkIGJlZm9yZSB0aGlzIG9uZSBsb2Fkcy5cbiAgICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgICAgLy8gQWRkIHRoZSBzb3VuZCB0byB0aGUgcXVldWUgdG8gYmUgcGxheWVkIG9uIGxvYWQuXG4gICAgICAgIHZhciBzb3VuZElkID0gc291bmQuX2lkO1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BsYXknLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnBsYXkoc291bmRJZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc291bmRJZDtcbiAgICAgIH1cblxuICAgICAgLy8gRG9uJ3QgcGxheSB0aGUgc291bmQgaWYgYW4gaWQgd2FzIHBhc3NlZCBhbmQgaXQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgaWYgKGlkICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgIC8vIFRyaWdnZXIgdGhlIHBsYXkgZXZlbnQsIGluIG9yZGVyIHRvIGtlZXAgaXRlcmF0aW5nIHRocm91Z2ggcXVldWUuXG4gICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoJ3BsYXknKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgICB9XG5cbiAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgQXVkaW9Db250ZXh0IGlzbid0IHN1c3BlbmRlZCwgYW5kIHJlc3VtZSBpdCBpZiBpdCBpcy5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICBIb3dsZXIuX2F1dG9SZXN1bWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gRGV0ZXJtaW5lIGhvdyBsb25nIHRvIHBsYXkgZm9yIGFuZCB3aGVyZSB0byBzdGFydCBwbGF5aW5nLlxuICAgICAgdmFyIHNlZWsgPSBNYXRoLm1heCgwLCBzb3VuZC5fc2VlayA+IDAgPyBzb3VuZC5fc2VlayA6IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMCk7XG4gICAgICB2YXIgZHVyYXRpb24gPSBNYXRoLm1heCgwLCAoKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMCkgLSBzZWVrKTtcbiAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG4gICAgICB2YXIgc3RhcnQgPSBzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSAvIDEwMDA7XG4gICAgICB2YXIgc3RvcCA9IChzZWxmLl9zcHJpdGVbc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzFdKSAvIDEwMDA7XG4gICAgICBzb3VuZC5fc3ByaXRlID0gc3ByaXRlO1xuXG4gICAgICAvLyBNYXJrIHRoZSBzb3VuZCBhcyBlbmRlZCBpbnN0YW50bHkgc28gdGhhdCB0aGlzIGFzeW5jIHBsYXliYWNrXG4gICAgICAvLyBkb2Vzbid0IGdldCBncmFiYmVkIGJ5IGFub3RoZXIgY2FsbCB0byBwbGF5IHdoaWxlIHRoaXMgb25lIHdhaXRzIHRvIHN0YXJ0LlxuICAgICAgc291bmQuX2VuZGVkID0gZmFsc2U7XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGFyYW1ldGVycyBvZiB0aGUgc291bmQuXG4gICAgICB2YXIgc2V0UGFyYW1zID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIHNvdW5kLl9wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICBzb3VuZC5fc3RhcnQgPSBzdGFydDtcbiAgICAgICAgc291bmQuX3N0b3AgPSBzdG9wO1xuICAgICAgICBzb3VuZC5fbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcbiAgICAgIH07XG5cbiAgICAgIC8vIEVuZCB0aGUgc291bmQgaW5zdGFudGx5IGlmIHNlZWsgaXMgYXQgdGhlIGVuZC5cbiAgICAgIGlmIChzZWVrID49IHN0b3ApIHtcbiAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEJlZ2luIHRoZSBhY3R1YWwgcGxheWJhY2suXG4gICAgICB2YXIgbm9kZSA9IHNvdW5kLl9ub2RlO1xuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIFdlYiBBdWRpbyBwbGF5YmFjay5cbiAgICAgICAgdmFyIHBsYXlXZWJBdWRpbyA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgc2VsZi5fcmVmcmVzaEJ1ZmZlcihzb3VuZCk7XG5cbiAgICAgICAgICAvLyBTZXR1cCB0aGUgcGxheWJhY2sgcGFyYW1zLlxuICAgICAgICAgIHZhciB2b2wgPSAoc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkKSA/IDAgOiBzb3VuZC5fdm9sdW1lO1xuICAgICAgICAgIG5vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgICAgLy8gUGxheSB0aGUgc291bmQgdXNpbmcgdGhlIHN1cHBvcnRlZCBtZXRob2QuXG4gICAgICAgICAgaWYgKHR5cGVvZiBub2RlLmJ1ZmZlclNvdXJjZS5zdGFydCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uubm90ZUdyYWluT24oMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzb3VuZC5fbG9vcCA/IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIDg2NDAwKSA6IG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0KDAsIHNlZWssIGR1cmF0aW9uKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTdGFydCBhIG5ldyB0aW1lciBpZiBub25lIGlzIHByZXNlbnQuXG4gICAgICAgICAgaWYgKHRpbWVvdXQgIT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgIH0sIDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICBpZiAoSG93bGVyLnN0YXRlID09PSAncnVubmluZycgJiYgSG93bGVyLmN0eC5zdGF0ZSAhPT0gJ2ludGVycnVwdGVkJykge1xuICAgICAgICAgIHBsYXlXZWJBdWRpbygpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFdhaXQgZm9yIHRoZSBhdWRpbyBjb250ZXh0IHRvIHJlc3VtZSBiZWZvcmUgcGxheWluZy5cbiAgICAgICAgICBzZWxmLm9uY2UoJ3Jlc3VtZScsIHBsYXlXZWJBdWRpbyk7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEZpcmUgdGhpcyB3aGVuIHRoZSBzb3VuZCBpcyByZWFkeSB0byBwbGF5IHRvIGJlZ2luIEhUTUw1IEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheUh0bWw1ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgbm9kZS5tdXRlZCA9IHNvdW5kLl9tdXRlZCB8fCBzZWxmLl9tdXRlZCB8fCBIb3dsZXIuX211dGVkIHx8IG5vZGUubXV0ZWQ7XG4gICAgICAgICAgbm9kZS52b2x1bWUgPSBzb3VuZC5fdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAvLyBTb21lIGJyb3dzZXJzIHdpbGwgdGhyb3cgYW4gZXJyb3IgaWYgdGhpcyBpcyBjYWxsZWQgd2l0aG91dCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgcGxheSA9IG5vZGUucGxheSgpO1xuXG4gICAgICAgICAgICAvLyBTdXBwb3J0IG9sZGVyIGJyb3dzZXJzIHRoYXQgZG9uJ3Qgc3VwcG9ydCBwcm9taXNlcywgYW5kIHRodXMgZG9uJ3QgaGF2ZSB0aGlzIGlzc3VlLlxuICAgICAgICAgICAgaWYgKHBsYXkgJiYgdHlwZW9mIFByb21pc2UgIT09ICd1bmRlZmluZWQnICYmIChwbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgcGxheS50aGVuID09PSAnZnVuY3Rpb24nKSkge1xuICAgICAgICAgICAgICAvLyBJbXBsZW1lbnRzIGEgbG9jayB0byBwcmV2ZW50IERPTUV4Y2VwdGlvbjogVGhlIHBsYXkoKSByZXF1ZXN0IHdhcyBpbnRlcnJ1cHRlZCBieSBhIGNhbGwgdG8gcGF1c2UoKS5cbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgICAgIC8vIFNldCBwYXJhbSB2YWx1ZXMgaW1tZWRpYXRlbHkuXG4gICAgICAgICAgICAgIHNldFBhcmFtcygpO1xuXG4gICAgICAgICAgICAgIC8vIFJlbGVhc2VzIHRoZSBsb2NrIGFuZCBleGVjdXRlcyBxdWV1ZWQgYWN0aW9ucy5cbiAgICAgICAgICAgICAgcGxheVxuICAgICAgICAgICAgICAgIC50aGVuKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIG5vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICB9KVxuICAgICAgICAgICAgICAgIC5jYXRjaChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gZmFsc2U7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgICAgICdvbiBtb2JpbGUgZGV2aWNlcyBhbmQgQ2hyb21lIHdoZXJlIHBsYXliYWNrIHdhcyBub3Qgd2l0aGluIGEgdXNlciBpbnRlcmFjdGlvbi4nKTtcblxuICAgICAgICAgICAgICAgICAgLy8gUmVzZXQgdGhlIGVuZGVkIGFuZCBwYXVzZWQgdmFsdWVzLlxuICAgICAgICAgICAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaW50ZXJuYWwpIHtcbiAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXknLCBzb3VuZC5faWQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAvLyBTZXR0aW5nIHJhdGUgYmVmb3JlIHBsYXlpbmcgd29uJ3Qgd29yayBpbiBJRSwgc28gd2Ugc2V0IGl0IGFnYWluIGhlcmUuXG4gICAgICAgICAgICBub2RlLnBsYXliYWNrUmF0ZSA9IHNvdW5kLl9yYXRlO1xuXG4gICAgICAgICAgICAvLyBJZiB0aGUgbm9kZSBpcyBzdGlsbCBwYXVzZWQsIHRoZW4gd2UgY2FuIGFzc3VtZSB0aGVyZSB3YXMgYSBwbGF5YmFjayBpc3N1ZS5cbiAgICAgICAgICAgIGlmIChub2RlLnBhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsICdQbGF5YmFjayB3YXMgdW5hYmxlIHRvIHN0YXJ0LiBUaGlzIGlzIG1vc3QgY29tbW9ubHkgYW4gaXNzdWUgJyArXG4gICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHVwIHRoZSBlbmQgdGltZXIgb24gc3ByaXRlcyBvciBsaXN0ZW4gZm9yIHRoZSBlbmRlZCBldmVudC5cbiAgICAgICAgICAgIGlmIChzcHJpdGUgIT09ICdfX2RlZmF1bHQnIHx8IHNvdW5kLl9sb29wKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgIC8vIEZpcmUgZW5kZWQgb24gdGhpcyBhdWRpbyBub2RlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2VuZGVkKHNvdW5kKTtcblxuICAgICAgICAgICAgICAgIC8vIENsZWFyIHRoaXMgbGlzdGVuZXIuXG4gICAgICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICAgIH07XG4gICAgICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSwgZmFsc2UpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gY2F0Y2ggKGVycikge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheWVycm9yJywgc291bmQuX2lkLCBlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcblxuICAgICAgICAvLyBJZiB0aGlzIGlzIHN0cmVhbWluZyBhdWRpbywgbWFrZSBzdXJlIHRoZSBzcmMgaXMgc2V0IGFuZCBsb2FkIGFnYWluLlxuICAgICAgICBpZiAobm9kZS5zcmMgPT09ICdkYXRhOmF1ZGlvL3dhdjtiYXNlNjQsVWtsR1JpZ0FBQUJYUVZaRlptMTBJQklBQUFBQkFBRUFSS3dBQUloWUFRQUNBQkFBQUFCa1lYUmhBZ0FBQUFFQScpIHtcbiAgICAgICAgICBub2RlLnNyYyA9IHNlbGYuX3NyYztcbiAgICAgICAgICBub2RlLmxvYWQoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFBsYXkgaW1tZWRpYXRlbHkgaWYgcmVhZHksIG9yIHdhaXQgZm9yIHRoZSAnY2FucGxheXRocm91Z2gnZSB2ZW50LlxuICAgICAgICB2YXIgbG9hZGVkTm9SZWFkeVN0YXRlID0gKHdpbmRvdyAmJiB3aW5kb3cuZWplY3RhKSB8fCAoIW5vZGUucmVhZHlTdGF0ZSAmJiBIb3dsZXIuX25hdmlnYXRvci5pc0NvY29vbkpTKTtcbiAgICAgICAgaWYgKG5vZGUucmVhZHlTdGF0ZSA+PSAzIHx8IGxvYWRlZE5vUmVhZHlTdGF0ZSkge1xuICAgICAgICAgIHBsYXlIdG1sNSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYuX3BsYXlMb2NrID0gdHJ1ZTtcbiAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkaW5nJztcblxuICAgICAgICAgIHZhciBsaXN0ZW5lciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgICAgICAgIFxuICAgICAgICAgICAgLy8gQmVnaW4gcGxheWJhY2suXG4gICAgICAgICAgICBwbGF5SHRtbDUoKTtcblxuICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgIG5vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcbiAgICAgICAgICB9O1xuICAgICAgICAgIG5vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgbGlzdGVuZXIsIGZhbHNlKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc291bmQuX2lkO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQYXVzZSBwbGF5YmFjayBhbmQgc2F2ZSBjdXJyZW50IHBvc2l0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElEIChlbXB0eSB0byBwYXVzZSBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgcGF1c2U6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkIG9yIGEgcGxheSgpIHByb21pc2UgaXMgcGVuZGluZywgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHBhdXNlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwYXVzZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIHBhdXNlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCAmJiAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VsZi5zZWVrKGlkc1tpXSk7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcblxuICAgICAgICAgIC8vIFN0b3AgY3VycmVudGx5IHJ1bm5pbmcgZmFkZXMuXG4gICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291bmQgaGFzIGJlZW4gY3JlYXRlZC5cbiAgICAgICAgICAgICAgaWYgKCFzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnN0b3AoMCk7XG4gICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEZpcmUgdGhlIHBhdXNlIGV2ZW50LCB1bmxlc3MgYHRydWVgIGlzIHBhc3NlZCBhcyB0aGUgMm5kIGFyZ3VtZW50LlxuICAgICAgICBpZiAoIWFyZ3VtZW50c1sxXSkge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BhdXNlJywgc291bmQgPyBzb3VuZC5faWQgOiBudWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RvcCBwbGF5YmFjayBhbmQgcmVzZXQgdG8gc3RhcnQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHN0b3AgYWxsIGluIGdyb3VwKS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBpbnRlcm5hbCBJbnRlcm5hbCBVc2U6IHRydWUgcHJldmVudHMgZXZlbnQgZmlyaW5nLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oaWQsIGludGVybmFsKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gc3RvcCB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnc3RvcCcsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuc3RvcChpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgc3RvcHBlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIGVuZCB0aW1lci5cbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZHNbaV0pO1xuXG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFJlc2V0IHRoZSBzZWVrIHBvc2l0aW9uLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCdzIEF1ZGlvQnVmZmVyU291cmNlTm9kZSBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5ub3RlT2ZmKDApO1xuICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH0gZWxzZSBpZiAoIWlzTmFOKHNvdW5kLl9ub2RlLmR1cmF0aW9uKSB8fCBzb3VuZC5fbm9kZS5kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuY3VycmVudFRpbWUgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGF1c2UoKTtcblxuICAgICAgICAgICAgICAvLyBJZiB0aGlzIGlzIGEgbGl2ZSBzdHJlYW0sIHN0b3AgZG93bmxvYWQgb25jZSB0aGUgYXVkaW8gaXMgc3RvcHBlZC5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFyU291bmQoc291bmQuX25vZGUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc3RvcCcsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBNdXRlL3VubXV0ZSBhIHNpbmdsZSBzb3VuZCBvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBTZXQgdG8gdHJ1ZSB0byBtdXRlIGFuZCBmYWxzZSB0byB1bm11dGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBUaGUgc291bmQgSUQgdG8gdXBkYXRlIChvbWl0IHRvIG11dGUvdW5tdXRlIGFsbCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBtdXRlOiBmdW5jdGlvbihtdXRlZCwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBtdXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ211dGUnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLm11dGUobXV0ZWQsIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBhcHBseWluZyBtdXRlL3VubXV0ZSB0byBhbGwgc291bmRzLCB1cGRhdGUgdGhlIGdyb3VwJ3MgdmFsdWUuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICBpZiAodHlwZW9mIG11dGVkID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9tdXRlZDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBtdXRlZC5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgc291bmQuX211dGVkID0gbXV0ZWQ7XG5cbiAgICAgICAgICAvLyBDYW5jZWwgYWN0aXZlIGZhZGUgYW5kIHNldCB0aGUgdm9sdW1lIHRvIHRoZSBlbmQgdmFsdWUuXG4gICAgICAgICAgaWYgKHNvdW5kLl9pbnRlcnZhbCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoc291bmQuX2lkKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUobXV0ZWQgPyAwIDogc291bmQuX3ZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUubXV0ZWQgPSBIb3dsZXIuX211dGVkID8gdHJ1ZSA6IG11dGVkO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ211dGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSB2b2x1bWUgb2YgdGhpcyBzb3VuZCBvciBvZiB0aGUgSG93bCBncm91cC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgdm9sdW1lKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2b2x1bWUgdmFsdWUuXG4gICAgICogICB2b2x1bWUoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCB2b2x1bWUuXG4gICAgICogICB2b2x1bWUodm9sKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICB2b2x1bWUodm9sLCBpZCkgLT4gU2V0cyB0aGUgdm9sdW1lIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgdm9sdW1lLlxuICAgICAqL1xuICAgIHZvbHVtZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciB2b2wsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoZSB2YWx1ZSBvZiB0aGUgZ3JvdXBzJyB2b2x1bWUuXG4gICAgICAgIHJldHVybiBzZWxmLl92b2x1bWU7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxIHx8IGFyZ3MubGVuZ3RoID09PSAyICYmIHR5cGVvZiBhcmdzWzFdID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgdm9sdW1lLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIHZvbCA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdm9sdW1lLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiB2b2wgIT09ICd1bmRlZmluZWQnICYmIHZvbCA+PSAwICYmIHZvbCA8PSAxKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHZvbHVtZSB3aGVuIGNhcGFibGUuXG4gICAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCd8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICd2b2x1bWUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi52b2x1bWUuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAgdm9sdW1lLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3ZvbHVtZSA9IHZvbDtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSBvbmUgb3IgYWxsIHZvbHVtZXMuXG4gICAgICAgIGlkID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8aWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkW2ldKTtcblxuICAgICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgICAgc291bmQuX3ZvbHVtZSA9IHZvbDtcblxuICAgICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICAgIGlmICghYXJnc1syXSkge1xuICAgICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZFtpXSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUodm9sLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUgJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS52b2x1bWUgPSB2b2wgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3ZvbHVtZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX3NvdW5kc1swXTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3ZvbHVtZSA6IDA7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBGYWRlIGEgY3VycmVudGx5IHBsYXlpbmcgc291bmQgYmV0d2VlbiB0d28gdm9sdW1lcyAoaWYgbm8gaWQgaXMgcGFzc2VkLCBhbGwgc291bmRzIHdpbGwgZmFkZSkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBmcm9tIFRoZSB2YWx1ZSB0byBmYWRlIGZyb20gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gdG8gICBUaGUgdm9sdW1lIHRvIGZhZGUgdG8gKDAuMCB0byAxLjApLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gbGVuICBUaW1lIGluIG1pbGxpc2Vjb25kcyB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICBUaGUgc291bmQgaWQgKG9taXQgdG8gZmFkZSBhbGwgc291bmRzKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGZhZGU6IGZ1bmN0aW9uKGZyb20sIHRvLCBsZW4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gZmFkZSB3aGVuIGNhcGFibGUuXG4gICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnZmFkZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYuZmFkZShmcm9tLCB0bywgbGVuLCBpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSB0by9mcm9tL2xlbiB2YWx1ZXMgYXJlIG51bWJlcnMuXG4gICAgICBmcm9tID0gTWF0aC5taW4oTWF0aC5tYXgoMCwgcGFyc2VGbG9hdChmcm9tKSksIDEpO1xuICAgICAgdG8gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KHRvKSksIDEpO1xuICAgICAgbGVuID0gcGFyc2VGbG9hdChsZW4pO1xuXG4gICAgICAvLyBTZXQgdGhlIHZvbHVtZSB0byB0aGUgc3RhcnQgcG9zaXRpb24uXG4gICAgICBzZWxmLnZvbHVtZShmcm9tLCBpZCk7XG5cbiAgICAgIC8vIEZhZGUgdGhlIHZvbHVtZSBvZiBvbmUgb3IgYWxsIHNvdW5kcy5cbiAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhIGxpbmVhciBmYWRlIG9yIGZhbGwgYmFjayB0byB0aW1lb3V0cyB3aXRoIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAvLyBTdG9wIHRoZSBwcmV2aW91cyBmYWRlIGlmIG5vIHNwcml0ZSBpcyBiZWluZyB1c2VkIChvdGhlcndpc2UsIHZvbHVtZSBoYW5kbGVzIHRoaXMpLlxuICAgICAgICAgIGlmICghaWQpIHtcbiAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbywgbGV0IHRoZSBuYXRpdmUgbWV0aG9kcyBkbyB0aGUgYWN0dWFsIGZhZGUuXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgIHZhciBjdXJyZW50VGltZSA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG4gICAgICAgICAgICB2YXIgZW5kID0gY3VycmVudFRpbWUgKyAobGVuIC8gMTAwMCk7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gZnJvbTtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uc2V0VmFsdWVBdFRpbWUoZnJvbSwgY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0bywgZW5kKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9zdGFydEZhZGVJbnRlcnZhbChzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWRzW2ldLCB0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU3RhcnRzIHRoZSBpbnRlcm5hbCBpbnRlcnZhbCB0byBmYWRlIGEgc291bmQuXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBzb3VuZCBSZWZlcmVuY2UgdG8gc291bmQgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGlzR3JvdXAgICBJZiB0cnVlLCBzZXQgdGhlIHZvbHVtZSBvbiB0aGUgZ3JvdXAuXG4gICAgICovXG4gICAgX3N0YXJ0RmFkZUludGVydmFsOiBmdW5jdGlvbihzb3VuZCwgZnJvbSwgdG8sIGxlbiwgaWQsIGlzR3JvdXApIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB2b2wgPSBmcm9tO1xuICAgICAgdmFyIGRpZmYgPSB0byAtIGZyb207XG4gICAgICB2YXIgc3RlcHMgPSBNYXRoLmFicyhkaWZmIC8gMC4wMSk7XG4gICAgICB2YXIgc3RlcExlbiA9IE1hdGgubWF4KDQsIChzdGVwcyA+IDApID8gbGVuIC8gc3RlcHMgOiBsZW4pO1xuICAgICAgdmFyIGxhc3RUaWNrID0gRGF0ZS5ub3coKTtcblxuICAgICAgLy8gU3RvcmUgdGhlIHZhbHVlIGJlaW5nIGZhZGVkIHRvLlxuICAgICAgc291bmQuX2ZhZGVUbyA9IHRvO1xuXG4gICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSB2YWx1ZSBvbiBlYWNoIGludGVydmFsIHRpY2suXG4gICAgICBzb3VuZC5faW50ZXJ2YWwgPSBzZXRJbnRlcnZhbChmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSB2b2x1bWUgYmFzZWQgb24gdGhlIHRpbWUgc2luY2UgdGhlIGxhc3QgdGljay5cbiAgICAgICAgdmFyIHRpY2sgPSAoRGF0ZS5ub3coKSAtIGxhc3RUaWNrKSAvIGxlbjtcbiAgICAgICAgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuICAgICAgICB2b2wgKz0gZGlmZiAqIHRpY2s7XG5cbiAgICAgICAgLy8gUm91bmQgdG8gd2l0aGluIDIgZGVjaW1hbCBwb2ludHMuXG4gICAgICAgIHZvbCA9IE1hdGgucm91bmQodm9sICogMTAwKSAvIDEwMDtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHZvbHVtZSBpcyBpbiB0aGUgcmlnaHQgYm91bmRzLlxuICAgICAgICBpZiAoZGlmZiA8IDApIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1heCh0bywgdm9sKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBNYXRoLm1pbih0bywgdm9sKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIENoYW5nZSB0aGUgdm9sdW1lLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYudm9sdW1lKHZvbCwgc291bmQuX2lkLCB0cnVlKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldCB0aGUgZ3JvdXAncyB2b2x1bWUuXG4gICAgICAgIGlmIChpc0dyb3VwKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gV2hlbiB0aGUgZmFkZSBpcyBjb21wbGV0ZSwgc3RvcCBpdCBhbmQgZmlyZSBldmVudC5cbiAgICAgICAgaWYgKCh0byA8IGZyb20gJiYgdm9sIDw9IHRvKSB8fCAodG8gPiBmcm9tICYmIHZvbCA+PSB0bykpIHtcbiAgICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgICAgc291bmQuX2ludGVydmFsID0gbnVsbDtcbiAgICAgICAgICBzb3VuZC5fZmFkZVRvID0gbnVsbDtcbiAgICAgICAgICBzZWxmLnZvbHVtZSh0bywgc291bmQuX2lkKTtcbiAgICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSwgc3RlcExlbik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEludGVybmFsIG1ldGhvZCB0aGF0IHN0b3BzIHRoZSBjdXJyZW50bHkgcGxheWluZyBmYWRlIHdoZW5cbiAgICAgKiBhIG5ldyBmYWRlIHN0YXJ0cywgdm9sdW1lIGlzIGNoYW5nZWQgb3IgdGhlIHNvdW5kIGlzIHN0b3BwZWQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfc3RvcEZhZGU6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQgJiYgc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl9ub2RlLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzKEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgY2xlYXJJbnRlcnZhbChzb3VuZC5faW50ZXJ2YWwpO1xuICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICBzZWxmLnZvbHVtZShzb3VuZC5fZmFkZVRvLCBpZCk7XG4gICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICBzZWxmLl9lbWl0KCdmYWRlJywgaWQpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgbG9vcCBwYXJhbWV0ZXIgb24gYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgbG9vcCgpIC0+IFJldHVybnMgdGhlIGdyb3VwJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgbG9vcCB2YWx1ZS5cbiAgICAgKiAgIGxvb3AobG9vcCkgLT4gU2V0cyB0aGUgbG9vcCB2YWx1ZSBmb3IgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICBsb29wKGxvb3AsIGlkKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL0Jvb2xlYW59IFJldHVybnMgc2VsZiBvciBjdXJyZW50IGxvb3AgdmFsdWUuXG4gICAgICovXG4gICAgbG9vcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciBsb29wLCBpZCwgc291bmQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGZvciBsb29wIGFuZCBpZC5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIGdyb3UncyBsb29wIHZhbHVlLlxuICAgICAgICByZXR1cm4gc2VsZi5fbG9vcDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnYm9vbGVhbicpIHtcbiAgICAgICAgICBsb29wID0gYXJnc1swXTtcbiAgICAgICAgICBzZWxmLl9sb29wID0gbG9vcDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIGxvb3AgdmFsdWUuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fbG9vcCA6IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgbG9vcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbG9vcCA9IGxvb3A7XG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBsb29wO1xuICAgICAgICAgICAgaWYgKGxvb3ApIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wO1xuXG4gICAgICAgICAgICAgIC8vIElmIHBsYXlpbmcsIHJlc3RhcnQgcGxheWJhY2sgdG8gZW5zdXJlIGxvb3BpbmcgdXBkYXRlcy5cbiAgICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZHNbaV0pKSB7XG4gICAgICAgICAgICAgICAgc2VsZi5wYXVzZShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICAgIHNlbGYucGxheShpZHNbaV0sIHRydWUpO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBwbGF5YmFjayByYXRlIG9mIGEgc291bmQuIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGx5IHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICAgKiAgIHJhdGUoKSAtPiBSZXR1cm5zIHRoZSBmaXJzdCBzb3VuZCBub2RlJ3MgY3VycmVudCBwbGF5YmFjayByYXRlLlxuICAgICAqICAgcmF0ZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKHJhdGUpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAgICogICByYXRlKHJhdGUsIGlkKSAtPiBTZXRzIHRoZSBwbGF5YmFjayByYXRlIG9mIHBhc3NlZCBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICovXG4gICAgcmF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICAgIHZhciByYXRlLCBpZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFdlIHdpbGwgc2ltcGx5IHJldHVybiB0aGUgY3VycmVudCByYXRlIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyByYXRlIHZhbHVlLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgcmF0ZSA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBVcGRhdGUgdGhlIHBsYXliYWNrIHJhdGUgb3IgcmV0dXJuIHRoZSBjdXJyZW50IHZhbHVlLlxuICAgICAgdmFyIHNvdW5kO1xuICAgICAgaWYgKHR5cGVvZiByYXRlID09PSAnbnVtYmVyJykge1xuICAgICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwbGF5YmFjayByYXRlIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgICAgZXZlbnQ6ICdyYXRlJyxcbiAgICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIHNlbGYucmF0ZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCByYXRlLlxuICAgICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNlbGYuX3JhdGUgPSByYXRlO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICAvLyBLZWVwIHRyYWNrIG9mIG91ciBwb3NpdGlvbiB3aGVuIHRoZSByYXRlIGNoYW5nZWQgYW5kIHVwZGF0ZSB0aGUgcGxheWJhY2tcbiAgICAgICAgICAgIC8vIHN0YXJ0IHBvc2l0aW9uIHNvIHdlIGNhbiBwcm9wZXJseSBhZGp1c3QgdGhlIHNlZWsgcG9zaXRpb24gZm9yIHRpbWUgZWxhcHNlZC5cbiAgICAgICAgICAgIGlmIChzZWxmLnBsYXlpbmcoaWRbaV0pKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBzZWxmLl93ZWJBdWRpbyA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgOiBzb3VuZC5fcGxheVN0YXJ0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgc291bmQuX3JhdGUgPSByYXRlO1xuXG4gICAgICAgICAgICAvLyBDaGFuZ2UgdGhlIHBsYXliYWNrIHJhdGUuXG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUocmF0ZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBsYXliYWNrUmF0ZSA9IHJhdGU7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFJlc2V0IHRoZSB0aW1lcnMuXG4gICAgICAgICAgICB2YXIgc2VlayA9IHNlbGYuc2VlayhpZFtpXSk7XG4gICAgICAgICAgICB2YXIgZHVyYXRpb24gPSAoKHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVswXSArIHNlbGYuX3Nwcml0ZVtzb3VuZC5fc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWs7XG4gICAgICAgICAgICB2YXIgdGltZW91dCA9IChkdXJhdGlvbiAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuXG4gICAgICAgICAgICAvLyBTdGFydCBhIG5ldyBlbmQgdGltZXIgaWYgc291bmQgaXMgYWxyZWFkeSBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gfHwgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihpZFtpXSk7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tpZFtpXV0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgncmF0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9yYXRlIDogc2VsZi5fcmF0ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHNlZWsgcG9zaXRpb24gb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgc2VlaygpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHNlZWsgcG9zaXRpb24uXG4gICAgICogICBzZWVrKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoc2VlaykgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiB0aGUgZmlyc3Qgc291bmQgbm9kZS5cbiAgICAgKiAgIHNlZWsoc2VlaywgaWQpIC0+IFNldHMgdGhlIHNlZWsgcG9zaXRpb24gb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKi9cbiAgICBzZWVrOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHNlZWssIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBub2RlLlxuICAgICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICAvLyBGaXJzdCBjaGVjayBpZiB0aGlzIGlzIGFuIElELCBhbmQgaWYgbm90LCBhc3N1bWUgaXQgaXMgYSBuZXcgc2VlayBwb3NpdGlvbi5cbiAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKCk7XG4gICAgICAgIHZhciBpbmRleCA9IGlkcy5pbmRleE9mKGFyZ3NbMF0pO1xuICAgICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1swXSwgMTApO1xuICAgICAgICB9IGVsc2UgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGgpIHtcbiAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1swXS5faWQ7XG4gICAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgc2VlayA9IHBhcnNlRmxvYXQoYXJnc1swXSk7XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGVyZSBpcyBubyBJRCwgYmFpbCBvdXQuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICByZXR1cm4gMDtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzZWVrIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmICh0eXBlb2Ygc2VlayA9PT0gJ251bWJlcicgJiYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzZWVrJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zZWVrLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiBzZWVrID49IDApIHtcbiAgICAgICAgICAvLyBQYXVzZSB0aGUgc291bmQgYW5kIHVwZGF0ZSBwb3NpdGlvbiBmb3IgcmVzdGFydGluZyBwbGF5YmFjay5cbiAgICAgICAgICB2YXIgcGxheWluZyA9IHNlbGYucGxheWluZyhpZCk7XG4gICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgIHNlbGYucGF1c2UoaWQsIHRydWUpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIE1vdmUgdGhlIHBvc2l0aW9uIG9mIHRoZSB0cmFjayBhbmQgY2FuY2VsIHRpbWVyLlxuICAgICAgICAgIHNvdW5kLl9zZWVrID0gc2VlaztcbiAgICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkKTtcblxuICAgICAgICAgIC8vIFVwZGF0ZSB0aGUgc2VlayBwb3NpdGlvbiBmb3IgSFRNTDUgQXVkaW8uXG4gICAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiAhaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNlZWs7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gU2VlayBhbmQgZW1pdCB3aGVuIHJlYWR5LlxuICAgICAgICAgIHZhciBzZWVrQW5kRW1pdCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgLy8gUmVzdGFydCB0aGUgcGxheWJhY2sgaWYgdGhlIHNvdW5kIHdhcyBwbGF5aW5nLlxuICAgICAgICAgICAgaWYgKHBsYXlpbmcpIHtcbiAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkLCB0cnVlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgnc2VlaycsIGlkKTtcbiAgICAgICAgICB9O1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIHBsYXkgbG9jayB0byBiZSB1bnNldCBiZWZvcmUgZW1pdHRpbmcgKEhUTUw1IEF1ZGlvKS5cbiAgICAgICAgICBpZiAocGxheWluZyAmJiAhc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciBlbWl0U2VlayA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgICAgICAgc2Vla0FuZEVtaXQoKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzZXRUaW1lb3V0KGVtaXRTZWVrLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfTtcbiAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgIHZhciByZWFsVGltZSA9IHNlbGYucGxheWluZyhpZCkgPyBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lIC0gc291bmQuX3BsYXlTdGFydCA6IDA7XG4gICAgICAgICAgICB2YXIgcmF0ZVNlZWsgPSBzb3VuZC5fcmF0ZVNlZWsgPyBzb3VuZC5fcmF0ZVNlZWsgLSBzb3VuZC5fc2VlayA6IDA7XG4gICAgICAgICAgICByZXR1cm4gc291bmQuX3NlZWsgKyAocmF0ZVNlZWsgKyByZWFsVGltZSAqIE1hdGguYWJzKHNvdW5kLl9yYXRlKSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fbm9kZS5jdXJyZW50VGltZTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGlmIGEgc3BlY2lmaWMgc291bmQgaXMgY3VycmVudGx5IHBsYXlpbmcgb3Igbm90IChpZiBpZCBpcyBwcm92aWRlZCksIG9yIGNoZWNrIGlmIGF0IGxlYXN0IG9uZSBvZiB0aGUgc291bmRzIGluIHRoZSBncm91cCBpcyBwbGF5aW5nIG9yIG5vdC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCB0aGUgd2hvbGUgc291bmQgZ3JvdXAgaXMgY2hlY2tlZC5cbiAgICAgKiBAcmV0dXJuIHtCb29sZWFufSBUcnVlIGlmIHBsYXlpbmcgYW5kIGZhbHNlIGlmIG5vdC5cbiAgICAgKi9cbiAgICBwbGF5aW5nOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBDaGVjayB0aGUgcGFzc2VkIHNvdW5kIElEIChpZiBhbnkpLlxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gIXNvdW5kLl9wYXVzZWQgOiBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gT3RoZXJ3aXNlLCBsb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hlY2sgaWYgYW55IGFyZSBwbGF5aW5nLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgdGhlIGR1cmF0aW9uIG9mIHRoaXMgc291bmQuIFBhc3NpbmcgYSBzb3VuZCBpZCB3aWxsIHJldHVybiB0aGUgc3ByaXRlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIGlkIHRvIGNoZWNrLiBJZiBub25lIGlzIHBhc3NlZCwgcmV0dXJuIGZ1bGwgc291cmNlIGR1cmF0aW9uLlxuICAgICAqIEByZXR1cm4ge051bWJlcn0gQXVkaW8gZHVyYXRpb24gaW4gc2Vjb25kcy5cbiAgICAgKi9cbiAgICBkdXJhdGlvbjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBkdXJhdGlvbiA9IHNlbGYuX2R1cmF0aW9uO1xuXG4gICAgICAvLyBJZiB3ZSBwYXNzIGFuIElELCBnZXQgdGhlIHNvdW5kIGFuZCByZXR1cm4gdGhlIHNwcml0ZSBsZW5ndGguXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGR1cmF0aW9uID0gc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdIC8gMTAwMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIGR1cmF0aW9uO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm5zIHRoZSBjdXJyZW50IGxvYWRlZCBzdGF0ZSBvZiB0aGlzIEhvd2wuXG4gICAgICogQHJldHVybiB7U3RyaW5nfSAndW5sb2FkZWQnLCAnbG9hZGluZycsICdsb2FkZWQnXG4gICAgICovXG4gICAgc3RhdGU6IGZ1bmN0aW9uKCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3N0YXRlO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBVbmxvYWQgYW5kIGRlc3Ryb3kgdGhlIGN1cnJlbnQgSG93bCBvYmplY3QuXG4gICAgICogVGhpcyB3aWxsIGltbWVkaWF0ZWx5IHN0b3AgYWxsIHNvdW5kIGluc3RhbmNlcyBhdHRhY2hlZCB0byB0aGlzIGdyb3VwLlxuICAgICAqL1xuICAgIHVubG9hZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFN0b3AgcGxheWluZyBhbnkgYWN0aXZlIHNvdW5kcy5cbiAgICAgIHZhciBzb3VuZHMgPSBzZWxmLl9zb3VuZHM7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8c291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIC8vIFN0b3AgdGhlIHNvdW5kIGlmIGl0IGlzIGN1cnJlbnRseSBwbGF5aW5nLlxuICAgICAgICBpZiAoIXNvdW5kc1tpXS5fcGF1c2VkKSB7XG4gICAgICAgICAgc2VsZi5zdG9wKHNvdW5kc1tpXS5faWQpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUmVtb3ZlIHRoZSBzb3VyY2Ugb3IgZGlzY29ubmVjdC5cbiAgICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIC8vIFNldCB0aGUgc291cmNlIHRvIDAtc2Vjb25kIHNpbGVuY2UgdG8gc3RvcCBhbnkgZG93bmxvYWRpbmcgKGV4Y2VwdCBpbiBJRSkuXG4gICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZHNbaV0uX25vZGUpO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIGFueSBldmVudCBsaXN0ZW5lcnMuXG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc291bmRzW2ldLl9lcnJvckZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNvdW5kc1tpXS5fbG9hZEZuLCBmYWxzZSk7XG4gICAgICAgICAgc291bmRzW2ldLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc291bmRzW2ldLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gUmVsZWFzZSB0aGUgQXVkaW8gb2JqZWN0IGJhY2sgdG8gdGhlIHBvb2wuXG4gICAgICAgICAgSG93bGVyLl9yZWxlYXNlSHRtbDVBdWRpbyhzb3VuZHNbaV0uX25vZGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gRW1wdHkgb3V0IGFsbCBvZiB0aGUgbm9kZXMuXG4gICAgICAgIGRlbGV0ZSBzb3VuZHNbaV0uX25vZGU7XG5cbiAgICAgICAgLy8gTWFrZSBzdXJlIGFsbCB0aW1lcnMgYXJlIGNsZWFyZWQgb3V0LlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKHNvdW5kc1tpXS5faWQpO1xuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgdGhlIHJlZmVyZW5jZXMgaW4gdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAgdmFyIGluZGV4ID0gSG93bGVyLl9ob3dscy5pbmRleE9mKHNlbGYpO1xuICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgSG93bGVyLl9ob3dscy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZWxldGUgdGhpcyBzb3VuZCBmcm9tIHRoZSBjYWNoZSAoaWYgbm8gb3RoZXIgSG93bCBpcyB1c2luZyBpdCkuXG4gICAgICB2YXIgcmVtQ2FjaGUgPSB0cnVlO1xuICAgICAgZm9yIChpPTA7IGk8SG93bGVyLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoSG93bGVyLl9ob3dsc1tpXS5fc3JjID09PSBzZWxmLl9zcmMgfHwgc2VsZi5fc3JjLmluZGV4T2YoSG93bGVyLl9ob3dsc1tpXS5fc3JjKSA+PSAwKSB7XG4gICAgICAgICAgcmVtQ2FjaGUgPSBmYWxzZTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoY2FjaGUgJiYgcmVtQ2FjaGUpIHtcbiAgICAgICAgZGVsZXRlIGNhY2hlW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIENsZWFyIGdsb2JhbCBlcnJvcnMuXG4gICAgICBIb3dsZXIubm9BdWRpbyA9IGZhbHNlO1xuXG4gICAgICAvLyBDbGVhciBvdXQgYHNlbGZgLlxuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmID0gbnVsbDtcblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIG9uY2UgIChJTlRFUk5BTCkgTWFya3MgZXZlbnQgdG8gZmlyZSBvbmx5IG9uY2UuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCwgb25jZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIGlmICh0eXBlb2YgZm4gPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgZXZlbnRzLnB1c2gob25jZSA/IHtpZDogaWQsIGZuOiBmbiwgb25jZTogb25jZX0gOiB7aWQ6IGlkLCBmbjogZm59KTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJlbW92ZSBhIGN1c3RvbSBldmVudC4gQ2FsbCB3aXRob3V0IHBhcmFtZXRlcnMgdG8gcmVtb3ZlIGFsbCBldmVudHMuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIHJlbW92ZS4gTGVhdmUgZW1wdHkgdG8gcmVtb3ZlIGFsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IHJlbW92ZSBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvZmY6IGZ1bmN0aW9uKGV2ZW50LCBmbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBBbGxvdyBwYXNzaW5nIGp1c3QgYW4gZXZlbnQgYW5kIElELlxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBmbjtcbiAgICAgICAgZm4gPSBudWxsO1xuICAgICAgfVxuXG4gICAgICBpZiAoZm4gfHwgaWQpIHtcbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGV2ZW50IHN0b3JlIGFuZCByZW1vdmUgdGhlIHBhc3NlZCBmdW5jdGlvbi5cbiAgICAgICAgZm9yIChpPTA7IGk8ZXZlbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgdmFyIGlzSWQgPSAoaWQgPT09IGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgaWYgKGZuID09PSBldmVudHNbaV0uZm4gJiYgaXNJZCB8fCAhZm4gJiYgaXNJZCkge1xuICAgICAgICAgICAgZXZlbnRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldmVudCkge1xuICAgICAgICAvLyBDbGVhciBvdXQgYWxsIGV2ZW50cyBvZiB0aGlzIHR5cGUuXG4gICAgICAgIHNlbGZbJ19vbicgKyBldmVudF0gPSBbXTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIGV2ZXJ5IHR5cGUuXG4gICAgICAgIHZhciBrZXlzID0gT2JqZWN0LmtleXMoc2VsZik7XG4gICAgICAgIGZvciAoaT0wOyBpPGtleXMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAoKGtleXNbaV0uaW5kZXhPZignX29uJykgPT09IDApICYmIEFycmF5LmlzQXJyYXkoc2VsZltrZXlzW2ldXSkpIHtcbiAgICAgICAgICAgIHNlbGZba2V5c1tpXV0gPSBbXTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExpc3RlbiB0byBhIGN1c3RvbSBldmVudCBhbmQgcmVtb3ZlIGl0IG9uY2UgZmlyZWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSAgIGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7RnVuY3Rpb259IGZuICAgIExpc3RlbmVyIHRvIGNhbGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSAgIGlkICAgIChvcHRpb25hbCkgT25seSBsaXN0ZW4gdG8gZXZlbnRzIGZvciB0aGlzIHNvdW5kLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgb25jZTogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLm9uKGV2ZW50LCBmbiwgaWQsIDEpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRW1pdCBhbGwgZXZlbnRzIG9mIGEgc3BlY2lmaWMgdHlwZSBhbmQgcGFzcyB0aGUgc291bmQgaWQuXG4gICAgICogQHBhcmFtICB7U3RyaW5nfSBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgICAgU291bmQgSUQuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBtc2cgICBNZXNzYWdlIHRvIGdvIHdpdGggZXZlbnQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW1pdDogZnVuY3Rpb24oZXZlbnQsIGlkLCBtc2cpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBldmVudHMgPSBzZWxmWydfb24nICsgZXZlbnRdO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIGZpcmUgYWxsIGZ1bmN0aW9ucy5cbiAgICAgIGZvciAodmFyIGk9ZXZlbnRzLmxlbmd0aC0xOyBpPj0wOyBpLS0pIHtcbiAgICAgICAgLy8gT25seSBmaXJlIHRoZSBsaXN0ZW5lciBpZiB0aGUgY29ycmVjdCBJRCBpcyB1c2VkLlxuICAgICAgICBpZiAoIWV2ZW50c1tpXS5pZCB8fCBldmVudHNbaV0uaWQgPT09IGlkIHx8IGV2ZW50ID09PSAnbG9hZCcpIHtcbiAgICAgICAgICBzZXRUaW1lb3V0KGZ1bmN0aW9uKGZuKSB7XG4gICAgICAgICAgICBmbi5jYWxsKHRoaXMsIGlkLCBtc2cpO1xuICAgICAgICAgIH0uYmluZChzZWxmLCBldmVudHNbaV0uZm4pLCAwKTtcblxuICAgICAgICAgIC8vIElmIHRoaXMgZXZlbnQgd2FzIHNldHVwIHdpdGggYG9uY2VgLCByZW1vdmUgaXQuXG4gICAgICAgICAgaWYgKGV2ZW50c1tpXS5vbmNlKSB7XG4gICAgICAgICAgICBzZWxmLm9mZihldmVudCwgZXZlbnRzW2ldLmZuLCBldmVudHNbaV0uaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBQYXNzIHRoZSBldmVudCB0eXBlIGludG8gbG9hZCBxdWV1ZSBzbyB0aGF0IGl0IGNhbiBjb250aW51ZSBzdGVwcGluZy5cbiAgICAgIHNlbGYuX2xvYWRRdWV1ZShldmVudCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBRdWV1ZSBvZiBhY3Rpb25zIGluaXRpYXRlZCBiZWZvcmUgdGhlIHNvdW5kIGhhcyBsb2FkZWQuXG4gICAgICogVGhlc2Ugd2lsbCBiZSBjYWxsZWQgaW4gc2VxdWVuY2UsIHdpdGggdGhlIG5leHQgb25seSBmaXJpbmdcbiAgICAgKiBhZnRlciB0aGUgcHJldmlvdXMgaGFzIGZpbmlzaGVkIGV4ZWN1dGluZyAoZXZlbiBpZiBhc3luYyBsaWtlIHBsYXkpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2xvYWRRdWV1ZTogZnVuY3Rpb24oZXZlbnQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX3F1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdmFyIHRhc2sgPSBzZWxmLl9xdWV1ZVswXTtcblxuICAgICAgICAvLyBSZW1vdmUgdGhpcyB0YXNrIGlmIGEgbWF0Y2hpbmcgZXZlbnQgd2FzIHBhc3NlZC5cbiAgICAgICAgaWYgKHRhc2suZXZlbnQgPT09IGV2ZW50KSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUuc2hpZnQoKTtcbiAgICAgICAgICBzZWxmLl9sb2FkUXVldWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFJ1biB0aGUgdGFzayBpZiBubyBldmVudCB0eXBlIGlzIHBhc3NlZC5cbiAgICAgICAgaWYgKCFldmVudCkge1xuICAgICAgICAgIHRhc2suYWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZpcmVkIHdoZW4gcGxheWJhY2sgZW5kcyBhdCB0aGUgZW5kIG9mIHRoZSBkdXJhdGlvbi5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfZW5kZWQ6IGZ1bmN0aW9uKHNvdW5kKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgc3ByaXRlID0gc291bmQuX3Nwcml0ZTtcblxuICAgICAgLy8gSWYgd2UgYXJlIHVzaW5nIElFIGFuZCB0aGVyZSB3YXMgbmV0d29yayBsYXRlbmN5IHdlIG1heSBiZSBjbGlwcGluZ1xuICAgICAgLy8gYXVkaW8gYmVmb3JlIGl0IGNvbXBsZXRlcyBwbGF5aW5nLiBMZXRzIGNoZWNrIHRoZSBub2RlIHRvIG1ha2Ugc3VyZSBpdFxuICAgICAgLy8gYmVsaWV2ZXMgaXQgaGFzIGNvbXBsZXRlZCwgYmVmb3JlIGVuZGluZyB0aGUgcGxheWJhY2suXG4gICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbm9kZS5wYXVzZWQgJiYgIXNvdW5kLl9ub2RlLmVuZGVkICYmIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lIDwgc291bmQuX3N0b3ApIHtcbiAgICAgICAgc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgMTAwKTtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIFNob3VsZCB0aGlzIHNvdW5kIGxvb3A/XG4gICAgICB2YXIgbG9vcCA9ICEhKHNvdW5kLl9sb29wIHx8IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzJdKTtcblxuICAgICAgLy8gRmlyZSB0aGUgZW5kZWQgZXZlbnQuXG4gICAgICBzZWxmLl9lbWl0KCdlbmQnLCBzb3VuZC5faWQpO1xuXG4gICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBmb3IgSFRNTDUgQXVkaW8gbG9vcC5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKS5wbGF5KHNvdW5kLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhpcyB0aW1lciBpZiBvbiBhIFdlYiBBdWRpbyBsb29wLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIGxvb3ApIHtcbiAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNvdW5kLl9wbGF5U3RhcnQgPSBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgICAgIHZhciB0aW1lb3V0ID0gKChzb3VuZC5fc3RvcCAtIHNvdW5kLl9zdGFydCkgKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgIH1cblxuICAgICAgLy8gTWFyayB0aGUgbm9kZSBhcyBwYXVzZWQuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG4gICAgICAgIHNvdW5kLl9zZWVrID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9yYXRlU2VlayA9IDA7XG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcblxuICAgICAgICAvLyBDbGVhbiB1cCB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fY2xlYW5CdWZmZXIoc291bmQuX25vZGUpO1xuXG4gICAgICAgIC8vIEF0dGVtcHQgdG8gYXV0by1zdXNwZW5kIEF1ZGlvQ29udGV4dCBpZiBubyBzb3VuZHMgYXJlIHN0aWxsIHBsYXlpbmcuXG4gICAgICAgIEhvd2xlci5fYXV0b1N1c3BlbmQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gV2hlbiB1c2luZyBhIHNwcml0ZSwgZW5kIHRoZSB0cmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgIWxvb3ApIHtcbiAgICAgICAgc2VsZi5zdG9wKHNvdW5kLl9pZCwgdHJ1ZSk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDbGVhciB0aGUgZW5kIHRpbWVyIGZvciBhIHNvdW5kIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gaWQgVGhlIHNvdW5kIElELlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFyVGltZXI6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmIChzZWxmLl9lbmRUaW1lcnNbaWRdKSB7XG4gICAgICAgIC8vIENsZWFyIHRoZSB0aW1lb3V0IG9yIHJlbW92ZSB0aGUgZW5kZWQgbGlzdGVuZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc2VsZi5fZW5kVGltZXJzW2lkXSAhPT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9lbmRUaW1lcnNbaWRdKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRUaW1lcnNbaWRdLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZGVsZXRlIHNlbGYuX2VuZFRpbWVyc1tpZF07XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXR1cm4gdGhlIHNvdW5kIGlkZW50aWZpZWQgYnkgdGhpcyBJRCwgb3IgcmV0dXJuIG51bGwuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBTb3VuZCBJRFxuICAgICAqIEByZXR1cm4ge09iamVjdH0gICAgU291bmQgb2JqZWN0IG9yIG51bGwuXG4gICAgICovXG4gICAgX3NvdW5kQnlJZDogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBzb3VuZHMgYW5kIGZpbmQgdGhlIG9uZSB3aXRoIHRoaXMgSUQuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChpZCA9PT0gc2VsZi5fc291bmRzW2ldLl9pZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV07XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBpbmFjdGl2ZSBzb3VuZCBmcm9tIHRoZSBwb29sIG9yIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICogQHJldHVybiB7U291bmR9IFNvdW5kIHBsYXliYWNrIG9iamVjdC5cbiAgICAgKi9cbiAgICBfaW5hY3RpdmVTb3VuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIHNlbGYuX2RyYWluKCk7XG5cbiAgICAgIC8vIEZpbmQgdGhlIGZpcnN0IGluYWN0aXZlIG5vZGUgdG8gcmVjeWNsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICByZXR1cm4gc2VsZi5fc291bmRzW2ldLnJlc2V0KCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaW5hY3RpdmUgbm9kZSB3YXMgZm91bmQsIGNyZWF0ZSBhIG5ldyBvbmUuXG4gICAgICByZXR1cm4gbmV3IFNvdW5kKHNlbGYpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBEcmFpbiBleGNlc3MgaW5hY3RpdmUgc291bmRzIGZyb20gdGhlIHBvb2wuXG4gICAgICovXG4gICAgX2RyYWluOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBsaW1pdCA9IHNlbGYuX3Bvb2w7XG4gICAgICB2YXIgY250ID0gMDtcbiAgICAgIHZhciBpID0gMDtcblxuICAgICAgLy8gSWYgdGhlcmUgYXJlIGxlc3Mgc291bmRzIHRoYW4gdGhlIG1heCBwb29sIHNpemUsIHdlIGFyZSBkb25lLlxuICAgICAgaWYgKHNlbGYuX3NvdW5kcy5sZW5ndGggPCBsaW1pdCkge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENvdW50IHRoZSBudW1iZXIgb2YgaW5hY3RpdmUgc291bmRzLlxuICAgICAgZm9yIChpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgY250Kys7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUmVtb3ZlIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMsIGdvaW5nIGluIHJldmVyc2Ugb3JkZXIuXG4gICAgICBmb3IgKGk9c2VsZi5fc291bmRzLmxlbmd0aCAtIDE7IGk+PTA7IGktLSkge1xuICAgICAgICBpZiAoY250IDw9IGxpbWl0KSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBhdWRpbyBzb3VyY2Ugd2hlbiB1c2luZyBXZWIgQXVkaW8uXG4gICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNlbGYuX3NvdW5kc1tpXS5fbm9kZSkge1xuICAgICAgICAgICAgc2VsZi5fc291bmRzW2ldLl9ub2RlLmRpc2Nvbm5lY3QoMCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gUmVtb3ZlIHNvdW5kcyB1bnRpbCB3ZSBoYXZlIHRoZSBwb29sIHNpemUuXG4gICAgICAgICAgc2VsZi5fc291bmRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjbnQtLTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQgYWxsIElEJ3MgZnJvbSB0aGUgc291bmRzIHBvb2wuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBPbmx5IHJldHVybiBvbmUgSUQgaWYgb25lIGlzIHBhc3NlZC5cbiAgICAgKiBAcmV0dXJuIHtBcnJheX0gICAgQXJyYXkgb2YgSURzLlxuICAgICAqL1xuICAgIF9nZXRTb3VuZElkczogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgdmFyIGlkcyA9IFtdO1xuICAgICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgaWRzLnB1c2goc2VsZi5fc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICByZXR1cm4gaWRzO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIFtpZF07XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIExvYWQgdGhlIHNvdW5kIGJhY2sgaW50byB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcGFyYW0gIHtTb3VuZH0gc291bmQgVGhlIHNvdW5kIG9iamVjdCB0byB3b3JrIHdpdGguXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfcmVmcmVzaEJ1ZmZlcjogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdGhlIGJ1ZmZlciBzb3VyY2UgZm9yIHBsYXliYWNrLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlID0gSG93bGVyLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBjYWNoZVtzZWxmLl9zcmNdO1xuXG4gICAgICAvLyBDb25uZWN0IHRvIHRoZSBjb3JyZWN0IG5vZGUuXG4gICAgICBpZiAoc291bmQuX3Bhbm5lcikge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UuY29ubmVjdChzb3VuZC5fcGFubmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9ub2RlKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgbG9vcGluZyBhbmQgcGxheWJhY2sgcmF0ZS5cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wID0gc291bmQuX2xvb3A7XG4gICAgICBpZiAoc291bmQuX2xvb3ApIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3BTdGFydCA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcEVuZCA9IHNvdW5kLl9zdG9wIHx8IDA7XG4gICAgICB9XG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UucGxheWJhY2tSYXRlLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9yYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFByZXZlbnQgbWVtb3J5IGxlYWtzIGJ5IGNsZWFuaW5nIHVwIHRoZSBidWZmZXIgc291cmNlIGFmdGVyIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBTb3VuZCdzIGF1ZGlvIG5vZGUgY29udGFpbmluZyB0aGUgYnVmZmVyIHNvdXJjZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9jbGVhbkJ1ZmZlcjogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGlzSU9TID0gSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudmVuZG9yLmluZGV4T2YoJ0FwcGxlJykgPj0gMDtcblxuICAgICAgaWYgKCFub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgaWYgKEhvd2xlci5fc2NyYXRjaEJ1ZmZlciAmJiBub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5vbmVuZGVkID0gbnVsbDtcbiAgICAgICAgbm9kZS5idWZmZXJTb3VyY2UuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgaWYgKGlzSU9TKSB7XG4gICAgICAgICAgdHJ5IHsgbm9kZS5idWZmZXJTb3VyY2UuYnVmZmVyID0gSG93bGVyLl9zY3JhdGNoQnVmZmVyOyB9IGNhdGNoKGUpIHt9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIG5vZGUuYnVmZmVyU291cmNlID0gbnVsbDtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldCB0aGUgc291cmNlIHRvIGEgMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IG5vZGUgQXVkaW8gbm9kZSB0byBjbGVhci5cbiAgICAgKi9cbiAgICBfY2xlYXJTb3VuZDogZnVuY3Rpb24obm9kZSkge1xuICAgICAgdmFyIGNoZWNrSUUgPSAvTVNJRSB8VHJpZGVudFxcLy8udGVzdChIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci51c2VyQWdlbnQpO1xuICAgICAgaWYgKCFjaGVja0lFKSB7XG4gICAgICAgIG5vZGUuc3JjID0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJztcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgc291bmQgb2JqZWN0LCB3aGljaCBlYWNoIG5vZGUgYXR0YWNoZWQgdG8gYSBIb3dsIGdyb3VwIGlzIGNvbnRhaW5lZCBpbi5cbiAgICogQHBhcmFtIHtPYmplY3R9IGhvd2wgVGhlIEhvd2wgcGFyZW50IGdyb3VwLlxuICAgKi9cbiAgdmFyIFNvdW5kID0gZnVuY3Rpb24oaG93bCkge1xuICAgIHRoaXMuX3BhcmVudCA9IGhvd2w7XG4gICAgdGhpcy5pbml0KCk7XG4gIH07XG4gIFNvdW5kLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IFNvdW5kIG9iamVjdC5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBkZWZhdWx0IHBhcmFtZXRlcnMuXG4gICAgICBzZWxmLl9tdXRlZCA9IHBhcmVudC5fbXV0ZWQ7XG4gICAgICBzZWxmLl9sb29wID0gcGFyZW50Ll9sb29wO1xuICAgICAgc2VsZi5fdm9sdW1lID0gcGFyZW50Ll92b2x1bWU7XG4gICAgICBzZWxmLl9yYXRlID0gcGFyZW50Ll9yYXRlO1xuICAgICAgc2VsZi5fc2VlayA9IDA7XG4gICAgICBzZWxmLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fZW5kZWQgPSB0cnVlO1xuICAgICAgc2VsZi5fc3ByaXRlID0gJ19fZGVmYXVsdCc7XG5cbiAgICAgIC8vIEdlbmVyYXRlIGEgdW5pcXVlIElEIGZvciB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgLy8gQWRkIGl0c2VsZiB0byB0aGUgcGFyZW50J3MgcG9vbC5cbiAgICAgIHBhcmVudC5fc291bmRzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIENyZWF0ZSB0aGUgbmV3IG5vZGUuXG4gICAgICBzZWxmLmNyZWF0ZSgpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ3JlYXRlIGFuZCBzZXR1cCBhIG5ldyBzb3VuZCBvYmplY3QsIHdoZXRoZXIgSFRNTDUgQXVkaW8gb3IgV2ViIEF1ZGlvLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGNyZWF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuICAgICAgdmFyIHZvbHVtZSA9IChIb3dsZXIuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IHNlbGYuX3BhcmVudC5fbXV0ZWQpID8gMCA6IHNlbGYuX3ZvbHVtZTtcblxuICAgICAgaWYgKHBhcmVudC5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gQ3JlYXRlIHRoZSBnYWluIG5vZGUgZm9yIGNvbnRyb2xsaW5nIHZvbHVtZSAodGhlIHNvdXJjZSB3aWxsIGNvbm5lY3QgdG8gdGhpcykuXG4gICAgICAgIHNlbGYuX25vZGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNlbGYuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzZWxmLl9ub2RlLnBhdXNlZCA9IHRydWU7XG4gICAgICAgIHNlbGYuX25vZGUuY29ubmVjdChIb3dsZXIubWFzdGVyR2Fpbik7XG4gICAgICB9IGVsc2UgaWYgKCFIb3dsZXIubm9BdWRpbykge1xuICAgICAgICAvLyBHZXQgYW4gdW5sb2NrZWQgQXVkaW8gb2JqZWN0IGZyb20gdGhlIHBvb2wuXG4gICAgICAgIHNlbGYuX25vZGUgPSBIb3dsZXIuX29idGFpbkh0bWw1QXVkaW8oKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIGVycm9ycyAoaHR0cDovL2Rldi53My5vcmcvaHRtbDUvc3BlYy1hdXRob3Itdmlldy9zcGVjLmh0bWwjbWVkaWFlcnJvcikuXG4gICAgICAgIHNlbGYuX2Vycm9yRm4gPSBzZWxmLl9lcnJvckxpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzZWxmLl9lcnJvckZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciAnY2FucGxheXRocm91Z2gnIGV2ZW50IHRvIGxldCB1cyBrbm93IHRoZSBzb3VuZCBpcyByZWFkeS5cbiAgICAgICAgc2VsZi5fbG9hZEZuID0gc2VsZi5fbG9hZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc2VsZi5fbG9hZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gTGlzdGVuIGZvciB0aGUgJ2VuZGVkJyBldmVudCBvbiB0aGUgc291bmQgdG8gYWNjb3VudCBmb3IgZWRnZS1jYXNlIHdoZXJlXG4gICAgICAgIC8vIGEgZmluaXRlIHNvdW5kIGhhcyBhIGR1cmF0aW9uIG9mIEluZmluaXR5LlxuICAgICAgICBzZWxmLl9lbmRGbiA9IHNlbGYuX2VuZExpc3RlbmVyLmJpbmQoc2VsZik7XG4gICAgICAgIHNlbGYuX25vZGUuYWRkRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuXG4gICAgICAgIC8vIFNldHVwIHRoZSBuZXcgYXVkaW8gbm9kZS5cbiAgICAgICAgc2VsZi5fbm9kZS5zcmMgPSBwYXJlbnQuX3NyYztcbiAgICAgICAgc2VsZi5fbm9kZS5wcmVsb2FkID0gcGFyZW50Ll9wcmVsb2FkID09PSB0cnVlID8gJ2F1dG8nIDogcGFyZW50Ll9wcmVsb2FkO1xuICAgICAgICBzZWxmLl9ub2RlLnZvbHVtZSA9IHZvbHVtZSAqIEhvd2xlci52b2x1bWUoKTtcblxuICAgICAgICAvLyBCZWdpbiBsb2FkaW5nIHRoZSBzb3VyY2UuXG4gICAgICAgIHNlbGYuX25vZGUubG9hZCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVzZXQgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZCB0byB0aGUgb3JpZ2luYWwgc3RhdGUgKGZvciByZWN5Y2xlKS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICAgKi9cbiAgICByZXNldDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgb2YgdGhlIHBhcmFtZXRlcnMgb2YgdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3JhdGVTZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSBuZXcgSUQgc28gdGhhdCBpdCBpc24ndCBjb25mdXNlZCB3aXRoIHRoZSBwcmV2aW91cyBzb3VuZC5cbiAgICAgIHNlbGYuX2lkID0gKytIb3dsZXIuX2NvdW50ZXI7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlcnJvciBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZXJyb3JMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIEZpcmUgYW4gZXJyb3IgZXZlbnQgYW5kIHBhc3MgYmFjayB0aGUgY29kZS5cbiAgICAgIHNlbGYuX3BhcmVudC5fZW1pdCgnbG9hZGVycm9yJywgc2VsZi5faWQsIHNlbGYuX25vZGUuZXJyb3IgPyBzZWxmLl9ub2RlLmVycm9yLmNvZGUgOiAwKTtcblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gY2FucGxheXRocm91Z2ggbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2xvYWRMaXN0ZW5lcjogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSb3VuZCB1cCB0aGUgZHVyYXRpb24gdG8gYWNjb3VudCBmb3IgdGhlIGxvd2VyIHByZWNpc2lvbiBpbiBIVE1MNSBBdWRpby5cbiAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAvLyBTZXR1cCBhIHNwcml0ZSBpZiBub25lIGlzIGRlZmluZWQuXG4gICAgICBpZiAoT2JqZWN0LmtleXMocGFyZW50Ll9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICBwYXJlbnQuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBwYXJlbnQuX2R1cmF0aW9uICogMTAwMF19O1xuICAgICAgfVxuXG4gICAgICBpZiAocGFyZW50Ll9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgcGFyZW50Ll9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICBwYXJlbnQuX2VtaXQoJ2xvYWQnKTtcbiAgICAgICAgcGFyZW50Ll9sb2FkUXVldWUoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyLlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSFRNTDUgQXVkaW8gZW5kZWQgbGlzdGVuZXIgY2FsbGJhY2suXG4gICAgICovXG4gICAgX2VuZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIE9ubHkgaGFuZGxlIHRoZSBgZW5kZWRgYCBldmVudCBpZiB0aGUgZHVyYXRpb24gaXMgSW5maW5pdHkuXG4gICAgICBpZiAocGFyZW50Ll9kdXJhdGlvbiA9PT0gSW5maW5pdHkpIHtcbiAgICAgICAgLy8gVXBkYXRlIHRoZSBwYXJlbnQgZHVyYXRpb24gdG8gbWF0Y2ggdGhlIHJlYWwgYXVkaW8gZHVyYXRpb24uXG4gICAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgICBwYXJlbnQuX2R1cmF0aW9uID0gTWF0aC5jZWlsKHNlbGYuX25vZGUuZHVyYXRpb24gKiAxMCkgLyAxMDtcblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHNwcml0ZSB0aGF0IGNvcnJlc3BvbmRzIHRvIHRoZSByZWFsIGR1cmF0aW9uLlxuICAgICAgICBpZiAocGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID09PSBJbmZpbml0eSkge1xuICAgICAgICAgIHBhcmVudC5fc3ByaXRlLl9fZGVmYXVsdFsxXSA9IHBhcmVudC5fZHVyYXRpb24gKiAxMDAwO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSByZWd1bGFyIGVuZGVkIG1ldGhvZC5cbiAgICAgICAgcGFyZW50Ll9lbmRlZChzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgdGhlIGV2ZW50IGxpc3RlbmVyIHNpbmNlIHRoZSBkdXJhdGlvbiBpcyBub3cgY29ycmVjdC5cbiAgICAgIHNlbGYuX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzZWxmLl9lbmRGbiwgZmFsc2UpO1xuICAgIH1cbiAgfTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgdmFyIGNhY2hlID0ge307XG5cbiAgLyoqXG4gICAqIEJ1ZmZlciBhIHNvdW5kIGZyb20gVVJMLCBEYXRhIFVSSSBvciBjYWNoZSBhbmQgZGVjb2RlIHRvIGF1ZGlvIHNvdXJjZSAoV2ViIEF1ZGlvIEFQSSkuXG4gICAqIEBwYXJhbSAge0hvd2x9IHNlbGZcbiAgICovXG4gIHZhciBsb2FkQnVmZmVyID0gZnVuY3Rpb24oc2VsZikge1xuICAgIHZhciB1cmwgPSBzZWxmLl9zcmM7XG5cbiAgICAvLyBDaGVjayBpZiB0aGUgYnVmZmVyIGhhcyBhbHJlYWR5IGJlZW4gY2FjaGVkIGFuZCB1c2UgaXQgaW5zdGVhZC5cbiAgICBpZiAoY2FjaGVbdXJsXSkge1xuICAgICAgLy8gU2V0IHRoZSBkdXJhdGlvbiBmcm9tIHRoZSBjYWNoZS5cbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gY2FjaGVbdXJsXS5kdXJhdGlvbjtcblxuICAgICAgLy8gTG9hZCB0aGUgc291bmQgaW50byB0aGlzIEhvd2wuXG4gICAgICBsb2FkU291bmQoc2VsZik7XG5cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoL15kYXRhOlteO10rO2Jhc2U2NCwvLnRlc3QodXJsKSkge1xuICAgICAgLy8gRGVjb2RlIHRoZSBiYXNlNjQgZGF0YSBVUkkgd2l0aG91dCBYSFIsIHNpbmNlIHNvbWUgYnJvd3NlcnMgZG9uJ3Qgc3VwcG9ydCBpdC5cbiAgICAgIHZhciBkYXRhID0gYXRvYih1cmwuc3BsaXQoJywnKVsxXSk7XG4gICAgICB2YXIgZGF0YVZpZXcgPSBuZXcgVWludDhBcnJheShkYXRhLmxlbmd0aCk7XG4gICAgICBmb3IgKHZhciBpPTA7IGk8ZGF0YS5sZW5ndGg7ICsraSkge1xuICAgICAgICBkYXRhVmlld1tpXSA9IGRhdGEuY2hhckNvZGVBdChpKTtcbiAgICAgIH1cblxuICAgICAgZGVjb2RlQXVkaW9EYXRhKGRhdGFWaWV3LmJ1ZmZlciwgc2VsZik7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIExvYWQgdGhlIGJ1ZmZlciBmcm9tIHRoZSBVUkwuXG4gICAgICB2YXIgeGhyID0gbmV3IFhNTEh0dHBSZXF1ZXN0KCk7XG4gICAgICB4aHIub3BlbihzZWxmLl94aHIubWV0aG9kLCB1cmwsIHRydWUpO1xuICAgICAgeGhyLndpdGhDcmVkZW50aWFscyA9IHNlbGYuX3hoci53aXRoQ3JlZGVudGlhbHM7XG4gICAgICB4aHIucmVzcG9uc2VUeXBlID0gJ2FycmF5YnVmZmVyJztcblxuICAgICAgLy8gQXBwbHkgYW55IGN1c3RvbSBoZWFkZXJzIHRvIHRoZSByZXF1ZXN0LlxuICAgICAgaWYgKHNlbGYuX3hoci5oZWFkZXJzKSB7XG4gICAgICAgIE9iamVjdC5rZXlzKHNlbGYuX3hoci5oZWFkZXJzKS5mb3JFYWNoKGZ1bmN0aW9uKGtleSkge1xuICAgICAgICAgIHhoci5zZXRSZXF1ZXN0SGVhZGVyKGtleSwgc2VsZi5feGhyLmhlYWRlcnNba2V5XSk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB4aHIub25sb2FkID0gZnVuY3Rpb24oKSB7XG4gICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBnZXQgYSBzdWNjZXNzZnVsIHJlc3BvbnNlIGJhY2suXG4gICAgICAgIHZhciBjb2RlID0gKHhoci5zdGF0dXMgKyAnJylbMF07XG4gICAgICAgIGlmIChjb2RlICE9PSAnMCcgJiYgY29kZSAhPT0gJzInICYmIGNvZGUgIT09ICczJykge1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdGYWlsZWQgbG9hZGluZyBhdWRpbyBmaWxlIHdpdGggc3RhdHVzOiAnICsgeGhyLnN0YXR1cyArICcuJyk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgZGVjb2RlQXVkaW9EYXRhKHhoci5yZXNwb25zZSwgc2VsZik7XG4gICAgICB9O1xuICAgICAgeGhyLm9uZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gSWYgdGhlcmUgaXMgYW4gZXJyb3IsIHN3aXRjaCB0byBIVE1MNSBBdWRpby5cbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc2VsZi5faHRtbDUgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICAgICAgZGVsZXRlIGNhY2hlW3VybF07XG4gICAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzYWZlWGhyU2VuZCh4aHIpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2VuZCB0aGUgWEhSIHJlcXVlc3Qgd3JhcHBlZCBpbiBhIHRyeS9jYXRjaC5cbiAgICogQHBhcmFtICB7T2JqZWN0fSB4aHIgWEhSIHRvIHNlbmQuXG4gICAqL1xuICB2YXIgc2FmZVhoclNlbmQgPSBmdW5jdGlvbih4aHIpIHtcbiAgICB0cnkge1xuICAgICAgeGhyLnNlbmQoKTtcbiAgICB9IGNhdGNoIChlKSB7XG4gICAgICB4aHIub25lcnJvcigpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogRGVjb2RlIGF1ZGlvIGRhdGEgZnJvbSBhbiBhcnJheSBidWZmZXIuXG4gICAqIEBwYXJhbSAge0FycmF5QnVmZmVyfSBhcnJheWJ1ZmZlciBUaGUgYXVkaW8gZGF0YS5cbiAgICogQHBhcmFtICB7SG93bH0gICAgICAgIHNlbGZcbiAgICovXG4gIHZhciBkZWNvZGVBdWRpb0RhdGEgPSBmdW5jdGlvbihhcnJheWJ1ZmZlciwgc2VsZikge1xuICAgIC8vIEZpcmUgYSBsb2FkIGVycm9yIGlmIHNvbWV0aGluZyBicm9rZS5cbiAgICB2YXIgZXJyb3IgPSBmdW5jdGlvbigpIHtcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdEZWNvZGluZyBhdWRpbyBkYXRhIGZhaWxlZC4nKTtcbiAgICB9O1xuXG4gICAgLy8gTG9hZCB0aGUgc291bmQgb24gc3VjY2Vzcy5cbiAgICB2YXIgc3VjY2VzcyA9IGZ1bmN0aW9uKGJ1ZmZlcikge1xuICAgICAgaWYgKGJ1ZmZlciAmJiBzZWxmLl9zb3VuZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBjYWNoZVtzZWxmLl9zcmNdID0gYnVmZmVyO1xuICAgICAgICBsb2FkU291bmQoc2VsZiwgYnVmZmVyKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVycm9yKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIC8vIERlY29kZSB0aGUgYnVmZmVyIGludG8gYW4gYXVkaW8gc291cmNlLlxuICAgIGlmICh0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEubGVuZ3RoID09PSAxKSB7XG4gICAgICBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YShhcnJheWJ1ZmZlcikudGhlbihzdWNjZXNzKS5jYXRjaChlcnJvcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyLCBzdWNjZXNzLCBlcnJvcik7XG4gICAgfVxuICB9XG5cbiAgLyoqXG4gICAqIFNvdW5kIGlzIG5vdyBsb2FkZWQsIHNvIGZpbmlzaCBzZXR0aW5nIGV2ZXJ5dGhpbmcgdXAgYW5kIGZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IGJ1ZmZlciBUaGUgZGVjb2RlZCBidWZmZXIgc291bmQgc291cmNlLlxuICAgKi9cbiAgdmFyIGxvYWRTb3VuZCA9IGZ1bmN0aW9uKHNlbGYsIGJ1ZmZlcikge1xuICAgIC8vIFNldCB0aGUgZHVyYXRpb24uXG4gICAgaWYgKGJ1ZmZlciAmJiAhc2VsZi5fZHVyYXRpb24pIHtcbiAgICAgIHNlbGYuX2R1cmF0aW9uID0gYnVmZmVyLmR1cmF0aW9uO1xuICAgIH1cblxuICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICBpZiAoT2JqZWN0LmtleXMoc2VsZi5fc3ByaXRlKS5sZW5ndGggPT09IDApIHtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9IHtfX2RlZmF1bHQ6IFswLCBzZWxmLl9kdXJhdGlvbiAqIDEwMDBdfTtcbiAgICB9XG5cbiAgICAvLyBGaXJlIHRoZSBsb2FkZWQgZXZlbnQuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fc3RhdGUgPSAnbG9hZGVkJztcbiAgICAgIHNlbGYuX2VtaXQoJ2xvYWQnKTtcbiAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgIH1cbiAgfTtcblxuICAvKipcbiAgICogU2V0dXAgdGhlIGF1ZGlvIGNvbnRleHQgd2hlbiBhdmFpbGFibGUsIG9yIHN3aXRjaCB0byBIVE1MNSBBdWRpbyBtb2RlLlxuICAgKi9cbiAgdmFyIHNldHVwQXVkaW9Db250ZXh0ID0gZnVuY3Rpb24oKSB7XG4gICAgLy8gSWYgd2UgaGF2ZSBhbHJlYWR5IGRldGVjdGVkIHRoYXQgV2ViIEF1ZGlvIGlzbid0IHN1cHBvcnRlZCwgZG9uJ3QgcnVuIHRoaXMgc3RlcCBhZ2Fpbi5cbiAgICBpZiAoIUhvd2xlci51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgd2UgYXJlIHVzaW5nIFdlYiBBdWRpbyBhbmQgc2V0dXAgdGhlIEF1ZGlvQ29udGV4dCBpZiB3ZSBhcmUuXG4gICAgdHJ5IHtcbiAgICAgIGlmICh0eXBlb2YgQXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIGlmICh0eXBlb2Ygd2Via2l0QXVkaW9Db250ZXh0ICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBIb3dsZXIuY3R4ID0gbmV3IHdlYmtpdEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9IGNhdGNoKGUpIHtcbiAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIGF1ZGlvIGNvbnRleHQgY3JlYXRpb24gc3RpbGwgZmFpbGVkLCBzZXQgdXNpbmcgd2ViIGF1ZGlvIHRvIGZhbHNlLlxuICAgIGlmICghSG93bGVyLmN0eCkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiBhIHdlYnZpZXcgaXMgYmVpbmcgdXNlZCBvbiBpT1M4IG9yIGVhcmxpZXIgKHJhdGhlciB0aGFuIHRoZSBicm93c2VyKS5cbiAgICAvLyBJZiBpdCBpcywgZGlzYWJsZSBXZWIgQXVkaW8gYXMgaXQgY2F1c2VzIGNyYXNoaW5nLlxuICAgIHZhciBpT1MgPSAoL2lQKGhvbmV8b2R8YWQpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnBsYXRmb3JtKSk7XG4gICAgdmFyIGFwcFZlcnNpb24gPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci5hcHBWZXJzaW9uLm1hdGNoKC9PUyAoXFxkKylfKFxcZCspXz8oXFxkKyk/Lyk7XG4gICAgdmFyIHZlcnNpb24gPSBhcHBWZXJzaW9uID8gcGFyc2VJbnQoYXBwVmVyc2lvblsxXSwgMTApIDogbnVsbDtcbiAgICBpZiAoaU9TICYmIHZlcnNpb24gJiYgdmVyc2lvbiA8IDkpIHtcbiAgICAgIHZhciBzYWZhcmkgPSAvc2FmYXJpLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudC50b0xvd2VyQ2FzZSgpKTtcbiAgICAgIGlmIChIb3dsZXIuX25hdmlnYXRvciAmJiAhc2FmYXJpKSB7XG4gICAgICAgIEhvd2xlci51c2luZ1dlYkF1ZGlvID0gZmFsc2U7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ3JlYXRlIGFuZCBleHBvc2UgdGhlIG1hc3RlciBHYWluTm9kZSB3aGVuIHVzaW5nIFdlYiBBdWRpbyAodXNlZnVsIGZvciBwbHVnaW5zIG9yIGFkdmFuY2VkIHVzYWdlKS5cbiAgICBpZiAoSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluID0gKHR5cGVvZiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4gPT09ICd1bmRlZmluZWQnKSA/IEhvd2xlci5jdHguY3JlYXRlR2Fpbk5vZGUoKSA6IEhvd2xlci5jdHguY3JlYXRlR2FpbigpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShIb3dsZXIuX211dGVkID8gMCA6IEhvd2xlci5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIEhvd2xlci5tYXN0ZXJHYWluLmNvbm5lY3QoSG93bGVyLmN0eC5kZXN0aW5hdGlvbik7XG4gICAgfVxuXG4gICAgLy8gUmUtcnVuIHRoZSBzZXR1cCBvbiBIb3dsZXIuXG4gICAgSG93bGVyLl9zZXR1cCgpO1xuICB9O1xuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBBTUQgKEFzeW5jaHJvbm91cyBNb2R1bGUgRGVmaW5pdGlvbikgbGlicmFyaWVzIHN1Y2ggYXMgcmVxdWlyZS5qcy5cbiAgaWYgKHR5cGVvZiBkZWZpbmUgPT09ICdmdW5jdGlvbicgJiYgZGVmaW5lLmFtZCkge1xuICAgIGRlZmluZShbXSwgZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBIb3dsZXI6IEhvd2xlcixcbiAgICAgICAgSG93bDogSG93bFxuICAgICAgfTtcbiAgICB9KTtcbiAgfVxuXG4gIC8vIEFkZCBzdXBwb3J0IGZvciBDb21tb25KUyBsaWJyYXJpZXMgc3VjaCBhcyBicm93c2VyaWZ5LlxuICBpZiAodHlwZW9mIGV4cG9ydHMgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZXhwb3J0cy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgZXhwb3J0cy5Ib3dsID0gSG93bDtcbiAgfVxuXG4gIC8vIEFkZCB0byBnbG9iYWwgaW4gTm9kZS5qcyAoZm9yIHRlc3RpbmcsIGV0YykuXG4gIGlmICh0eXBlb2YgZ2xvYmFsICE9PSAndW5kZWZpbmVkJykge1xuICAgIGdsb2JhbC5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgZ2xvYmFsLkhvd2xlciA9IEhvd2xlcjtcbiAgICBnbG9iYWwuSG93bCA9IEhvd2w7XG4gICAgZ2xvYmFsLlNvdW5kID0gU291bmQ7XG4gIH0gZWxzZSBpZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpIHsgIC8vIERlZmluZSBnbG9iYWxseSBpbiBjYXNlIEFNRCBpcyBub3QgYXZhaWxhYmxlIG9yIHVudXNlZC5cbiAgICB3aW5kb3cuSG93bGVyR2xvYmFsID0gSG93bGVyR2xvYmFsO1xuICAgIHdpbmRvdy5Ib3dsZXIgPSBIb3dsZXI7XG4gICAgd2luZG93Lkhvd2wgPSBIb3dsO1xuICAgIHdpbmRvdy5Tb3VuZCA9IFNvdW5kO1xuICB9XG59KSgpO1xuXG5cbi8qIVxuICogIFNwYXRpYWwgUGx1Z2luIC0gQWRkcyBzdXBwb3J0IGZvciBzdGVyZW8gYW5kIDNEIGF1ZGlvIHdoZXJlIFdlYiBBdWRpbyBpcyBzdXBwb3J0ZWQuXG4gKiAgXG4gKiAgaG93bGVyLmpzIHYyLjIuNFxuICogIGhvd2xlcmpzLmNvbVxuICpcbiAqICAoYykgMjAxMy0yMDIwLCBKYW1lcyBTaW1wc29uIG9mIEdvbGRGaXJlIFN0dWRpb3NcbiAqICBnb2xkZmlyZXN0dWRpb3MuY29tXG4gKlxuICogIE1JVCBMaWNlbnNlXG4gKi9cblxuKGZ1bmN0aW9uKCkge1xuXG4gICd1c2Ugc3RyaWN0JztcblxuICAvLyBTZXR1cCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUuX3BvcyA9IFswLCAwLCAwXTtcbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fb3JpZW50YXRpb24gPSBbMCwgMCwgLTEsIDAsIDEsIDBdO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogSGVscGVyIG1ldGhvZCB0byB1cGRhdGUgdGhlIHN0ZXJlbyBwYW5uaW5nIHBvc2l0aW9uIG9mIGFsbCBjdXJyZW50IEhvd2xzLlxuICAgKiBGdXR1cmUgSG93bHMgd2lsbCBub3QgdXNlIHRoaXMgdmFsdWUgdW5sZXNzIGV4cGxpY2l0bHkgc2V0LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiBBIHZhbHVlIG9mIC0xLjAgaXMgYWxsIHRoZSB3YXkgbGVmdCBhbmQgMS4wIGlzIGFsbCB0aGUgd2F5IHJpZ2h0LlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvTnVtYmVyfSAgICAgU2VsZiBvciBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4pIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gTG9vcCB0aHJvdWdoIGFsbCBIb3dscyBhbmQgdXBkYXRlIHRoZWlyIHN0ZXJlbyBwYW5uaW5nLlxuICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgc2VsZi5faG93bHNbaV0uc3RlcmVvKHBhbik7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBvc2l0aW9uIG9mIHRoZSBsaXN0ZW5lciBpbiAzRCBjYXJ0ZXNpYW4gc3BhY2UuIFNvdW5kcyB1c2luZ1xuICAgKiAzRCBwb3NpdGlvbiB3aWxsIGJlIHJlbGF0aXZlIHRvIHRoZSBsaXN0ZW5lcidzIHBvc2l0aW9uLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggVGhlIHgtcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgVGhlIHktcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogVGhlIHotcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgU2VsZiBvciBjdXJyZW50IGxpc3RlbmVyIHBvc2l0aW9uLlxuICAgKi9cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5wb3MgPSBmdW5jdGlvbih4LCB5LCB6KSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9wb3NbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1syXSA6IHo7XG5cbiAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblguc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25ZLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWi5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0UG9zaXRpb24oc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBzZWxmLl9wb3M7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgbGlzdGVuZXIgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBzcGFjZS5cbiAgICogQSBmcm9udCBhbmQgdXAgdmVjdG9yIG11c3QgYmUgcHJvdmlkZWQuIFRoZSBmcm9udCBpcyB0aGUgZGlyZWN0aW9uIHRoZVxuICAgKiBmYWNlIG9mIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZywgYW5kIHVwIGlzIHRoZSBkaXJlY3Rpb24gdGhlIHRvcCBvZiB0aGVcbiAgICogbGlzdGVuZXIgaXMgcG9pbnRpbmcuIFRodXMsIHRoZXNlIHZhbHVlcyBhcmUgZXhwZWN0ZWQgdG8gYmUgYXQgcmlnaHQgYW5nbGVzXG4gICAqIGZyb20gZWFjaCBvdGhlci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4ICAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHkgICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiAgIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB4VXAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geVVwIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHpVcCBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHJldHVybiB7SG93bGVyL0FycmF5fSAgICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IG9yaWVudGF0aW9uIHZlY3RvcnMuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgdmFyIG9yID0gc2VsZi5fb3JpZW50YXRpb247XG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gb3JbMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IG9yWzJdIDogejtcbiAgICB4VXAgPSAodHlwZW9mIHhVcCAhPT0gJ251bWJlcicpID8gb3JbM10gOiB4VXA7XG4gICAgeVVwID0gKHR5cGVvZiB5VXAgIT09ICdudW1iZXInKSA/IG9yWzRdIDogeVVwO1xuICAgIHpVcCA9ICh0eXBlb2YgelVwICE9PSAnbnVtYmVyJykgPyBvcls1XSA6IHpVcDtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHosIHhVcCwgeVVwLCB6VXBdO1xuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWC5zZXRUYXJnZXRBdFRpbWUoeCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFkuc2V0VGFyZ2V0QXRUaW1lKHksIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRaLnNldFRhcmdldEF0VGltZSh6LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFguc2V0VGFyZ2V0QXRUaW1lKHhVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBZLnNldFRhcmdldEF0VGltZSh5VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWi5zZXRUYXJnZXRBdFRpbWUoelVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuc2V0T3JpZW50YXRpb24oeCwgeSwgeiwgeFVwLCB5VXAsIHpVcCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHJldHVybiBvcjtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQWRkIG5ldyBwcm9wZXJ0aWVzIHRvIHRoZSBjb3JlIGluaXQuXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgQ29yZSBpbml0IG1ldGhvZC5cbiAgICogQHJldHVybiB7SG93bH1cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gby5vcmllbnRhdGlvbiB8fCBbMSwgMCwgMF07XG4gICAgICBzZWxmLl9zdGVyZW8gPSBvLnN0ZXJlbyB8fCBudWxsO1xuICAgICAgc2VsZi5fcG9zID0gby5wb3MgfHwgbnVsbDtcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSB7XG4gICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8uY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lT3V0ZXJBbmdsZSA6IDM2MCxcbiAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiAwLFxuICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8uZGlzdGFuY2VNb2RlbCA6ICdpbnZlcnNlJyxcbiAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ubWF4RGlzdGFuY2UgOiAxMDAwMCxcbiAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiAnSFJURicsXG4gICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogMSxcbiAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiAxXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbnN0ZXJlbyA9IG8ub25zdGVyZW8gPyBbe2ZuOiBvLm9uc3RlcmVvfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucG9zID0gby5vbnBvcyA/IFt7Zm46IG8ub25wb3N9XSA6IFtdO1xuICAgICAgc2VsZi5fb25vcmllbnRhdGlvbiA9IG8ub25vcmllbnRhdGlvbiA/IFt7Zm46IG8ub25vcmllbnRhdGlvbn1dIDogW107XG5cbiAgICAgIC8vIENvbXBsZXRlIGluaXRpbGl6YXRpb24gd2l0aCBob3dsZXIuanMgY29yZSdzIGluaXQgZnVuY3Rpb24uXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcywgbyk7XG4gICAgfTtcbiAgfSkoSG93bC5wcm90b3R5cGUuaW5pdCk7XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHN0ZXJlbyBwYW5uaW5nIG9mIHRoZSBhdWRpbyBzb3VyY2UgZm9yIHRoaXMgc291bmQgb3IgYWxsIGluIHRoZSBncm91cC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBwYW4gIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL051bWJlcn0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IHN0ZXJlbyBwYW5uaW5nIHZhbHVlLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuc3RlcmVvID0gZnVuY3Rpb24ocGFuLCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHN0ZXJlbyBwYW4gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3N0ZXJlbycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGVyZW8ocGFuLCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBmb3IgUGFubmVyU3RlcmVvTm9kZSBzdXBwb3J0IGFuZCBmYWxsYmFjayB0byBQYW5uZXJOb2RlIGlmIGl0IGRvZXNuJ3QgZXhpc3QuXG4gICAgdmFyIHBhbm5lclR5cGUgPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlU3RlcmVvUGFubmVyID09PSAndW5kZWZpbmVkJykgPyAnc3BhdGlhbCcgOiAnc3RlcmVvJztcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHN0ZXJlbyBwYW5uaW5nIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9zdGVyZW8gPSBwYW47XG4gICAgICAgIHNlbGYuX3BvcyA9IFtwYW4sIDAsIDBdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3N0ZXJlbztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHN0cmVvIHBhbm5pbmcgb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHBhbiA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fc3RlcmVvID0gcGFuO1xuICAgICAgICAgIHNvdW5kLl9wb3MgPSBbcGFuLCAwLCAwXTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gSWYgd2UgYXJlIGZhbGxpbmcgYmFjaywgbWFrZSBzdXJlIHRoZSBwYW5uaW5nTW9kZWwgaXMgZXF1YWxwb3dlci5cbiAgICAgICAgICAgIHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCA9ICdlcXVhbHBvd2VyJztcblxuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8ICFzb3VuZC5fcGFubmVyLnBhbikge1xuICAgICAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgcGFubmVyVHlwZSk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmIChwYW5uZXJUeXBlID09PSAnc3BhdGlhbCcpIHtcbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKDAsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24ocGFuLCAwLCAwKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUocGFuLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdzdGVyZW8nLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fc3RlcmVvO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIDNEIHNwYXRpYWwgcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBncm91cCByZWxhdGl2ZSB0byB0aGUgZ2xvYmFsIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgcG9zaXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHosIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2UgcG9zaXRpb24gd2hlbiBjYXBhYmxlLlxuICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICBldmVudDogJ3BvcycsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5wb3MoeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IDAgOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IC0wLjUgOiB6O1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3BhdGlhbCBwb3NpdGlvbiBpZiBubyBJRCBpcyBwYXNzZWQuXG4gICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIHBhcmFtZXRlcnMgYXJlIHBhc3NlZC5cbiAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgc2VsZi5fcG9zID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgcG9zaXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgICAgIGlmIChzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSBwYW5uZXIgc2V0dXAgYW5kIGNyZWF0ZSBhIG5ldyBvbmUgaWYgbm90LlxuICAgICAgICAgICAgaWYgKCFzb3VuZC5fcGFubmVyIHx8IHNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdwb3MnLCBzb3VuZC5faWQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHJldHVybiBzb3VuZC5fcG9zO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIGRpcmVjdGlvbiB0aGUgYXVkaW8gc291cmNlIGlzIHBvaW50aW5nIGluIHRoZSAzRCBjYXJ0ZXNpYW4gY29vcmRpbmF0ZVxuICAgKiBzcGFjZS4gRGVwZW5kaW5nIG9uIGhvdyBkaXJlY3Rpb24gdGhlIHNvdW5kIGlzLCBiYXNlZCBvbiB0aGUgYGNvbmVgIGF0dHJpYnV0ZXMsXG4gICAqIGEgc291bmQgcG9pbnRpbmcgYXdheSBmcm9tIHRoZSBsaXN0ZW5lciBjYW4gYmUgcXVpZXQgb3Igc2lsZW50LlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggIFRoZSB4LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICBUaGUgei1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIChvcHRpb25hbCkgVGhlIHNvdW5kIElELiBJZiBub25lIGlzIHBhc3NlZCwgYWxsIGluIGdyb3VwIHdpbGwgYmUgdXBkYXRlZC5cbiAgICogQHJldHVybiB7SG93bC9BcnJheX0gICAgUmV0dXJucyBzZWxmIG9yIHRoZSBjdXJyZW50IDNEIHNwYXRpYWwgb3JpZW50YXRpb246IFt4LCB5LCB6XS5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLm9yaWVudGF0aW9uID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBvcmllbnRhdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnb3JpZW50YXRpb24nLFxuICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNlbGYub3JpZW50YXRpb24oeCwgeSwgeiwgaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzFdIDogeTtcbiAgICB6ID0gKHR5cGVvZiB6ICE9PSAnbnVtYmVyJykgPyBzZWxmLl9vcmllbnRhdGlvblsyXSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIG9yaWVudGF0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IFt4LCB5LCB6XTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJldHVybiBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGFuZ2UgdGhlIHNwYXRpYWwgb3JpZW50YXRpb24gb2Ygb25lIG9yIGFsbCBzb3VuZHMgaW4gZ3JvdXAuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgICAgc291bmQuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIpIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fcG9zID0gc2VsZi5fcG9zIHx8IFswLCAwLCAtMC41XTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWC5zZXRWYWx1ZUF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9lbWl0KCdvcmllbnRhdGlvbicsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9vcmllbnRhdGlvbjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKlxuICAgKiBHZXQvc2V0IHRoZSBwYW5uZXIgbm9kZSdzIGF0dHJpYnV0ZXMgZm9yIGEgc291bmQgb3IgZ3JvdXAgb2Ygc291bmRzLlxuICAgKiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxsIHRha2UgMCwgMSBvciAyIGFyZ3VtZW50cy5cbiAgICogICBwYW5uZXJBdHRyKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyB2YWx1ZXMuXG4gICAqICAgcGFubmVyQXR0cihvKSAtPiBTZXQncyB0aGUgdmFsdWVzIG9mIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgKiAgIHBhbm5lckF0dHIobywgaWQpIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgKlxuICAgKiAgIEF0dHJpYnV0ZXM6XG4gICAqICAgICBjb25lSW5uZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIGluc2lkZSBvZiB3aGljaCB0aGVyZSB3aWxsIGJlIG5vIHZvbHVtZSByZWR1Y3Rpb24uXG4gICAqICAgICBjb25lT3V0ZXJBbmdsZSAtICgzNjAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgYW4gYW5nbGUsIGluIGRlZ3JlZXMsXG4gICAqICAgICAgICAgICAgICAgICAgICAgIG91dHNpZGUgb2Ygd2hpY2ggdGhlIHZvbHVtZSB3aWxsIGJlIHJlZHVjZWQgdG8gYSBjb25zdGFudCB2YWx1ZSBvZiBgY29uZU91dGVyR2FpbmAuXG4gICAqICAgICBjb25lT3V0ZXJHYWluIC0gKDAgYnkgZGVmYXVsdCkgQSBwYXJhbWV0ZXIgZm9yIGRpcmVjdGlvbmFsIGF1ZGlvIHNvdXJjZXMsIHRoaXMgaXMgdGhlIGdhaW4gb3V0c2lkZSBvZiB0aGVcbiAgICogICAgICAgICAgICAgICAgICAgICBgY29uZU91dGVyQW5nbGVgLiBJdCBpcyBhIGxpbmVhciB2YWx1ZSBpbiB0aGUgcmFuZ2UgYFswLCAxXWAuXG4gICAqICAgICBkaXN0YW5jZU1vZGVsIC0gKCdpbnZlcnNlJyBieSBkZWZhdWx0KSBEZXRlcm1pbmVzIGFsZ29yaXRobSB1c2VkIHRvIHJlZHVjZSB2b2x1bWUgYXMgYXVkaW8gbW92ZXMgYXdheSBmcm9tXG4gICAqICAgICAgICAgICAgICAgICAgICAgbGlzdGVuZXIuIENhbiBiZSBgbGluZWFyYCwgYGludmVyc2VgIG9yIGBleHBvbmVudGlhbC5cbiAgICogICAgIG1heERpc3RhbmNlIC0gKDEwMDAwIGJ5IGRlZmF1bHQpIFRoZSBtYXhpbXVtIGRpc3RhbmNlIGJldHdlZW4gc291cmNlIGFuZCBsaXN0ZW5lciwgYWZ0ZXIgd2hpY2ggdGhlIHZvbHVtZVxuICAgKiAgICAgICAgICAgICAgICAgICB3aWxsIG5vdCBiZSByZWR1Y2VkIGFueSBmdXJ0aGVyLlxuICAgKiAgICAgcmVmRGlzdGFuY2UgLSAoMSBieSBkZWZhdWx0KSBBIHJlZmVyZW5jZSBkaXN0YW5jZSBmb3IgcmVkdWNpbmcgdm9sdW1lIGFzIHNvdXJjZSBtb3ZlcyBmdXJ0aGVyIGZyb20gdGhlIGxpc3RlbmVyLlxuICAgKiAgICAgICAgICAgICAgICAgICBUaGlzIGlzIHNpbXBseSBhIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgaGFzIGEgZGlmZmVyZW50IGVmZmVjdCBkZXBlbmRpbmcgb24gd2hpY2ggbW9kZWxcbiAgICogICAgICAgICAgICAgICAgICAgaXMgdXNlZCBhbmQgdGhlIHNjYWxlIG9mIHlvdXIgY29vcmRpbmF0ZXMuIEdlbmVyYWxseSwgdm9sdW1lIHdpbGwgYmUgZXF1YWwgdG8gMSBhdCB0aGlzIGRpc3RhbmNlLlxuICAgKiAgICAgcm9sbG9mZkZhY3RvciAtICgxIGJ5IGRlZmF1bHQpIEhvdyBxdWlja2x5IHRoZSB2b2x1bWUgcmVkdWNlcyBhcyBzb3VyY2UgbW92ZXMgZnJvbSBsaXN0ZW5lci4gVGhpcyBpcyBzaW1wbHkgYVxuICAgKiAgICAgICAgICAgICAgICAgICAgIHZhcmlhYmxlIG9mIHRoZSBkaXN0YW5jZSBtb2RlbCBhbmQgY2FuIGJlIGluIHRoZSByYW5nZSBvZiBgWzAsIDFdYCB3aXRoIGBsaW5lYXJgIGFuZCBgWzAsIFx1MjIxRV1gXG4gICAqICAgICAgICAgICAgICAgICAgICAgd2l0aCBgaW52ZXJzZWAgYW5kIGBleHBvbmVudGlhbGAuXG4gICAqICAgICBwYW5uaW5nTW9kZWwgLSAoJ0hSVEYnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgd2hpY2ggc3BhdGlhbGl6YXRpb24gYWxnb3JpdGhtIGlzIHVzZWQgdG8gcG9zaXRpb24gYXVkaW8uXG4gICAqICAgICAgICAgICAgICAgICAgICAgQ2FuIGJlIGBIUlRGYCBvciBgZXF1YWxwb3dlcmAuXG4gICAqXG4gICAqIEByZXR1cm4ge0hvd2wvT2JqZWN0fSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCBwYW5uZXIgYXR0cmlidXRlcy5cbiAgICovXG4gIEhvd2wucHJvdG90eXBlLnBhbm5lckF0dHIgPSBmdW5jdGlvbigpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgdmFyIG8sIGlkLCBzb3VuZDtcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgIC8vIFJldHVybiB0aGUgZ3JvdXAncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgIHJldHVybiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgIGlmICh0eXBlb2YgYXJnc1swXSA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgbyA9IGFyZ3NbMF07XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91J3MgcGFubmVyIGF0dHJpYnV0ZSB2YWx1ZXMuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgaWYgKCFvLnBhbm5lckF0dHIpIHtcbiAgICAgICAgICAgIG8ucGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IG8uY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiBvLmNvbmVPdXRlckFuZ2xlLFxuICAgICAgICAgICAgICBjb25lT3V0ZXJHYWluOiBvLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IG8uZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgICAgbWF4RGlzdGFuY2U6IG8ubWF4RGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJlZkRpc3RhbmNlOiBvLnJlZkRpc3RhbmNlLFxuICAgICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiBvLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICAgIHBhbm5pbmdNb2RlbDogby5wYW5uaW5nTW9kZWxcbiAgICAgICAgICAgIH07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZSA6IHNlbGYuX2NvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckFuZ2xlIDogc2VsZi5fY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW4gOiBzZWxmLl9jb25lT3V0ZXJHYWluLFxuICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsIDogc2VsZi5fZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5wYW5uZXJBdHRyLm1heERpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5tYXhEaXN0YW5jZSA6IHNlbGYuX21heERpc3RhbmNlLFxuICAgICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJlZkRpc3RhbmNlIDogc2VsZi5fcmVmRGlzdGFuY2UsXG4gICAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3IgOiBzZWxmLl9yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsIDogc2VsZi5fcGFubmluZ01vZGVsXG4gICAgICAgICAgfTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmV0dXJuIHRoaXMgc291bmQncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQocGFyc2VJbnQoYXJnc1swXSwgMTApKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3Bhbm5lckF0dHIgOiBzZWxmLl9wYW5uZXJBdHRyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgIG8gPSBhcmdzWzBdO1xuICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHRoZSB2YWx1ZXMgb2YgdGhlIHNwZWNpZmllZCBzb3VuZHMuXG4gICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICBmb3IgKHZhciBpPTA7IGk8aWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgLy8gTWVyZ2UgdGhlIG5ldyB2YWx1ZXMgaW50byB0aGUgc291bmQuXG4gICAgICAgIHZhciBwYSA9IHNvdW5kLl9wYW5uZXJBdHRyO1xuICAgICAgICBwYSA9IHtcbiAgICAgICAgICBjb25lSW5uZXJBbmdsZTogdHlwZW9mIG8uY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5jb25lSW5uZXJBbmdsZSA6IHBhLmNvbmVJbm5lckFuZ2xlLFxuICAgICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogcGEuY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyR2FpbjogdHlwZW9mIG8uY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckdhaW4gOiBwYS5jb25lT3V0ZXJHYWluLFxuICAgICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogcGEuZGlzdGFuY2VNb2RlbCxcbiAgICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IHBhLm1heERpc3RhbmNlLFxuICAgICAgICAgIHJlZkRpc3RhbmNlOiB0eXBlb2Ygby5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJlZkRpc3RhbmNlIDogcGEucmVmRGlzdGFuY2UsXG4gICAgICAgICAgcm9sbG9mZkZhY3RvcjogdHlwZW9mIG8ucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnJvbGxvZmZGYWN0b3IgOiBwYS5yb2xsb2ZmRmFjdG9yLFxuICAgICAgICAgIHBhbm5pbmdNb2RlbDogdHlwZW9mIG8ucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmluZ01vZGVsIDogcGEucGFubmluZ01vZGVsXG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGlmIG9uZSBkb2Vzbid0IGFscmVhZHkgZXhpc3QuXG4gICAgICAgIHZhciBwYW5uZXIgPSBzb3VuZC5fcGFubmVyO1xuICAgICAgICBpZiAoIXBhbm5lcikge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB3ZSBoYXZlIGEgcG9zaXRpb24gdG8gc2V0dXAgdGhlIG5vZGUgd2l0aC5cbiAgICAgICAgICBpZiAoIXNvdW5kLl9wb3MpIHtcbiAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZS5cbiAgICAgICAgICBzZXR1cFBhbm5lcihzb3VuZCwgJ3NwYXRpYWwnKTtcbiAgICAgICAgICBwYW5uZXIgPSBzb3VuZC5fcGFubmVyXG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhbm5lciB2YWx1ZXMgb3IgY3JlYXRlIGEgbmV3IHBhbm5lciBpZiBub25lIGV4aXN0cy5cbiAgICAgICAgcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gcGEuY29uZUlubmVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJBbmdsZSA9IHBhLmNvbmVPdXRlckFuZ2xlO1xuICAgICAgICBwYW5uZXIuY29uZU91dGVyR2FpbiA9IHBhLmNvbmVPdXRlckdhaW47XG4gICAgICAgIHBhbm5lci5kaXN0YW5jZU1vZGVsID0gcGEuZGlzdGFuY2VNb2RlbDtcbiAgICAgICAgcGFubmVyLm1heERpc3RhbmNlID0gcGEubWF4RGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yZWZEaXN0YW5jZSA9IHBhLnJlZkRpc3RhbmNlO1xuICAgICAgICBwYW5uZXIucm9sbG9mZkZhY3RvciA9IHBhLnJvbGxvZmZGYWN0b3I7XG4gICAgICAgIHBhbm5lci5wYW5uaW5nTW9kZWwgPSBwYS5wYW5uaW5nTW9kZWw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqIFNpbmdsZSBTb3VuZCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgU291bmQgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIFNvdW5kIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5pbml0ID0gKGZ1bmN0aW9uKF9zdXBlcikge1xuICAgIHJldHVybiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFNldHVwIHVzZXItZGVmaW5lZCBkZWZhdWx0IHByb3BlcnRpZXMuXG4gICAgICBzZWxmLl9vcmllbnRhdGlvbiA9IHBhcmVudC5fb3JpZW50YXRpb247XG4gICAgICBzZWxmLl9zdGVyZW8gPSBwYXJlbnQuX3N0ZXJlbztcbiAgICAgIHNlbGYuX3BvcyA9IHBhcmVudC5fcG9zO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHBhcmVudC5fcGFubmVyQXR0cjtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlIFNvdW5kJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIF9zdXBlci5jYWxsKHRoaXMpO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfVxuICAgIH07XG4gIH0pKFNvdW5kLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogT3ZlcnJpZGUgdGhlIFNvdW5kLnJlc2V0IG1ldGhvZCB0byBjbGVhbiB1cCBwcm9wZXJ0aWVzIGZyb20gdGhlIHNwYXRpYWwgcGx1Z2luLlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIFNvdW5kIHJlc2V0IG1ldGhvZC5cbiAgICogQHJldHVybiB7U291bmR9XG4gICAqL1xuICBTb3VuZC5wcm90b3R5cGUucmVzZXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gUmVzZXQgYWxsIHNwYXRpYWwgcGx1Z2luIHByb3BlcnRpZXMgb24gdGhpcyBzb3VuZC5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBJZiBhIHN0ZXJlbyBvciBwb3NpdGlvbiB3YXMgc3BlY2lmaWVkLCBzZXQgaXQgdXAuXG4gICAgICBpZiAoc2VsZi5fc3RlcmVvKSB7XG4gICAgICAgIHBhcmVudC5zdGVyZW8oc2VsZi5fc3RlcmVvKTtcbiAgICAgIH0gZWxzZSBpZiAoc2VsZi5fcG9zKSB7XG4gICAgICAgIHBhcmVudC5wb3Moc2VsZi5fcG9zWzBdLCBzZWxmLl9wb3NbMV0sIHNlbGYuX3Bvc1syXSwgc2VsZi5faWQpO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wYW5uZXIpIHtcbiAgICAgICAgLy8gRGlzY29ubmVjdCB0aGUgcGFubmVyLlxuICAgICAgICBzZWxmLl9wYW5uZXIuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgc2VsZi5fcGFubmVyID0gdW5kZWZpbmVkO1xuICAgICAgICBwYXJlbnQuX3JlZnJlc2hCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIC8vIENvbXBsZXRlIHJlc2V0dGluZyBvZiB0aGUgc291bmQuXG4gICAgICByZXR1cm4gX3N1cGVyLmNhbGwodGhpcyk7XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLnJlc2V0KTtcblxuICAvKiogSGVscGVyIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIENyZWF0ZSBhIG5ldyBwYW5uZXIgbm9kZSBhbmQgc2F2ZSBpdCBvbiB0aGUgc291bmQuXG4gICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBTcGVjaWZpYyBzb3VuZCB0byBzZXR1cCBwYW5uaW5nIG9uLlxuICAgKiBAcGFyYW0ge1N0cmluZ30gdHlwZSBUeXBlIG9mIHBhbm5lciB0byBjcmVhdGU6ICdzdGVyZW8nIG9yICdzcGF0aWFsJy5cbiAgICovXG4gIHZhciBzZXR1cFBhbm5lciA9IGZ1bmN0aW9uKHNvdW5kLCB0eXBlKSB7XG4gICAgdHlwZSA9IHR5cGUgfHwgJ3NwYXRpYWwnO1xuXG4gICAgLy8gQ3JlYXRlIHRoZSBuZXcgcGFubmVyIG5vZGUuXG4gICAgaWYgKHR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgc291bmQuX3Bhbm5lciA9IEhvd2xlci5jdHguY3JlYXRlUGFubmVyKCk7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVJbm5lckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZUlubmVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gc291bmQuX3Bhbm5lckF0dHIuY29uZU91dGVyQW5nbGU7XG4gICAgICBzb3VuZC5fcGFubmVyLmNvbmVPdXRlckdhaW4gPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJHYWluO1xuICAgICAgc291bmQuX3Bhbm5lci5kaXN0YW5jZU1vZGVsID0gc291bmQuX3Bhbm5lckF0dHIuZGlzdGFuY2VNb2RlbDtcbiAgICAgIHNvdW5kLl9wYW5uZXIubWF4RGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5tYXhEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucmVmRGlzdGFuY2UgPSBzb3VuZC5fcGFubmVyQXR0ci5yZWZEaXN0YW5jZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucm9sbG9mZkZhY3RvciA9IHNvdW5kLl9wYW5uZXJBdHRyLnJvbGxvZmZGYWN0b3I7XG4gICAgICBzb3VuZC5fcGFubmVyLnBhbm5pbmdNb2RlbCA9IHNvdW5kLl9wYW5uZXJBdHRyLnBhbm5pbmdNb2RlbDtcblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1swXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMV0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWi5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0UG9zaXRpb24oc291bmQuX3Bvc1swXSwgc291bmQuX3Bvc1sxXSwgc291bmQuX3Bvc1syXSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblswXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25ZLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9vcmllbnRhdGlvblsyXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHNvdW5kLl9vcmllbnRhdGlvblswXSwgc291bmQuX29yaWVudGF0aW9uWzFdLCBzb3VuZC5fb3JpZW50YXRpb25bMl0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFuLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9zdGVyZW8sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgIH1cblxuICAgIHNvdW5kLl9wYW5uZXIuY29ubmVjdChzb3VuZC5fbm9kZSk7XG5cbiAgICAvLyBVcGRhdGUgdGhlIGNvbm5lY3Rpb25zLlxuICAgIGlmICghc291bmQuX3BhdXNlZCkge1xuICAgICAgc291bmQuX3BhcmVudC5wYXVzZShzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkLCB0cnVlKTtcbiAgICB9XG4gIH07XG59KSgpO1xuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEF1ZGlvTWFuYWdlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFNldHRpbmcsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTZXR0aW5nIH0gZnJvbSAnLi9wbGF0Zm9ybSc7XG5pbXBvcnQge1xuICBTVEFHRVMsXG4gIFdFQVRIRVJTLFxuICBXRUFUSEVSX0lEUyxcbiAgdHlwZSBHYW1lSGFuZGxlLFxuICB0eXBlIEdhbWVTdGF0ZSxcbiAgdHlwZSBPYnN0YWNsZUtpbmQsXG4gIHR5cGUgU3RhZ2VDb25maWcsXG4gIHR5cGUgU3RhZ2VJZCxcbiAgdHlwZSBUcmFzaEtpbmQsXG4gIHR5cGUgV2VhdGhlcklkLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IEdhbWVVSSB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgUml2ZXJXb3JsZCB9IGZyb20gJy4vd29ybGQnO1xuXG5pbnRlcmZhY2UgVHJhc2hFbnRpdHkge1xuICBraW5kOiBUcmFzaEtpbmQ7XG4gIHBvaW50czogbnVtYmVyO1xuICBtZXNoOiBUSFJFRS5Hcm91cDtcbiAgeDogbnVtYmVyO1xuICB6OiBudW1iZXI7XG4gIGJvYlBoYXNlOiBudW1iZXI7XG4gIGNvbGxlY3RlZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIE9ic3RhY2xlRW50aXR5IHtcbiAga2luZDogT2JzdGFjbGVLaW5kO1xuICBtZXNoOiBUSFJFRS5Hcm91cDtcbiAgeDogbnVtYmVyO1xuICB6OiBudW1iZXI7XG4gIHlhd09mZnNldDogbnVtYmVyO1xuICBoaXRIYWxmWDogbnVtYmVyO1xuICBoaXRIYWxmWjogbnVtYmVyO1xuICBmb2FtUGhhc2U6IG51bWJlcjtcbiAgaGl0OiBib29sZWFuO1xufVxuXG5jb25zdCBSSVZFUl9IQUxGX1dJRFRIID0gOS4wO1xuY29uc3QgRE9DS19NT09SX1ggPSA1Ljc1OyAvLyBCb2F0IGNlbnRlciBYIHdoZW4gbW9vcmVkIHJpZ2h0IGFsb25nc2lkZSB0aGUgcmlnaHQtYmFuayBwaWVyIChlZGdlIGF0IHg9Ny44KVxuY29uc3QgU0xPV0VEX1NQRUVEID0gMTEuNTtcbmNvbnN0IERFUEFSVF9EVVJBVElPTiA9IDEuNjU7IC8vIHNlY29uZHMgdG8gcHVsbCBzbW9vdGhseSBhd2F5IGZyb20gc3RhcnQgZG9ja1xuY29uc3QgRE9DS19BUFBST0FDSF9ESVNUID0gMjguMDsgLy8gbWV0ZXJzIGJlZm9yZSBnb2FsIGRvY2sgdG8gYmVnaW4gc21vb3RoIGF1dG8tZG9ja2luZ1xuY29uc3QgRE9DS19EVVJBVElPTiA9IDIuMzsgLy8gc2Vjb25kcyB0byBnbGlkZSBpbiBhbmQgbW9vciBhdCB0aGUgZ29hbCBkb2NrXG5cbmNvbnN0IFRSQVNIX1BPSU5UUzogUmVjb3JkPFRyYXNoS2luZCwgbnVtYmVyPiA9IHtcbiAgYm90dGxlOiAxMCxcbiAgY2FuOiAyMCxcbiAgdGlyZTogNTAsXG59O1xuXG5leHBvcnQgY2xhc3MgUml2ZXJHYW1lIHtcbiAgcHVibGljIHJlYWRvbmx5IHN0YXRlOiBHYW1lU3RhdGU7XG4gIHByaXZhdGUgcmVhZG9ubHkgd29ybGQ6IFJpdmVyV29ybGQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSByZWFkb25seSB1aTogR2FtZVVJO1xuXG4gIHByaXZhdGUgdHJhc2hMaXN0OiBUcmFzaEVudGl0eVtdID0gW107XG4gIHByaXZhdGUgb2JzdGFjbGVMaXN0OiBPYnN0YWNsZUVudGl0eVtdID0gW107XG5cbiAgcHJpdmF0ZSBrZXlzID0geyBsZWZ0OiBmYWxzZSwgcmlnaHQ6IGZhbHNlIH07XG4gIHByaXZhdGUgcG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJUYXJnZXRYOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBydW5uaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZXIgPSBuZXcgVEhSRUUuVGltZXIoKTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG5cbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBzbG93VGltZXIgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIG5leHRXYXZlRGlzdCA9IDI2O1xuICBwcml2YXRlIHdhdmVJbmRleCA9IDA7XG4gIHByaXZhdGUgY2FtQW5nbGUgPSAwO1xuICBwcml2YXRlIGhhc1N0YXJ0ZWRPbmNlID0gZmFsc2U7XG5cbiAgLy8gU3RhcnQgLyBHb2FsIGRvY2sgdHJhbnNpdGlvbiB0cmFja2luZ1xuICBwcml2YXRlIHN0YXJ0RG9ja1ogPSAwO1xuICBwcml2YXRlIGRlcGFydFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBkb2NrVGltZXIgPSAwO1xuICBwcml2YXRlIGRvY2tEdXJhdGlvbiA9IERPQ0tfRFVSQVRJT047XG4gIHByaXZhdGUgZG9ja1N0YXJ0RGlzdCA9IERPQ0tfQVBQUk9BQ0hfRElTVDtcbiAgcHJpdmF0ZSBkb2NrU3RhcnRYID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy53b3JsZCA9IG5ldyBSaXZlcldvcmxkKGNhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBBdWRpb01hbmFnZXIoKTtcblxuICAgIGNvbnN0IGluaXRpYWxTdGFnZSA9IFNUQUdFUy5uYXR1cmU7XG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHN0YWdlSWQ6IGluaXRpYWxTdGFnZS5pZCxcbiAgICAgIHN0YWdlTGFiZWw6IGluaXRpYWxTdGFnZS5sYWJlbCxcbiAgICAgIHdlYXRoZXJJZDogJ3N1bm55JyxcbiAgICAgIHdlYXRoZXJMYWJlbDogV0VBVEhFUlMuc3VubnkubGFiZWwsXG4gICAgICBkb2NrUGhhc2U6ICdtb29yZWRfc3RhcnQnLFxuICAgICAgY2xlYXJlZDogZmFsc2UsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZTogMCxcbiAgICAgIGhpZ2hTY29yZXM6IHsgbmF0dXJlOiAwLCByZXNpZGVudGlhbDogMCwgdXJiYW46IDAgfSxcbiAgICAgIHRpbWVCb251czogMCxcbiAgICAgIHRpbWVMZWZ0OiBpbml0aWFsU3RhZ2UudGltZUxpbWl0LFxuICAgICAgZGlzdGFuY2VSZW1haW5pbmc6IGluaXRpYWxTdGFnZS5jb3Vyc2VEaXN0YW5jZSxcbiAgICAgIHRvdGFsRGlzdGFuY2U6IGluaXRpYWxTdGFnZS5jb3Vyc2VEaXN0YW5jZSxcbiAgICAgIGNvbWJvOiAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICB0cmFzaENvbGxlY3RlZDogeyBib3R0bGU6IDAsIGNhbjogMCwgdGlyZTogMCB9LFxuICAgICAgcGxheWVyOiB7IHg6IERPQ0tfTU9PUl9YLCB6OiAwLCB2eDogMCwgc3BlZWQ6IDAsIGludnVsbjogMCB9LFxuICAgIH07XG5cbiAgICB0aGlzLnVpID0gbmV3IEdhbWVVSSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfSxcbiAgICAgIG9uUmV0cnk6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9LFxuICAgICAgb25OZXh0U3RhZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaSgpO1xuICAgICAgICBjb25zdCBuZXh0U3RhZ2U6IFN0YWdlSWQgPSB0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnID8gJ3Jlc2lkZW50aWFsJyA6ICd1cmJhbic7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2UobmV4dFN0YWdlKTtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfSxcbiAgICAgIG9uUmV0dXJuVG9UaXRsZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpKCk7XG4gICAgICAgIHRoaXMucmV0dXJuVG9UaXRsZSgpO1xuICAgICAgfSxcbiAgICAgIG9uU2VsZWN0U3RhZ2U6IChzdGFnZUlkOiBTdGFnZUlkKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RTdGFnZShzdGFnZUlkKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkKG11dGVkKTtcbiAgICAgICAgdm9pZCBzYXZlU2V0dGluZygnbXV0ZWQnLCBtdXRlZCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kSW5wdXRzKGNhbnZhcyk7XG4gICAgdGhpcy5iaW5kTGlmZWN5Y2xlKGNhbnZhcyk7XG4gIH1cblxuICBwcml2YXRlIGdldFN0YWdlQ29uZmlnKCk6IFN0YWdlQ29uZmlnIHtcbiAgICByZXR1cm4gU1RBR0VTW3RoaXMuc3RhdGUuc3RhZ2VJZF07XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCB0aGlzLndvcmxkLmxvYWRBc3NldHMoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcGVyLXN0YWdlIGhpZ2ggc2NvcmVzICYgbXV0ZSBzdGF0ZSBhc3luY2hyb25vdXNseSB3aXRob3V0IGJsb2NraW5nIGJvb3RcbiAgICB2b2lkIFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmUnLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmVfcmVzaWRlbnRpYWwnLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPG51bWJlcj4oJ2hpZ2hfc2NvcmVfdXJiYW4nLCAwKSxcbiAgICAgIGxvYWRTZXR0aW5nPGJvb2xlYW4+KCdtdXRlZCcsIGZhbHNlKSxcbiAgICBdKS50aGVuKChbYmVzdE5hdHVyZSwgYmVzdFJlc2lkZW50aWFsLCBiZXN0VXJiYW4sIG11dGVkXSkgPT4ge1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0TmF0dXJlKSAmJiBiZXN0TmF0dXJlID4gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLm5hdHVyZSkge1xuICAgICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZXMubmF0dXJlID0gYmVzdE5hdHVyZTtcbiAgICAgIH1cbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoYmVzdFJlc2lkZW50aWFsKSAmJiBiZXN0UmVzaWRlbnRpYWwgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZXMucmVzaWRlbnRpYWwpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLnJlc2lkZW50aWFsID0gYmVzdFJlc2lkZW50aWFsO1xuICAgICAgfVxuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShiZXN0VXJiYW4pICYmIGJlc3RVcmJhbiA+IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy51cmJhbikge1xuICAgICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZXMudXJiYW4gPSBiZXN0VXJiYW47XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuaGlnaFNjb3Jlc1t0aGlzLnN0YXRlLnN0YWdlSWRdO1xuICAgICAgdGhpcy5hdWRpby5zZXRNdXRlZChCb29sZWFuKG11dGVkKSk7XG4gICAgICB0aGlzLnVpLnNldE11dGVkKEJvb2xlYW4obXV0ZWQpKTtcbiAgICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICAgIH0pO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoe1xuICAgICAgaGlnaF9zY29yZTogdGhpcy5zdGF0ZS5oaWdoU2NvcmVzLm5hdHVyZSxcbiAgICAgIGhpZ2hfc2NvcmVfcmVzaWRlbnRpYWw6IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy5yZXNpZGVudGlhbCxcbiAgICAgIGhpZ2hfc2NvcmVfdXJiYW46IHRoaXMuc3RhdGUuaGlnaFNjb3Jlcy51cmJhbixcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICB9KSk7XG5cbiAgICB0aGlzLnNldHVwVGl0bGVTY2VuZSgpO1xuICAgIHRoaXMud29ybGQucmVzaXplKCk7XG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gICAgdGhpcy5ydW5uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmxvb3AocGVyZm9ybWFuY2Uubm93KCkpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFN0YWdlKHN0YWdlSWQ6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBTVEFHRVNbc3RhZ2VJZF07XG4gICAgdGhpcy5zdGF0ZS5zdGFnZUlkID0gc3RhZ2VJZDtcbiAgICB0aGlzLnN0YXRlLnN0YWdlTGFiZWwgPSBjZmcubGFiZWw7XG4gICAgdGhpcy5zdGF0ZS50b3RhbERpc3RhbmNlID0gY2ZnLmNvdXJzZURpc3RhbmNlO1xuICAgIHRoaXMuc3RhdGUuaGlnaFNjb3JlID0gdGhpcy5zdGF0ZS5oaWdoU2NvcmVzW3N0YWdlSWRdO1xuXG4gICAgaWYgKHRoaXMud29ybGQubW9kZWxzKSB7XG4gICAgICB0aGlzLndvcmxkLnNldFN0YWdlKHN0YWdlSWQpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc2V0dXBUaXRsZVNjZW5lKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFdlYXRoZXIod2VhdGhlcklkOiBXZWF0aGVySWQpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLndlYXRoZXJJZCA9IHdlYXRoZXJJZDtcbiAgICB0aGlzLnN0YXRlLndlYXRoZXJMYWJlbCA9IFdFQVRIRVJTW3dlYXRoZXJJZF0ubGFiZWw7XG4gICAgdGhpcy53b3JsZC5zZXRXZWF0aGVyKHdlYXRoZXJJZCk7XG4gICAgdGhpcy5hdWRpby5zZXRSYWluQW1iaWVuY2Uod2VhdGhlcklkID09PSAncmFpbicpO1xuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBwaWNrUmFuZG9tV2VhdGhlcigpOiBXZWF0aGVySWQge1xuICAgIGlmICghdGhpcy5oYXNTdGFydGVkT25jZSkge1xuICAgICAgdGhpcy5oYXNTdGFydGVkT25jZSA9IHRydWU7XG4gICAgICByZXR1cm4gV0VBVEhFUl9JRFNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogV0VBVEhFUl9JRFMubGVuZ3RoKV07XG4gICAgfVxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBXRUFUSEVSX0lEUy5maWx0ZXIoKGlkKSA9PiBpZCAhPT0gdGhpcy5zdGF0ZS53ZWF0aGVySWQpO1xuICAgIHJldHVybiBjYW5kaWRhdGVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKV07XG4gIH1cblxuICBwdWJsaWMgcmV0dXJuVG9UaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zZXRXZWF0aGVyKCdzdW5ueScpO1xuICAgIHRoaXMuc2V0dXBUaXRsZVNjZW5lKCk7XG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0SGFuZGxlKCk6IEdhbWVIYW5kbGUge1xuICAgIHJldHVybiB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMud29ybGQucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0U3RhZ2U6IChzdGFnZUlkOiBTdGFnZUlkKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0U3RhZ2Uoc3RhZ2VJZCk7XG4gICAgICB9LFxuICAgICAgc2V0V2VhdGhlcjogKHdlYXRoZXJJZDogV2VhdGhlcklkKSA9PiB7XG4gICAgICAgIHRoaXMuc2V0V2VhdGhlcih3ZWF0aGVySWQpO1xuICAgICAgfSxcbiAgICAgIG1vdmVUb1RyYXNoOiAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG5lYXJlc3QgPSB0aGlzLnRyYXNoTGlzdFxuICAgICAgICAgIC5maWx0ZXIoKHQpID0+ICF0LmNvbGxlY3RlZCAmJiB0LnogPCAxKVxuICAgICAgICAgIC5zb3J0KChhLCBiKSA9PiBiLnogLSBhLnopWzBdO1xuICAgICAgICBpZiAoIW5lYXJlc3QpIHJldHVybiBmYWxzZTtcbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIueCA9IG5lYXJlc3QueDtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9LFxuICAgICAgbW92ZVRvR29hbDogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIGZvciAoY29uc3Qgb2JzIG9mIHRoaXMub2JzdGFjbGVMaXN0KSB7XG4gICAgICAgICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZShvYnMubWVzaCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMub2JzdGFjbGVMaXN0ID0gW107XG4gICAgICAgICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgICAgICAgY29uc3QgZ29hbE9mZnNldCA9IDI2O1xuICAgICAgICAgIHRoaXMud29ybGQuc2V0U2Nyb2xsRGlzdGFuY2UodGhpcy5nZXRTdGFnZUNvbmZpZygpLmNvdXJzZURpc3RhbmNlIC0gZ29hbE9mZnNldCk7XG4gICAgICAgICAgdGhpcy5jYW1BbmdsZSA9IDA7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5kb2NrUGhhc2UgPSAnY3J1aXNpbmcnO1xuICAgICAgICAgIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPSBnb2FsT2Zmc2V0O1xuICAgICAgICAgIHRoaXMuc3RhdGUucGxheWVyLnNwZWVkID0gdGhpcy5nZXRTdGFnZUNvbmZpZygpLmJhc2VTcGVlZDtcbiAgICAgICAgICBjb25zdCBkb2NrID0gdGhpcy53b3JsZC5lbnN1cmVHb2FsRG9jaygpO1xuICAgICAgICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKGRvY2ssIC1nb2FsT2Zmc2V0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckVudGl0aWVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRyYXNoTGlzdCkge1xuICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUodC5tZXNoKTtcbiAgICB9XG4gICAgdGhpcy50cmFzaExpc3QgPSBbXTtcbiAgICBmb3IgKGNvbnN0IG9icyBvZiB0aGlzLm9ic3RhY2xlTGlzdCkge1xuICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUob2JzLm1lc2gpO1xuICAgIH1cbiAgICB0aGlzLm9ic3RhY2xlTGlzdCA9IFtdO1xuICAgIHRoaXMud29ybGQuaGlkZVN0YXJ0RG9jaygpO1xuICAgIHRoaXMud29ybGQuaGlkZUdvYWxEb2NrKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwVGl0bGVTY2VuZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRW50aXRpZXMoKTtcbiAgICB0aGlzLndvcmxkLnNldFN0YWdlKHRoaXMuc3RhdGUuc3RhZ2VJZCk7XG4gICAgdGhpcy53b3JsZC5zZXRTY3JvbGxEaXN0YW5jZSgwKTtcbiAgICB0aGlzLnN0YXJ0RG9ja1ogPSAwO1xuICAgIGNvbnN0IHN0YXJ0RG9jayA9IHRoaXMud29ybGQuZW5zdXJlU3RhcnREb2NrKCk7XG4gICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooc3RhcnREb2NrLCAwKTtcbiAgICB0aGlzLnN0YXRlLmRvY2tQaGFzZSA9ICdtb29yZWRfc3RhcnQnO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLnggPSBET0NLX01PT1JfWDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zcGVlZCA9IDA7XG5cbiAgICAvLyBQbGFjZSBhIGNoZWVyZnVsIHByZXZpZXcgY2x1c3RlciBvbiB0aGUgbGVmdC9jZW50ZXIgY2hhbm5lbCAoY2xlYXIgb2YgdGhlIHJpZ2h0LWJhbmsgc3RhcnQgZG9jaylcbiAgICBjb25zdCBwcmV2aWV3OiBBcnJheTxbVHJhc2hLaW5kLCBudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgWydib3R0bGUnLCAtMy40LCAtMThdLFxuICAgICAgWydjYW4nLCAtMC42LCAtMjddLFxuICAgICAgWyd0aXJlJywgMS44LCAtMzZdLFxuICAgICAgWydib3R0bGUnLCAtNC41LCAtNDddLFxuICAgICAgWydjYW4nLCAwLjgsIC01OF0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtraW5kLCB4LCB6XSBvZiBwcmV2aWV3KSB7XG4gICAgICB0aGlzLmFkZFRyYXNoKGtpbmQsIHgsIHopO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5zdGFnZUlkID09PSAndXJiYW4nKSB7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdicmlkZ2VfcGllcicsIC01LjIsIC0zNSk7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdtb29yZWRfYmFyZ2UnLCAtMS4wLCAtNTQpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zdGFnZUlkID09PSAncmVzaWRlbnRpYWwnKSB7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdicmlkZ2VfcGllcicsIC01LjQsIC0zNik7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdyaXZlcl9idW95JywgLTEuMiwgLTUyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgncm9ja19yZWVmJywgLTUuOCwgLTM0KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ3NhbmRiYXInLCAtMS44LCAtNTYpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydFJ1bigpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSB0aGlzLmdldFN0YWdlQ29uZmlnKCk7XG4gICAgdGhpcy5jbGVhckVudGl0aWVzKCk7XG4gICAgY29uc3Qgd2VhdGhlcklkID0gdGhpcy5waWNrUmFuZG9tV2VhdGhlcigpO1xuICAgIHRoaXMuc3RhdGUud2VhdGhlcklkID0gd2VhdGhlcklkO1xuICAgIHRoaXMuc3RhdGUud2VhdGhlckxhYmVsID0gV0VBVEhFUlNbd2VhdGhlcklkXS5sYWJlbDtcbiAgICB0aGlzLndvcmxkLnNldFN0YWdlKHRoaXMuc3RhdGUuc3RhZ2VJZCk7XG4gICAgdGhpcy53b3JsZC5zZXRXZWF0aGVyKHdlYXRoZXJJZCk7XG4gICAgdGhpcy5hdWRpby5zZXRSYWluQW1iaWVuY2Uod2VhdGhlcklkID09PSAncmFpbicpO1xuICAgIHRoaXMud29ybGQuc2V0U2Nyb2xsRGlzdGFuY2UoMCk7XG4gICAgdGhpcy5zdGFydERvY2taID0gMDtcbiAgICBjb25zdCBzdGFydERvY2sgPSB0aGlzLndvcmxkLmVuc3VyZVN0YXJ0RG9jaygpO1xuICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKHN0YXJ0RG9jaywgMCk7XG5cbiAgICB0aGlzLmNhbUFuZ2xlID0gMDtcbiAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi5zZXQoMi40LCA1LjcsIDEwLjgpO1xuICAgIHRoaXMud29ybGQuY2FtZXJhLmxvb2tBdCgyLjQsIDEuMiwgLTEyKTtcblxuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuZG9ja1BoYXNlID0gJ2RlcGFydGluZyc7XG4gICAgdGhpcy5zdGF0ZS5jbGVhcmVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IDA7XG4gICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSB0aGlzLnN0YXRlLmhpZ2hTY29yZXNbdGhpcy5zdGF0ZS5zdGFnZUlkXTtcbiAgICB0aGlzLnN0YXRlLnRpbWVCb251cyA9IDA7XG4gICAgdGhpcy5zdGF0ZS50aW1lTGVmdCA9IGNmZy50aW1lTGltaXQ7XG4gICAgdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyA9IGNmZy5jb3Vyc2VEaXN0YW5jZTtcbiAgICB0aGlzLnN0YXRlLnRvdGFsRGlzdGFuY2UgPSBjZmcuY291cnNlRGlzdGFuY2U7XG4gICAgdGhpcy5zdGF0ZS5jb21ibyA9IDA7XG4gICAgdGhpcy5zdGF0ZS5saXZlcyA9IDM7XG4gICAgdGhpcy5zdGF0ZS50cmFzaENvbGxlY3RlZCA9IHsgYm90dGxlOiAwLCBjYW46IDAsIHRpcmU6IDAgfTtcbiAgICB0aGlzLnN0YXRlLnBsYXllciA9IHsgeDogRE9DS19NT09SX1gsIHo6IDAsIHZ4OiAwLCBzcGVlZDogMCwgaW52dWxuOiAwIH07XG5cbiAgICB0aGlzLmRlcGFydFRpbWVyID0gMDtcbiAgICB0aGlzLmRvY2tUaW1lciA9IDA7XG4gICAgdGhpcy5zbG93VGltZXIgPSAwO1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy53YXZlSW5kZXggPSAwO1xuICAgIHRoaXMubmV4dFdhdmVEaXN0ID0gMzQ7XG4gICAgdGhpcy5wb2ludGVyQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludGVyVGFyZ2V0WCA9IG51bGw7XG5cbiAgICAvLyBTZWVkIHdlbGNvbWluZyBsaW5lIG9mIHRyYXNoIHN0YXJ0aW5nIGZhciBlbm91Z2ggYWhlYWQgZm9yIGEgY2xlYW4gZG9jayBkZXBhcnR1cmVcbiAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCAxLjIsIC00MCk7XG4gICAgdGhpcy5hZGRUcmFzaCgnYm90dGxlJywgLTAuOCwgLTQ5KTtcbiAgICB0aGlzLmFkZFRyYXNoKCdjYW4nLCAtMi42LCAtNTgpO1xuICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIDIuNCwgLTcyKTtcbiAgICB0aGlzLmFkZFRyYXNoKCd0aXJlJywgMy44LCAtODYpO1xuICAgIGlmICh0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICd1cmJhbicpIHtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ3JpdmVyX2J1b3knLCAtMy42LCAtODgpO1xuICAgICAgdGhpcy5hZGRUcmFzaCgnY2FuJywgMS40LCAtMTA0KTtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ21vb3JlZF9iYXJnZScsIDMuMiwgLTExOCk7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdicmlkZ2VfcGllcicsIC0zLjQsIC0xNDApO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zdGFnZUlkID09PSAncmVzaWRlbnRpYWwnKSB7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdyaXZlcl9idW95JywgLTMuNiwgLTkwKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIDEuNiwgLTEwNik7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKCdicmlkZ2VfcGllcicsIDMuNCwgLTEyMik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWRkT2JzdGFjbGUoJ3JvY2tfcmVlZicsIC0zLjgsIC05MCk7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdjYW4nLCAxLjYsIC0xMDYpO1xuICAgICAgdGhpcy5hZGRPYnN0YWNsZSgnc2FuZGJhcicsIDMuNSwgLTEyMik7XG4gICAgfVxuICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIC0yLjgsIC0xMjQpO1xuXG4gICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGFkZFRyYXNoKGtpbmQ6IFRyYXNoS2luZCwgeDogbnVtYmVyLCB6OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBtZXNoID0gdGhpcy53b3JsZC5jcmVhdGVUcmFzaE1lc2goa2luZCk7XG4gICAgbWVzaC5wb3NpdGlvbi5zZXQodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoeikgKyB4LCAwLjA2LCB6KTtcbiAgICB0aGlzLnRyYXNoTGlzdC5wdXNoKHtcbiAgICAgIGtpbmQsXG4gICAgICBwb2ludHM6IFRSQVNIX1BPSU5UU1traW5kXSxcbiAgICAgIG1lc2gsXG4gICAgICB4LFxuICAgICAgeixcbiAgICAgIGJvYlBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBjb2xsZWN0ZWQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRPYnN0YWNsZShraW5kOiBPYnN0YWNsZUtpbmQsIHg6IG51bWJlciwgejogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbWVzaCA9IHRoaXMud29ybGQuY3JlYXRlT2JzdGFjbGVNZXNoKGtpbmQpO1xuICAgIGxldCB5YXdPZmZzZXQgPSAwO1xuICAgIGlmIChraW5kID09PSAncm9ja19yZWVmJykge1xuICAgICAgeWF3T2Zmc2V0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC42NTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgeWF3T2Zmc2V0ID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDAgOiBNYXRoLlBJO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ3JpdmVyX2J1b3knKSB7XG4gICAgICB5YXdPZmZzZXQgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgfSBlbHNlIGlmIChraW5kID09PSAnbW9vcmVkX2JhcmdlJykge1xuICAgICAgeWF3T2Zmc2V0ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4xNDtcbiAgICB9XG4gICAgbWVzaC5wb3NpdGlvbi5zZXQodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoeikgKyB4LCAwLCB6KTtcbiAgICBtZXNoLnJvdGF0aW9uLnkgPSB0aGlzLndvcmxkLmdldFJpdmVyWWF3KHopICsgeWF3T2Zmc2V0O1xuXG4gICAgbGV0IGhpdEhhbGZYID0gMi4xO1xuICAgIGxldCBoaXRIYWxmWiA9IDIuNDU7XG4gICAgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgaGl0SGFsZlggPSAyLjM7XG4gICAgICBoaXRIYWxmWiA9IDMuMDtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdicmlkZ2VfcGllcicpIHtcbiAgICAgIGhpdEhhbGZYID0gMS45NTtcbiAgICAgIGhpdEhhbGZaID0gMi41NTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdyaXZlcl9idW95Jykge1xuICAgICAgaGl0SGFsZlggPSAxLjY1O1xuICAgICAgaGl0SGFsZlogPSAxLjY1O1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ21vb3JlZF9iYXJnZScpIHtcbiAgICAgIGhpdEhhbGZYID0gMi4wNTtcbiAgICAgIGhpdEhhbGZaID0gMi44NTtcbiAgICB9XG5cbiAgICB0aGlzLm9ic3RhY2xlTGlzdC5wdXNoKHtcbiAgICAgIGtpbmQsXG4gICAgICBtZXNoLFxuICAgICAgeCxcbiAgICAgIHosXG4gICAgICB5YXdPZmZzZXQsXG4gICAgICBoaXRIYWxmWCxcbiAgICAgIGhpdEhhbGZaLFxuICAgICAgZm9hbVBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICBoaXQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRXYXZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLmRpc3RhbmNlUmVtYWluaW5nIDwgMTY1KSByZXR1cm47XG5cbiAgICB0aGlzLndhdmVJbmRleCsrO1xuICAgIGNvbnN0IHNwYXduWiA9IC0xMjY7XG5cbiAgICBjb25zdCBsYW5lcyA9IFstNi42LCAtMy4zLCAwLCAzLjMsIDYuNl07XG4gICAgY29uc3QgaXNVcmJhbiA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJztcbiAgICBjb25zdCBvYnN0YWNsZUNvdW50ID0gaXNVcmJhblxuICAgICAgPyB0aGlzLndhdmVJbmRleCAlIDIgPT09IDBcbiAgICAgICAgPyAyXG4gICAgICAgIDogMVxuICAgICAgOiB0aGlzLndhdmVJbmRleCAlIDMgPT09IDBcbiAgICAgICAgPyAyXG4gICAgICAgIDogMTtcbiAgICBjb25zdCB1c2VkTGFuZXMgPSBuZXcgU2V0PG51bWJlcj4oKTtcblxuICAgIGNvbnN0IHByaW1hcnlPYnM6IE9ic3RhY2xlS2luZCA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ25hdHVyZScgPyAncm9ja19yZWVmJyA6ICdicmlkZ2VfcGllcic7XG4gICAgY29uc3Qgc2Vjb25kYXJ5T2JzOiBPYnN0YWNsZUtpbmQgPSB0aGlzLnN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnID8gJ3NhbmRiYXInIDogJ3JpdmVyX2J1b3knO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBvYnN0YWNsZUNvdW50OyBpKyspIHtcbiAgICAgIGxldCBsYW5lSWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogbGFuZXMubGVuZ3RoKTtcbiAgICAgIGxldCB0cmllcyA9IDA7XG4gICAgICB3aGlsZSAoXG4gICAgICAgICh1c2VkTGFuZXMuaGFzKGxhbmVJZHgpIHx8XG4gICAgICAgICAgKGkgPiAwICYmICh1c2VkTGFuZXMuaGFzKGxhbmVJZHggLSAxKSB8fCB1c2VkTGFuZXMuaGFzKGxhbmVJZHggKyAxKSkpKSAmJlxuICAgICAgICB0cmllcyA8IDEwXG4gICAgICApIHtcbiAgICAgICAgbGFuZUlkeCA9IChsYW5lSWR4ICsgMSkgJSBsYW5lcy5sZW5ndGg7XG4gICAgICAgIHRyaWVzKys7XG4gICAgICB9XG4gICAgICB1c2VkTGFuZXMuYWRkKGxhbmVJZHgpO1xuICAgICAgbGV0IGtpbmQ6IE9ic3RhY2xlS2luZDtcbiAgICAgIGlmIChpc1VyYmFuKSB7XG4gICAgICAgIGNvbnN0IHVyYmFuUG9vbDogT2JzdGFjbGVLaW5kW10gPSBbJ2JyaWRnZV9waWVyJywgJ21vb3JlZF9iYXJnZScsICdyaXZlcl9idW95J107XG4gICAgICAgIGtpbmQgPSB1cmJhblBvb2xbKHRoaXMud2F2ZUluZGV4ICsgaSArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDIpKSAlIHVyYmFuUG9vbC5sZW5ndGhdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAga2luZCA9XG4gICAgICAgICAgKHRoaXMud2F2ZUluZGV4ICsgaSkgJSAyID09PSAwXG4gICAgICAgICAgICA/IE1hdGgucmFuZG9tKCkgPCAwLjY1XG4gICAgICAgICAgICAgID8gc2Vjb25kYXJ5T2JzXG4gICAgICAgICAgICAgIDogcHJpbWFyeU9ic1xuICAgICAgICAgICAgOiBNYXRoLnJhbmRvbSgpIDwgMC42NVxuICAgICAgICAgICAgICA/IHByaW1hcnlPYnNcbiAgICAgICAgICAgICAgOiBzZWNvbmRhcnlPYnM7XG4gICAgICB9XG4gICAgICBjb25zdCBqaXR0ZXIgPSBraW5kID09PSAnc2FuZGJhcicgfHwga2luZCA9PT0gJ2JyaWRnZV9waWVyJyB8fCBraW5kID09PSAnbW9vcmVkX2JhcmdlJyA/IDAuNDUgOiAwLjc1O1xuICAgICAgY29uc3Qgb3ggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAobGFuZXNbbGFuZUlkeF0gKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBqaXR0ZXIsIC03LjIsIDcuMik7XG4gICAgICB0aGlzLmFkZE9ic3RhY2xlKGtpbmQsIG94LCBzcGF3blogLSBpICogNi41KTtcbiAgICB9XG5cbiAgICBjb25zdCBvcGVuTGFuZXMgPSBsYW5lcy5tYXAoKF8sIGlkeCkgPT4gaWR4KS5maWx0ZXIoKGlkeCkgPT4gIXVzZWRMYW5lcy5oYXMoaWR4KSk7XG4gICAgY29uc3QgdHJhc2hMYW5lSWR4ID0gb3BlbkxhbmVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIG9wZW5MYW5lcy5sZW5ndGgpXTtcbiAgICBjb25zdCBiYXNlWCA9IGxhbmVzW3RyYXNoTGFuZUlkeF07XG4gICAgY29uc3QgZHJpZnQgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyLjI7XG5cbiAgICBjb25zdCByb2xsID0gTWF0aC5yYW5kb20oKTtcbiAgICBpZiAocm9sbCA8IDAuMjQpIHtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCwgLTguMiwgOC4yKSwgc3Bhd25aICsgMTIpO1xuICAgICAgdGhpcy5hZGRUcmFzaCgndGlyZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0ICogMC42LCAtOC4yLCA4LjIpLCBzcGF3blogKyAyKTtcbiAgICB9IGVsc2UgaWYgKHJvbGwgPCAwLjYyKSB7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVggLSAxLjIsIC04LjIsIDguMiksIHNwYXduWiArIDE0KTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCwgLTguMiwgOC4yKSwgc3Bhd25aICsgNSk7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdjYW4nLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVggKyAxLjIsIC04LjIsIDguMiksIHNwYXduWiAtIDQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFkZFRyYXNoKCdib3R0bGUnLCBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoYmFzZVgsIC04LjIsIDguMiksIHNwYXduWiArIDExKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2JvdHRsZScsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0ICogMC41LCAtOC4yLCA4LjIpLCBzcGF3blogKyAyKTtcbiAgICAgIHRoaXMuYWRkVHJhc2goJ2NhbicsIFRIUkVFLk1hdGhVdGlscy5jbGFtcChiYXNlWCArIGRyaWZ0LCAtOC4yLCA4LjIpLCBzcGF3blogLSA3KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkQXhpcygpOiBudW1iZXIge1xuICAgIGlmICghbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm4gMDtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgbGV0IGF4aXMgPSAwO1xuICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzBdIHx8IDApID4gMC4xOCkge1xuICAgICAgICBheGlzID0gcGFkLmF4ZXNbMF07XG4gICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkge1xuICAgICAgICBheGlzID0gLTE7XG4gICAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkge1xuICAgICAgICBheGlzID0gMTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnICYmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s5XT8ucHJlc3NlZCkpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICB9XG4gICAgICBpZiAoYXhpcyAhPT0gMCkgcmV0dXJuIGF4aXM7XG4gICAgfVxuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpbkdvYWxEb2NraW5nKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuZG9ja1BoYXNlID0gJ2RvY2tpbmcnO1xuICAgIHRoaXMuZG9ja1RpbWVyID0gMDtcbiAgICB0aGlzLmRvY2tTdGFydERpc3QgPSBNYXRoLm1heCgwLjUsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpO1xuICAgIHRoaXMuZG9ja1N0YXJ0WCA9IHRoaXMuc3RhdGUucGxheWVyLng7XG4gICAgdGhpcy5kb2NrRHVyYXRpb24gPSBNYXRoLm1heCgxLjI1LCAodGhpcy5kb2NrU3RhcnREaXN0IC8gRE9DS19BUFBST0FDSF9ESVNUKSAqIERPQ0tfRFVSQVRJT04pO1xuICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucG9pbnRlclRhcmdldFggPSBudWxsO1xuXG4gICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgY29uc3QgZG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0Wihkb2NrLCAtdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyk7XG5cbiAgICBjb25zdCBib2F0V29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCkgKyB0aGlzLnN0YXRlLnBsYXllci54O1xuICAgIGNvbnN0IHNjcmVlbiA9IHRoaXMud29ybGQucHJvamVjdFRvU2NyZWVuKG5ldyBUSFJFRS5WZWN0b3IzKGJvYXRXb3JsZFgsIDIuNSwgMCkpO1xuICAgIHRoaXMudWkuc3Bhd25Qb3B1cCh7XG4gICAgICB0ZXh0OiAnXHU4MjM5XHU3NzQwXHUzMDREXHU1ODM0XHUzMDc4XHU3NzQwXHU1Q0I4XHVGRjAxJyxcbiAgICAgIGtpbmQ6ICdkb2NrJyxcbiAgICAgIHNjcmVlblg6IHNjcmVlbi54LFxuICAgICAgc2NyZWVuWTogc2NyZWVuLnksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICBjb25zdCBiYXNlU3BlZWQgPSB0aGlzLmdldFN0YWdlQ29uZmlnKCkuYmFzZVNwZWVkO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCAwLCBET0NLX01PT1JfWCwgNS41KTtcbiAgICAgIGNvbnN0IHN0YXJ0RG9jayA9IHRoaXMud29ybGQuZW5zdXJlU3RhcnREb2NrKCk7XG4gICAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0WihzdGFydERvY2ssIDApO1xuXG4gICAgICBjb25zdCBjZW50ZXJYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCk7XG4gICAgICBjb25zdCByaXZlcllhdyA9IHRoaXMud29ybGQuZ2V0Uml2ZXJZYXcoMCk7XG4gICAgICB0aGlzLndvcmxkLmJvYXRHcm91cC5wb3NpdGlvbi5zZXQoXG4gICAgICAgIGNlbnRlclggKyBET0NLX01PT1JfWCxcbiAgICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4yKSAqIDAuMDYsXG4gICAgICAgIDAsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24uc2V0KFxuICAgICAgICBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjkpICogMC4wMjIsXG4gICAgICAgIHJpdmVyWWF3LFxuICAgICAgICBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAxLjcpICogMC4wMjUsXG4gICAgICApO1xuXG4gICAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50cmFzaExpc3QpIHtcbiAgICAgICAgdC56ICs9IDUuNSAqIGR0O1xuICAgICAgICBpZiAodC56ID4gMTQpIHQueiAtPSA3NDtcbiAgICAgICAgdC5tZXNoLnBvc2l0aW9uLnNldChcbiAgICAgICAgICB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCh0LnopICsgdC54LFxuICAgICAgICAgIDAuMDYgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzICsgdC5ib2JQaGFzZSkgKiAwLjA4LFxuICAgICAgICAgIHQueixcbiAgICAgICAgKTtcbiAgICAgICAgdC5tZXNoLnJvdGF0aW9uLnkgKz0gZHQgKiAwLjg7XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IG9icyBvZiB0aGlzLm9ic3RhY2xlTGlzdCkge1xuICAgICAgICB0aGlzLnVwZGF0ZU9ic3RhY2xlVHJhbnNmb3JtKG9icyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGNhbVggPSBjZW50ZXJYICsgMi40ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC4zNSkgKiAwLjQ1O1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24uc2V0KGNhbVgsIDUuNywgMTAuOCk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5sb29rQXQoY2VudGVyWCArIDIuOCwgMS4zLCAtMTApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuY2xlYXJlZCkge1xuICAgICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCAwLCBET0NLX01PT1JfWCwgNS4yKTtcbiAgICAgICAgY29uc3QgZ29hbERvY2sgPSB0aGlzLndvcmxkLmVuc3VyZUdvYWxEb2NrKCk7XG4gICAgICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKGdvYWxEb2NrLCAwKTtcblxuICAgICAgICBjb25zdCBjZW50ZXJYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCk7XG4gICAgICAgIGNvbnN0IHJpdmVyWWF3ID0gdGhpcy53b3JsZC5nZXRSaXZlcllhdygwKTtcbiAgICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucG9zaXRpb24uc2V0KFxuICAgICAgICAgIGNlbnRlclggKyBET0NLX01PT1JfWCxcbiAgICAgICAgICBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEpICogMC4wNixcbiAgICAgICAgICAwLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLndvcmxkLmJvYXRHcm91cC5yb3RhdGlvbi5zZXQoXG4gICAgICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS44KSAqIDAuMDIsXG4gICAgICAgICAgcml2ZXJZYXcsXG4gICAgICAgICAgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMS42KSAqIDAuMDIyLFxuICAgICAgICApO1xuXG4gICAgICAgIGNvbnN0IHRhcmdldEFuZ2xlID0gTWF0aC5hdGFuKHRoaXMud29ybGQuZ2V0Uml2ZXJTbG9wZSgwKSkgKiAwLjU1O1xuICAgICAgICB0aGlzLmNhbUFuZ2xlICs9ICh0YXJnZXRBbmdsZSAtIHRoaXMuY2FtQW5nbGUpICogTWF0aC5taW4oMSwgZHQgKiAzLjUpO1xuICAgICAgICBjb25zdCBjYW1UYXJnZXRYID0gY2VudGVyWCArIDEuOCAtIE1hdGguc2luKHRoaXMuY2FtQW5nbGUpICogMTIuMjtcbiAgICAgICAgY29uc3QgY2FtVGFyZ2V0WiA9IE1hdGguY29zKHRoaXMuY2FtQW5nbGUpICogMTIuMjtcbiAgICAgICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueCArPSAoY2FtVGFyZ2V0WCAtIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLngpICogTWF0aC5taW4oMSwgZHQgKiA0KTtcbiAgICAgICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueSArPSAoNi4xIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDQpO1xuICAgICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi56ICs9IChjYW1UYXJnZXRaIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueikgKiBNYXRoLm1pbigxLCBkdCAqIDQpO1xuICAgICAgICB0aGlzLndvcmxkLmNhbWVyYS5sb29rQXQoY2VudGVyWCArIDIuNCwgMS41LCAtNSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy53b3JsZC51cGRhdGVFbnZpcm9ubWVudChkdCwgNC41LCB0aGlzLnN0YXRlLnBsYXllci54KTtcbiAgICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICAgIGNvbnN0IHJpdmVyWWF3ID0gdGhpcy53b3JsZC5nZXRSaXZlcllhdygwKTtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnBvc2l0aW9uLnNldChcbiAgICAgICAgY2VudGVyWCArIHRoaXMuc3RhdGUucGxheWVyLngsXG4gICAgICAgIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuNCkgKiAwLjA4LFxuICAgICAgICAwLFxuICAgICAgKTtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnogKj0gMC45MjtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnkgKz0gKHJpdmVyWWF3IC0gdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDQpO1xuXG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGguYXRhbih0aGlzLndvcmxkLmdldFJpdmVyU2xvcGUoMCkpICogMC41NTtcbiAgICAgIHRoaXMuY2FtQW5nbGUgKz0gKHRhcmdldEFuZ2xlIC0gdGhpcy5jYW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDMuNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi5zZXQoXG4gICAgICAgIGNlbnRlclggKyB0aGlzLnN0YXRlLnBsYXllci54ICogMC40MiAtIE1hdGguc2luKHRoaXMuY2FtQW5nbGUpICogMTEuNCxcbiAgICAgICAgNi4zLFxuICAgICAgICBNYXRoLmNvcyh0aGlzLmNhbUFuZ2xlKSAqIDExLjQsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKC0xOCkgKiAwLjUgKyBjZW50ZXJYICogMC41LCAxLjAsIC0xNSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gLS0tIEFjdGl2ZSBHYW1lcGxheSAoZGVwYXJ0aW5nIC0+IGNydWlzaW5nIC0+IGRvY2tpbmcpIC0tLVxuICAgIGNvbnN0IHAgPSB0aGlzLnN0YXRlLnBsYXllcjtcbiAgICBpZiAocC5pbnZ1bG4gPiAwKSBwLmludnVsbiA9IE1hdGgubWF4KDAsIHAuaW52dWxuIC0gZHQpO1xuICAgIGlmICh0aGlzLnNsb3dUaW1lciA+IDApIHRoaXMuc2xvd1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zbG93VGltZXIgLSBkdCk7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmRvY2tQaGFzZSA9PT0gJ2RvY2tpbmcnKSB7XG4gICAgICB0aGlzLmRvY2tUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IHUgPSBNYXRoLm1pbigxLCB0aGlzLmRvY2tUaW1lciAvIHRoaXMuZG9ja0R1cmF0aW9uKTtcbiAgICAgIGNvbnN0IGVhc2VPdXQgPSAxIC0gTWF0aC5wb3coMSAtIHUsIDIuMzUpO1xuICAgICAgY29uc3QgbmV3RGlzdCA9IHRoaXMuZG9ja1N0YXJ0RGlzdCAqICgxIC0gZWFzZU91dCk7XG4gICAgICBjb25zdCBkaXN0U3RlcCA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgLSBuZXdEaXN0KTtcbiAgICAgIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPSBuZXdEaXN0O1xuICAgICAgcC5zcGVlZCA9IGR0ID4gMCA/IGRpc3RTdGVwIC8gZHQgOiAwO1xuXG4gICAgICBjb25zdCBsYXRFYXNlID0gdSAqIHUgKiAoMyAtIDIgKiB1KTtcbiAgICAgIGNvbnN0IG5ld1ggPSBUSFJFRS5NYXRoVXRpbHMubGVycCh0aGlzLmRvY2tTdGFydFgsIERPQ0tfTU9PUl9YLCBsYXRFYXNlKTtcbiAgICAgIHAudnggPSBkdCA+IDAgPyAobmV3WCAtIHAueCkgLyBkdCA6IDA7XG4gICAgICBwLnggPSBuZXdYO1xuXG4gICAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCBwLnNwZWVkLCBwLngsIE1hdGgubWF4KDUuMiwgcC5zcGVlZCkpO1xuXG4gICAgICBjb25zdCBnb2FsRG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKGdvYWxEb2NrLCAtdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyk7XG5cbiAgICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICAgIGNvbnN0IHJpdmVyWWF3ID0gdGhpcy53b3JsZC5nZXRSaXZlcllhdygwKTtcbiAgICAgIGNvbnN0IGJvYXRXb3JsZFggPSBjZW50ZXJYICsgcC54O1xuICAgICAgY29uc3Qgc3RlZXJGYWN0b3IgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocC52eCAvIDE0LjUsIC0xLCAxKSAqICgxIC0gdSAqIDAuODUpO1xuICAgICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucG9zaXRpb24uc2V0KGJvYXRXb3JsZFgsIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuOCkgKiAwLjA3LCAwKTtcbiAgICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnJvdGF0aW9uLnNldChcbiAgICAgICAgMC4wMiAqICgxIC0gdSkgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpICogMC4wMixcbiAgICAgICAgcml2ZXJZYXcgLSBzdGVlckZhY3RvciAqIDAuMjgsXG4gICAgICAgIC1zdGVlckZhY3RvciAqIDAuMjIsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5zZXRCb2F0Rmxhc2goMCk7XG5cbiAgICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYXNoTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCBpdGVtID0gdGhpcy50cmFzaExpc3RbaV07XG4gICAgICAgIGl0ZW0ueiArPSBNYXRoLm1heCg0LjUsIHAuc3BlZWQpICogZHQ7XG4gICAgICAgIGl0ZW0ubWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoaXRlbS56KSArIGl0ZW0ueCxcbiAgICAgICAgICAwLjA4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy42ICsgaXRlbS5ib2JQaGFzZSkgKiAwLjA5LFxuICAgICAgICAgIGl0ZW0ueixcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKGl0ZW0ueiA+IDE2KSB7XG4gICAgICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUoaXRlbS5tZXNoKTtcbiAgICAgICAgICB0aGlzLnRyYXNoTGlzdC5zcGxpY2UoaSwgMSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgY29uc3QgdGFyZ2V0Q2FtQW5nbGUgPSBNYXRoLmF0YW4odGhpcy53b3JsZC5nZXRSaXZlclNsb3BlKDApKSAqIDAuNTU7XG4gICAgICB0aGlzLmNhbUFuZ2xlICs9ICh0YXJnZXRDYW1BbmdsZSAtIHRoaXMuY2FtQW5nbGUpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpO1xuICAgICAgY29uc3QgY2FtVGFyZ2V0WCA9IGNlbnRlclggKyBUSFJFRS5NYXRoVXRpbHMubGVycChwLnggKiAwLjQ0LCAzLjAsIHUpIC0gTWF0aC5zaW4odGhpcy5jYW1BbmdsZSkgKiAxMS4yO1xuICAgICAgY29uc3QgY2FtVGFyZ2V0WiA9IE1hdGguY29zKHRoaXMuY2FtQW5nbGUpICogMTEuMjtcbiAgICAgIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnggKz0gKGNhbVRhcmdldFggLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi54KSAqIE1hdGgubWluKDEsIGR0ICogNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55ICs9IChUSFJFRS5NYXRoVXRpbHMubGVycCg2LjMsIDUuOSwgdSkgLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55KSAqIE1hdGgubWluKDEsIGR0ICogNSk7XG4gICAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi56ICs9IChjYW1UYXJnZXRaIC0gdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueikgKiBNYXRoLm1pbigxLCBkdCAqIDUpO1xuICAgICAgY29uc3QgbG9va1ggPSBUSFJFRS5NYXRoVXRpbHMubGVycChcbiAgICAgICAgdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoLTIwKSAqIDAuNSArIChjZW50ZXJYICsgcC54ICogMC4yNCkgKiAwLjUsXG4gICAgICAgIGNlbnRlclggKyAzLjgsXG4gICAgICAgIHUsXG4gICAgICApO1xuICAgICAgdGhpcy53b3JsZC5jYW1lcmEubG9va0F0KGxvb2tYLCBUSFJFRS5NYXRoVXRpbHMubGVycCgxLjAsIDEuNiwgdSksIFRIUkVFLk1hdGhVdGlscy5sZXJwKC0xNSwgLTYsIHUpKTtcblxuICAgICAgaWYgKHUgPj0gMSkge1xuICAgICAgICB0aGlzLnN0YXRlLmRpc3RhbmNlUmVtYWluaW5nID0gMDtcbiAgICAgICAgdGhpcy53b3JsZC5zZXRTY3JvbGxEaXN0YW5jZSh0aGlzLnN0YXRlLnRvdGFsRGlzdGFuY2UpO1xuICAgICAgICBwLnggPSBET0NLX01PT1JfWDtcbiAgICAgICAgcC52eCA9IDA7XG4gICAgICAgIHAuc3BlZWQgPSAwO1xuICAgICAgICB0aGlzLnN0YXRlLmRvY2tQaGFzZSA9ICdtb29yZWRfZ29hbCc7XG4gICAgICAgIHRoaXMuZmluaXNoUnVuKHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51aS51cGRhdGUodGhpcy5zdGF0ZSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbWF4TGF0U3BlZWQgPSAxNC41O1xuICAgIGxldCBzdGVlcklucHV0ID0gKHRoaXMua2V5cy5yaWdodCA/IDEgOiAwKSAtICh0aGlzLmtleXMubGVmdCA/IDEgOiAwKTtcbiAgICBpZiAoc3RlZXJJbnB1dCA9PT0gMCkge1xuICAgICAgc3RlZXJJbnB1dCA9IHRoaXMucG9sbEdhbWVwYWRBeGlzKCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuZG9ja1BoYXNlID09PSAnZGVwYXJ0aW5nJykge1xuICAgICAgdGhpcy5kZXBhcnRUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IHUgPSBNYXRoLm1pbigxLCB0aGlzLmRlcGFydFRpbWVyIC8gREVQQVJUX0RVUkFUSU9OKTtcbiAgICAgIGNvbnN0IHMgPSB1ICogdSAqICgzIC0gMiAqIHUpO1xuICAgICAgcC5zcGVlZCA9IGJhc2VTcGVlZCAqIHM7XG5cbiAgICAgIGNvbnN0IGRlc2lyZWRBdXRvWCA9IFRIUkVFLk1hdGhVdGlscy5sZXJwKERPQ0tfTU9PUl9YLCAxLjUsIHMpO1xuICAgICAgY29uc3QgYXV0b1Z4ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKChkZXNpcmVkQXV0b1ggLSBwLngpICogNC41LCAtOS41LCA0LjApO1xuXG4gICAgICBpZiAodSA+IDAuNDUgJiYgKHN0ZWVySW5wdXQgIT09IDAgfHwgKHRoaXMucG9pbnRlckFjdGl2ZSAmJiB0aGlzLnBvaW50ZXJUYXJnZXRYICE9PSBudWxsKSkpIHtcbiAgICAgICAgY29uc3QgcGxheWVyQmxlbmQgPSBNYXRoLm1pbigxLCAodSAtIDAuNDUpIC8gMC4zNSk7XG4gICAgICAgIGxldCBwbGF5ZXJWeCA9IDA7XG4gICAgICAgIGlmIChzdGVlcklucHV0ICE9PSAwKSB7XG4gICAgICAgICAgcGxheWVyVnggPSBzdGVlcklucHV0ICogbWF4TGF0U3BlZWQ7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5wb2ludGVyQWN0aXZlICYmIHRoaXMucG9pbnRlclRhcmdldFggIT09IG51bGwpIHtcbiAgICAgICAgICBwbGF5ZXJWeCA9IFRIUkVFLk1hdGhVdGlscy5jbGFtcCgodGhpcy5wb2ludGVyVGFyZ2V0WCAtIHAueCkgKiA0LjIsIC1tYXhMYXRTcGVlZCwgbWF4TGF0U3BlZWQpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHRhcmdldFZ4ID0gVEhSRUUuTWF0aFV0aWxzLmxlcnAoYXV0b1Z4LCBwbGF5ZXJWeCwgcGxheWVyQmxlbmQpO1xuICAgICAgICBwLnZ4ICs9ICh0YXJnZXRWeCAtIHAudngpICogTWF0aC5taW4oMSwgZHQgKiAxMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBwLnZ4ICs9IChhdXRvVnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogOCk7XG4gICAgICB9XG5cbiAgICAgIGlmICh1ID49IDEpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5kb2NrUGhhc2UgPSAnY3J1aXNpbmcnO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0YXJnZXRTcGVlZCA9IHRoaXMuc2xvd1RpbWVyID4gMCA/IFNMT1dFRF9TUEVFRCA6IGJhc2VTcGVlZDtcbiAgICAgIHAuc3BlZWQgKz0gKHRhcmdldFNwZWVkIC0gcC5zcGVlZCkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuXG4gICAgICBpZiAoc3RlZXJJbnB1dCAhPT0gMCkge1xuICAgICAgICBjb25zdCB0YXJnZXRWeCA9IHN0ZWVySW5wdXQgKiBtYXhMYXRTcGVlZDtcbiAgICAgICAgcC52eCArPSAodGFyZ2V0VnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogMTEpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBvaW50ZXJBY3RpdmUgJiYgdGhpcy5wb2ludGVyVGFyZ2V0WCAhPT0gbnVsbCkge1xuICAgICAgICBjb25zdCBkaWZmID0gdGhpcy5wb2ludGVyVGFyZ2V0WCAtIHAueDtcbiAgICAgICAgY29uc3QgZGVzaXJlZFZ4ID0gVEhSRUUuTWF0aFV0aWxzLmNsYW1wKGRpZmYgKiA0LjIsIC1tYXhMYXRTcGVlZCwgbWF4TGF0U3BlZWQpO1xuICAgICAgICBwLnZ4ICs9IChkZXNpcmVkVnggLSBwLnZ4KSAqIE1hdGgubWluKDEsIGR0ICogMTIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjAwMTIsIGR0KTtcbiAgICAgICAgaWYgKE1hdGguYWJzKHAudngpIDwgMC4wNSkgcC52eCA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbmVhclN0YXJ0RG9jayA9IHRoaXMud29ybGQuc3RhcnREb2NrT2JqPy52aXNpYmxlICYmIHRoaXMuc3RhcnREb2NrWiA+IC03LjUgJiYgdGhpcy5zdGFydERvY2taIDwgNy41O1xuICAgIGNvbnN0IG5lYXJHb2FsRG9jayA9IHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPCAzNjtcbiAgICBjb25zdCBtYXhSaWdodFggPSBuZWFyU3RhcnREb2NrIHx8IG5lYXJHb2FsRG9jayA/IERPQ0tfTU9PUl9YIDogUklWRVJfSEFMRl9XSURUSDtcbiAgICBwLnggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAocC54ICsgcC52eCAqIGR0LCAtUklWRVJfSEFMRl9XSURUSCwgbWF4UmlnaHRYKTtcbiAgICBpZiAocC54IDw9IC1SSVZFUl9IQUxGX1dJRFRIICsgMC4wMSB8fCBwLnggPj0gbWF4UmlnaHRYIC0gMC4wMSkge1xuICAgICAgcC52eCAqPSAwLjQ7XG4gICAgfVxuXG4gICAgY29uc3QgZGlzdFN0ZXAgPSBwLnNwZWVkICogZHQ7XG4gICAgdGhpcy5zdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgLSBkaXN0U3RlcCk7XG4gICAgaWYgKHRoaXMuc3RhdGUuZG9ja1BoYXNlID09PSAnY3J1aXNpbmcnKSB7XG4gICAgICB0aGlzLnN0YXRlLnRpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS50aW1lTGVmdCAtIGR0KTtcbiAgICB9XG5cbiAgICB0aGlzLndvcmxkLnVwZGF0ZUVudmlyb25tZW50KGR0LCBwLnNwZWVkLCBwLngsIE1hdGgubWF4KDUuNSwgcC5zcGVlZCkpO1xuXG4gICAgaWYgKHRoaXMud29ybGQuc3RhcnREb2NrT2JqPy52aXNpYmxlKSB7XG4gICAgICB0aGlzLnN0YXJ0RG9ja1ogKz0gZGlzdFN0ZXA7XG4gICAgICBpZiAodGhpcy5zdGFydERvY2taID4gMjQpIHtcbiAgICAgICAgdGhpcy53b3JsZC5oaWRlU3RhcnREb2NrKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLndvcmxkLnBsYWNlRG9ja0F0Wih0aGlzLndvcmxkLnN0YXJ0RG9ja09iaiwgdGhpcy5zdGFydERvY2taKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLm5leHRXYXZlRGlzdCAtPSBkaXN0U3RlcDtcbiAgICBpZiAodGhpcy5uZXh0V2F2ZURpc3QgPD0gMCkge1xuICAgICAgdGhpcy5zcGF3bk5leHRXYXZlKCk7XG4gICAgICB0aGlzLm5leHRXYXZlRGlzdCA9IHRoaXMuc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJyA/IDIyICsgTWF0aC5yYW5kb20oKSAqIDcgOiAyNSArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgIH1cblxuICAgIGNvbnN0IGNlbnRlclggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKTtcbiAgICBjb25zdCByaXZlcllhdyA9IHRoaXMud29ybGQuZ2V0Uml2ZXJZYXcoMCk7XG4gICAgY29uc3QgYm9hdFdvcmxkWCA9IGNlbnRlclggKyBwLng7XG4gICAgY29uc3QgYmFua1JhdGlvID0gcC52eCAvIG1heExhdFNwZWVkO1xuICAgIHRoaXMud29ybGQuYm9hdEdyb3VwLnBvc2l0aW9uLnNldChib2F0V29ybGRYLCBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjgpICogMC4wOSwgMCk7XG4gICAgdGhpcy53b3JsZC5ib2F0R3JvdXAucm90YXRpb24uc2V0KFxuICAgICAgMC4wNCAqIChwLnNwZWVkIC8gYmFzZVNwZWVkKSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMSkgKiAwLjAyNSxcbiAgICAgIHJpdmVyWWF3IC0gYmFua1JhdGlvICogMC4yMixcbiAgICAgIC1iYW5rUmF0aW8gKiAwLjM0LFxuICAgICk7XG4gICAgdGhpcy53b3JsZC5zZXRCb2F0Rmxhc2gocC5pbnZ1bG4pO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPD0gMTQ1KSB7XG4gICAgICBjb25zdCBkb2NrID0gdGhpcy53b3JsZC5lbnN1cmVHb2FsRG9jaygpO1xuICAgICAgdGhpcy53b3JsZC5wbGFjZURvY2tBdFooZG9jaywgLXRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnRyYXNoTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgaXRlbSA9IHRoaXMudHJhc2hMaXN0W2ldO1xuICAgICAgaXRlbS56ICs9IGRpc3RTdGVwO1xuICAgICAgY29uc3Qgd29ybGRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoaXRlbS56KSArIGl0ZW0ueDtcbiAgICAgIGl0ZW0ubWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgIHdvcmxkWCxcbiAgICAgICAgMC4wOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuNiArIGl0ZW0uYm9iUGhhc2UpICogMC4wOSxcbiAgICAgICAgaXRlbS56LFxuICAgICAgKTtcbiAgICAgIGl0ZW0ubWVzaC5yb3RhdGlvbi55ICs9IGR0ICogMS4xO1xuXG4gICAgICBpZiAoIWl0ZW0uY29sbGVjdGVkICYmIE1hdGguYWJzKGl0ZW0ueiArIDEuMCkgPCAyLjIgJiYgTWF0aC5hYnMoaXRlbS54IC0gcC54KSA8IDIuMjUpIHtcbiAgICAgICAgaXRlbS5jb2xsZWN0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm9uQ29sbGVjdFRyYXNoKGl0ZW0pO1xuICAgICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZShpdGVtLm1lc2gpO1xuICAgICAgICB0aGlzLnRyYXNoTGlzdC5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBpZiAoaXRlbS56ID4gMTYpIHtcbiAgICAgICAgdGhpcy53b3JsZC5zY2VuZS5yZW1vdmUoaXRlbS5tZXNoKTtcbiAgICAgICAgdGhpcy50cmFzaExpc3Quc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLm9ic3RhY2xlTGlzdC5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgb2JzID0gdGhpcy5vYnN0YWNsZUxpc3RbaV07XG4gICAgICBvYnMueiArPSBkaXN0U3RlcDtcbiAgICAgIHRoaXMudXBkYXRlT2JzdGFjbGVUcmFuc2Zvcm0ob2JzKTtcblxuICAgICAgaWYgKCFvYnMuaGl0ICYmIHAuaW52dWxuIDw9IDAgJiYgTWF0aC5hYnMob2JzLnopIDwgb2JzLmhpdEhhbGZaICYmIE1hdGguYWJzKG9icy54IC0gcC54KSA8IG9icy5oaXRIYWxmWCkge1xuICAgICAgICBvYnMuaGl0ID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5vbkhpdE9ic3RhY2xlKG9icyk7XG4gICAgICB9XG5cbiAgICAgIGlmIChvYnMueiA+IDUuMCkge1xuICAgICAgICBjb25zdCBmYWRlID0gTWF0aC5tYXgoMCwgMSAtIChvYnMueiAtIDUuMCkgLyAzLjUpO1xuICAgICAgICBvYnMubWVzaC5zY2FsZS5zZXRTY2FsYXIoZmFkZSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChvYnMueiA+IDguNSkge1xuICAgICAgICB0aGlzLndvcmxkLnNjZW5lLnJlbW92ZShvYnMubWVzaCk7XG4gICAgICAgIHRoaXMub2JzdGFjbGVMaXN0LnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzaGFrZVggPSB0aGlzLnNoYWtlVGltZXIgPiAwID8gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC42NSAqICh0aGlzLnNoYWtlVGltZXIgLyAwLjQ1KSA6IDA7XG4gICAgY29uc3Qgc2hha2VZID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDUgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC40NSkgOiAwO1xuICAgIGNvbnN0IHRhcmdldENhbUFuZ2xlID0gTWF0aC5hdGFuKHRoaXMud29ybGQuZ2V0Uml2ZXJTbG9wZSgwKSkgKiAwLjU4O1xuICAgIHRoaXMuY2FtQW5nbGUgKz0gKHRhcmdldENhbUFuZ2xlIC0gdGhpcy5jYW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDQuNSk7XG4gICAgY29uc3QgY2FtVGFyZ2V0WCA9IGNlbnRlclggKyBwLnggKiAwLjQ0IC0gTWF0aC5zaW4odGhpcy5jYW1BbmdsZSkgKiAxMS40O1xuICAgIGNvbnN0IGNhbVRhcmdldFogPSBNYXRoLmNvcyh0aGlzLmNhbUFuZ2xlKSAqIDExLjQ7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueCArPSAoY2FtVGFyZ2V0WCAtIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLngpICogTWF0aC5taW4oMSwgZHQgKiA3KTtcbiAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55ICs9ICg2LjMgLSB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi55KSAqIE1hdGgubWluKDEsIGR0ICogNSkgKyBzaGFrZVk7XG4gICAgdGhpcy53b3JsZC5jYW1lcmEucG9zaXRpb24ueiArPSAoY2FtVGFyZ2V0WiAtIHRoaXMud29ybGQuY2FtZXJhLnBvc2l0aW9uLnopICogTWF0aC5taW4oMSwgZHQgKiA3KTtcbiAgICB0aGlzLndvcmxkLmNhbWVyYS5wb3NpdGlvbi54ICs9IHNoYWtlWDtcbiAgICBjb25zdCBsb29rQWhlYWRYID0gdGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoLTIyKSAqIDAuNTIgKyAoY2VudGVyWCArIHAueCAqIDAuMjQpICogMC40ODtcbiAgICB0aGlzLndvcmxkLmNhbWVyYS5sb29rQXQobG9va0FoZWFkWCwgMS4wLCAtMTYpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcgPD0gRE9DS19BUFBST0FDSF9ESVNUKSB7XG4gICAgICB0aGlzLmJlZ2luR29hbERvY2tpbmcoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3RhdGUudGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5maW5pc2hSdW4oZmFsc2UpO1xuICAgIH1cblxuICAgIHRoaXMudWkudXBkYXRlKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVPYnN0YWNsZVRyYW5zZm9ybShvYnM6IE9ic3RhY2xlRW50aXR5KTogdm9pZCB7XG4gICAgY29uc3QgYm9iWSA9XG4gICAgICBvYnMua2luZCA9PT0gJ3JpdmVyX2J1b3knXG4gICAgICAgID8gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi44ICsgb2JzLmZvYW1QaGFzZSkgKiAwLjA4XG4gICAgICAgIDogb2JzLmtpbmQgPT09ICdtb29yZWRfYmFyZ2UnXG4gICAgICAgICAgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEgKyBvYnMuZm9hbVBoYXNlKSAqIDAuMDVcbiAgICAgICAgICA6IDA7XG4gICAgb2JzLm1lc2gucG9zaXRpb24uc2V0KHRoaXMud29ybGQuZ2V0Uml2ZXJDZW50ZXJYKG9icy56KSArIG9icy54LCBib2JZLCBvYnMueik7XG4gICAgb2JzLm1lc2gucm90YXRpb24ueSA9IHRoaXMud29ybGQuZ2V0Uml2ZXJZYXcob2JzLnopICsgb2JzLnlhd09mZnNldDtcbiAgICBpZiAob2JzLmtpbmQgPT09ICdyaXZlcl9idW95Jykge1xuICAgICAgb2JzLm1lc2gucm90YXRpb24ueiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSArIG9icy5mb2FtUGhhc2UpICogMC4wOTtcbiAgICAgIG9icy5tZXNoLnJvdGF0aW9uLnggPSBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAxLjcgKyBvYnMuZm9hbVBoYXNlKSAqIDAuMDY7XG4gICAgfSBlbHNlIGlmIChvYnMua2luZCA9PT0gJ21vb3JlZF9iYXJnZScpIHtcbiAgICAgIG9icy5tZXNoLnJvdGF0aW9uLnogPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjYgKyBvYnMuZm9hbVBoYXNlKSAqIDAuMDM1O1xuICAgICAgb2JzLm1lc2gucm90YXRpb24ueCA9IE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDEuMyArIG9icy5mb2FtUGhhc2UpICogMC4wMjtcbiAgICB9XG4gICAgdGhpcy5hbmltYXRlT2JzdGFjbGVGb2FtKG9icyk7XG4gIH1cblxuICBwcml2YXRlIGFuaW1hdGVPYnN0YWNsZUZvYW0ob2JzOiBPYnN0YWNsZUVudGl0eSk6IHZvaWQge1xuICAgIGNvbnN0IGZvYW1SaW5ncyA9IG9icy5tZXNoLnVzZXJEYXRhLmZvYW1SaW5ncyBhc1xuICAgICAgfCBBcnJheTx7IG1lc2g6IFRIUkVFLk1lc2g7IGJhc2VTY2FsZVg6IG51bWJlcjsgYmFzZVNjYWxlWTogbnVtYmVyIH0+XG4gICAgICB8IHVuZGVmaW5lZDtcbiAgICBpZiAoIWZvYW1SaW5ncykgcmV0dXJuO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZm9hbVJpbmdzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCByaW5nID0gZm9hbVJpbmdzW2ldO1xuICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogKDMuMiAtIGkgKiAwLjcpICsgb2JzLmZvYW1QaGFzZSArIGkgKiAxLjQpICogKDAuMDQ1ICsgaSAqIDAuMDIpO1xuICAgICAgcmluZy5tZXNoLnNjYWxlLnNldChyaW5nLmJhc2VTY2FsZVggKiBwdWxzZSwgcmluZy5iYXNlU2NhbGVZICogcHVsc2UsIDEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Db2xsZWN0VHJhc2goaXRlbTogVHJhc2hFbnRpdHkpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmNvbWJvICs9IDE7XG4gICAgdGhpcy5zdGF0ZS50cmFzaENvbGxlY3RlZFtpdGVtLmtpbmRdICs9IDE7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSBpdGVtLnBvaW50cztcblxuICAgIHRoaXMuYXVkaW8ucGxheVBpY2t1cChpdGVtLmtpbmQsIHRoaXMuc3RhdGUuY29tYm8pO1xuICAgIGNvbnN0IGl0ZW1Xb3JsZFggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWChpdGVtLnopICsgaXRlbS54O1xuICAgIGNvbnN0IHdvcmxkUG9zID0gbmV3IFRIUkVFLlZlY3RvcjMoaXRlbVdvcmxkWCwgMS4yLCBpdGVtLnopO1xuICAgIHRoaXMud29ybGQuc3Bhd25QaWNrdXBCdXJzdCh3b3JsZFBvcywgaXRlbS5raW5kKTtcblxuICAgIGNvbnN0IGJvYXRXb3JsZFggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKSArIHRoaXMuc3RhdGUucGxheWVyLng7XG4gICAgY29uc3Qgc2NyZWVuID0gdGhpcy53b3JsZC5wcm9qZWN0VG9TY3JlZW4obmV3IFRIUkVFLlZlY3RvcjMoYm9hdFdvcmxkWCwgMi4yLCAtMC41KSk7XG4gICAgdGhpcy51aS5zcGF3blBvcHVwKHtcbiAgICAgIHRleHQ6IGArJHtpdGVtLnBvaW50c31gLFxuICAgICAga2luZDogaXRlbS5raW5kLFxuICAgICAgc2NyZWVuWDogc2NyZWVuLngsXG4gICAgICBzY3JlZW5ZOiBzY3JlZW4ueSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb25IaXRPYnN0YWNsZShvYnM6IE9ic3RhY2xlRW50aXR5KTogdm9pZCB7XG4gICAgY29uc3QgcCA9IHRoaXMuc3RhdGUucGxheWVyO1xuICAgIHAuaW52dWxuID0gMS42NTtcbiAgICB0aGlzLnNsb3dUaW1lciA9IDEuNDU7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC40NTtcbiAgICB0aGlzLnN0YXRlLmNvbWJvID0gMDtcbiAgICB0aGlzLnN0YXRlLnRpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS50aW1lTGVmdCAtIDMuMCk7XG5cbiAgICBjb25zdCBwdXNoRGlyID0gcC54ID49IG9icy54ID8gMSA6IC0xO1xuICAgIHAudnggPSBwdXNoRGlyICogMTEuNTtcblxuICAgIHRoaXMuYXVkaW8ucGxheUhpdCgpO1xuICAgIGNvbnN0IGJvYXRXb3JsZFggPSB0aGlzLndvcmxkLmdldFJpdmVyQ2VudGVyWCgwKSArIHAueDtcbiAgICB0aGlzLndvcmxkLnNwYXduU3BsYXNoQnVyc3QobmV3IFRIUkVFLlZlY3RvcjMoYm9hdFdvcmxkWCwgMC41LCAtMC42KSk7XG5cbiAgICBsZXQgaGl0VGV4dCA9ICdcdTMwQUNcdTMwQzRcdTMwRjNcdUZGMDEgLTNcdTc5RDInO1xuICAgIGlmIChvYnMua2luZCA9PT0gJ3NhbmRiYXInKSBoaXRUZXh0ID0gJ1x1NUVBN1x1NzkwMVx1RkYwMSAtM1x1NzlEMic7XG4gICAgZWxzZSBpZiAob2JzLmtpbmQgPT09ICdicmlkZ2VfcGllcicpIGhpdFRleHQgPSAnXHU2QTRCXHU4MTFBXHUzMDZCXHU4ODVEXHU3QTgxXHVGRjAxIC0zXHU3OUQyJztcbiAgICBlbHNlIGlmIChvYnMua2luZCA9PT0gJ3JpdmVyX2J1b3knKSBoaXRUZXh0ID0gJ1x1MzBENlx1MzBBNFx1MzA2Qlx1ODg1RFx1N0E4MVx1RkYwMSAtM1x1NzlEMic7XG4gICAgZWxzZSBpZiAob2JzLmtpbmQgPT09ICdtb29yZWRfYmFyZ2UnKSBoaXRUZXh0ID0gJ1x1NEY1Q1x1Njk2RFx1ODIzOVx1MzA2Qlx1ODg1RFx1N0E4MVx1RkYwMSAtM1x1NzlEMic7XG5cbiAgICBjb25zdCBzY3JlZW4gPSB0aGlzLndvcmxkLnByb2plY3RUb1NjcmVlbihuZXcgVEhSRUUuVmVjdG9yMyhib2F0V29ybGRYLCAyLjUsIDApKTtcbiAgICB0aGlzLnVpLnNwYXduUG9wdXAoe1xuICAgICAgdGV4dDogaGl0VGV4dCxcbiAgICAgIGtpbmQ6ICdoaXQnLFxuICAgICAgc2NyZWVuWDogc2NyZWVuLngsXG4gICAgICBzY3JlZW5ZOiBzY3JlZW4ueSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoUnVuKGNsZWFyZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zdGF0ZS5jbGVhcmVkID0gY2xlYXJlZDtcbiAgICB0aGlzLndvcmxkLnNldEJvYXRGbGFzaCgwKTtcblxuICAgIGlmIChjbGVhcmVkKSB7XG4gICAgICB0aGlzLnN0YXRlLmRvY2tQaGFzZSA9ICdtb29yZWRfZ29hbCc7XG4gICAgICB0aGlzLnN0YXRlLnRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy5zdGF0ZS50aW1lTGVmdCkgKiAxMDtcbiAgICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gdGhpcy5zdGF0ZS50aW1lQm9udXM7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHb2FsKCk7XG4gICAgICBjb25zdCBnb2FsRG9jayA9IHRoaXMud29ybGQuZW5zdXJlR29hbERvY2soKTtcbiAgICAgIHRoaXMud29ybGQucGxhY2VEb2NrQXRaKGdvYWxEb2NrLCAwKTtcbiAgICAgIHRoaXMud29ybGQuc3Bhd25Hb2FsQ29uZmV0dGkodGhpcy53b3JsZC5nZXRSaXZlckNlbnRlclgoMCkgKyBET0NLX01PT1JfWCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdGUudGltZUJvbnVzID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUdhbWVPdmVyKCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhZ2VJZCA9IHRoaXMuc3RhdGUuc3RhZ2VJZDtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuaGlnaFNjb3Jlc1tzdGFnZUlkXSkge1xuICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmVzW3N0YWdlSWRdID0gdGhpcy5zdGF0ZS5zY29yZTtcbiAgICAgIHRoaXMuc3RhdGUuaGlnaFNjb3JlID0gdGhpcy5zdGF0ZS5zY29yZTtcbiAgICAgIGNvbnN0IGtleSA9XG4gICAgICAgIHN0YWdlSWQgPT09ICduYXR1cmUnXG4gICAgICAgICAgPyAnaGlnaF9zY29yZSdcbiAgICAgICAgICA6IHN0YWdlSWQgPT09ICdyZXNpZGVudGlhbCdcbiAgICAgICAgICAgID8gJ2hpZ2hfc2NvcmVfcmVzaWRlbnRpYWwnXG4gICAgICAgICAgICA6ICdoaWdoX3Njb3JlX3VyYmFuJztcbiAgICAgIHZvaWQgc2F2ZVNldHRpbmcoa2V5LCB0aGlzLnN0YXRlLnNjb3JlKTtcbiAgICB9XG5cbiAgICB0aGlzLnVpLnVwZGF0ZSh0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0cyhjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgdGhpcy5rZXlzLmxlZnQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICB0aGlzLmtleXMucmlnaHQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmICgoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykgJiYgdGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWkoKTtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleXVwJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGUuY29kZSA9PT0gJ0tleUEnKSB7XG4gICAgICAgIHRoaXMua2V5cy5sZWZ0ID0gZmFsc2U7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgIHRoaXMua2V5cy5yaWdodCA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgdXBkYXRlUG9pbnRlclRhcmdldCA9IChjbGllbnRYOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IG5vcm0gPSAoY2xpZW50WCAvIE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lcldpZHRoKSkgKiAyIC0gMTtcbiAgICAgIHRoaXMucG9pbnRlclRhcmdldFggPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAobm9ybSAqIChSSVZFUl9IQUxGX1dJRFRIICsgMS4yKSwgLVJJVkVSX0hBTEZfV0lEVEgsIFJJVkVSX0hBTEZfV0lEVEgpO1xuICAgIH07XG5cbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IHRydWU7XG4gICAgICB1cGRhdGVQb2ludGVyVGFyZ2V0KGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJBY3RpdmUgfHwgdGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdXBkYXRlUG9pbnRlclRhcmdldChlLmNsaWVudFgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kUG9pbnRlciA9ICgpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5wb2ludGVyVGFyZ2V0WCA9IG51bGw7XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kUG9pbnRlcik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmRQb2ludGVyKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZExpZmVjeWNsZShjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMud29ybGQucmVzaXplKCkpO1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB9KTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgaWYgKCF0aGlzLnJ1bm5pbmcpIHJldHVybjtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gICAgdGhpcy50aW1lci51cGRhdGUobm93KTtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKHRoaXMudGltZXIuZ2V0RGVsdGEoKSwgMC4wNSk7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCAmJiBkdCA+IDApIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMud29ybGQucmVuZGVyKCk7XG4gIH07XG5cbiAgcHVibGljIGRlc3Ryb3koKTogdm9pZCB7XG4gICAgdGhpcy5ydW5uaW5nID0gZmFsc2U7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBIb3dsLCBIb3dsZXIgfSBmcm9tICdob3dsZXInO1xuaW1wb3J0IHR5cGUgeyBUcmFzaEtpbmQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEF1ZGlvTWFuYWdlciB7XG4gIHByaXZhdGUgYmdtOiBIb3dsO1xuICBwcml2YXRlIHJhaW5Mb29wOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDEwOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDIwOiBIb3dsO1xuICBwcml2YXRlIHNmeFBpY2t1cDUwOiBIb3dsO1xuICBwcml2YXRlIHNmeEhpdDogSG93bDtcbiAgcHJpdmF0ZSBzZnhHb2FsOiBIb3dsO1xuICBwcml2YXRlIHNmeEdhbWVPdmVyOiBIb3dsO1xuICBwcml2YXRlIHNmeFVpOiBIb3dsO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWluQWN0aXZlID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5iZ20gPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL2JnbV9yaXZlci5tcDMnXSxcbiAgICAgIGxvb3A6IHRydWUsXG4gICAgICB2b2x1bWU6IDAuMzQsXG4gICAgICBwcmVsb2FkOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMucmFpbkxvb3AgPSBuZXcgSG93bCh7XG4gICAgICBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9yYWluX2xvb3Aud2F2J10sXG4gICAgICBsb29wOiB0cnVlLFxuICAgICAgdm9sdW1lOiAwLjI2LFxuICAgICAgcHJlbG9hZDogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDEwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfMTAud2F2J10sIHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDIwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfMjAud2F2J10sIHZvbHVtZTogMC43MiB9KTtcbiAgICB0aGlzLnNmeFBpY2t1cDUwID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXBfNTAud2F2J10sIHZvbHVtZTogMC44IH0pO1xuICAgIHRoaXMuc2Z4SGl0ID0gbmV3IEhvd2woeyBzcmM6IFsnYXNzZXRzL2F1ZGlvL3NmeF9oaXQud2F2J10sIHZvbHVtZTogMC43OCB9KTtcbiAgICB0aGlzLnNmeEdvYWwgPSBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vc2Z4X2dvYWwud2F2J10sIHZvbHVtZTogMC44IH0pO1xuICAgIHRoaXMuc2Z4R2FtZU92ZXIgPSBuZXcgSG93bCh7IHNyYzogWydhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdiddLCB2b2x1bWU6IDAuNzUgfSk7XG4gICAgdGhpcy5zZnhVaSA9IG5ldyBIb3dsKHsgc3JjOiBbJ2Fzc2V0cy9hdWRpby9zZnhfdWkud2F2J10sIHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIGlmICghdGhpcy5tdXRlZCAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1JhaW5Mb29wKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmFpbkFtYmllbmNlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucmFpbkFjdGl2ZSA9IGFjdGl2ZTtcbiAgICB0aGlzLnN5bmNSYWluTG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUmFpbkxvb3AoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucmFpbkFjdGl2ZSAmJiB0aGlzLnVubG9ja2VkICYmICF0aGlzLm11dGVkKSB7XG4gICAgICBpZiAoIXRoaXMucmFpbkxvb3AucGxheWluZygpKSB7XG4gICAgICAgIHRoaXMucmFpbkxvb3AucGxheSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5yYWluTG9vcC5wbGF5aW5nKCkpIHtcbiAgICAgIHRoaXMucmFpbkxvb3Auc3RvcCgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZWQgPSBtdXRlZDtcbiAgICBIb3dsZXIubXV0ZSh0aGlzLm11dGVkKTtcbiAgICBpZiAoIXRoaXMubXV0ZWQgJiYgdGhpcy51bmxvY2tlZCAmJiAhdGhpcy5iZ20ucGxheWluZygpKSB7XG4gICAgICB0aGlzLmJnbS5wbGF5KCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1JhaW5Mb29wKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLnNldE11dGVkKCF0aGlzLm11dGVkKTtcbiAgICByZXR1cm4gdGhpcy5tdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIHBsYXlQaWNrdXAoa2luZDogVHJhc2hLaW5kLCBjb21ibzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkIHx8IHRoaXMubXV0ZWQpIHJldHVybjtcbiAgICBjb25zdCBob3dsID1cbiAgICAgIGtpbmQgPT09ICd0aXJlJ1xuICAgICAgICA/IHRoaXMuc2Z4UGlja3VwNTBcbiAgICAgICAgOiBraW5kID09PSAnY2FuJ1xuICAgICAgICAgID8gdGhpcy5zZnhQaWNrdXAyMFxuICAgICAgICAgIDogdGhpcy5zZnhQaWNrdXAxMDtcbiAgICBjb25zdCBpZCA9IGhvd2wucGxheSgpO1xuICAgIGNvbnN0IHJhdGUgPSBNYXRoLm1pbigxLjM2LCAxLjAgKyBNYXRoLm1heCgwLCBjb21ibyAtIDEpICogMC4wNDUpO1xuICAgIGhvd2wucmF0ZShyYXRlLCBpZCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUhpdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMuc2Z4SGl0LnBsYXkoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5R29hbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgdGhpcy5tdXRlZCkgcmV0dXJuO1xuICAgIHRoaXMuc2Z4R29hbC5wbGF5KCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdhbWVPdmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgdGhpcy5zZnhHYW1lT3Zlci5wbGF5KCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVpKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgdGhpcy5zZnhVaS5wbGF5KCk7XG4gIH1cbn1cbiIsICJjb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCB1bmtub3duPigpO1xuXG5mdW5jdGlvbiBnZXRTdG9yYWdlQnJpZGdlKCkge1xuICByZXR1cm4gKHdpbmRvdyBhcyB1bmtub3duIGFzIHsgcGlsbG93Zm9ydD86IHsgc3RvcmFnZT86IHtcbiAgICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gICAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gICAgb25BdXRvU2F2ZT8oY2I6IChyZWFzb246IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB2b2lkLCBvcHRzPzogeyBpbnRlcnZhbE1zPzogbnVtYmVyIH0pOiAoKSA9PiB2b2lkO1xuICB9IH0gfSkucGlsbG93Zm9ydD8uc3RvcmFnZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTZXR0aW5nPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFN0b3JhZ2VCcmlkZ2UoKTtcbiAgaWYgKHN0b3JhZ2UpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsID0gYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgICBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dCgoKSA9PiByZXNvbHZlKGRlZmF1bHRWYWx1ZSksIDgwMCkpLFxuICAgICAgXSk7XG4gICAgICByZXR1cm4gdmFsICE9PSBudWxsICYmIHZhbCAhPT0gdW5kZWZpbmVkID8gdmFsIDogZGVmYXVsdFZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oYHJpdmVyX2NydWlzZV8ke2tleX1gKTtcbiAgICBpZiAocmF3ICE9PSBudWxsKSByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFNhbmRib3hlZCBpZnJhbWUgd2l0aG91dCBwaWxsb3dmb3J0IGJyaWRnZVxuICB9XG4gIHJldHVybiBtZW1vcnlGYWxsYmFjay5oYXMoa2V5KSA/IChtZW1vcnlGYWxsYmFjay5nZXQoa2V5KSBhcyBUKSA6IGRlZmF1bHRWYWx1ZTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTZXR0aW5nPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8dm9pZD4ge1xuICBtZW1vcnlGYWxsYmFjay5zZXQoa2V5LCB2YWx1ZSk7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRTdG9yYWdlQnJpZGdlKCk7XG4gIGlmIChzdG9yYWdlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHRyYW5zaWVudCBzdG9yYWdlIGVycm9yc1xuICAgIH1cbiAgICByZXR1cm47XG4gIH1cbiAgdHJ5IHtcbiAgICB3aW5kb3cubG9jYWxTdG9yYWdlLnNldEl0ZW0oYHJpdmVyX2NydWlzZV8ke2tleX1gLCBKU09OLnN0cmluZ2lmeSh2YWx1ZSkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgc2FuZGJveCBTZWN1cml0eUVycm9yXG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoZ2V0UGF5bG9hZDogKCkgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFN0b3JhZ2VCcmlkZ2UoKTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGdldFBheWxvYWQsIHsgaW50ZXJ2YWxNczogMTAwMDAgfSk7XG4gIH1cbiAgcmV0dXJuICgpID0+IHt9O1xufVxuIiwgImV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJztcblxuZXhwb3J0IHR5cGUgU3RhZ2VJZCA9ICduYXR1cmUnIHwgJ3Jlc2lkZW50aWFsJyB8ICd1cmJhbic7XG5cbmV4cG9ydCB0eXBlIFdlYXRoZXJJZCA9ICdzdW5ueScgfCAnc3Vuc2V0JyB8ICduaWdodCcgfCAncmFpbic7XG5cbmV4cG9ydCB0eXBlIERvY2tQaGFzZSA9ICdtb29yZWRfc3RhcnQnIHwgJ2RlcGFydGluZycgfCAnY3J1aXNpbmcnIHwgJ2RvY2tpbmcnIHwgJ21vb3JlZF9nb2FsJztcblxuZXhwb3J0IHR5cGUgVHJhc2hLaW5kID0gJ2JvdHRsZScgfCAnY2FuJyB8ICd0aXJlJztcblxuZXhwb3J0IHR5cGUgT2JzdGFjbGVLaW5kID0gJ3JvY2tfcmVlZicgfCAnc2FuZGJhcicgfCAnYnJpZGdlX3BpZXInIHwgJ3JpdmVyX2J1b3knIHwgJ21vb3JlZF9iYXJnZSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV2VhdGhlckNvbmZpZyB7XG4gIGlkOiBXZWF0aGVySWQ7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGZ1bGxMYWJlbDogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgV0VBVEhFUl9JRFM6IHJlYWRvbmx5IFdlYXRoZXJJZFtdID0gWydzdW5ueScsICdzdW5zZXQnLCAnbmlnaHQnLCAncmFpbiddO1xuXG5leHBvcnQgY29uc3QgV0VBVEhFUlM6IFJlY29yZDxXZWF0aGVySWQsIFdlYXRoZXJDb25maWc+ID0ge1xuICBzdW5ueTogeyBpZDogJ3N1bm55JywgbGFiZWw6ICdcdTY2NzRcdTMwOEMnLCBmdWxsTGFiZWw6ICdcdTY2NzRcdTMwOENcdTMwRkJcdTY2M0MnIH0sXG4gIHN1bnNldDogeyBpZDogJ3N1bnNldCcsIGxhYmVsOiAnXHU1OTE1XHU2NkFFXHUzMDhDJywgZnVsbExhYmVsOiAnXHU1OTE1XHU2NkFFXHUzMDhDJyB9LFxuICBuaWdodDogeyBpZDogJ25pZ2h0JywgbGFiZWw6ICdcdTU5MUMnLCBmdWxsTGFiZWw6ICdcdTU5MUMnIH0sXG4gIHJhaW46IHsgaWQ6ICdyYWluJywgbGFiZWw6ICdcdTk2RTgnLCBmdWxsTGFiZWw6ICdcdTk2RTgnIH0sXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIFN0YWdlQ29uZmlnIHtcbiAgaWQ6IFN0YWdlSWQ7XG4gIGluZGV4OiBudW1iZXI7XG4gIG5hbWU6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgc2hvcnRMYWJlbDogc3RyaW5nO1xuICBzdWJ0aXRsZTogc3RyaW5nO1xuICBvYnN0YWNsZUxlZ2VuZDogc3RyaW5nO1xuICBjb3Vyc2VEaXN0YW5jZTogbnVtYmVyO1xuICB0aW1lTGltaXQ6IG51bWJlcjtcbiAgYmFzZVNwZWVkOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBTVEFHRVM6IFJlY29yZDxTdGFnZUlkLCBTdGFnZUNvbmZpZz4gPSB7XG4gIG5hdHVyZToge1xuICAgIGlkOiAnbmF0dXJlJyxcbiAgICBpbmRleDogMSxcbiAgICBuYW1lOiAnXHU4MUVBXHU3MTM2XHUzMDZFXHU1REREJyxcbiAgICBsYWJlbDogJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCODFcdUZGMUFcdTgxRUFcdTcxMzZcdTMwNkVcdTVEREQnLFxuICAgIHNob3J0TGFiZWw6ICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjgxJyxcbiAgICBzdWJ0aXRsZTogJ1x1NURERFx1MzA2Qlx1NkQ2RVx1MzA0Qlx1MzA3Nlx1MzA1NFx1MzA3Rlx1MzA5Mlx1OTZDNlx1MzA4MVx1MzA2QVx1MzA0Q1x1MzA4OVx1MzAwMVx1NUNBOVx1NTgzNFx1MzA4NFx1NEUyRFx1NkQzMlx1MzA5Mlx1MzA4OFx1MzA1MVx1MzA2Nlx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA5Mlx1NzZFRVx1NjMwN1x1MzA1RFx1MzA0Nlx1RkYwMScsXG4gICAgb2JzdGFjbGVMZWdlbmQ6ICdcdTVDQTlcdTU4MzRcdTMwRkJcdTRFMkRcdTZEMzInLFxuICAgIGNvdXJzZURpc3RhbmNlOiAxMjAwLFxuICAgIHRpbWVMaW1pdDogNzUuMCxcbiAgICBiYXNlU3BlZWQ6IDIyLjUsXG4gIH0sXG4gIHJlc2lkZW50aWFsOiB7XG4gICAgaWQ6ICdyZXNpZGVudGlhbCcsXG4gICAgaW5kZXg6IDIsXG4gICAgbmFtZTogJ1x1NEY0Rlx1NUI4NVx1ODg1N1x1MzA2RVx1NURERCcsXG4gICAgbGFiZWw6ICdcdTMwQjlcdTMwQzZcdTMwRkNcdTMwQjgyXHVGRjFBXHU0RjRGXHU1Qjg1XHU4ODU3XHUzMDZFXHU1REREJyxcbiAgICBzaG9ydExhYmVsOiAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4MicsXG4gICAgc3VidGl0bGU6ICdcdTRGNEZcdTVCODVcdTg4NTdcdTMwOTJcdTZENDFcdTMwOENcdTMwOEJcdTVERERcdTMwOTJcdTMwQUZcdTMwRUJcdTMwRkNcdTMwQkFcdUZGMDFcdTZBNEJcdTgxMUFcdTMwODRcdTMwRDZcdTMwQTRcdTMwOTJcdTMwODhcdTMwNTFcdTMwNjZcdTMwNTRcdTMwN0ZcdTMwOTJcdTU2REVcdTUzQ0VcdTMwNTdcdTMwODhcdTMwNDZcdUZGMDEnLFxuICAgIG9ic3RhY2xlTGVnZW5kOiAnXHU2QTRCXHU4MTFBXHUzMEZCXHUzMEQ2XHUzMEE0JyxcbiAgICBjb3Vyc2VEaXN0YW5jZTogMTM1MCxcbiAgICB0aW1lTGltaXQ6IDc4LjAsXG4gICAgYmFzZVNwZWVkOiAyNC4wLFxuICB9LFxuICB1cmJhbjoge1xuICAgIGlkOiAndXJiYW4nLFxuICAgIGluZGV4OiAzLFxuICAgIG5hbWU6ICdcdTkwRkRcdTRGMUFcdTMwNkVcdTVEREQnLFxuICAgIGxhYmVsOiAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4M1x1RkYxQVx1OTBGRFx1NEYxQVx1MzA2RVx1NURERCcsXG4gICAgc2hvcnRMYWJlbDogJ1x1MzBCOVx1MzBDNlx1MzBGQ1x1MzBCODMnLFxuICAgIHN1YnRpdGxlOiAnXHU4RDY0XHUzMEVDXHUzMEYzXHUzMEFDXHUzMDZFXHU5QUQ4XHU2N0I2XHUzMDY4XHU5QUQ4XHU1QzY0XHUzMEQzXHUzMEVCXHUzMDRDXHU0RTI2XHUzMDc2XHU5MEZEXHU0RjFBXHUzMDZFXHU1REREXHVGRjAxXHU2QTRCXHU4MTFBXHUzMDg0XHU0RjVDXHU2OTZEXHU4MjM5XHUzMDkyXHUzMDg4XHUzMDUxXHUzMDY2XHUzMDU0XHUzMDdGXHUzMDkyXHU1NkRFXHU1M0NFXHUzMDU3XHUzMDg4XHUzMDQ2XHVGRjAxJyxcbiAgICBvYnN0YWNsZUxlZ2VuZDogJ1x1NkE0Qlx1ODExQVx1MzBGQlx1NEY1Q1x1Njk2RFx1ODIzOScsXG4gICAgY291cnNlRGlzdGFuY2U6IDE1MDAsXG4gICAgdGltZUxpbWl0OiA4MC4wLFxuICAgIGJhc2VTcGVlZDogMjUuNSxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJhc2hDb3VudHMge1xuICBib3R0bGU6IG51bWJlcjtcbiAgY2FuOiBudW1iZXI7XG4gIHRpcmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBQb3B1cEV2ZW50IHtcbiAgdGV4dDogc3RyaW5nO1xuICBraW5kOiBUcmFzaEtpbmQgfCAnaGl0JyB8ICdkb2NrJztcbiAgc2NyZWVuWDogbnVtYmVyO1xuICBzY3JlZW5ZOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZVN0YXRlIHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBzdGFnZUlkOiBTdGFnZUlkO1xuICBzdGFnZUxhYmVsOiBzdHJpbmc7XG4gIHdlYXRoZXJJZDogV2VhdGhlcklkO1xuICB3ZWF0aGVyTGFiZWw6IHN0cmluZztcbiAgZG9ja1BoYXNlOiBEb2NrUGhhc2U7XG4gIGNsZWFyZWQ6IGJvb2xlYW47XG4gIHNjb3JlOiBudW1iZXI7XG4gIGhpZ2hTY29yZTogbnVtYmVyO1xuICBoaWdoU2NvcmVzOiBSZWNvcmQ8U3RhZ2VJZCwgbnVtYmVyPjtcbiAgdGltZUJvbnVzOiBudW1iZXI7XG4gIHRpbWVMZWZ0OiBudW1iZXI7XG4gIGRpc3RhbmNlUmVtYWluaW5nOiBudW1iZXI7XG4gIHRvdGFsRGlzdGFuY2U6IG51bWJlcjtcbiAgY29tYm86IG51bWJlcjtcbiAgbGl2ZXM6IG51bWJlcjtcbiAgdHJhc2hDb2xsZWN0ZWQ6IFRyYXNoQ291bnRzO1xuICBwbGF5ZXI6IHtcbiAgICB4OiBudW1iZXI7XG4gICAgejogbnVtYmVyO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgc3BlZWQ6IG51bWJlcjtcbiAgICBpbnZ1bG46IG51bWJlcjtcbiAgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IEdhbWVTdGF0ZTtcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQ7XG4gIHBhdXNlKCk6IHZvaWQ7XG4gIHJlc3VtZSgpOiB2b2lkO1xuICBzdGFydEdhbWUoKTogdm9pZDtcbiAgc2VsZWN0U3RhZ2Uoc3RhZ2VJZDogU3RhZ2VJZCk6IHZvaWQ7XG4gIHNldFdlYXRoZXIod2VhdGhlcklkOiBXZWF0aGVySWQpOiB2b2lkO1xuICBtb3ZlVG9UcmFzaCgpOiBib29sZWFuO1xuICBtb3ZlVG9Hb2FsKCk6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTVEFHRVMsIFdFQVRIRVJTLCB0eXBlIEdhbWVTdGF0ZSwgdHlwZSBQb3B1cEV2ZW50LCB0eXBlIFN0YWdlSWQsIHR5cGUgV2VhdGhlcklkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXRyeTogKCkgPT4gdm9pZDtcbiAgb25OZXh0U3RhZ2U6ICgpID0+IHZvaWQ7XG4gIG9uUmV0dXJuVG9UaXRsZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTdGFnZTogKHN0YWdlSWQ6IFN0YWdlSWQpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbn1cblxuY29uc3QgV0VBVEhFUl9JQ09OUzogUmVjb3JkPFdlYXRoZXJJZCwgc3RyaW5nPiA9IHtcbiAgc3Vubnk6XG4gICAgJzxzdmcgdmlld0JveD1cIjAgMCAxNiAxNlwiIGZpbGw9XCJub25lXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PGNpcmNsZSBjeD1cIjhcIiBjeT1cIjhcIiByPVwiMy42XCIgZmlsbD1cIiNmZmQ5NGFcIi8+PHBhdGggZD1cIk04IDEuMnYyTTggMTIuOHYyTTEuMiA4aDJNMTIuOCA4aDJNMy4yIDMuMmwxLjQgMS40TTExLjQgMTEuNGwxLjQgMS40TTEyLjggMy4ybC0xLjQgMS40TTQuNiAxMS40bC0xLjQgMS40XCIgc3Ryb2tlPVwiI2ZmZDk0YVwiIHN0cm9rZS13aWR0aD1cIjEuNVwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+PC9zdmc+JyxcbiAgc3Vuc2V0OlxuICAgICc8c3ZnIHZpZXdCb3g9XCIwIDAgMTYgMTZcIiBmaWxsPVwibm9uZVwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjxwYXRoIGQ9XCJNMiAxMS41aDEyXCIgc3Ryb2tlPVwiI2ZmYjg3MFwiIHN0cm9rZS13aWR0aD1cIjEuNVwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIi8+PHBhdGggZD1cIk00LjIgMTEuNWEzLjggMy44IDAgMCAxIDcuNiAwXCIgZmlsbD1cIiNmZjhjNDJcIi8+PHBhdGggZD1cIk04IDMuMnYxLjhNMy43IDUuNWwxLjMgMS4zTTEyLjMgNS41TDExIDYuOFwiIHN0cm9rZT1cIiNmZmQwOGFcIiBzdHJva2Utd2lkdGg9XCIxLjRcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPjwvc3ZnPicsXG4gIG5pZ2h0OlxuICAgICc8c3ZnIHZpZXdCb3g9XCIwIDAgMTYgMTZcIiBmaWxsPVwibm9uZVwiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPjxwYXRoIGQ9XCJNMTAuOCAyLjRhNS40IDUuNCAwIDEgMCAyLjggOS44IDQuNCA0LjQgMCAwIDEtMi44LTkuOFpcIiBmaWxsPVwiI2ZmZTY5NFwiLz48Y2lyY2xlIGN4PVwiMTIuNFwiIGN5PVwiNC4yXCIgcj1cIjAuOVwiIGZpbGw9XCIjZDhlY2ZmXCIvPjwvc3ZnPicsXG4gIHJhaW46XG4gICAgJzxzdmcgdmlld0JveD1cIjAgMCAxNiAxNlwiIGZpbGw9XCJub25lXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+PHBhdGggZD1cIk00LjQgOS4yaDcuNGEyLjQgMi40IDAgMCAwIC4zLTQuNzhBMy40IDMuNCAwIDAgMCA1LjYgMy43YTIuNiAyLjYgMCAwIDAtMS4yIDUuNVpcIiBmaWxsPVwiI2M4ZThmOFwiLz48cGF0aCBkPVwiTTUuNCAxMS4ybC0uOSAyLjRNOC40IDExLjJsLS45IDIuNE0xMS40IDExLjJsLS45IDIuNFwiIHN0cm9rZT1cIiM3ZmU0ZmZcIiBzdHJva2Utd2lkdGg9XCIxLjVcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPjwvc3ZnPicsXG59O1xuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBodWRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RhZ2VMYWJlbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRXZWF0aGVyQmFkZ2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tYm9FbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzdGFuY2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvZ3Jlc3NGaWxsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbWVDYXJkRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbWVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9wdXBzTGF5ZXI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVTY3JlZW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlU3VidGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVnZW5kT2JzdGFjbGVOYW1lRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZU5hdHVyZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VSZXNpZGVudGlhbEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VVcmJhbkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZXN1bHRTY3JlZW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdEJhZGdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdFRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc3VsdFN1YnRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRCb3R0bGVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRDYW5zRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRUaXJlc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByb3dUaW1lQm9udXNFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdEJvbnVzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRUb3RhbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0QmVzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBuZXh0U3RhZ2VCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJldHJ5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGxhc3RSZW5kZXJlZFdlYXRoZXI6IFdlYXRoZXJJZCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuaHVkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkJykhO1xuICAgIHRoaXMuaHVkU3RhZ2VMYWJlbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1sYWJlbCcpITtcbiAgICB0aGlzLmh1ZFdlYXRoZXJCYWRnZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13ZWF0aGVyLWJhZGdlJykhO1xuICAgIHRoaXMuc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5jb21ib0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbWJvLWJhZGdlJykhO1xuICAgIHRoaXMuZGlzdGFuY2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZGlzdGFuY2UnKSE7XG4gICAgdGhpcy5wcm9ncmVzc0ZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9ncmVzcy1maWxsJykhO1xuICAgIHRoaXMudGltZUNhcmRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aW1lLWNhcmQnKSE7XG4gICAgdGhpcy50aW1lRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWUnKSE7XG4gICAgdGhpcy5wb3B1cHNMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb3B1cHMtbGF5ZXInKSE7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgICB0aGlzLnRpdGxlU3VidGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zdWJ0aXRsZScpITtcbiAgICB0aGlzLmxlZ2VuZE9ic3RhY2xlTmFtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlZ2VuZC1vYnN0YWNsZS1uYW1lJykhO1xuICAgIHRoaXMudGl0bGVCZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdC1zY29yZScpITtcbiAgICB0aGlzLnN0YWdlTmF0dXJlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWJ0bi1uYXR1cmUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnN0YWdlUmVzaWRlbnRpYWxCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhZ2UtYnRuLXJlc2lkZW50aWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zdGFnZVVyYmFuQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWJ0bi11cmJhbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5yZXN1bHRTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXNjcmVlbicpITtcbiAgICB0aGlzLnJlc3VsdEJhZGdlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWJhZGdlJykhO1xuICAgIHRoaXMucmVzdWx0VGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtdGl0bGUnKSE7XG4gICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc3VsdC1zdWJ0aXRsZScpITtcbiAgICB0aGlzLnN0YXRCb3R0bGVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1ib3R0bGVzJykhO1xuICAgIHRoaXMuc3RhdENhbnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWNhbnMnKSE7XG4gICAgdGhpcy5zdGF0VGlyZXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXRpcmVzJykhO1xuICAgIHRoaXMucm93VGltZUJvbnVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm93LXRpbWUtYm9udXMnKSE7XG4gICAgdGhpcy5zdGF0Qm9udXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWJvbnVzJykhO1xuICAgIHRoaXMuc3RhdFRvdGFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC10b3RhbCcpITtcbiAgICB0aGlzLnN0YXRCZXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1iZXN0JykhO1xuXG4gICAgdGhpcy5uZXh0U3RhZ2VCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmV4dC1zdGFnZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJldHJ5QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JldHJ5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25TdGFydCgpKTtcbiAgICB0aGlzLnJldHJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYWN0aW9ucy5vblJldHJ5KCkpO1xuICAgIHRoaXMubmV4dFN0YWdlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYWN0aW9ucy5vbk5leHRTdGFnZSgpKTtcbiAgICB0aGlzLnRpdGxlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYWN0aW9ucy5vblJldHVyblRvVGl0bGUoKSk7XG4gICAgdGhpcy5zdGFnZU5hdHVyZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25TZWxlY3RTdGFnZSgnbmF0dXJlJykpO1xuICAgIHRoaXMuc3RhZ2VSZXNpZGVudGlhbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25TZWxlY3RTdGFnZSgncmVzaWRlbnRpYWwnKSk7XG4gICAgdGhpcy5zdGFnZVVyYmFuQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gYWN0aW9ucy5vblNlbGVjdFN0YWdlKCd1cmJhbicpKTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBhY3Rpb25zLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLnRpdGxlTXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGFjdGlvbnMub25Ub2dnbGVNdXRlKCkpO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgaWNvbiA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBpY29uO1xuICAgIHRoaXMudGl0bGVNdXRlQnRuLnRleHRDb250ZW50ID0gaWNvbjtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoc3RhdGU6IEdhbWVTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGlzVGl0bGUgPSBzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgY29uc3QgaXNPdmVyID0gc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgIGNvbnN0IGNmZyA9IFNUQUdFU1tzdGF0ZS5zdGFnZUlkXTtcbiAgICBjb25zdCB3ZWF0aGVyQ2ZnID0gV0VBVEhFUlNbc3RhdGUud2VhdGhlcklkXTtcblxuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzVGl0bGUpO1xuICAgIHRoaXMuaHVkRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5yZXN1bHRTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzT3Zlcik7XG5cbiAgICBpZiAoaXNUaXRsZSkge1xuICAgICAgdGhpcy5zdGFnZU5hdHVyZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5zdGFnZUlkID09PSAnbmF0dXJlJyk7XG4gICAgICB0aGlzLnN0YWdlUmVzaWRlbnRpYWxCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUuc3RhZ2VJZCA9PT0gJ3Jlc2lkZW50aWFsJyk7XG4gICAgICB0aGlzLnN0YWdlVXJiYW5CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUuc3RhZ2VJZCA9PT0gJ3VyYmFuJyk7XG4gICAgICB0aGlzLnN0YWdlTmF0dXJlQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHN0YXRlLnN0YWdlSWQgPT09ICduYXR1cmUnKSk7XG4gICAgICB0aGlzLnN0YWdlUmVzaWRlbnRpYWxCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoc3RhdGUuc3RhZ2VJZCA9PT0gJ3Jlc2lkZW50aWFsJykpO1xuICAgICAgdGhpcy5zdGFnZVVyYmFuQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHN0YXRlLnN0YWdlSWQgPT09ICd1cmJhbicpKTtcbiAgICAgIHRoaXMudGl0bGVTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gY2ZnLnN1YnRpdGxlO1xuICAgICAgdGhpcy5sZWdlbmRPYnN0YWNsZU5hbWVFbC50ZXh0Q29udGVudCA9IGNmZy5vYnN0YWNsZUxlZ2VuZDtcbiAgICAgIHRoaXMudGl0bGVCZXN0RWwudGV4dENvbnRlbnQgPVxuICAgICAgICBzdGF0ZS5oaWdoU2NvcmUgPiAwID8gYCR7Y2ZnLnNob3J0TGFiZWx9IFx1MzBDRlx1MzBBNFx1MzBCOVx1MzBCM1x1MzBBMlx1RkYxQSR7c3RhdGUuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFx1NzBCOWAgOiAnJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXNQbGF5aW5nKSB7XG4gICAgICB0aGlzLmh1ZFN0YWdlTGFiZWxFbC50ZXh0Q29udGVudCA9IGNmZy5sYWJlbDtcbiAgICAgIGlmICh0aGlzLmxhc3RSZW5kZXJlZFdlYXRoZXIgIT09IHN0YXRlLndlYXRoZXJJZCkge1xuICAgICAgICB0aGlzLmxhc3RSZW5kZXJlZFdlYXRoZXIgPSBzdGF0ZS53ZWF0aGVySWQ7XG4gICAgICAgIHRoaXMuaHVkV2VhdGhlckJhZGdlRWwuY2xhc3NOYW1lID0gYGh1ZC13ZWF0aGVyLXBpbGwgd2VhdGhlci0ke3N0YXRlLndlYXRoZXJJZH1gO1xuICAgICAgICB0aGlzLmh1ZFdlYXRoZXJCYWRnZUVsLmlubmVySFRNTCA9IGAke1dFQVRIRVJfSUNPTlNbc3RhdGUud2VhdGhlcklkXX08c3Bhbj4ke3dlYXRoZXJDZmcubGFiZWx9PC9zcGFuPmA7XG4gICAgICB9XG4gICAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBzdGF0ZS5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgICAgaWYgKHN0YXRlLmNvbWJvID49IDIpIHtcbiAgICAgICAgdGhpcy5jb21ib0VsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY29tYm99XHU5MDIzXHU3RDlBXHVGRjAxYDtcbiAgICAgICAgdGhpcy5jb21ib0VsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY29tYm9FbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHJlbSA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzdGF0ZS5kaXN0YW5jZVJlbWFpbmluZykpO1xuICAgICAgdGhpcy5kaXN0YW5jZUVsLmlubmVySFRNTCA9IGAke3JlbX08c3BhbiBjbGFzcz1cImh1ZC11bml0XCI+bTwvc3Bhbj5gO1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5taW4oXG4gICAgICAgIDEwMCxcbiAgICAgICAgTWF0aC5tYXgoMCwgKChzdGF0ZS50b3RhbERpc3RhbmNlIC0gc3RhdGUuZGlzdGFuY2VSZW1haW5pbmcpIC8gc3RhdGUudG90YWxEaXN0YW5jZSkgKiAxMDApLFxuICAgICAgKTtcbiAgICAgIHRoaXMucHJvZ3Jlc3NGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtwY3QudG9GaXhlZCgxKX0lYDtcblxuICAgICAgY29uc3QgdCA9IE1hdGgubWF4KDAsIHN0YXRlLnRpbWVMZWZ0KTtcbiAgICAgIHRoaXMudGltZUVsLmlubmVySFRNTCA9IGAke3QudG9GaXhlZCgxKX08c3BhbiBjbGFzcz1cImh1ZC11bml0XCI+XHU3OUQyPC9zcGFuPmA7XG4gICAgICB0aGlzLnRpbWVDYXJkRWwuY2xhc3NMaXN0LnRvZ2dsZSgnbG93LXRpbWUnLCB0IDw9IDE1KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaXNPdmVyKSB7XG4gICAgICBjb25zdCBjYW5BZHZhbmNlID0gc3RhdGUuY2xlYXJlZCAmJiBzdGF0ZS5zdGFnZUlkICE9PSAndXJiYW4nO1xuICAgICAgdGhpcy5uZXh0U3RhZ2VCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWNhbkFkdmFuY2UpO1xuICAgICAgdGhpcy5yZXRyeUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwcmltYXJ5LWJ0bicsICFjYW5BZHZhbmNlKTtcbiAgICAgIHRoaXMucmV0cnlCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2Vjb25kYXJ5LWJ0bicsIGNhbkFkdmFuY2UpO1xuXG4gICAgICBpZiAoc3RhdGUuY2xlYXJlZCkge1xuICAgICAgICB0aGlzLnJlc3VsdEJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHtjZmcubGFiZWx9XHVGRjA4JHt3ZWF0aGVyQ2ZnLmxhYmVsfVx1RkYwOSBcdTMwQUZcdTMwRUFcdTMwRkNcdTMwRjNcdTkwNTRcdTYyMTBcdUZGMDFgO1xuICAgICAgICB0aGlzLnJlc3VsdFRpdGxlRWwudGV4dENvbnRlbnQgPSAnXHUzMEI5XHUzMEM2XHUzMEZDXHUzMEI4XHUzMEFGXHUzMEVBXHUzMEEyXHVGRjAxJztcbiAgICAgICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsLnRleHRDb250ZW50ID1cbiAgICAgICAgICBzdGF0ZS5zdGFnZUlkID09PSAnbmF0dXJlJ1xuICAgICAgICAgICAgPyAnXHU4MjM5XHU3NzQwXHUzMDREXHU1ODM0XHUzMDZCXHU1MjMwXHU3NzQwXHVGRjAxXHU2QjIxXHUzMDZGXHU0RjRGXHU1Qjg1XHU4ODU3XHUzMDZFXHU1REREXHUzMDkyXHUzMDREXHUzMDhDXHUzMDQ0XHUzMDZCXHUzMDU3XHUzMDg4XHUzMDQ2XHVGRjAxJ1xuICAgICAgICAgICAgOiBzdGF0ZS5zdGFnZUlkID09PSAncmVzaWRlbnRpYWwnXG4gICAgICAgICAgICAgID8gJ1x1ODIzOVx1Nzc0MFx1MzA0RFx1NTgzNFx1MzA2Qlx1NTIzMFx1Nzc0MFx1RkYwMVx1NkIyMVx1MzA2Rlx1OTBGRFx1NEYxQVx1MzA2RVx1NURERFx1MzA5Mlx1MzA0RFx1MzA4Q1x1MzA0NFx1MzA2Qlx1MzA1N1x1MzA4OFx1MzA0Nlx1RkYwMSdcbiAgICAgICAgICAgICAgOiAnXHU4MjM5XHU3NzQwXHUzMDREXHU1ODM0XHUzMDZCXHU1MjMwXHU3NzQwXHVGRjAxXHU5MEZEXHU0RjFBXHUzMDZFXHU1REREXHUzMDgyXHUzMEQ0XHUzMEFCXHUzMEQ0XHUzMEFCXHUzMDZCXHUzMDZBXHUzMDhBXHUzMDdFXHUzMDU3XHUzMDVGXHVGRjAxJztcbiAgICAgICAgdGhpcy5yb3dUaW1lQm9udXNFbC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgICB0aGlzLnN0YXRCb251c0VsLnRleHRDb250ZW50ID0gYCske3N0YXRlLnRpbWVCb251cy50b0xvY2FsZVN0cmluZygpfWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJlc3VsdEJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHtjZmcubGFiZWx9XHVGRjA4JHt3ZWF0aGVyQ2ZnLmxhYmVsfVx1RkYwOSBcdTMwQUZcdTMwRUJcdTMwRkNcdTMwQkFcdTdENDJcdTRFODZgO1xuICAgICAgICB0aGlzLnJlc3VsdFRpdGxlRWwudGV4dENvbnRlbnQgPSAnXHUzMEJGXHUzMEE0XHUzMEUwXHUzMEEyXHUzMEMzXHUzMEQ3JztcbiAgICAgICAgdGhpcy5yZXN1bHRTdWJ0aXRsZUVsLnRleHRDb250ZW50ID0gYFx1MzBCNFx1MzBGQ1x1MzBFQlx1MzA3RVx1MzA2N1x1MzA0Mlx1MzA2OCAke01hdGguY2VpbChzdGF0ZS5kaXN0YW5jZVJlbWFpbmluZyl9bSBcdTMwNjdcdTMwNTdcdTMwNUZcdUZGMDFgO1xuICAgICAgICB0aGlzLnJvd1RpbWVCb251c0VsLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRCb3R0bGVzRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS50cmFzaENvbGxlY3RlZC5ib3R0bGV9IFx1NTAwQmA7XG4gICAgICB0aGlzLnN0YXRDYW5zRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS50cmFzaENvbGxlY3RlZC5jYW59IFx1NTAwQmA7XG4gICAgICB0aGlzLnN0YXRUaXJlc0VsLnRleHRDb250ZW50ID0gYCR7c3RhdGUudHJhc2hDb2xsZWN0ZWQudGlyZX0gXHU1MDBCYDtcbiAgICAgIHRoaXMuc3RhdFRvdGFsRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zY29yZS50b0xvY2FsZVN0cmluZygpfSBcdTcwQjlgO1xuICAgICAgdGhpcy5zdGF0QmVzdEVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuaGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFx1NzBCOWA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNwYXduUG9wdXAoZXZ0OiBQb3B1cEV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBlbC5jbGFzc05hbWUgPSBgc2NvcmUtcG9wdXAgJHtldnQua2luZH1gO1xuICAgIGVsLnRleHRDb250ZW50ID0gZXZ0LnRleHQ7XG4gICAgZWwuc3R5bGUubGVmdCA9IGAke01hdGgucm91bmQoZXZ0LnNjcmVlblgpfXB4YDtcbiAgICBlbC5zdHlsZS50b3AgPSBgJHtNYXRoLnJvdW5kKGV2dC5zY3JlZW5ZKX1weGA7XG4gICAgdGhpcy5wb3B1cHNMYXllci5hcHBlbmRDaGlsZChlbCk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgZWwucmVtb3ZlKCk7XG4gICAgfSwgOTAwKTtcbiAgfVxufVxuIiwgImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IEdMVEZMb2FkZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvbG9hZGVycy9HTFRGTG9hZGVyLmpzJztcbmltcG9ydCB7IFNUQUdFUywgdHlwZSBPYnN0YWNsZUtpbmQsIHR5cGUgU3RhZ2VJZCwgdHlwZSBUcmFzaEtpbmQsIHR5cGUgV2VhdGhlcklkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTG9hZGVkTW9kZWxzIHtcbiAgYm9hdDogVEhSRUUuR3JvdXA7XG4gIGJvdHRsZTogVEhSRUUuR3JvdXA7XG4gIGNhbjogVEhSRUUuR3JvdXA7XG4gIHRpcmU6IFRIUkVFLkdyb3VwO1xuICByb2NrUmVlZjogVEhSRUUuR3JvdXA7XG4gIHNhbmRiYXI6IFRIUkVFLkdyb3VwO1xuICBicmlkZ2VQaWVyOiBUSFJFRS5Hcm91cDtcbiAgcml2ZXJCdW95OiBUSFJFRS5Hcm91cDtcbiAgbW9vcmVkQmFyZ2U6IFRIUkVFLkdyb3VwO1xuICBzdGFydERvY2s6IFRIUkVFLkdyb3VwO1xuICBnb2FsRG9jazogVEhSRUUuR3JvdXA7XG4gIHRyZWU6IFRIUkVFLkdyb3VwO1xuICByb2NrOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VBOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VCOiBUSFJFRS5Hcm91cDtcbiAgaG91c2VDOiBUSFJFRS5Hcm91cDtcbiAgYXBhcnRtZW50OiBUSFJFRS5Hcm91cDtcbiAgc3RyZWV0bGFtcDogVEhSRUUuR3JvdXA7XG4gIHVyYmFuVHJlZTogVEhSRUUuR3JvdXA7XG4gIGhlZGdlRmVuY2U6IFRIUkVFLkdyb3VwO1xuICBiYW5rU3RhaXJzOiBUSFJFRS5Hcm91cDtcbiAgYnJpY2tWaWFkdWN0QmF5OiBUSFJFRS5Hcm91cDtcbiAgc2t5c2NyYXBlckdsYXNzOiBUSFJFRS5Hcm91cDtcbiAgc2t5c2NyYXBlck9mZmljZTogVEhSRUUuR3JvdXA7XG4gIHVyYmFuTWlkcmlzZTogVEhSRUUuR3JvdXA7XG59XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZ6OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBncmF2aXR5OiBudW1iZXI7XG4gIGJhc2VTY2FsZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2NlbmVyeVByb3Age1xuICBvYmo6IFRIUkVFLk9iamVjdDNEO1xuICBzaWRlOiAtMSB8IDE7XG4gIGxhbmVYOiBudW1iZXI7XG4gIGFsaWduVG9SaXZlcj86IGJvb2xlYW47XG4gIGJhc2VZYXc/OiBudW1iZXI7XG4gIGhpZGVOZWFyRG9jaz86IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBGb2FtU3RyZWFrIHtcbiAgbWVzaDogVEhSRUUuTWVzaDtcbiAgbGFuZVg6IG51bWJlcjtcbiAgc3BlZWRNdWx0OiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBDdXJ2ZWRSaWJib24ge1xuICBtZXNoOiBUSFJFRS5NZXNoO1xuICBiYXNlWDogRmxvYXQzMkFycmF5O1xuICBiYXNlWjogRmxvYXQzMkFycmF5O1xuICByZWNvbXB1dGVOb3JtYWxzOiBib29sZWFuO1xuICBzdGFnZT86IFN0YWdlSWQ7XG59XG5cbmludGVyZmFjZSBSYWluRHJvcCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB6OiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGxlbjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUmFpblJpcHBsZSB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIG1hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIGFnZTogbnVtYmVyO1xuICBtYXhBZ2U6IG51bWJlcjtcbiAgbWF4U2NhbGU6IG51bWJlcjtcbiAgbGFuZVg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFJpdmVyV29ybGQge1xuICBwdWJsaWMgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwdWJsaWMgcmVhZG9ubHkgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcbiAgcHVibGljIHJlYWRvbmx5IHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwdWJsaWMgYm9hdEdyb3VwOiBUSFJFRS5Hcm91cDtcbiAgcHVibGljIHN0YXJ0RG9ja09iajogVEhSRUUuR3JvdXAgfCBudWxsID0gbnVsbDtcbiAgcHVibGljIGdvYWxEb2NrT2JqOiBUSFJFRS5Hcm91cCB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgbW9kZWxzITogTG9hZGVkTW9kZWxzO1xuICBwdWJsaWMgc2Nyb2xsRGlzdGFuY2UgPSAwO1xuICBwdWJsaWMgY3VycmVudFN0YWdlOiBTdGFnZUlkID0gJ25hdHVyZSc7XG4gIHB1YmxpYyBjdXJyZW50V2VhdGhlcjogV2VhdGhlcklkID0gJ3N1bm55JztcblxuICBwcml2YXRlIHdhdGVyVGV4ITogVEhSRUUuVGV4dHVyZTtcbiAgcHJpdmF0ZSBncmFzc1RleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgZW1iYW5rbWVudFRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgd2Fsa3dheVRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgdXJiYW5Db25jcmV0ZVRleCE6IFRIUkVFLlRleHR1cmU7XG4gIHByaXZhdGUgcmVkQnJpY2tUZXghOiBUSFJFRS5UZXh0dXJlO1xuICBwcml2YXRlIHJpdmVyTWF0ITogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gIHByaXZhdGUgZm9hbVN0cmVha01hdCE6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBwcml2YXRlIGhlbWlMaWdodCE6IFRIUkVFLkhlbWlzcGhlcmVMaWdodDtcbiAgcHJpdmF0ZSBzdW4hOiBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0O1xuICBwcml2YXRlIHN1bkJhc2VPZmZzZXQgPSBuZXcgVEhSRUUuVmVjdG9yMygxOCwgMzIsIDE2KTtcbiAgcHJpdmF0ZSBob3Jpem9uR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSBuYXR1cmVIb3Jpem9uR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSByZXNpZGVudGlhbEhvcml6b25Hcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHVyYmFuSG9yaXpvbkdyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgbmF0dXJlQmFua0dyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgcmVzaWRlbnRpYWxCYW5rR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSB1cmJhbkJhbmtHcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIG5hdHVyZVNjZW5lcnlHcm91cCE6IFRIUkVFLkdyb3VwO1xuICBwcml2YXRlIHJlc2lkZW50aWFsU2NlbmVyeUdyb3VwITogVEhSRUUuR3JvdXA7XG4gIHByaXZhdGUgdXJiYW5TY2VuZXJ5R3JvdXAhOiBUSFJFRS5Hcm91cDtcblxuICAvLyBXZWF0aGVyICYgdGltZS1vZi1kYXkgdmlzdWFsc1xuICBwcml2YXRlIHNreURvbWUhOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIHNreVVuaWZvcm1zIToge1xuICAgIHVUb3BDb2xvcjogeyB2YWx1ZTogVEhSRUUuQ29sb3IgfTtcbiAgICB1TWlkQ29sb3I6IHsgdmFsdWU6IFRIUkVFLkNvbG9yIH07XG4gICAgdUhvcml6b25Db2xvcjogeyB2YWx1ZTogVEhSRUUuQ29sb3IgfTtcbiAgICB1U3VuRGlyOiB7IHZhbHVlOiBUSFJFRS5WZWN0b3IzIH07XG4gICAgdVN1bkNvbG9yOiB7IHZhbHVlOiBUSFJFRS5Db2xvciB9O1xuICAgIHVTdW5HbG93OiB7IHZhbHVlOiBudW1iZXIgfTtcbiAgfTtcbiAgcHJpdmF0ZSBzdGFyc1BvaW50cyE6IFRIUkVFLlBvaW50cztcbiAgcHJpdmF0ZSBtb29uR3JvdXAhOiBUSFJFRS5Hcm91cDtcbiAgcHJpdmF0ZSBjbG91ZE1hdCE6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIGhvcml6b25Ta3lsaW5lTWF0czogQXJyYXk8eyBtYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsOyBiYXNlQ29sb3I6IG51bWJlciB9PiA9IFtdO1xuXG4gIC8vIEJvYXQgJiBkb2NrIGxpZ2h0aW5nXG4gIHByaXZhdGUgYm9hdEhlYWRsaWdodCE6IFRIUkVFLlNwb3RMaWdodDtcbiAgcHJpdmF0ZSBib2F0RGVja0xpZ2h0ITogVEhSRUUuUG9pbnRMaWdodDtcbiAgcHJpdmF0ZSBib2F0TGFtcE1lc2ghOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIGJvYXRCZWFtTWVzaCE6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgc3RhcnREb2NrTGlnaHQ6IFRIUkVFLlBvaW50TGlnaHQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnb2FsRG9ja0xpZ2h0OiBUSFJFRS5Qb2ludExpZ2h0IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRW1pc3NpdmUgbWF0ZXJpYWwgcmVnaXN0cmllcyBmb3IgZHVzay9uaWdodC9yYWluIGdsb3dcbiAgcHJpdmF0ZSBlbWlzc2l2ZUxhbXBNYXRzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG4gIHByaXZhdGUgZW1pc3NpdmVXaW5kb3dXYXJtTWF0czogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxbXSA9IFtdO1xuICBwcml2YXRlIGVtaXNzaXZlV2luZG93Q29vbE1hdHM6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBlbWlzc2l2ZUhhemFyZE1hdHM6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsW10gPSBbXTtcbiAgcHJpdmF0ZSB0cmFzaEdsb3dNYXRzOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbFtdID0gW107XG4gIHByaXZhdGUgc3RyZWV0bGFtcEhhbG9zOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgcHJpdmF0ZSBzdHJlZXRsYW1wSGFsb01hdCE6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuXG4gIC8vIFJhaW4gM0Qgc3RyZWFrcyAmIHJpdmVyIHN1cmZhY2UgcmlwcGxlc1xuICBwcml2YXRlIHJhaW5MaW5lcyE6IFRIUkVFLkxpbmVTZWdtZW50cztcbiAgcHJpdmF0ZSByYWluUG9zaXRpb25zITogRmxvYXQzMkFycmF5O1xuICBwcml2YXRlIHJhaW5Ecm9wczogUmFpbkRyb3BbXSA9IFtdO1xuICBwcml2YXRlIHJhaW5SaXBwbGVzOiBSYWluUmlwcGxlW10gPSBbXTtcblxuICBwcml2YXRlIGN1cnZlZFJpYmJvbnM6IEN1cnZlZFJpYmJvbltdID0gW107XG4gIHByaXZhdGUgbmF0dXJlUHJvcHM6IFNjZW5lcnlQcm9wW10gPSBbXTtcbiAgcHJpdmF0ZSByZXNpZGVudGlhbFByb3BzOiBTY2VuZXJ5UHJvcFtdID0gW107XG4gIHByaXZhdGUgdXJiYW5Qcm9wczogU2NlbmVyeVByb3BbXSA9IFtdO1xuICBwcml2YXRlIGZvYW1TdHJlYWtzOiBGb2FtU3RyZWFrW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZUdlbzogVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeTtcbiAgcHJpdmF0ZSB3YWtlVGltZXIgPSAwO1xuICBwcml2YXRlIHdhdGVyVGltZSA9IDA7XG4gIHByaXZhdGUgYm9hdE1hdGVyaWFsczogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWxbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLnNjZW5lID0gbmV3IFRIUkVFLlNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4N2RkOGZmKTtcbiAgICB0aGlzLnNjZW5lLmZvZyA9IG5ldyBUSFJFRS5Gb2coMHg5YmU2ZmYsIDU4LCAxNTIpO1xuXG4gICAgdGhpcy5jYW1lcmEgPSBuZXcgVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmEoNTQsIHdpbmRvdy5pbm5lcldpZHRoIC8gd2luZG93LmlubmVySGVpZ2h0LCAwLjIsIDIzMCk7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uc2V0KDAsIDYuNCwgMTEuNCk7XG4gICAgdGhpcy5jYW1lcmEubG9va0F0KDAsIDEuMCwgLTE0KTtcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7IGNhbnZhcywgYW50aWFsaWFzOiB0cnVlLCBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyB9KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3aW5kb3cuaW5uZXJXaWR0aCwgd2luZG93LmlubmVySGVpZ2h0LCBmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJlci5vdXRwdXRDb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZyA9IFRIUkVFLkFDRVNGaWxtaWNUb25lTWFwcGluZztcbiAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA2O1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLmVuYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMucmVuZGVyZXIuc2hhZG93TWFwLnR5cGUgPSBUSFJFRS5QQ0ZTaGFkb3dNYXA7XG5cbiAgICB0aGlzLmJvYXRHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMuYm9hdEdyb3VwLnJvdGF0aW9uLm9yZGVyID0gJ1lYWic7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5ib2F0R3JvdXApO1xuXG4gICAgdGhpcy5uYXR1cmVCYW5rR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy51cmJhbkJhbmtHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMubmF0dXJlU2NlbmVyeUdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5yZXNpZGVudGlhbFNjZW5lcnlHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLm5hdHVyZUJhbmtHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5yZXNpZGVudGlhbEJhbmtHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy51cmJhbkJhbmtHcm91cCk7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5uYXR1cmVTY2VuZXJ5R3JvdXApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXApO1xuICAgIHRoaXMuc2NlbmUuYWRkKHRoaXMudXJiYW5TY2VuZXJ5R3JvdXApO1xuXG4gICAgdGhpcy5wYXJ0aWNsZUdlbyA9IG5ldyBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5KDAuMTgsIDApO1xuICAgIHRoaXMuc3RyZWV0bGFtcEhhbG9NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZlMDlhLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjQ4LFxuICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIHRoaXMuc2V0dXBMaWdodGluZygpO1xuICAgIHRoaXMuc2V0dXBTa3lBbmRIb3Jpem9uKCk7XG4gICAgdGhpcy5zZXR1cEJvYXRMaWdodGluZygpO1xuICAgIHRoaXMuc2V0dXBSYWluU3lzdGVtKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhZ2Uoc3RhZ2VJZDogU3RhZ2VJZCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFN0YWdlID0gc3RhZ2VJZDtcbiAgICBjb25zdCBpc05hdHVyZSA9IHN0YWdlSWQgPT09ICduYXR1cmUnO1xuICAgIGNvbnN0IGlzUmVzaWRlbnRpYWwgPSBzdGFnZUlkID09PSAncmVzaWRlbnRpYWwnO1xuICAgIGNvbnN0IGlzVXJiYW4gPSBzdGFnZUlkID09PSAndXJiYW4nO1xuXG4gICAgdGhpcy5uYXR1cmVCYW5rR3JvdXAudmlzaWJsZSA9IGlzTmF0dXJlO1xuICAgIHRoaXMubmF0dXJlU2NlbmVyeUdyb3VwLnZpc2libGUgPSBpc05hdHVyZTtcbiAgICB0aGlzLm5hdHVyZUhvcml6b25Hcm91cC52aXNpYmxlID0gaXNOYXR1cmU7XG5cbiAgICB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLnZpc2libGUgPSBpc1Jlc2lkZW50aWFsO1xuICAgIHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXAudmlzaWJsZSA9IGlzUmVzaWRlbnRpYWw7XG4gICAgdGhpcy5yZXNpZGVudGlhbEhvcml6b25Hcm91cC52aXNpYmxlID0gaXNSZXNpZGVudGlhbDtcblxuICAgIHRoaXMudXJiYW5CYW5rR3JvdXAudmlzaWJsZSA9IGlzVXJiYW47XG4gICAgdGhpcy51cmJhblNjZW5lcnlHcm91cC52aXNpYmxlID0gaXNVcmJhbjtcbiAgICB0aGlzLnVyYmFuSG9yaXpvbkdyb3VwLnZpc2libGUgPSBpc1VyYmFuO1xuXG4gICAgdGhpcy5hcHBseUF0bW9zcGhlcmUoKTtcbiAgICB0aGlzLnVwZGF0ZUN1cnZlZEdlb21ldHJ5KCk7XG4gICAgdGhpcy5zeW5jU2NlbmVyeVRyYW5zZm9ybXMoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRXZWF0aGVyKHdlYXRoZXJJZDogV2VhdGhlcklkKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50V2VhdGhlciA9IHdlYXRoZXJJZDtcbiAgICB0aGlzLmFwcGx5QXRtb3NwaGVyZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUF0bW9zcGhlcmUoKTogdm9pZCB7XG4gICAgY29uc3QgaXNOYXR1cmUgPSB0aGlzLmN1cnJlbnRTdGFnZSA9PT0gJ25hdHVyZSc7XG4gICAgY29uc3QgaXNSZXNpZGVudGlhbCA9IHRoaXMuY3VycmVudFN0YWdlID09PSAncmVzaWRlbnRpYWwnO1xuICAgIGNvbnN0IGlzVXJiYW4gPSB0aGlzLmN1cnJlbnRTdGFnZSA9PT0gJ3VyYmFuJztcbiAgICBjb25zdCB3ZWF0aGVyID0gdGhpcy5jdXJyZW50V2VhdGhlcjtcbiAgICBjb25zdCBmb2cgPSB0aGlzLnNjZW5lLmZvZyBhcyBUSFJFRS5Gb2c7XG5cbiAgICBpZiAod2VhdGhlciA9PT0gJ3N1bm55Jykge1xuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnNldCgxOCwgMzIsIDE2KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkRpci52YWx1ZS5zZXQoMC4zMiwgMC41OCwgLTAuNzUpLm5vcm1hbGl6ZSgpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuQ29sb3IudmFsdWUuc2V0SGV4KDB4ZmZmNmQ2KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkdsb3cudmFsdWUgPSBpc1VyYmFuID8gMC4zNSA6IDAuNjU7XG4gICAgICB0aGlzLnN0YXJzUG9pbnRzLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMubW9vbkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuY29sb3Iuc2V0SGV4KDB4ZmZmZmZmKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmUuc2V0SGV4KDB4MDAwMDAwKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwO1xuICAgICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wNjtcblxuICAgICAgaWYgKGlzTmF0dXJlKSB7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleCgweDNiYThmMik7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudU1pZENvbG9yLnZhbHVlLnNldEhleCgweDc0ZDJmZik7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudUhvcml6b25Db2xvci52YWx1ZS5zZXRIZXgoMHhiMmVjZmYpO1xuICAgICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHg3ZGQ4ZmYpO1xuICAgICAgICBmb2cuY29sb3Iuc2V0SGV4KDB4OWJlNmZmKTtcbiAgICAgICAgZm9nLm5lYXIgPSA1ODtcbiAgICAgICAgZm9nLmZhciA9IDE1MjtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4ZGZmN2ZmKTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuZ3JvdW5kQ29sb3Iuc2V0SGV4KDB4M2E3ZDRhKTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS41O1xuICAgICAgICB0aGlzLnN1bi5jb2xvci5zZXRIZXgoMHhmZmY1ZGMpO1xuICAgICAgICB0aGlzLnN1bi5pbnRlbnNpdHkgPSAyLjU7XG4gICAgICAgIGlmICh0aGlzLnJpdmVyTWF0KSB7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5jb2xvci5zZXRIZXgoMHgzYWQ2ZWUpO1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQucm91Z2huZXNzID0gMC4yNDtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0Lm1ldGFsbmVzcyA9IDAuMDg7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZm9hbVN0cmVha01hdCkge1xuICAgICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5jb2xvci5zZXRIZXgoMHhlNmZiZmYpO1xuICAgICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5vcGFjaXR5ID0gMC40MjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChpc1Jlc2lkZW50aWFsKSB7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleCgweDQ2YjBmNSk7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudU1pZENvbG9yLnZhbHVlLnNldEhleCgweDg0ZDhmZik7XG4gICAgICAgIHRoaXMuc2t5VW5pZm9ybXMudUhvcml6b25Db2xvci52YWx1ZS5zZXRIZXgoMHhjMmYwZmYpO1xuICAgICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHg4OGRjZmYpO1xuICAgICAgICBmb2cuY29sb3Iuc2V0SGV4KDB4YjRlY2ZmKTtcbiAgICAgICAgZm9nLm5lYXIgPSA1ODtcbiAgICAgICAgZm9nLmZhciA9IDE1MjtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4ZGZmN2ZmKTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuZ3JvdW5kQ29sb3Iuc2V0SGV4KDB4NGI3YzU4KTtcbiAgICAgICAgdGhpcy5oZW1pTGlnaHQuaW50ZW5zaXR5ID0gMS41O1xuICAgICAgICB0aGlzLnN1bi5jb2xvci5zZXRIZXgoMHhmZmY1ZGMpO1xuICAgICAgICB0aGlzLnN1bi5pbnRlbnNpdHkgPSAyLjU7XG4gICAgICAgIGlmICh0aGlzLnJpdmVyTWF0KSB7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5jb2xvci5zZXRIZXgoMHgzMmM4ZTQpO1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQucm91Z2huZXNzID0gMC4yNDtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0Lm1ldGFsbmVzcyA9IDAuMDg7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuZm9hbVN0cmVha01hdCkge1xuICAgICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5jb2xvci5zZXRIZXgoMHhlNmZiZmYpO1xuICAgICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5vcGFjaXR5ID0gMC40MjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5za3lVbmlmb3Jtcy51VG9wQ29sb3IudmFsdWUuc2V0SGV4KDB4NmRhNGM0KTtcbiAgICAgICAgdGhpcy5za3lVbmlmb3Jtcy51TWlkQ29sb3IudmFsdWUuc2V0SGV4KDB4YTJjOGRlKTtcbiAgICAgICAgdGhpcy5za3lVbmlmb3Jtcy51SG9yaXpvbkNvbG9yLnZhbHVlLnNldEhleCgweGM4ZGZlYik7XG4gICAgICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcigweGE2Y2JlMCk7XG4gICAgICAgIGZvZy5jb2xvci5zZXRIZXgoMHhjNGRjZTgpO1xuICAgICAgICBmb2cubmVhciA9IDY0O1xuICAgICAgICBmb2cuZmFyID0gMTcyO1xuICAgICAgICB0aGlzLmhlbWlMaWdodC5jb2xvci5zZXRIZXgoMHhlMmYwZjgpO1xuICAgICAgICB0aGlzLmhlbWlMaWdodC5ncm91bmRDb2xvci5zZXRIZXgoMHgzZTRkNTQpO1xuICAgICAgICB0aGlzLmhlbWlMaWdodC5pbnRlbnNpdHkgPSAxLjY1O1xuICAgICAgICB0aGlzLnN1bi5jb2xvci5zZXRIZXgoMHhmZmY3ZWEpO1xuICAgICAgICB0aGlzLnN1bi5pbnRlbnNpdHkgPSAyLjM1O1xuICAgICAgICBpZiAodGhpcy5yaXZlck1hdCkge1xuICAgICAgICAgIHRoaXMucml2ZXJNYXQuY29sb3Iuc2V0SGV4KDB4MmM4NjhhKTtcbiAgICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMTg7XG4gICAgICAgICAgdGhpcy5yaXZlck1hdC5tZXRhbG5lc3MgPSAwLjE2O1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQuY29sb3Iuc2V0SGV4KDB4ZGNmNWY1KTtcbiAgICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQub3BhY2l0eSA9IDAuMjQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHdlYXRoZXIgPT09ICdzdW5zZXQnKSB7XG4gICAgICAvLyBHb2xkZW4gaG91ciAvIGR1c2sgd2l0aCB3YXJtIG9yYW5nZS1waW5rLXB1cnBsZSBza3kgZ3JhZGllbnRcbiAgICAgIHRoaXMuc3VuQmFzZU9mZnNldC5zZXQoLTIyLCAxMywgLTE4KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleChpc1VyYmFuID8gMHgzYjJkNWMgOiAweDRiMzQ2ZSk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVNaWRDb2xvci52YWx1ZS5zZXRIZXgoaXNVcmJhbiA/IDB4Yzc2ODZlIDogMHhkZTZlNjgpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51SG9yaXpvbkNvbG9yLnZhbHVlLnNldEhleChpc1VyYmFuID8gMHhmMmE1NmIgOiAweGZmYjM2Nik7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5EaXIudmFsdWUuc2V0KC0wLjI2LCAwLjE2LCAtMC45NSkubm9ybWFsaXplKCk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5Db2xvci52YWx1ZS5zZXRIZXgoMHhmZmQyN2QpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuR2xvdy52YWx1ZSA9IDEuMjU7XG4gICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHhmNTlmNmEpO1xuICAgICAgZm9nLmNvbG9yLnNldEhleChpc1VyYmFuID8gMHhlMDk2NzAgOiAweGY0YTQ3Mik7XG4gICAgICBmb2cubmVhciA9IDUyO1xuICAgICAgZm9nLmZhciA9IGlzVXJiYW4gPyAxNjQgOiAxNTA7XG4gICAgICB0aGlzLnN0YXJzUG9pbnRzLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMubW9vbkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuY29sb3Iuc2V0SGV4KDB4ZmZjOWEzKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmUuc2V0SGV4KDB4NmUyZDFhKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjM1O1xuICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4ZmZiZThjKTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0Lmdyb3VuZENvbG9yLnNldEhleChpc1VyYmFuID8gMHgzYTJhM2UgOiAweDRjMzA0NCk7XG4gICAgICB0aGlzLmhlbWlMaWdodC5pbnRlbnNpdHkgPSAxLjMyO1xuICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4ZmY5YjRhKTtcbiAgICAgIHRoaXMuc3VuLmludGVuc2l0eSA9IDIuNjU7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjA1O1xuICAgICAgaWYgKHRoaXMucml2ZXJNYXQpIHtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5jb2xvci5zZXRIZXgoaXNVcmJhbiA/IDB4MzQ2ZjdhIDogaXNSZXNpZGVudGlhbCA/IDB4MmY4ZmE4IDogMHgzNDliYjMpO1xuICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMTY7XG4gICAgICAgIHRoaXMucml2ZXJNYXQubWV0YWxuZXNzID0gMC4yMjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0LmNvbG9yLnNldEhleCgweGZmZGZiZik7XG4gICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5vcGFjaXR5ID0gaXNVcmJhbiA/IDAuMjggOiAwLjQyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAod2VhdGhlciA9PT0gJ25pZ2h0Jykge1xuICAgICAgLy8gRGVlcCBuYXZ5LWluZGlnbyBuaWdodCBza3kgd2l0aCBzdGFycywgbW9vbiwgY29vbCBtb29ubGlnaHQsIGFuZCB3YXJtIGdsb3dpbmcgbGlnaHRzXG4gICAgICB0aGlzLnN1bkJhc2VPZmZzZXQuc2V0KDE2LCAyOCwgMTIpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51VG9wQ29sb3IudmFsdWUuc2V0SGV4KDB4MDcxMDI0KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudU1pZENvbG9yLnZhbHVlLnNldEhleCgweDExMjI0Nyk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVIb3Jpem9uQ29sb3IudmFsdWUuc2V0SGV4KDB4MjIzYTY5KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkRpci52YWx1ZS5zZXQoMC4zMiwgMC4zOCwgLTAuODYpLm5vcm1hbGl6ZSgpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuQ29sb3IudmFsdWUuc2V0SGV4KDB4YzhkZWZmKTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVN1bkdsb3cudmFsdWUgPSAwLjM4O1xuICAgICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gbmV3IFRIUkVFLkNvbG9yKDB4MTYyNzRhKTtcbiAgICAgIGZvZy5jb2xvci5zZXRIZXgoMHgxYzMxNTkpO1xuICAgICAgZm9nLm5lYXIgPSA1MDtcbiAgICAgIGZvZy5mYXIgPSBpc1VyYmFuID8gMTY4IDogMTUyO1xuICAgICAgdGhpcy5zdGFyc1BvaW50cy52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHRoaXMubW9vbkdyb3VwLnZpc2libGUgPSB0cnVlO1xuICAgICAgdGhpcy5jbG91ZE1hdC5jb2xvci5zZXRIZXgoMHgzNjRiNzApO1xuICAgICAgdGhpcy5jbG91ZE1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgxMjIwM2IpO1xuICAgICAgdGhpcy5jbG91ZE1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuMjU7XG4gICAgICB0aGlzLmhlbWlMaWdodC5jb2xvci5zZXRIZXgoMHg1YjgyYzQpO1xuICAgICAgdGhpcy5oZW1pTGlnaHQuZ3JvdW5kQ29sb3Iuc2V0SGV4KDB4MWMyYzQ3KTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuMTg7XG4gICAgICB0aGlzLnN1bi5jb2xvci5zZXRIZXgoMHhhOGNjZmYpO1xuICAgICAgdGhpcy5zdW4uaW50ZW5zaXR5ID0gMS4zODtcbiAgICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmdFeHBvc3VyZSA9IDEuMTI7XG4gICAgICBpZiAodGhpcy5yaXZlck1hdCkge1xuICAgICAgICB0aGlzLnJpdmVyTWF0LmNvbG9yLnNldEhleChpc1VyYmFuID8gMHgxYTUwNjYgOiBpc1Jlc2lkZW50aWFsID8gMHgxZDYyODUgOiAweDIwNmQ5MSk7XG4gICAgICAgIHRoaXMucml2ZXJNYXQucm91Z2huZXNzID0gMC4xNTtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5tZXRhbG5lc3MgPSAwLjI1O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZm9hbVN0cmVha01hdCkge1xuICAgICAgICB0aGlzLmZvYW1TdHJlYWtNYXQuY29sb3Iuc2V0SGV4KDB4OWVkNGY1KTtcbiAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0Lm9wYWNpdHkgPSBpc1VyYmFuID8gMC4yOCA6IDAuMzg7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFJhaW46IG92ZXJjYXN0IGdyZXktYmx1ZSBza3ksIG1pc3R5IGZvZywgbW9vZHkgd2F0ZXIsIDNEIHJhaW4gc3RyZWFrcyAmIHN1cmZhY2UgcmlwcGxlc1xuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnNldCgxMiwgMzAsIDE0KTtcbiAgICAgIHRoaXMuc2t5VW5pZm9ybXMudVRvcENvbG9yLnZhbHVlLnNldEhleCgweDQ3NWM2ZSk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVNaWRDb2xvci52YWx1ZS5zZXRIZXgoMHg2ODdmOTEpO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51SG9yaXpvbkNvbG9yLnZhbHVlLnNldEhleCgweDhmYTRiNSk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5EaXIudmFsdWUuc2V0KDAuMiwgMC43LCAtMC42OCkubm9ybWFsaXplKCk7XG4gICAgICB0aGlzLnNreVVuaWZvcm1zLnVTdW5Db2xvci52YWx1ZS5zZXRIZXgoMHhkOGU2ZjApO1xuICAgICAgdGhpcy5za3lVbmlmb3Jtcy51U3VuR2xvdy52YWx1ZSA9IDAuMTU7XG4gICAgICB0aGlzLnNjZW5lLmJhY2tncm91bmQgPSBuZXcgVEhSRUUuQ29sb3IoMHg3ZDkzYTYpO1xuICAgICAgZm9nLmNvbG9yLnNldEhleCgweDhhYTBiMik7XG4gICAgICBmb2cubmVhciA9IDQyO1xuICAgICAgZm9nLmZhciA9IGlzVXJiYW4gPyAxNDggOiAxMzY7XG4gICAgICB0aGlzLnN0YXJzUG9pbnRzLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMubW9vbkdyb3VwLnZpc2libGUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuY29sb3Iuc2V0SGV4KDB4N2M4ZjllKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmUuc2V0SGV4KDB4MjgzNjQyKTtcbiAgICAgIHRoaXMuY2xvdWRNYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwLjE4O1xuICAgICAgdGhpcy5oZW1pTGlnaHQuY29sb3Iuc2V0SGV4KDB4YjhjY2Q5KTtcbiAgICAgIHRoaXMuaGVtaUxpZ2h0Lmdyb3VuZENvbG9yLnNldEhleCgweDM2NGE1NCk7XG4gICAgICB0aGlzLmhlbWlMaWdodC5pbnRlbnNpdHkgPSAxLjQ4O1xuICAgICAgdGhpcy5zdW4uY29sb3Iuc2V0SGV4KDB4ZGJlOGYyKTtcbiAgICAgIHRoaXMuc3VuLmludGVuc2l0eSA9IDEuNDU7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRvbmVNYXBwaW5nRXhwb3N1cmUgPSAxLjAyO1xuICAgICAgaWYgKHRoaXMucml2ZXJNYXQpIHtcbiAgICAgICAgdGhpcy5yaXZlck1hdC5jb2xvci5zZXRIZXgoaXNVcmJhbiA/IDB4MWY1ZjZiIDogaXNSZXNpZGVudGlhbCA/IDB4MjQ3NzhjIDogMHgyNzgzOTkpO1xuICAgICAgICB0aGlzLnJpdmVyTWF0LnJvdWdobmVzcyA9IDAuMTY7XG4gICAgICAgIHRoaXMucml2ZXJNYXQubWV0YWxuZXNzID0gMC4yMjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmZvYW1TdHJlYWtNYXQpIHtcbiAgICAgICAgdGhpcy5mb2FtU3RyZWFrTWF0LmNvbG9yLnNldEhleCgweGNiZThmNSk7XG4gICAgICAgIHRoaXMuZm9hbVN0cmVha01hdC5vcGFjaXR5ID0gMC4zNjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN1bi5wb3NpdGlvbi5zZXQoXG4gICAgICB0aGlzLmdldFJpdmVyQ2VudGVyWCgwKSArIHRoaXMuc3VuQmFzZU9mZnNldC54LFxuICAgICAgdGhpcy5zdW5CYXNlT2Zmc2V0LnksXG4gICAgICB0aGlzLnN1bkJhc2VPZmZzZXQueixcbiAgICApO1xuXG4gICAgLy8gUmFpbiBwYXJ0aWNsZXMgJiByaXBwbGVzIHZpc2liaWxpdHlcbiAgICBjb25zdCBpc1JhaW4gPSB3ZWF0aGVyID09PSAncmFpbic7XG4gICAgdGhpcy5yYWluTGluZXMudmlzaWJsZSA9IGlzUmFpbjtcbiAgICBmb3IgKGNvbnN0IHJwIG9mIHRoaXMucmFpblJpcHBsZXMpIHtcbiAgICAgIHJwLm1lc2gudmlzaWJsZSA9IGlzUmFpbjtcbiAgICB9XG5cbiAgICAvLyBCb2F0IGhlYWRsaWdodCwgYmVhbSAmIGRlY2sgbGFudGVyblxuICAgIGNvbnN0IGlzTmlnaHQgPSB3ZWF0aGVyID09PSAnbmlnaHQnO1xuICAgIGNvbnN0IGlzU3Vuc2V0ID0gd2VhdGhlciA9PT0gJ3N1bnNldCc7XG4gICAgdGhpcy5ib2F0SGVhZGxpZ2h0LmludGVuc2l0eSA9IGlzTmlnaHQgPyA1NiA6IGlzU3Vuc2V0ID8gMjIgOiBpc1JhaW4gPyAxOCA6IDA7XG4gICAgdGhpcy5ib2F0RGVja0xpZ2h0LmludGVuc2l0eSA9IGlzTmlnaHQgPyA5LjUgOiBpc1N1bnNldCA/IDMuNSA6IGlzUmFpbiA/IDIuNSA6IDA7XG4gICAgdGhpcy5ib2F0TGFtcE1lc2gudmlzaWJsZSA9IGlzTmlnaHQgfHwgaXNTdW5zZXQgfHwgaXNSYWluO1xuICAgIHRoaXMuYm9hdEJlYW1NZXNoLnZpc2libGUgPSBpc05pZ2h0IHx8IGlzU3Vuc2V0O1xuICAgIGNvbnN0IGJlYW1NYXQgPSB0aGlzLmJvYXRCZWFtTWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5TaGFkZXJNYXRlcmlhbDtcbiAgICBiZWFtTWF0LnVuaWZvcm1zLnVPcGFjaXR5LnZhbHVlID0gaXNOaWdodCA/IDAuMjQgOiAwLjEyO1xuXG4gICAgLy8gRG9jayBwb2ludCBsaWdodHNcbiAgICBjb25zdCBkb2NrTGlnaHRJbnRlbnNpdHkgPSBpc05pZ2h0ID8gMTggOiBpc1N1bnNldCA/IDggOiBpc1JhaW4gPyA1IDogMDtcbiAgICBpZiAodGhpcy5zdGFydERvY2tMaWdodCkgdGhpcy5zdGFydERvY2tMaWdodC5pbnRlbnNpdHkgPSBkb2NrTGlnaHRJbnRlbnNpdHk7XG4gICAgaWYgKHRoaXMuZ29hbERvY2tMaWdodCkgdGhpcy5nb2FsRG9ja0xpZ2h0LmludGVuc2l0eSA9IGRvY2tMaWdodEludGVuc2l0eSAqIDEuMjtcblxuICAgIC8vIFN0cmVldGxhbXAgZ2xvdyBoYWxvc1xuICAgIGNvbnN0IHNob3dIYWxvcyA9IGlzTmlnaHQgfHwgaXNTdW5zZXQgfHwgaXNSYWluO1xuICAgIHRoaXMuc3RyZWV0bGFtcEhhbG9NYXQub3BhY2l0eSA9IGlzTmlnaHQgPyAwLjU2IDogaXNTdW5zZXQgPyAwLjM0IDogMC4yMjtcbiAgICBmb3IgKGNvbnN0IGhhbG8gb2YgdGhpcy5zdHJlZXRsYW1wSGFsb3MpIHtcbiAgICAgIGhhbG8udmlzaWJsZSA9IHNob3dIYWxvcztcbiAgICB9XG5cbiAgICAvLyBFbWlzc2l2ZSBtYXRlcmlhbCBpbnRlbnNpdHkgdXBkYXRlcyBhY3Jvc3MgYWxsIHN0YWdlc1xuICAgIGNvbnN0IGxhbXBJbnRlbnNpdHkgPSBpc05pZ2h0ID8gMi44IDogaXNTdW5zZXQgPyAxLjUgOiBpc1JhaW4gPyAxLjE1IDogMC40NTtcbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLmVtaXNzaXZlTGFtcE1hdHMpIHtcbiAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IGxhbXBJbnRlbnNpdHk7XG4gICAgfVxuXG4gICAgY29uc3Qgd2FybVdpbkludGVuc2l0eSA9IGlzTmlnaHQgPyAxLjg1IDogaXNTdW5zZXQgPyAwLjg1IDogaXNSYWluID8gMC40MiA6IDAuMDtcbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLmVtaXNzaXZlV2luZG93V2FybU1hdHMpIHtcbiAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHhmZmNmNzUpO1xuICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gd2FybVdpbkludGVuc2l0eTtcbiAgICB9XG5cbiAgICBjb25zdCBjb29sV2luSW50ZW5zaXR5ID0gaXNOaWdodCA/IDEuMjUgOiBpc1N1bnNldCA/IDAuNDggOiBpc1JhaW4gPyAwLjI4IDogMC4wO1xuICAgIGZvciAoY29uc3QgbWF0IG9mIHRoaXMuZW1pc3NpdmVXaW5kb3dDb29sTWF0cykge1xuICAgICAgbWF0LmVtaXNzaXZlLnNldEhleChpc1N1bnNldCA/IDB4ZmZiODdhIDogMHg5Y2Q4ZmYpO1xuICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gY29vbFdpbkludGVuc2l0eTtcbiAgICB9XG5cbiAgICBjb25zdCBoYXphcmRJbnRlbnNpdHkgPSBpc05pZ2h0ID8gMC41NSA6IGlzUmFpbiA/IDAuMjIgOiAwLjA7XG4gICAgZm9yIChjb25zdCBtYXQgb2YgdGhpcy5lbWlzc2l2ZUhhemFyZE1hdHMpIHtcbiAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHhmZmM5MzMpO1xuICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gaGF6YXJkSW50ZW5zaXR5O1xuICAgIH1cblxuICAgIGNvbnN0IHRyYXNoR2xvdyA9IGlzTmlnaHQgPyAwLjM2IDogaXNSYWluID8gMC4xNCA6IDAuMDtcbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLnRyYXNoR2xvd01hdHMpIHtcbiAgICAgIG1hdC5lbWlzc2l2ZS5jb3B5KG1hdC5jb2xvcik7XG4gICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSB0cmFzaEdsb3c7XG4gICAgfVxuXG4gICAgLy8gRGlzdGFudCBob3Jpem9uIHNreWxpbmUgc3VidGxlIGdsb3cgYXQgbmlnaHRcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5ob3Jpem9uU2t5bGluZU1hdHMpIHtcbiAgICAgIGlmIChpc05pZ2h0KSB7XG4gICAgICAgIGl0ZW0ubWF0LmNvbG9yLnNldEhleCgweDFmMzA1Mik7XG4gICAgICAgIGl0ZW0ubWF0LmVtaXNzaXZlLnNldEhleCgweDJhM2I1Yyk7XG4gICAgICAgIGl0ZW0ubWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC40NTtcbiAgICAgIH0gZWxzZSBpZiAoaXNTdW5zZXQpIHtcbiAgICAgICAgaXRlbS5tYXQuY29sb3Iuc2V0SGV4KGl0ZW0uYmFzZUNvbG9yKS5sZXJwKG5ldyBUSFJFRS5Db2xvcigweGM5N2U3NSksIDAuMzUpO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgzYTIwMjgpO1xuICAgICAgICBpdGVtLm1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDAuMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGl0ZW0ubWF0LmNvbG9yLnNldEhleChpdGVtLmJhc2VDb2xvcik7XG4gICAgICAgIGl0ZW0ubWF0LmVtaXNzaXZlLnNldEhleCgweDAwMDAwMCk7XG4gICAgICAgIGl0ZW0ubWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNldEJvYXRGbGFzaCgwKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhdGljIHNtb290aGVyc3RlcCh0OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGMgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gICAgcmV0dXJuIGMgKiBjICogYyAqIChjICogKGMgKiA2IC0gMTUpICsgMTApO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnZlWEF0RGlzdGFuY2UoczogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdGFydFN0cmFpZ2h0ID0gNDg7XG4gICAgY29uc3Qgc3RhcnRSYW1wID0gNjA7XG4gICAgY29uc3QgZ29hbFN0cmFpZ2h0ID0gNTU7XG4gICAgY29uc3QgZ29hbFJhbXAgPSA3MDtcbiAgICBjb25zdCBjb3Vyc2VMZW5ndGggPSBTVEFHRVNbdGhpcy5jdXJyZW50U3RhZ2VdLmNvdXJzZURpc3RhbmNlO1xuICAgIGNvbnN0IGdvYWxTdHJhaWdodFN0YXJ0ID0gY291cnNlTGVuZ3RoIC0gZ29hbFN0cmFpZ2h0O1xuXG4gICAgaWYgKHMgPD0gc3RhcnRTdHJhaWdodCB8fCBzID49IGdvYWxTdHJhaWdodFN0YXJ0KSB7XG4gICAgICByZXR1cm4gMDtcbiAgICB9XG5cbiAgICBjb25zdCBzdGFydEVudiA9XG4gICAgICBzIDwgc3RhcnRTdHJhaWdodCArIHN0YXJ0UmFtcFxuICAgICAgICA/IFJpdmVyV29ybGQuc21vb3RoZXJzdGVwKChzIC0gc3RhcnRTdHJhaWdodCkgLyBzdGFydFJhbXApXG4gICAgICAgIDogMTtcbiAgICBjb25zdCBnb2FsRW52ID1cbiAgICAgIHMgPiBnb2FsU3RyYWlnaHRTdGFydCAtIGdvYWxSYW1wXG4gICAgICAgID8gUml2ZXJXb3JsZC5zbW9vdGhlcnN0ZXAoKGdvYWxTdHJhaWdodFN0YXJ0IC0gcykgLyBnb2FsUmFtcClcbiAgICAgICAgOiAxO1xuICAgIGNvbnN0IGVudmVsb3BlID0gc3RhcnRFbnYgKiBnb2FsRW52O1xuXG4gICAgY29uc3QgdSA9IHMgLSBzdGFydFN0cmFpZ2h0O1xuICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZSA9PT0gJ3VyYmFuJykge1xuICAgICAgcmV0dXJuIGVudmVsb3BlICogKDE0LjAgKiBNYXRoLnNpbih1ICogMC4wMjgpICsgNS44ICogTWF0aC5zaW4odSAqIDAuMDYxKSk7XG4gICAgfVxuICAgIGlmICh0aGlzLmN1cnJlbnRTdGFnZSA9PT0gJ3Jlc2lkZW50aWFsJykge1xuICAgICAgcmV0dXJuIGVudmVsb3BlICogKDEzLjAgKiBNYXRoLnNpbih1ICogMC4wMjYpIC0gNS41ICogTWF0aC5zaW4odSAqIDAuMDU0KSk7XG4gICAgfVxuICAgIHJldHVybiBlbnZlbG9wZSAqICgxNS4wICogTWF0aC5zaW4odSAqIDAuMDIzKSArIDYuMCAqIE1hdGguc2luKHUgKiAwLjA0OSkpO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnZlU2xvcGVBdERpc3RhbmNlKHM6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgZXBzID0gMC4yNTtcbiAgICByZXR1cm4gKHRoaXMuZ2V0Q3VydmVYQXREaXN0YW5jZShzICsgZXBzKSAtIHRoaXMuZ2V0Q3VydmVYQXREaXN0YW5jZShzIC0gZXBzKSkgLyAoMiAqIGVwcyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Uml2ZXJDZW50ZXJYKHo6IG51bWJlcik6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuZ2V0Q3VydmVYQXREaXN0YW5jZSh0aGlzLnNjcm9sbERpc3RhbmNlIC0geik7XG4gIH1cblxuICBwdWJsaWMgZ2V0Uml2ZXJTbG9wZSh6OiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmdldEN1cnZlU2xvcGVBdERpc3RhbmNlKHRoaXMuc2Nyb2xsRGlzdGFuY2UgLSB6KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRSaXZlcllhdyh6OiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiAtTWF0aC5hdGFuKHRoaXMuZ2V0Uml2ZXJTbG9wZSh6KSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2Nyb2xsRGlzdGFuY2UoZGlzdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY3JvbGxEaXN0YW5jZSA9IGRpc3Q7XG4gICAgdGhpcy51cGRhdGVDdXJ2ZWRHZW9tZXRyeSgpO1xuICAgIHRoaXMuc3luY1NjZW5lcnlUcmFuc2Zvcm1zKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwTGlnaHRpbmcoKTogdm9pZCB7XG4gICAgY29uc3QgaGVtaSA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhkZmY3ZmYsIDB4M2E3ZDRhLCAxLjUpO1xuICAgIHRoaXMuc2NlbmUuYWRkKGhlbWkpO1xuICAgIHRoaXMuaGVtaUxpZ2h0ID0gaGVtaTtcblxuICAgIGNvbnN0IHN1biA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZmZmNWRjLCAyLjUpO1xuICAgIHN1bi5wb3NpdGlvbi5zZXQoMTgsIDMyLCAxNik7XG4gICAgc3VuLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIHN1bi5zaGFkb3cubWFwU2l6ZS5zZXQoMTAyNCwgMTAyNCk7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEubmVhciA9IDI7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEuZmFyID0gOTU7XG4gICAgc3VuLnNoYWRvdy5jYW1lcmEubGVmdCA9IC0yODtcbiAgICBzdW4uc2hhZG93LmNhbWVyYS5yaWdodCA9IDI4O1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLnRvcCA9IDM0O1xuICAgIHN1bi5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC0yMjtcbiAgICBzdW4uc2hhZG93LmJpYXMgPSAtMC4wMDA1O1xuICAgIHRoaXMuc2NlbmUuYWRkKHN1bik7XG4gICAgdGhpcy5zY2VuZS5hZGQoc3VuLnRhcmdldCk7XG4gICAgdGhpcy5zdW4gPSBzdW47XG4gIH1cblxuICBwcml2YXRlIHNldHVwU2t5QW5kSG9yaXpvbigpOiB2b2lkIHtcbiAgICAvLyBHcmFkaWVudCBza3kgZG9tZSAoemVuaXRoIC0+IG1pZCAtPiBob3Jpem9uICsgc29mdCBzdW4vbW9vbiBnbG93KVxuICAgIHRoaXMuc2t5VW5pZm9ybXMgPSB7XG4gICAgICB1VG9wQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweDNiYThmMikgfSxcbiAgICAgIHVNaWRDb2xvcjogeyB2YWx1ZTogbmV3IFRIUkVFLkNvbG9yKDB4NzRkMmZmKSB9LFxuICAgICAgdUhvcml6b25Db2xvcjogeyB2YWx1ZTogbmV3IFRIUkVFLkNvbG9yKDB4YjJlY2ZmKSB9LFxuICAgICAgdVN1bkRpcjogeyB2YWx1ZTogbmV3IFRIUkVFLlZlY3RvcjMoMC4zMiwgMC41OCwgLTAuNzUpLm5vcm1hbGl6ZSgpIH0sXG4gICAgICB1U3VuQ29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGZmZjZkNikgfSxcbiAgICAgIHVTdW5HbG93OiB7IHZhbHVlOiAwLjY1IH0sXG4gICAgfTtcbiAgICBjb25zdCBza3lHZW8gPSBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoMjA1LCAyNCwgMTYpO1xuICAgIGNvbnN0IHNreU1hdCA9IG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB1bmlmb3JtczogdGhpcy5za3lVbmlmb3JtcyxcbiAgICAgIHNpZGU6IFRIUkVFLkJhY2tTaWRlLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICBmb2c6IGZhbHNlLFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGREaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2V29ybGREaXIgPSBub3JtYWxpemUocG9zaXRpb24pO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdVRvcENvbG9yO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdU1pZENvbG9yO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdUhvcml6b25Db2xvcjtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVTdW5EaXI7XG4gICAgICAgIHVuaWZvcm0gdmVjMyB1U3VuQ29sb3I7XG4gICAgICAgIHVuaWZvcm0gZmxvYXQgdVN1bkdsb3c7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2V29ybGREaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2ZWMzIGRpciA9IG5vcm1hbGl6ZSh2V29ybGREaXIpO1xuICAgICAgICAgIGZsb2F0IGggPSBjbGFtcChkaXIueSwgMC4wLCAxLjApO1xuICAgICAgICAgIHZlYzMgY29sID0gbWl4KHVIb3Jpem9uQ29sb3IsIHVNaWRDb2xvciwgc21vb3Roc3RlcCgwLjAsIDAuMjgsIGgpKTtcbiAgICAgICAgICBjb2wgPSBtaXgoY29sLCB1VG9wQ29sb3IsIHNtb290aHN0ZXAoMC4yNCwgMC44NSwgaCkpO1xuICAgICAgICAgIGZsb2F0IHN1bkRvdCA9IG1heChkb3QoZGlyLCBub3JtYWxpemUodVN1bkRpcikpLCAwLjApO1xuICAgICAgICAgIGZsb2F0IGhhbG8gPSBwb3coc3VuRG90LCAxMi4wKSAqIDAuMzUgKyBwb3coc3VuRG90LCAxMjAuMCkgKiAwLjk7XG4gICAgICAgICAgY29sICs9IHVTdW5Db2xvciAqIGhhbG8gKiB1U3VuR2xvdztcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgMS4wKTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICB0aGlzLnNreURvbWUgPSBuZXcgVEhSRUUuTWVzaChza3lHZW8sIHNreU1hdCk7XG4gICAgdGhpcy5za3lEb21lLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnNreURvbWUpO1xuXG4gICAgLy8gTmlnaHQgc3RhcmZpZWxkIGluIHRoZSB1cHBlciBza3kgZG9tZVxuICAgIGNvbnN0IHN0YXJDb3VudCA9IDI0MDtcbiAgICBjb25zdCBzdGFyUG9zID0gbmV3IEZsb2F0MzJBcnJheShzdGFyQ291bnQgKiAzKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0YXJDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB0aGV0YSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHBoaSA9IE1hdGguYWNvcygwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuODQpO1xuICAgICAgY29uc3QgciA9IDE4NTtcbiAgICAgIHN0YXJQb3NbaSAqIDNdID0gciAqIE1hdGguc2luKHBoaSkgKiBNYXRoLmNvcyh0aGV0YSk7XG4gICAgICBzdGFyUG9zW2kgKiAzICsgMV0gPSByICogTWF0aC5jb3MocGhpKTtcbiAgICAgIHN0YXJQb3NbaSAqIDMgKyAyXSA9IHIgKiBNYXRoLnNpbihwaGkpICogTWF0aC5zaW4odGhldGEpO1xuICAgIH1cbiAgICBjb25zdCBzdGFyR2VvID0gbmV3IFRIUkVFLkJ1ZmZlckdlb21ldHJ5KCk7XG4gICAgc3Rhckdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZShzdGFyUG9zLCAzKSk7XG4gICAgY29uc3Qgc3Rhck1hdCA9IG5ldyBUSFJFRS5Qb2ludHNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhlYWY0ZmYsXG4gICAgICBzaXplOiAxLjUsXG4gICAgICBzaXplQXR0ZW51YXRpb246IHRydWUsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuOSxcbiAgICAgIGZvZzogZmFsc2UsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnN0YXJzUG9pbnRzID0gbmV3IFRIUkVFLlBvaW50cyhzdGFyR2VvLCBzdGFyTWF0KTtcbiAgICB0aGlzLnN0YXJzUG9pbnRzLnZpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXJzUG9pbnRzLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN0YXJzUG9pbnRzKTtcblxuICAgIC8vIEdsb3dpbmcgbmlnaHQgbW9vbiB3aXRoIHNvZnQgb3V0ZXIgaGFsb1xuICAgIHRoaXMubW9vbkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgY29uc3QgbW9vbkRpc2MgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSg1LjgsIDE2LCAxMiksXG4gICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoeyBjb2xvcjogMHhmZmY4ZGMsIGZvZzogZmFsc2UgfSksXG4gICAgKTtcbiAgICBjb25zdCBtb29uSGFsbyA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDEwLjUsIDE2LCAxMiksXG4gICAgICBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhhYWQwZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjIyLFxuICAgICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICAgIGZvZzogZmFsc2UsXG4gICAgICB9KSxcbiAgICApO1xuICAgIHRoaXMubW9vbkdyb3VwLmFkZChtb29uRGlzYyk7XG4gICAgdGhpcy5tb29uR3JvdXAuYWRkKG1vb25IYWxvKTtcbiAgICB0aGlzLm1vb25Hcm91cC5wb3NpdGlvbi5zZXQoNjYsIDM5LCAtMTQ4KTtcbiAgICB0aGlzLm1vb25Hcm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5tb29uR3JvdXApO1xuXG4gICAgdGhpcy5ob3Jpem9uR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmhvcml6b25Hcm91cCk7XG5cbiAgICB0aGlzLm5hdHVyZUhvcml6b25Hcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHRoaXMucmVzaWRlbnRpYWxIb3Jpem9uR3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICB0aGlzLnVyYmFuSG9yaXpvbkdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgdGhpcy5ob3Jpem9uR3JvdXAuYWRkKHRoaXMubmF0dXJlSG9yaXpvbkdyb3VwKTtcbiAgICB0aGlzLmhvcml6b25Hcm91cC5hZGQodGhpcy5yZXNpZGVudGlhbEhvcml6b25Hcm91cCk7XG4gICAgdGhpcy5ob3Jpem9uR3JvdXAuYWRkKHRoaXMudXJiYW5Ib3Jpem9uR3JvdXApO1xuXG4gICAgLy8gU3RhZ2UgMTogRGlzdGFudCBsb3ctcG9seSBzdW5saXQgbW91bnRhaW4gcmFuZ2VcbiAgICBjb25zdCBoaWxsTWF0RmFyID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDVhYjg4NSxcbiAgICAgIHJvdWdobmVzczogMC45LFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgfSk7XG4gICAgY29uc3QgaGlsbE1hdE1pZCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHgzZmEzNjIsXG4gICAgICByb3VnaG5lc3M6IDAuODgsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcblxuICAgIGNvbnN0IGhpbGxDb25maWdzID0gW1xuICAgICAgeyB4OiAtOTIsIHo6IC0xMzUsIHI6IDM0LCBoOiAyOCwgbWF0OiBoaWxsTWF0RmFyIH0sXG4gICAgICB7IHg6IC01OCwgejogLTEzOCwgcjogMzIsIGg6IDI1LCBtYXQ6IGhpbGxNYXRGYXIgfSxcbiAgICAgIHsgeDogLTIyLCB6OiAtMTQyLCByOiAyOCwgaDogMjIsIG1hdDogaGlsbE1hdEZhciB9LFxuICAgICAgeyB4OiAyNCwgejogLTE0MCwgcjogMzAsIGg6IDI1LCBtYXQ6IGhpbGxNYXRGYXIgfSxcbiAgICAgIHsgeDogNjAsIHo6IC0xMzQsIHI6IDM2LCBoOiAzMCwgbWF0OiBoaWxsTWF0RmFyIH0sXG4gICAgICB7IHg6IDk2LCB6OiAtMTMyLCByOiAzNCwgaDogMjcsIG1hdDogaGlsbE1hdEZhciB9LFxuICAgICAgeyB4OiAtNDIsIHo6IC0xMjIsIHI6IDIyLCBoOiAxNiwgbWF0OiBoaWxsTWF0TWlkIH0sXG4gICAgICB7IHg6IDQ2LCB6OiAtMTIwLCByOiAyNCwgaDogMTcsIG1hdDogaGlsbE1hdE1pZCB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBoYyBvZiBoaWxsQ29uZmlncykge1xuICAgICAgY29uc3QgZ2VvID0gbmV3IFRIUkVFLkNvbmVHZW9tZXRyeShoYy5yLCBoYy5oLCA2KTtcbiAgICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIGhjLm1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChoYy54LCBoYy5oICogMC40MiAtIDEsIGhjLnopO1xuICAgICAgdGhpcy5uYXR1cmVIb3Jpem9uR3JvdXAuYWRkKG1lc2gpO1xuICAgIH1cblxuICAgIC8vIFN0YWdlIDI6IFNvZnQgZGlzdGFudCBzdWJ1cmJhbiBoaWxscyArIHN0eWxpemVkIHRvd24gc2t5bGluZSBzaWxob3VldHRlc1xuICAgIGNvbnN0IHVyYmFuSGlsbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg3YmMyYTgsXG4gICAgICByb3VnaG5lc3M6IDAuOTIsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcbiAgICBmb3IgKGNvbnN0IGhjIG9mIFtcbiAgICAgIHsgeDogLTg2LCB6OiAtMTQ2LCByOiAzOCwgaDogMjAgfSxcbiAgICAgIHsgeDogLTM0LCB6OiAtMTQ4LCByOiAzNCwgaDogMTcgfSxcbiAgICAgIHsgeDogMjgsIHo6IC0xNDgsIHI6IDM2LCBoOiAxOCB9LFxuICAgICAgeyB4OiA4NCwgejogLTE0NCwgcjogMzgsIGg6IDIxIH0sXG4gICAgXSkge1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoaGMuciwgaGMuaCwgNiksIHVyYmFuSGlsbE1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldChoYy54LCBoYy5oICogMC40MiAtIDEsIGhjLnopO1xuICAgICAgdGhpcy5yZXNpZGVudGlhbEhvcml6b25Hcm91cC5hZGQobWVzaCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2t5bGluZUNvbG9ycyA9IFsweGI0ZDRlNiwgMHhjOGRjZTgsIDB4ZDlkM2M3XTtcbiAgICBjb25zdCBza3lsaW5lTWF0cyA9IHNreWxpbmVDb2xvcnMubWFwKChjb2wpID0+IHtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBjb2wsIHJvdWdobmVzczogMC44NSwgZmxhdFNoYWRpbmc6IHRydWUgfSk7XG4gICAgICB0aGlzLmhvcml6b25Ta3lsaW5lTWF0cy5wdXNoKHsgbWF0LCBiYXNlQ29sb3I6IGNvbCB9KTtcbiAgICAgIHJldHVybiBtYXQ7XG4gICAgfSk7XG4gICAgY29uc3Qgc2t5bGluZVNwZWNzID0gW1xuICAgICAgWy05MiwgMTIsIDE4LCAxMF0sIFstNzYsIDE0LCAxNCwgMTBdLCBbLTYwLCAxMSwgMjIsIDEwXSwgWy00NiwgMTUsIDE2LCAxMF0sXG4gICAgICBbLTMyLCAxMCwgMTIsIDldLCBbMzAsIDEyLCAxNSwgMTBdLCBbNDQsIDE0LCAyMSwgMTBdLCBbNjAsIDExLCAxNCwgOV0sXG4gICAgICBbNzQsIDE1LCAxOSwgMTBdLCBbOTAsIDEzLCAxNSwgMTBdLFxuICAgIF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBza3lsaW5lU3BlY3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IFtieCwgYncsIGJoLCBiZF0gPSBza3lsaW5lU3BlY3NbaV07XG4gICAgICBjb25zdCBibGRnID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICAgIG5ldyBUSFJFRS5Cb3hHZW9tZXRyeShidywgYmgsIGJkKSxcbiAgICAgICAgc2t5bGluZU1hdHNbaSAlIHNreWxpbmVNYXRzLmxlbmd0aF0sXG4gICAgICApO1xuICAgICAgYmxkZy5wb3NpdGlvbi5zZXQoYngsIGJoICogMC41IC0gMSwgLTEzNCAtIChpICUgMykgKiA0KTtcbiAgICAgIHRoaXMucmVzaWRlbnRpYWxIb3Jpem9uR3JvdXAuYWRkKGJsZGcpO1xuICAgIH1cblxuICAgIC8vIFN0YWdlIDM6IERlbnNlIGRpc3RhbnQgbWV0cm9wb2xpdGFuIHNreXNjcmFwZXIgc2t5bGluZVxuICAgIGNvbnN0IG1ldHJvU3BlY3NDb2xvcnM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgWzB4ODlhZWMyLCAwLjY1XSxcbiAgICAgIFsweGE0YzBkMCwgMC43Ml0sXG4gICAgICBbMHhiZWQwZGIsIDAuNzhdLFxuICAgICAgWzB4NzQ5ZGIyLCAwLjYwXSxcbiAgICBdO1xuICAgIGNvbnN0IG1ldHJvTWF0cyA9IG1ldHJvU3BlY3NDb2xvcnMubWFwKChbY29sLCByb3VnaF0pID0+IHtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiBjb2wsIHJvdWdobmVzczogcm91Z2gsIGZsYXRTaGFkaW5nOiB0cnVlIH0pO1xuICAgICAgdGhpcy5ob3Jpem9uU2t5bGluZU1hdHMucHVzaCh7IG1hdCwgYmFzZUNvbG9yOiBjb2wgfSk7XG4gICAgICByZXR1cm4gbWF0O1xuICAgIH0pO1xuICAgIGNvbnN0IG1ldHJvU3BlY3MgPSBbXG4gICAgICBbLTk4LCAxNiwgNDgsIDE0XSwgWy04MCwgMTQsIDU4LCAxM10sIFstNjQsIDE4LCA0MiwgMTRdLCBbLTQ2LCAxNSwgNjQsIDE0XSxcbiAgICAgIFstMzAsIDEzLCA0NiwgMTJdLCBbLTE0LCAxNCwgNTQsIDEyXSwgWzIsIDE2LCA0MCwgMTJdLCBbMTgsIDE1LCA2MiwgMTRdLFxuICAgICAgWzM0LCAxNCwgNDgsIDEyXSwgWzUwLCAxOCwgNTYsIDE0XSwgWzY4LCAxNSwgNDQsIDEzXSwgWzg2LCAxNiwgNTIsIDE0XSxcbiAgICBdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbWV0cm9TcGVjcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgW2J4LCBidywgYmgsIGJkXSA9IG1ldHJvU3BlY3NbaV07XG4gICAgICBjb25zdCB0b3dlciA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoYncsIGJoLCBiZCksXG4gICAgICAgIG1ldHJvTWF0c1tpICUgbWV0cm9NYXRzLmxlbmd0aF0sXG4gICAgICApO1xuICAgICAgdG93ZXIucG9zaXRpb24uc2V0KGJ4LCBiaCAqIDAuNSAtIDEsIC0xNTIgLSAoaSAlIDMpICogNik7XG4gICAgICB0aGlzLnVyYmFuSG9yaXpvbkdyb3VwLmFkZCh0b3dlcik7XG4gICAgfVxuXG4gICAgLy8gU2hhcmVkIHN0eWxpemVkIHB1ZmZ5IGxvdy1wb2x5IGNsb3VkcyBoaWdoIGluIHRoZSBza3lcbiAgICBjb25zdCBjbG91ZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICByb3VnaG5lc3M6IDAuODUsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcbiAgICB0aGlzLmNsb3VkTWF0ID0gY2xvdWRNYXQ7XG4gICAgY29uc3QgY2xvdWRTcG90cyA9IFtcbiAgICAgIFstNTUsIDI1LCAtODgsIDEuM10sXG4gICAgICBbLTI4LCAyNiwgLTg1LCAxLjRdLFxuICAgICAgWzE4LCAzMCwgLTEwNSwgMS44XSxcbiAgICAgIFs0OCwgMjQsIC03NSwgMS4zXSxcbiAgICAgIFstMTAsIDI5LCAtMTE4LCAxLjZdLFxuICAgICAgWzc1LCAyNywgLTk1LCAxLjVdLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBbY3gsIGN5LCBjeiwgc2NdIG9mIGNsb3VkU3BvdHMpIHtcbiAgICAgIGNvbnN0IGcgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIGNvbnN0IG9mZnNldHMgPSBbXG4gICAgICAgIFswLCAwLCAwLCAzLjJdLFxuICAgICAgICBbLTIuOCwgLTAuNCwgMC40LCAyLjNdLFxuICAgICAgICBbMi43LCAtMC4zLCAtMC4zLCAyLjRdLFxuICAgICAgICBbMC40LCAxLjEsIDAuMiwgMi4xXSxcbiAgICAgIF07XG4gICAgICBmb3IgKGNvbnN0IFtveCwgb3ksIG96LCByYWRdIG9mIG9mZnNldHMpIHtcbiAgICAgICAgY29uc3QgcHVmZiA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5JY29zYWhlZHJvbkdlb21ldHJ5KHJhZCwgMSksIGNsb3VkTWF0KTtcbiAgICAgICAgcHVmZi5wb3NpdGlvbi5zZXQob3gsIG95LCBveik7XG4gICAgICAgIHB1ZmYuc2NhbGUuc2V0KDEuMiwgMC42NSwgMC45KTtcbiAgICAgICAgZy5hZGQocHVmZik7XG4gICAgICB9XG4gICAgICBnLnBvc2l0aW9uLnNldChjeCwgY3ksIGN6KTtcbiAgICAgIGcuc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgIHRoaXMuaG9yaXpvbkdyb3VwLmFkZChnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldHVwQm9hdExpZ2h0aW5nKCk6IHZvaWQge1xuICAgIC8vIEZvcndhcmQgYm93IGhlYWRsaWdodCBzcG90bGlnaHQgaWxsdW1pbmF0aW5nIHRoZSByaXZlciBhaGVhZCBhdCBuaWdodC9kdXNrL3JhaW5cbiAgICB0aGlzLmJvYXRIZWFkbGlnaHQgPSBuZXcgVEhSRUUuU3BvdExpZ2h0KDB4ZmZmMWM0LCAwLCA0MCwgTWF0aC5QSSAvIDQuMiwgMC41NSwgMS40KTtcbiAgICB0aGlzLmJvYXRIZWFkbGlnaHQucG9zaXRpb24uc2V0KDAsIDEuNjUsIC0xLjYpO1xuICAgIGNvbnN0IHRhcmdldCA9IG5ldyBUSFJFRS5PYmplY3QzRCgpO1xuICAgIHRhcmdldC5wb3NpdGlvbi5zZXQoMCwgMC4wLCAtMTUuMCk7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRhcmdldCk7XG4gICAgdGhpcy5ib2F0SGVhZGxpZ2h0LnRhcmdldCA9IHRhcmdldDtcbiAgICB0aGlzLmJvYXRHcm91cC5hZGQodGhpcy5ib2F0SGVhZGxpZ2h0KTtcblxuICAgIC8vIFdhcm0gZGVjay9jYWJpbiBsYW50ZXJuIHBvaW50IGxpZ2h0IHNvIHRoZSBib2F0IGl0c2VsZiBzdGF5cyBjcmlzcCAmIGNvenkgYXQgbmlnaHRcbiAgICB0aGlzLmJvYXREZWNrTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodCgweGZmZDI3ZCwgMCwgMTQsIDEuNyk7XG4gICAgdGhpcy5ib2F0RGVja0xpZ2h0LnBvc2l0aW9uLnNldCgwLCAyLjE1LCAwLjIpO1xuICAgIHRoaXMuYm9hdEdyb3VwLmFkZCh0aGlzLmJvYXREZWNrTGlnaHQpO1xuXG4gICAgLy8gR2xvd2luZyBib3cgaGVhZGxhbXAgYnVsYlxuICAgIHRoaXMuYm9hdExhbXBNZXNoID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuU3BoZXJlR2VvbWV0cnkoMC4xOCwgMTAsIDgpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgY29sb3I6IDB4ZmZmN2Q2IH0pLFxuICAgICk7XG4gICAgdGhpcy5ib2F0TGFtcE1lc2gucG9zaXRpb24uc2V0KDAsIDEuNDUsIC0xLjg1KTtcbiAgICB0aGlzLmJvYXRMYW1wTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRoaXMuYm9hdExhbXBNZXNoKTtcblxuICAgIC8vIFN1YnRsZSB2b2x1bWV0cmljLXN0eWxlIGhlYWRsaWdodCBiZWFtIGNvbmUgZmFkaW5nIHNtb290aGx5IGFoZWFkIG9mIHRoZSBib3dcbiAgICBjb25zdCBiZWFtR2VvID0gbmV3IFRIUkVFLkNvbmVHZW9tZXRyeSgzLjQsIDEzLjUsIDIwLCAxLCB0cnVlKTtcbiAgICBiZWFtR2VvLnRyYW5zbGF0ZSgwLCAtNi43NSwgMCk7XG4gICAgYmVhbUdlby5yb3RhdGVYKE1hdGguUEkgLyAyIC0gMC4xMik7XG4gICAgY29uc3QgYmVhbU1hdCA9IG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB1bmlmb3Jtczoge1xuICAgICAgICB1Q29sb3I6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcigweGZmZWViMCkgfSxcbiAgICAgICAgdU9wYWNpdHk6IHsgdmFsdWU6IDAuMjIgfSxcbiAgICAgIH0sXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIGJsZW5kaW5nOiBUSFJFRS5BZGRpdGl2ZUJsZW5kaW5nLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVDb2xvcjtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IGZhZGUgPSBwb3coY2xhbXAodlV2LnksIDAuMCwgMS4wKSwgMS44NSk7XG4gICAgICAgICAgZmxvYXQgdGlwU29mdCA9IHNtb290aHN0ZXAoMS4wLCAwLjg4LCB2VXYueSk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNCh1Q29sb3IsIGZhZGUgKiB0aXBTb2Z0ICogdU9wYWNpdHkpO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuICAgIHRoaXMuYm9hdEJlYW1NZXNoID0gbmV3IFRIUkVFLk1lc2goYmVhbUdlbywgYmVhbU1hdCk7XG4gICAgdGhpcy5ib2F0QmVhbU1lc2gucG9zaXRpb24uc2V0KDAsIDEuNDIsIC0xLjg1KTtcbiAgICB0aGlzLmJvYXRCZWFtTWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKHRoaXMuYm9hdEJlYW1NZXNoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBSYWluU3lzdGVtKCk6IHZvaWQge1xuICAgIGNvbnN0IGRyb3BDb3VudCA9IDI2MDtcbiAgICB0aGlzLnJhaW5Qb3NpdGlvbnMgPSBuZXcgRmxvYXQzMkFycmF5KGRyb3BDb3VudCAqIDIgKiAzKTtcbiAgICB0aGlzLnJhaW5Ecm9wcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZHJvcENvdW50OyBpKyspIHtcbiAgICAgIHRoaXMucmFpbkRyb3BzLnB1c2goe1xuICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA1NCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIDI0LFxuICAgICAgICB6OiAtNjIgKyBNYXRoLnJhbmRvbSgpICogNzgsXG4gICAgICAgIHNwZWVkOiAzMiArIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgbGVuOiAxLjA1ICsgTWF0aC5yYW5kb20oKSAqIDAuNzUsXG4gICAgICB9KTtcbiAgICB9XG4gICAgY29uc3QgcmFpbkdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIHJhaW5HZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUodGhpcy5yYWluUG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgcmFpbk1hdCA9IG5ldyBUSFJFRS5MaW5lQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhkY2YyZmYsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuNDQsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcbiAgICB0aGlzLnJhaW5MaW5lcyA9IG5ldyBUSFJFRS5MaW5lU2VnbWVudHMocmFpbkdlbywgcmFpbk1hdCk7XG4gICAgdGhpcy5yYWluTGluZXMudmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMucmFpbkxpbmVzLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnJhaW5MaW5lcyk7XG5cbiAgICAvLyBFeHBhbmRpbmcgcml2ZXIgc3VyZmFjZSByYWluIHJpcHBsZXNcbiAgICBjb25zdCByaXBwbGVHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KDAuMTQsIDAuMjQsIDE0KTtcbiAgICByaXBwbGVHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHRoaXMucmFpblJpcHBsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI2OyBpKyspIHtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGQ4ZjRmZixcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuMCxcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChyaXBwbGVHZW8sIG1hdCk7XG4gICAgICBtZXNoLnBvc2l0aW9uLnNldCgwLCAwLjA0NSwgLTEwIC0gTWF0aC5yYW5kb20oKSAqIDQyKTtcbiAgICAgIG1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG4gICAgICBjb25zdCBtYXhBZ2UgPSAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjU7XG4gICAgICB0aGlzLnJhaW5SaXBwbGVzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICBtYXQsXG4gICAgICAgIGFnZTogTWF0aC5yYW5kb20oKSAqIG1heEFnZSxcbiAgICAgICAgbWF4QWdlLFxuICAgICAgICBtYXhTY2FsZTogMS41ICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgbGFuZVg6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE5LjAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgbG9hZEFzc2V0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCB0ZXhMb2FkZXIgPSBuZXcgVEhSRUUuVGV4dHVyZUxvYWRlcigpO1xuICAgIGNvbnN0IGxvYWRUZXggPSAodXJsOiBzdHJpbmcsIHJ4OiBudW1iZXIsIHJ5OiBudW1iZXIpOiBQcm9taXNlPFRIUkVFLlRleHR1cmU+ID0+XG4gICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgICAgICB0ZXhMb2FkZXIubG9hZChcbiAgICAgICAgICB1cmwsXG4gICAgICAgICAgKHQpID0+IHtcbiAgICAgICAgICAgIHQuY29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgICAgICAgICAgdC53cmFwUyA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgICAgICAgdC53cmFwVCA9IFRIUkVFLlJlcGVhdFdyYXBwaW5nO1xuICAgICAgICAgICAgdC5yZXBlYXQuc2V0KHJ4LCByeSk7XG4gICAgICAgICAgICByZXNvbHZlKHQpO1xuICAgICAgICAgIH0sXG4gICAgICAgICAgdW5kZWZpbmVkLFxuICAgICAgICAgICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGZhbGxiYWNrID0gbmV3IFRIUkVFLkRhdGFUZXh0dXJlKG5ldyBVaW50OEFycmF5KFsxODAsIDE4NSwgMTkwLCAyNTVdKSwgMSwgMSk7XG4gICAgICAgICAgICBmYWxsYmFjay5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKGZhbGxiYWNrKTtcbiAgICAgICAgICB9LFxuICAgICAgICApO1xuICAgICAgfSk7XG5cbiAgICBbXG4gICAgICB0aGlzLndhdGVyVGV4LFxuICAgICAgdGhpcy5ncmFzc1RleCxcbiAgICAgIHRoaXMuZW1iYW5rbWVudFRleCxcbiAgICAgIHRoaXMud2Fsa3dheVRleCxcbiAgICAgIHRoaXMudXJiYW5Db25jcmV0ZVRleCxcbiAgICAgIHRoaXMucmVkQnJpY2tUZXgsXG4gICAgXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy93YXRlcl9kaWZmdXNlLnBuZycsIDMsIDIyKSxcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9iYW5rX2dyYXNzLnBuZycsIDMsIDE4KSxcbiAgICAgIGxvYWRUZXgoJ2Fzc2V0cy90ZXh0dXJlcy9jb25jcmV0ZV9lbWJhbmttZW50LnBuZycsIDEuNCwgNDIpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3dhbGt3YXlfcGF2aW5nLnBuZycsIDEuNiwgMzYpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3VyYmFuX2NvbmNyZXRlLnBuZycsIDEuMSwgMzQpLFxuICAgICAgbG9hZFRleCgnYXNzZXRzL3RleHR1cmVzL3JlZF9icmljay5wbmcnLCAxLjUsIDEuNSksXG4gICAgXSk7XG5cbiAgICB0aGlzLmJ1aWxkUml2ZXJBbmRCYW5rcygpO1xuXG4gICAgY29uc3QgZ2x0ZkxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgY29uc3QgbG9hZEdsYiA9IGFzeW5jICh1cmw6IHN0cmluZywgc2NhbGUgPSAxLjApOiBQcm9taXNlPFRIUkVFLkdyb3VwPiA9PiB7XG4gICAgICBjb25zdCBnbHRmID0gYXdhaXQgZ2x0ZkxvYWRlci5sb2FkQXN5bmModXJsKTtcbiAgICAgIGNvbnN0IHJvb3QgPSBnbHRmLnNjZW5lO1xuICAgICAgcm9vdC5zY2FsZS5zZXRTY2FsYXIoc2NhbGUpO1xuICAgICAgcm9vdC50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICAgICAgaWYgKChjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgICBjb25zdCBtID0gY2hpbGQgYXMgVEhSRUUuTWVzaDtcbiAgICAgICAgICBtLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgIG0ucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgcmV0dXJuIHJvb3Q7XG4gICAgfTtcblxuICAgIGNvbnN0IFtcbiAgICAgIGJvYXQsXG4gICAgICBib3R0bGUsXG4gICAgICBjYW4sXG4gICAgICB0aXJlLFxuICAgICAgcm9ja1JlZWYsXG4gICAgICBzYW5kYmFyLFxuICAgICAgYnJpZGdlUGllcixcbiAgICAgIHJpdmVyQnVveSxcbiAgICAgIG1vb3JlZEJhcmdlLFxuICAgICAgc3RhcnREb2NrLFxuICAgICAgZ29hbERvY2ssXG4gICAgICB0cmVlLFxuICAgICAgcm9jayxcbiAgICAgIGhvdXNlQSxcbiAgICAgIGhvdXNlQixcbiAgICAgIGhvdXNlQyxcbiAgICAgIGFwYXJ0bWVudCxcbiAgICAgIHN0cmVldGxhbXAsXG4gICAgICB1cmJhblRyZWUsXG4gICAgICBoZWRnZUZlbmNlLFxuICAgICAgYmFua1N0YWlycyxcbiAgICAgIGJyaWNrVmlhZHVjdEJheSxcbiAgICAgIHNreXNjcmFwZXJHbGFzcyxcbiAgICAgIHNreXNjcmFwZXJPZmZpY2UsXG4gICAgICB1cmJhbk1pZHJpc2UsXG4gICAgXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvYm9hdC5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy90cmFzaF9ib3R0bGUuZ2xiJywgMS4zNSksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3RyYXNoX2Nhbi5nbGInLCAxLjM1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvdHJhc2hfdGlyZS5nbGInLCAxLjI1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvcm9ja19yZWVmLmdsYicsIDEuMCksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3NhbmRiYXIuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvYnJpZGdlX3BpZXIuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvcml2ZXJfYnVveS5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9tb29yZWRfYmFyZ2UuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvc3RhcnRfZG9jay5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9nb2FsX2RvY2suZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvdHJlZS5nbGInLCAxLjE1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvcm9jay5nbGInLCAxLjEpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9ob3VzZV9hLmdsYicsIDEuMDUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9ob3VzZV9iLmdsYicsIDEuMDUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9ob3VzZV9jLmdsYicsIDEuMDUpLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9hcGFydG1lbnQuZ2xiJywgMS4wMiksXG4gICAgICBsb2FkR2xiKCdhc3NldHMvbW9kZWxzL3N0cmVldGxhbXAuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvdXJiYW5fdHJlZS5nbGInLCAxLjA1KSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvaGVkZ2VfZmVuY2UuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvYmFua19zdGFpcnMuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvYnJpY2tfdmlhZHVjdF9iYXkuZ2xiJywgMS4wKSxcbiAgICAgIGxvYWRHbGIoJ2Fzc2V0cy9tb2RlbHMvc2t5c2NyYXBlcl9nbGFzcy5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy9za3lzY3JhcGVyX29mZmljZS5nbGInLCAxLjApLFxuICAgICAgbG9hZEdsYignYXNzZXRzL21vZGVscy91cmJhbl9taWRyaXNlLmdsYicsIDEuMCksXG4gICAgXSk7XG5cbiAgICAvLyBBcHBseSB0aWxlZCByZWQtYnJpY2sgdGV4dHVyZSBjbGVhbmx5IG9udG8gdGhlIHZpYWR1Y3QncyBicmljayBtYXRlcmlhbFxuICAgIGJyaWNrVmlhZHVjdEJheS50cmF2ZXJzZSgoY2hpbGQpID0+IHtcbiAgICAgIGlmICgoY2hpbGQgYXMgVEhSRUUuTWVzaCkuaXNNZXNoKSB7XG4gICAgICAgIGNvbnN0IG1lc2ggPSBjaGlsZCBhcyBUSFJFRS5NZXNoO1xuICAgICAgICBjb25zdCBtYXQgPSBtZXNoLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAobWF0ICYmIG1hdC5uYW1lLmluY2x1ZGVzKCdWaWFkdWN0QnJpY2snKSkge1xuICAgICAgICAgIG1hdC5tYXAgPSB0aGlzLnJlZEJyaWNrVGV4O1xuICAgICAgICAgIG1hdC5jb2xvci5zZXRIZXgoMHhlZTlmODgpO1xuICAgICAgICAgIG1hdC5yb3VnaG5lc3MgPSAwLjgwO1xuICAgICAgICAgIG1hdC5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEF0dGFjaCBjcmlzcCBKYXBhbmVzZSBzaWduYm9hcmRzIG9udG8gdGhlIGRvY2sgbW9kZWxzXG4gICAgY29uc3Qgc3RhcnRTaWduID0gdGhpcy5jcmVhdGVEb2NrU2lnbk1lc2goJ1x1MzBCOVx1MzBCRlx1MzBGQ1x1MzBDOCcsICdcdTgyMzlcdTc3NDBcdTMwNERcdTU4MzQnLCAnIzBiNWM3YScsICcjNzRmMmZmJywgJyNmZmZmZmYnLCAyLjIyLCAwLjg2KTtcbiAgICBzdGFydFNpZ24ucG9zaXRpb24uc2V0KDEwLjU1LCAyLjQ1LCAtMy41MSk7XG4gICAgc3RhcnREb2NrLmFkZChzdGFydFNpZ24pO1xuXG4gICAgY29uc3QgZ29hbFNpZ24gPSB0aGlzLmNyZWF0ZURvY2tTaWduTWVzaCgnXHUzMEI0XHUzMEZDXHUzMEVCJywgJ1x1ODIzOVx1Nzc0MFx1MzA0RFx1NTgzNCcsICcjZDkyNjI2JywgJyNmZmQxM2InLCAnI2ZmZmZmZicsIDQuNDUsIDEuMTQpO1xuICAgIGdvYWxTaWduLnBvc2l0aW9uLnNldCgxMC4zMCwgNS44NSwgNC44MCk7XG4gICAgZ29hbERvY2suYWRkKGdvYWxTaWduKTtcblxuICAgIHRoaXMubW9kZWxzID0ge1xuICAgICAgYm9hdCxcbiAgICAgIGJvdHRsZSxcbiAgICAgIGNhbixcbiAgICAgIHRpcmUsXG4gICAgICByb2NrUmVlZixcbiAgICAgIHNhbmRiYXIsXG4gICAgICBicmlkZ2VQaWVyLFxuICAgICAgcml2ZXJCdW95LFxuICAgICAgbW9vcmVkQmFyZ2UsXG4gICAgICBzdGFydERvY2ssXG4gICAgICBnb2FsRG9jayxcbiAgICAgIHRyZWUsXG4gICAgICByb2NrLFxuICAgICAgaG91c2VBLFxuICAgICAgaG91c2VCLFxuICAgICAgaG91c2VDLFxuICAgICAgYXBhcnRtZW50LFxuICAgICAgc3RyZWV0bGFtcCxcbiAgICAgIHVyYmFuVHJlZSxcbiAgICAgIGhlZGdlRmVuY2UsXG4gICAgICBiYW5rU3RhaXJzLFxuICAgICAgYnJpY2tWaWFkdWN0QmF5LFxuICAgICAgc2t5c2NyYXBlckdsYXNzLFxuICAgICAgc2t5c2NyYXBlck9mZmljZSxcbiAgICAgIHVyYmFuTWlkcmlzZSxcbiAgICB9O1xuXG4gICAgLy8gTW91bnQgYm9hdCBpbnRvIGJvYXRHcm91cFxuICAgIGNvbnN0IGJvYXRJbnN0YW5jZSA9IHRoaXMubW9kZWxzLmJvYXQuY2xvbmUodHJ1ZSk7XG4gICAgdGhpcy5ib2F0TWF0ZXJpYWxzID0gW107XG4gICAgYm9hdEluc3RhbmNlLnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgaWYgKChjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHtcbiAgICAgICAgY29uc3QgbWVzaCA9IGNoaWxkIGFzIFRIUkVFLk1lc2g7XG4gICAgICAgIGlmIChtZXNoLm1hdGVyaWFsKSB7XG4gICAgICAgICAgY29uc3QgY2xvbmVkTWF0ID0gKG1lc2gubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwpLmNsb25lKCk7XG4gICAgICAgICAgbWVzaC5tYXRlcmlhbCA9IGNsb25lZE1hdDtcbiAgICAgICAgICB0aGlzLmJvYXRNYXRlcmlhbHMucHVzaChjbG9uZWRNYXQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5ib2F0R3JvdXAuYWRkKGJvYXRJbnN0YW5jZSk7XG5cbiAgICB0aGlzLnJlZ2lzdGVyRW1pc3NpdmVNYXRlcmlhbHMoKTtcbiAgICB0aGlzLnBvcHVsYXRlTmF0dXJlU2NlbmVyeSgpO1xuICAgIHRoaXMucG9wdWxhdGVSZXNpZGVudGlhbFNjZW5lcnkoKTtcbiAgICB0aGlzLnBvcHVsYXRlVXJiYW5TY2VuZXJ5KCk7XG4gICAgdGhpcy5zZXRTdGFnZSh0aGlzLmN1cnJlbnRTdGFnZSk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyRW1pc3NpdmVNYXRlcmlhbHMoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VlbiA9IG5ldyBTZXQ8VEhSRUUuTWF0ZXJpYWw+KCk7XG4gICAgY29uc3QgbGFtcE5hbWVzID0gWydMYW1wR2xvYmUnLCAnRG9ja0xhbnRlcm4nLCAnR29hbExhbnRlcm4nLCAnQnVveUJlYWNvbicsICdCYXJnZUJlYWNvbicsICdFY29CZWFjb24nXTtcbiAgICBjb25zdCB3YXJtV2luTmFtZXMgPSBbJ0hvdXNlQVdpbicsICdIb3VzZUJXaW4nLCAnSG91c2VDV2luJywgJ0FwdFdpbicsICdNaWRXaW4nLCAnQmFyZ2VXaW4nLCAnVmlhZHVjdEdsYXNzJ107XG4gICAgY29uc3QgY29vbFdpbk5hbWVzID0gWydPZmZXaW4nLCAnU2t5R2xhc3MnLCAnU2t5R2xhc3NEYXJrJ107XG4gICAgY29uc3QgaGF6YXJkTmFtZXMgPSBbJ1BpZXJIYXphcmRZZWxsb3cnXTtcblxuICAgIGNvbnN0IHNjYW5Hcm91cCA9IChyb290OiBUSFJFRS5PYmplY3QzRCwgaXNUcmFzaCA9IGZhbHNlKSA9PiB7XG4gICAgICByb290LnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgICBpZiAoIShjaGlsZCBhcyBUSFJFRS5NZXNoKS5pc01lc2gpIHJldHVybjtcbiAgICAgICAgY29uc3QgbWF0ID0gKGNoaWxkIGFzIFRIUkVFLk1lc2gpLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoIW1hdCB8fCAhbWF0LmlzTWVzaFN0YW5kYXJkTWF0ZXJpYWwgfHwgc2Vlbi5oYXMobWF0KSkgcmV0dXJuO1xuICAgICAgICBzZWVuLmFkZChtYXQpO1xuICAgICAgICBpZiAoaXNUcmFzaCkge1xuICAgICAgICAgIHRoaXMudHJhc2hHbG93TWF0cy5wdXNoKG1hdCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG5hbWUgPSBtYXQubmFtZSB8fCAnJztcbiAgICAgICAgaWYgKGxhbXBOYW1lcy5zb21lKChuKSA9PiBuYW1lLmluY2x1ZGVzKG4pKSkge1xuICAgICAgICAgIGlmIChtYXQuZW1pc3NpdmUuZ2V0SGV4KCkgPT09IDB4MDAwMDAwKSB7XG4gICAgICAgICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4ZmZkMjc1KTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5lbWlzc2l2ZUxhbXBNYXRzLnB1c2gobWF0KTtcbiAgICAgICAgfSBlbHNlIGlmICh3YXJtV2luTmFtZXMuc29tZSgobikgPT4gbmFtZS5pbmNsdWRlcyhuKSkpIHtcbiAgICAgICAgICB0aGlzLmVtaXNzaXZlV2luZG93V2FybU1hdHMucHVzaChtYXQpO1xuICAgICAgICB9IGVsc2UgaWYgKGNvb2xXaW5OYW1lcy5zb21lKChuKSA9PiBuYW1lLmluY2x1ZGVzKG4pKSkge1xuICAgICAgICAgIHRoaXMuZW1pc3NpdmVXaW5kb3dDb29sTWF0cy5wdXNoKG1hdCk7XG4gICAgICAgIH0gZWxzZSBpZiAoaGF6YXJkTmFtZXMuc29tZSgobikgPT4gbmFtZS5pbmNsdWRlcyhuKSkpIHtcbiAgICAgICAgICB0aGlzLmVtaXNzaXZlSGF6YXJkTWF0cy5wdXNoKG1hdCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICBzY2FuR3JvdXAodGhpcy5tb2RlbHMuYm90dGxlLCB0cnVlKTtcbiAgICBzY2FuR3JvdXAodGhpcy5tb2RlbHMuY2FuLCB0cnVlKTtcbiAgICBzY2FuR3JvdXAodGhpcy5tb2RlbHMudGlyZSwgdHJ1ZSk7XG5cbiAgICBmb3IgKGNvbnN0IG1vZGVsIG9mIFtcbiAgICAgIHRoaXMubW9kZWxzLnN0cmVldGxhbXAsXG4gICAgICB0aGlzLm1vZGVscy5zdGFydERvY2ssXG4gICAgICB0aGlzLm1vZGVscy5nb2FsRG9jayxcbiAgICAgIHRoaXMubW9kZWxzLnJpdmVyQnVveSxcbiAgICAgIHRoaXMubW9kZWxzLm1vb3JlZEJhcmdlLFxuICAgICAgdGhpcy5tb2RlbHMuYnJpZGdlUGllcixcbiAgICAgIHRoaXMubW9kZWxzLmhvdXNlQSxcbiAgICAgIHRoaXMubW9kZWxzLmhvdXNlQixcbiAgICAgIHRoaXMubW9kZWxzLmhvdXNlQyxcbiAgICAgIHRoaXMubW9kZWxzLmFwYXJ0bWVudCxcbiAgICAgIHRoaXMubW9kZWxzLmJyaWNrVmlhZHVjdEJheSxcbiAgICAgIHRoaXMubW9kZWxzLnNreXNjcmFwZXJHbGFzcyxcbiAgICAgIHRoaXMubW9kZWxzLnNreXNjcmFwZXJPZmZpY2UsXG4gICAgICB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2UsXG4gICAgXSkge1xuICAgICAgc2Nhbkdyb3VwKG1vZGVsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGF0dGFjaFN0cmVldGxhbXBIYWxvKGxhbXA6IFRIUkVFLkdyb3VwKTogdm9pZCB7XG4gICAgY29uc3QgaGFsbyA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjc1LCAxMCwgOCksIHRoaXMuc3RyZWV0bGFtcEhhbG9NYXQpO1xuICAgIGhhbG8ucG9zaXRpb24uc2V0KDAsIDQuMzUsIDApO1xuICAgIGhhbG8udmlzaWJsZSA9IGZhbHNlO1xuICAgIGxhbXAuYWRkKGhhbG8pO1xuICAgIHRoaXMuc3RyZWV0bGFtcEhhbG9zLnB1c2goaGFsbyk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyQ3VydmVkUmliYm9uKFxuICAgIGdlbzogVEhSRUUuQnVmZmVyR2VvbWV0cnksXG4gICAgbWF0OiBUSFJFRS5NYXRlcmlhbCxcbiAgICByZWNlaXZlU2hhZG93OiBib29sZWFuLFxuICAgIHJlY29tcHV0ZU5vcm1hbHM6IGJvb2xlYW4sXG4gICAgcGFyZW50OiBUSFJFRS5PYmplY3QzRCA9IHRoaXMuc2NlbmUsXG4gICAgc3RhZ2U/OiBTdGFnZUlkLFxuICApOiBUSFJFRS5NZXNoIHtcbiAgICBjb25zdCBwb3MgPSBnZW8uYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgY29uc3QgY291bnQgPSBwb3MuY291bnQ7XG4gICAgY29uc3QgYmFzZVggPSBuZXcgRmxvYXQzMkFycmF5KGNvdW50KTtcbiAgICBjb25zdCBiYXNlWiA9IG5ldyBGbG9hdDMyQXJyYXkoY291bnQpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgYmFzZVhbaV0gPSBwb3MuZ2V0WChpKTtcbiAgICAgIGJhc2VaW2ldID0gcG9zLmdldFooaSk7XG4gICAgfVxuICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIG1hdCk7XG4gICAgbWVzaC5yZWNlaXZlU2hhZG93ID0gcmVjZWl2ZVNoYWRvdztcbiAgICBtZXNoLmZydXN0dW1DdWxsZWQgPSBmYWxzZTtcbiAgICBwYXJlbnQuYWRkKG1lc2gpO1xuICAgIHRoaXMuY3VydmVkUmliYm9ucy5wdXNoKHsgbWVzaCwgYmFzZVgsIGJhc2VaLCByZWNvbXB1dGVOb3JtYWxzLCBzdGFnZSB9KTtcbiAgICByZXR1cm4gbWVzaDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ3VydmVkR2VvbWV0cnkoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCByaWJib24gb2YgdGhpcy5jdXJ2ZWRSaWJib25zKSB7XG4gICAgICBpZiAocmliYm9uLnN0YWdlICYmIHJpYmJvbi5zdGFnZSAhPT0gdGhpcy5jdXJyZW50U3RhZ2UpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZ2VvID0gcmliYm9uLm1lc2guZ2VvbWV0cnk7XG4gICAgICBjb25zdCBwb3MgPSBnZW8uYXR0cmlidXRlcy5wb3NpdGlvbiBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgICBjb25zdCB7IGJhc2VYLCBiYXNlWiB9ID0gcmliYm9uO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb3MuY291bnQ7IGkrKykge1xuICAgICAgICBwb3Muc2V0WChpLCBiYXNlWFtpXSArIHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKGJhc2VaW2ldKSk7XG4gICAgICB9XG4gICAgICBwb3MubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgICAgaWYgKHJpYmJvbi5yZWNvbXB1dGVOb3JtYWxzKSB7XG4gICAgICAgIGdlby5jb21wdXRlVmVydGV4Tm9ybWFscygpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRSaXZlckFuZEJhbmtzKCk6IHZvaWQge1xuICAgIGNvbnN0IHpTZWdzID0gNzY7XG4gICAgY29uc3Qgcml2ZXJMZW5ndGggPSAxOTA7XG4gICAgY29uc3QgY2VudGVyWiA9IC02ODtcblxuICAgIC8vIFNoYXJlZCB2aWJyYW50IHN0eWxpemVkIHJpdmVyIHN1cmZhY2VcbiAgICBjb25zdCByaXZlckdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDI1LCByaXZlckxlbmd0aCwgMiwgelNlZ3MpO1xuICAgIHJpdmVyR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICByaXZlckdlby50cmFuc2xhdGUoMCwgMCwgY2VudGVyWik7XG4gICAgdGhpcy5yaXZlck1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMud2F0ZXJUZXgsXG4gICAgICBjb2xvcjogMHgzYWQ2ZWUsXG4gICAgICByb3VnaG5lc3M6IDAuMjQsXG4gICAgICBtZXRhbG5lc3M6IDAuMDgsXG4gICAgfSk7XG4gICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihyaXZlckdlbywgdGhpcy5yaXZlck1hdCwgdHJ1ZSwgZmFsc2UpO1xuXG4gICAgLy8gU2hhcmVkIGFuaW1hdGVkIGZsb3dpbmcgZm9hbSBzdHJlYWtzIG9uIHRoZSByaXZlciBzdXJmYWNlXG4gICAgY29uc3Qgc3RyZWFrR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC4yNCwgNS4yKTtcbiAgICBjb25zdCBzdHJlYWtNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZTZmYmZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjQyLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG4gICAgdGhpcy5mb2FtU3RyZWFrTWF0ID0gc3RyZWFrTWF0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzQ7IGkrKykge1xuICAgICAgY29uc3QgbSA9IG5ldyBUSFJFRS5NZXNoKHN0cmVha0dlbywgc3RyZWFrTWF0KTtcbiAgICAgIG0ucm90YXRpb24ub3JkZXIgPSAnWVhaJztcbiAgICAgIG0ucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGNvbnN0IGxhbmVYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTkuNTtcbiAgICAgIGNvbnN0IHogPSAtMTM1ICsgTWF0aC5yYW5kb20oKSAqIDE1NTtcbiAgICAgIG0ucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgbGFuZVgsIDAuMDMsIHopO1xuICAgICAgbS5yb3RhdGlvbi55ID0gdGhpcy5nZXRSaXZlcllhdyh6KTtcbiAgICAgIG0uc2NhbGUuc2V0KDAuNiArIE1hdGgucmFuZG9tKCkgKiAwLjksIDAuNyArIE1hdGgucmFuZG9tKCkgKiAxLjEsIDEpO1xuICAgICAgdGhpcy5zY2VuZS5hZGQobSk7XG4gICAgICB0aGlzLmZvYW1TdHJlYWtzLnB1c2goeyBtZXNoOiBtLCBsYW5lWCwgc3BlZWRNdWx0OiAxLjA1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUgfSk7XG4gICAgfVxuXG4gICAgY29uc3Qgc2hvcmVGb2FtTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweGU4ZmRmZixcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC41NSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuXG4gICAgLy8gLS0tIFN0YWdlIDEgKE5hdHVyZSk6IFNsb3BlZCBlYXJ0aHkgJiBncmFzc3kgcml2ZXJiYW5rcyAtLS1cbiAgICBjb25zdCBiYW5rTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy5ncmFzc1RleCxcbiAgICAgIGNvbG9yOiAweDc2Y2M1YSxcbiAgICAgIHJvdWdobmVzczogMC44NSxcbiAgICB9KTtcbiAgICBjb25zdCBlZGdlU29pbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHhiNjhkNTgsXG4gICAgICByb3VnaG5lc3M6IDAuOTIsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3Qgc2lkZSBvZiBbLTEsIDFdIGFzIGNvbnN0KSB7XG4gICAgICBjb25zdCBmb2FtR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMC42LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgZm9hbUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgICBmb2FtR2VvLnRyYW5zbGF0ZShzaWRlICogMTAuNjUsIDAuMDQsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihmb2FtR2VvLCBzaG9yZUZvYW1NYXQsIGZhbHNlLCBmYWxzZSwgdGhpcy5uYXR1cmVCYW5rR3JvdXAsICduYXR1cmUnKTtcblxuICAgICAgY29uc3Qgc2xvcGVHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgzLjI1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgc2xvcGVHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgICAgc2xvcGVHZW8ucm90YXRlWihzaWRlICogMC41Nyk7XG4gICAgICBzbG9wZUdlby50cmFuc2xhdGUoc2lkZSAqIDExLjY1LCAwLjUyLCBjZW50ZXJaKTtcbiAgICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24oc2xvcGVHZW8sIGVkZ2VTb2lsTWF0LCB0cnVlLCB0cnVlLCB0aGlzLm5hdHVyZUJhbmtHcm91cCwgJ25hdHVyZScpO1xuXG4gICAgICBjb25zdCB0ZXJyYWNlR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoNTQsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgICB0ZXJyYWNlR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIHRlcnJhY2VHZW8udHJhbnNsYXRlKHNpZGUgKiAzOS44LCAxLjM1LCBjZW50ZXJaKTtcbiAgICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24odGVycmFjZUdlbywgYmFua01hdCwgdHJ1ZSwgZmFsc2UsIHRoaXMubmF0dXJlQmFua0dyb3VwLCAnbmF0dXJlJyk7XG4gICAgfVxuXG4gICAgLy8gLS0tIFN0YWdlIDIgKFJlc2lkZW50aWFsKTogQ29uY3JldGUgZW1iYW5rbWVudHMgKFx1OEI3N1x1NUNCOCksIGNvcGluZywgcGF2ZWQgd2Fsa3dheXMgJiByZXNpZGVudGlhbCBncm91bmQgLS0tXG4gICAgY29uc3QgZW1iYW5rbWVudE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMuZW1iYW5rbWVudFRleCxcbiAgICAgIGNvbG9yOiAweGRjZTJlNixcbiAgICAgIHJvdWdobmVzczogMC44NCxcbiAgICB9KTtcbiAgICBjb25zdCBjb3BpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZWRmMWY0LFxuICAgICAgcm91Z2huZXNzOiAwLjcyLFxuICAgICAgZmxhdFNoYWRpbmc6IHRydWUsXG4gICAgfSk7XG4gICAgY29uc3Qgd2Fsa3dheU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMud2Fsa3dheVRleCxcbiAgICAgIGNvbG9yOiAweGY0ZWVlMixcbiAgICAgIHJvdWdobmVzczogMC44MixcbiAgICB9KTtcbiAgICBjb25zdCByZXNpZGVudGlhbEdyb3VuZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IHRoaXMuZ3Jhc3NUZXgsXG4gICAgICBjb2xvcjogMHg4Y2QwNzQsXG4gICAgICByb3VnaG5lc3M6IDAuODYsXG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSBhcyBjb25zdCkge1xuICAgICAgLy8gV2F0ZXJsaW5lIGZvYW0gc3RyaXAgYWdhaW5zdCBjb25jcmV0ZSByZXZldG1lbnRcbiAgICAgIGNvbnN0IGZvYW1HZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjU1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgZm9hbUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgICBmb2FtR2VvLnRyYW5zbGF0ZShzaWRlICogMTAuNTUsIDAuMDQsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihmb2FtR2VvLCBzaG9yZUZvYW1NYXQsIGZhbHNlLCBmYWxzZSwgdGhpcy5yZXNpZGVudGlhbEJhbmtHcm91cCwgJ3Jlc2lkZW50aWFsJyk7XG5cbiAgICAgIC8vIFNsb3BlZCBjb25jcmV0ZSBlbWJhbmttZW50IHdhbGwgKFx1OEI3N1x1NUNCOCkgcmlzaW5nIGZyb20gd2F0ZXIgKHk9LTAuMzUpIHRvIHdhbGt3YXkgZWRnZSAoeT0xLjQwKVxuICAgICAgY29uc3QgZW1iR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMy4xNSwgcml2ZXJMZW5ndGgsIDEsIHpTZWdzKTtcbiAgICAgIGVtYkdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgICBlbWJHZW8ucm90YXRlWihzaWRlICogMC42MCk7XG4gICAgICBlbWJHZW8udHJhbnNsYXRlKHNpZGUgKiAxMS42NSwgMC41NCwgY2VudGVyWik7XG4gICAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGVtYkdlbywgZW1iYW5rbWVudE1hdCwgdHJ1ZSwgdHJ1ZSwgdGhpcy5yZXNpZGVudGlhbEJhbmtHcm91cCwgJ3Jlc2lkZW50aWFsJyk7XG5cbiAgICAgIC8vIENsZWFuIHRvcCBjb25jcmV0ZSBjb3BpbmcgY3VyYiBhbG9uZyB0aGUgZW1iYW5rbWVudCBlZGdlXG4gICAgICBjb25zdCBjb3BpbmdHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjUyLCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgY29waW5nR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGNvcGluZ0dlby50cmFuc2xhdGUoc2lkZSAqIDEzLjA1LCAxLjQzLCBjZW50ZXJaKTtcbiAgICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24oY29waW5nR2VvLCBjb3BpbmdNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLCAncmVzaWRlbnRpYWwnKTtcblxuICAgICAgLy8gUGF2ZWQgcml2ZXJzaWRlIHBlZGVzdHJpYW4gd2Fsa3dheSAvIHByb21lbmFkZSAoXHU5MDRBXHU2QjY5XHU5MDUzLCB4ID0gMTMuMy4uMTcuNywgeSA9IDEuNDApXG4gICAgICBjb25zdCB3YWxrR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoNC41LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgd2Fsa0dlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgICB3YWxrR2VvLnRyYW5zbGF0ZShzaWRlICogMTUuNSwgMS40MCwgY2VudGVyWik7XG4gICAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHdhbGtHZW8sIHdhbGt3YXlNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnJlc2lkZW50aWFsQmFua0dyb3VwLCAncmVzaWRlbnRpYWwnKTtcblxuICAgICAgLy8gUmVzaWRlbnRpYWwgbmVpZ2hib3Job29kIGdyb3VuZCAvIHlhcmRzIGV4dGVuZGluZyB3aWRlIG91dHdhcmRcbiAgICAgIGNvbnN0IGdyb3VuZEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDUyLCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgICAgZ3JvdW5kR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAgIGdyb3VuZEdlby50cmFuc2xhdGUoc2lkZSAqIDQzLjcsIDEuMzgsIGNlbnRlclopO1xuICAgICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihncm91bmRHZW8sIHJlc2lkZW50aWFsR3JvdW5kTWF0LCB0cnVlLCBmYWxzZSwgdGhpcy5yZXNpZGVudGlhbEJhbmtHcm91cCwgJ3Jlc2lkZW50aWFsJyk7XG4gICAgfVxuXG4gICAgLy8gLS0tIFN0YWdlIDMgKFVyYmFuKTogRGVlcCB2ZXJ0aWNhbCBjb25jcmV0ZSBjYW5hbCB3YWxscywgZGFtcCB3YXRlcmxpbmUsIGxlZGdlcyAmIHVyYmFuIHBsYXphcyAtLS1cbiAgICBjb25zdCB1cmJhbldhbGxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiB0aGlzLnVyYmFuQ29uY3JldGVUZXgsXG4gICAgICBjb2xvcjogMHhhZGI0YjgsXG4gICAgICByb3VnaG5lc3M6IDAuODYsXG4gICAgfSk7XG4gICAgY29uc3QgdXJiYW5EYW1wQmFzZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogMHg1NzY2NjEsXG4gICAgICByb3VnaG5lc3M6IDAuNzgsXG4gICAgICBmbGF0U2hhZGluZzogdHJ1ZSxcbiAgICB9KTtcbiAgICBjb25zdCB1cmJhbkxlZGdlTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogdGhpcy53YWxrd2F5VGV4LFxuICAgICAgY29sb3I6IDB4YzJjN2NhLFxuICAgICAgcm91Z2huZXNzOiAwLjg0LFxuICAgIH0pO1xuICAgIGNvbnN0IHVyYmFuQ29waW5nTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDc2N2Q4MixcbiAgICAgIHJvdWdobmVzczogMC43OCxcbiAgICAgIGZsYXRTaGFkaW5nOiB0cnVlLFxuICAgIH0pO1xuICAgIGNvbnN0IHVyYmFuR3JvdW5kTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAweDhkOTU5YixcbiAgICAgIHJvdWdobmVzczogMC44OCxcbiAgICB9KTtcbiAgICBjb25zdCB1cmJhbkZvYW1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4YzhlY2VjLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjMyLFxuICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgfSk7XG5cbiAgICAvLyBMZWZ0IGJhbmsgKC0xKTogRGVlcCBjb25jcmV0ZSByZXRhaW5pbmcgd2FsbCBzdXBwb3J0aW5nIHRoZSByZWQtYnJpY2sgYXJjaCB2aWFkdWN0XG4gICAgY29uc3QgbGVmdEZvYW1HZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjQ1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIGxlZnRGb2FtR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBsZWZ0Rm9hbUdlby50cmFuc2xhdGUoLTEwLjQ1LCAwLjA0LCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGxlZnRGb2FtR2VvLCB1cmJhbkZvYW1NYXQsIGZhbHNlLCBmYWxzZSwgdGhpcy51cmJhbkJhbmtHcm91cCwgJ3VyYmFuJyk7XG5cbiAgICBjb25zdCBsZWZ0RGFtcEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDEuMTUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgbGVmdERhbXBHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGxlZnREYW1wR2VvLnJvdGF0ZVooLTEuMTIpO1xuICAgIGxlZnREYW1wR2VvLnRyYW5zbGF0ZSgtMTAuNzIsIDAuMTQsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdERhbXBHZW8sIHVyYmFuRGFtcEJhc2VNYXQsIHRydWUsIHRydWUsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgY29uc3QgbGVmdFdhbGxHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjI1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIGxlZnRXYWxsR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBsZWZ0V2FsbEdlby5yb3RhdGVaKC0xLjI2KTtcbiAgICBsZWZ0V2FsbEdlby50cmFuc2xhdGUoLTExLjI0LCAxLjUwLCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKGxlZnRXYWxsR2VvLCB1cmJhbldhbGxNYXQsIHRydWUsIHRydWUsIHRoaXMudXJiYW5CYW5rR3JvdXAsICd1cmJhbicpO1xuXG4gICAgY29uc3QgbGVmdExlZGdlR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoNC4yLCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIGxlZnRMZWRnZUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgbGVmdExlZGdlR2VvLnRyYW5zbGF0ZSgtMTMuNTUsIDIuNTAsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdExlZGdlR2VvLCB1cmJhbkxlZGdlTWF0LCB0cnVlLCBmYWxzZSwgdGhpcy51cmJhbkJhbmtHcm91cCwgJ3VyYmFuJyk7XG5cbiAgICBjb25zdCBsZWZ0Q2l0eUdyb3VuZEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDYwLCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIGxlZnRDaXR5R3JvdW5kR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBsZWZ0Q2l0eUdyb3VuZEdlby50cmFuc2xhdGUoLTQ1LjUsIDIuNDgsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24obGVmdENpdHlHcm91bmRHZW8sIHVyYmFuR3JvdW5kTWF0LCB0cnVlLCBmYWxzZSwgdGhpcy51cmJhbkJhbmtHcm91cCwgJ3VyYmFuJyk7XG5cbiAgICAvLyBSaWdodCBiYW5rICgrMSk6IExvd2VyIGRvY2stY29tcGF0aWJsZSBjb25jcmV0ZSB3YWxsICsgd2Fsa3dheSBsZWRnZSArIHVwcGVyIGRlZXAgcmV0YWluaW5nIHdhbGxcbiAgICBjb25zdCByaWdodEZvYW1HZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgwLjQ1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIHJpZ2h0Rm9hbUdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRGb2FtR2VvLnRyYW5zbGF0ZSgxMC40NSwgMC4wNCwgY2VudGVyWik7XG4gICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihyaWdodEZvYW1HZW8sIHVyYmFuRm9hbU1hdCwgZmFsc2UsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0TG93V2FsbEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDIuMTUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgcmlnaHRMb3dXYWxsR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICByaWdodExvd1dhbGxHZW8ucm90YXRlWigxLjA4KTtcbiAgICByaWdodExvd1dhbGxHZW8udHJhbnNsYXRlKDExLjAyLCAwLjU2LCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpZ2h0TG93V2FsbEdlbywgdXJiYW5XYWxsTWF0LCB0cnVlLCB0cnVlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0TGVkZ2VHZW8gPSBuZXcgVEhSRUUuUGxhbmVHZW9tZXRyeSgyLjU1LCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIHJpZ2h0TGVkZ2VHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHJpZ2h0TGVkZ2VHZW8udHJhbnNsYXRlKDEyLjcyLCAxLjQ0LCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpZ2h0TGVkZ2VHZW8sIHVyYmFuTGVkZ2VNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0VXBwZXJXYWxsR2VvID0gbmV3IFRIUkVFLlBsYW5lR2VvbWV0cnkoMS44NSwgcml2ZXJMZW5ndGgsIDEsIHpTZWdzKTtcbiAgICByaWdodFVwcGVyV2FsbEdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRVcHBlcldhbGxHZW8ucm90YXRlWigxLjI4KTtcbiAgICByaWdodFVwcGVyV2FsbEdlby50cmFuc2xhdGUoMTQuMTIsIDIuMzAsIGNlbnRlclopO1xuICAgIHRoaXMucmVnaXN0ZXJDdXJ2ZWRSaWJib24ocmlnaHRVcHBlcldhbGxHZW8sIHVyYmFuV2FsbE1hdCwgdHJ1ZSwgdHJ1ZSwgdGhpcy51cmJhbkJhbmtHcm91cCwgJ3VyYmFuJyk7XG5cbiAgICBjb25zdCByaWdodENvcGluZ0dlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDAuODUsIHJpdmVyTGVuZ3RoLCAxLCB6U2Vncyk7XG4gICAgcmlnaHRDb3BpbmdHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIHJpZ2h0Q29waW5nR2VvLnRyYW5zbGF0ZSgxNC43OCwgMy4xNiwgY2VudGVyWik7XG4gICAgdGhpcy5yZWdpc3RlckN1cnZlZFJpYmJvbihyaWdodENvcGluZ0dlbywgdXJiYW5Db3BpbmdNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIGNvbnN0IHJpZ2h0Q2l0eUdyb3VuZEdlbyA9IG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KDYwLCByaXZlckxlbmd0aCwgMSwgelNlZ3MpO1xuICAgIHJpZ2h0Q2l0eUdyb3VuZEdlby5yb3RhdGVYKC1NYXRoLlBJIC8gMik7XG4gICAgcmlnaHRDaXR5R3JvdW5kR2VvLnRyYW5zbGF0ZSg0NS4xLCAzLjEyLCBjZW50ZXJaKTtcbiAgICB0aGlzLnJlZ2lzdGVyQ3VydmVkUmliYm9uKHJpZ2h0Q2l0eUdyb3VuZEdlbywgdXJiYW5Hcm91bmRNYXQsIHRydWUsIGZhbHNlLCB0aGlzLnVyYmFuQmFua0dyb3VwLCAndXJiYW4nKTtcblxuICAgIHRoaXMudXBkYXRlQ3VydmVkR2VvbWV0cnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlR3VhcmRyYWlsU2VnbWVudCgpOiBUSFJFRS5Hcm91cCB7XG4gICAgY29uc3QgZ3JvdXAgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBjb25zdCBwb3N0TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZWFmMGY0LCByb3VnaG5lc3M6IDAuNDUsIG1ldGFsbmVzczogMC4yNSB9KTtcbiAgICBjb25zdCByYWlsTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4ZjdmYWZjLCByb3VnaG5lc3M6IDAuMzUsIG1ldGFsbmVzczogMC4zIH0pO1xuICAgIGNvbnN0IHN0cmlwZU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDFjYzVkYywgcm91Z2huZXNzOiAwLjQgfSk7XG5cbiAgICAvLyBUb3AgJiBtaWQgcmFpbHMgc3Bhbm5pbmcgfjYuOG0gYWxvbmcgWlxuICAgIGNvbnN0IHRvcFJhaWwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4xMSwgMC4xNCwgNi44NSksIHJhaWxNYXQpO1xuICAgIHRvcFJhaWwucG9zaXRpb24uc2V0KDAsIDAuOTQsIDApO1xuICAgIHRvcFJhaWwuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgdG9wUmFpbC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICBncm91cC5hZGQodG9wUmFpbCk7XG5cbiAgICBjb25zdCBtaWRSYWlsID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMDgsIDAuMDgsIDYuODUpLCByYWlsTWF0KTtcbiAgICBtaWRSYWlsLnBvc2l0aW9uLnNldCgwLCAwLjU0LCAwKTtcbiAgICBtaWRSYWlsLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGdyb3VwLmFkZChtaWRSYWlsKTtcblxuICAgIC8vIFN1YnRsZSB0ZWFsIHJlZmxlY3RvciBhY2NlbnQgYmFyIG9uIHRvcCByYWlsXG4gICAgY29uc3QgYWNjZW50ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMTMsIDAuMDYsIDAuOSksIHN0cmlwZU1hdCk7XG4gICAgYWNjZW50LnBvc2l0aW9uLnNldCgwLCAwLjk0LCAwKTtcbiAgICBncm91cC5hZGQoYWNjZW50KTtcblxuICAgIC8vIFZlcnRpY2FsIHBvc3RzXG4gICAgZm9yIChjb25zdCBweiBvZiBbLTIuMywgMCwgMi4zXSkge1xuICAgICAgY29uc3QgcG9zdCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjEyLCAxLjAsIDAuMTIpLCBwb3N0TWF0KTtcbiAgICAgIHBvc3QucG9zaXRpb24uc2V0KDAsIDAuNSwgcHopO1xuICAgICAgcG9zdC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgIHBvc3QucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICBncm91cC5hZGQocG9zdCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGdyb3VwO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZU5hdHVyZVNjZW5lcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbnVtUm93cyA9IDI0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbnVtUm93czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gbnVtUm93cykgKiAxNjU7XG4gICAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSBhcyBjb25zdCkge1xuICAgICAgICBjb25zdCB0cmVlID0gdGhpcy5tb2RlbHMudHJlZS5jbG9uZSh0cnVlKTtcbiAgICAgICAgY29uc3QgbGFuZVggPSBzaWRlICogKDE0LjUgKyAoKGkgKiA3ICsgKHNpZGUgPiAwID8gMyA6IDApKSAlIDkpICogMS42KTtcbiAgICAgICAgY29uc3QgdHogPSB6ICsgKHNpZGUgPiAwID8gMy41IDogMCk7XG4gICAgICAgIGNvbnN0IHNjID0gMC44NSArICgoaSAqIDEzICsgKHNpZGUgPiAwID8gNSA6IDEpKSAlIDcpICogMC4xO1xuICAgICAgICB0cmVlLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh0eikgKyBsYW5lWCwgMS4yNSwgdHopO1xuICAgICAgICB0cmVlLnJvdGF0aW9uLnkgPSAoaSAqIDEuNyArIHNpZGUpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgICAgdHJlZS5zY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgICB0aGlzLm5hdHVyZVNjZW5lcnlHcm91cC5hZGQodHJlZSk7XG4gICAgICAgIHRoaXMubmF0dXJlUHJvcHMucHVzaCh7IG9iajogdHJlZSwgc2lkZSwgbGFuZVgsIGhpZGVOZWFyRG9jazogdHJ1ZSB9KTtcblxuICAgICAgICBpZiAoaSAlIDIgPT09IDApIHtcbiAgICAgICAgICBjb25zdCByb2NrID0gdGhpcy5tb2RlbHMucm9jay5jbG9uZSh0cnVlKTtcbiAgICAgICAgICBjb25zdCByTGFuZVggPSBzaWRlICogKDEyLjIgKyAoKGkgKiAzKSAlIDQpICogMC42KTtcbiAgICAgICAgICBjb25zdCByeiA9IHogKyAyLjI7XG4gICAgICAgICAgcm9jay5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgocnopICsgckxhbmVYLCAwLjc1LCByeik7XG4gICAgICAgICAgcm9jay5yb3RhdGlvbi55ID0gaSAqIDIuMTtcbiAgICAgICAgICByb2NrLnNjYWxlLnNldFNjYWxhcigwLjc1ICsgKGkgJSAzKSAqIDAuMjgpO1xuICAgICAgICAgIHRoaXMubmF0dXJlU2NlbmVyeUdyb3VwLmFkZChyb2NrKTtcbiAgICAgICAgICB0aGlzLm5hdHVyZVByb3BzLnB1c2goeyBvYmo6IHJvY2ssIHNpZGUsIGxhbmVYOiByTGFuZVgsIGhpZGVOZWFyRG9jazogdHJ1ZSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVSZXNpZGVudGlhbFNjZW5lcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbnVtUm93cyA9IDI0O1xuICAgIGNvbnN0IHNwYW4gPSAxNjU7XG4gICAgY29uc3QgYnVpbGRpbmdUZW1wbGF0ZXMgPSBbXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUEsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUIsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUMsXG4gICAgICB0aGlzLm1vZGVscy5hcGFydG1lbnQsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUIsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUEsXG4gICAgICB0aGlzLm1vZGVscy5ob3VzZUMsXG4gICAgXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbnVtUm93czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gbnVtUm93cykgKiBzcGFuO1xuXG4gICAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSBhcyBjb25zdCkge1xuICAgICAgICBjb25zdCBmYWNlUml2ZXJZYXcgPSBzaWRlID09PSAxID8gMCA6IE1hdGguUEk7XG4gICAgICAgIGNvbnN0IGhhc1N0YWlycyA9IChpICUgNiA9PT0gMiAmJiBzaWRlID09PSAtMSkgfHwgKGkgJSA2ID09PSA1ICYmIHNpZGUgPT09IDEpO1xuXG4gICAgICAgIC8vIDEuIFJpdmVyc2lkZSBHdWFyZHJhaWwgYWxvbmcgZW1iYW5rbWVudCBlZGdlIChvbWl0dGVkIGF0IHN0YWlyd2F5cyAmIGRvY2tzKVxuICAgICAgICBpZiAoIWhhc1N0YWlycykge1xuICAgICAgICAgIGNvbnN0IHJhaWwgPSB0aGlzLmNyZWF0ZUd1YXJkcmFpbFNlZ21lbnQoKTtcbiAgICAgICAgICBjb25zdCByYWlsTGFuZVggPSBzaWRlICogMTMuMTU7XG4gICAgICAgICAgcmFpbC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgoeikgKyByYWlsTGFuZVgsIDEuNDAsIHopO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXAuYWRkKHJhaWwpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxQcm9wcy5wdXNoKHtcbiAgICAgICAgICAgIG9iajogcmFpbCxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogcmFpbExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogMCxcbiAgICAgICAgICAgIGhpZGVOZWFyRG9jazogdHJ1ZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBPY2Nhc2lvbmFsIGNvbmNyZXRlIHN0YWlycyBkZXNjZW5kaW5nIHRoZSBlbWJhbmttZW50IHRvIHRoZSByaXZlclxuICAgICAgICAgIGNvbnN0IHN0YWlycyA9IHRoaXMubW9kZWxzLmJhbmtTdGFpcnMuY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3Qgc0xhbmVYID0gc2lkZSAqIDExLjc7XG4gICAgICAgICAgc3RhaXJzLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh6KSArIHNMYW5lWCwgMC4wLCB6KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChzdGFpcnMpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxQcm9wcy5wdXNoKHtcbiAgICAgICAgICAgIG9iajogc3RhaXJzLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBzTGFuZVgsXG4gICAgICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgICAgICBiYXNlWWF3OiBmYWNlUml2ZXJZYXcsXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyAyLiBTdHJlZXRsYW1wcyBsaW5pbmcgdGhlIG91dGVyIGVkZ2Ugb2YgdGhlIHJpdmVyc2lkZSB3YWxrd2F5XG4gICAgICAgIGlmIChpICUgMyA9PT0gKHNpZGUgPT09IDEgPyAxIDogMCkpIHtcbiAgICAgICAgICBjb25zdCBsYW1wID0gdGhpcy5tb2RlbHMuc3RyZWV0bGFtcC5jbG9uZSh0cnVlKTtcbiAgICAgICAgICB0aGlzLmF0dGFjaFN0cmVldGxhbXBIYWxvKGxhbXApO1xuICAgICAgICAgIGNvbnN0IGxhbXBMYW5lWCA9IHNpZGUgKiAxNi45NTtcbiAgICAgICAgICBjb25zdCBseiA9IHogKyAxLjI7XG4gICAgICAgICAgbGFtcC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgobHopICsgbGFtcExhbmVYLCAxLjQwLCBseik7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFNjZW5lcnlHcm91cC5hZGQobGFtcCk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiBsYW1wLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBsYW1wTGFuZVgsXG4gICAgICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgICAgICBiYXNlWWF3OiBmYWNlUml2ZXJZYXcsXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyAzLiBIZWRnZXMsIGZlbmNlcywgYW5kIHN0cmVldCB0cmVlcyBhbG9uZyB0aGUgcmVzaWRlbnRpYWwgcHJvcGVydHkgbGluZVxuICAgICAgICBpZiAoaSAlIDIgPT09IDApIHtcbiAgICAgICAgICBjb25zdCBoZWRnZSA9IHRoaXMubW9kZWxzLmhlZGdlRmVuY2UuY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3QgaExhbmVYID0gc2lkZSAqIDE4LjI7XG4gICAgICAgICAgaGVkZ2UucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgaExhbmVYLCAxLjM4LCB6KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChoZWRnZSk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiBoZWRnZSxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogaExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogZmFjZVJpdmVyWWF3LFxuICAgICAgICAgICAgaGlkZU5lYXJEb2NrOiB0cnVlLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGNvbnN0IHVUcmVlID0gdGhpcy5tb2RlbHMudXJiYW5UcmVlLmNsb25lKHRydWUpO1xuICAgICAgICAgIGNvbnN0IHRMYW5lWCA9IHNpZGUgKiAxOC4wO1xuICAgICAgICAgIGNvbnN0IHR6ID0geiArIChzaWRlID4gMCA/IDAuOCA6IC0wLjYpO1xuICAgICAgICAgIHVUcmVlLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWCh0eikgKyB0TGFuZVgsIDEuMzgsIHR6KTtcbiAgICAgICAgICB1VHJlZS5zY2FsZS5zZXRTY2FsYXIoMC44OCArICgoaSAqIDUgKyAoc2lkZSA+IDAgPyAyIDogMCkpICUgNCkgKiAwLjA4KTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZCh1VHJlZSk7XG4gICAgICAgICAgdGhpcy5yZXNpZGVudGlhbFByb3BzLnB1c2goe1xuICAgICAgICAgICAgb2JqOiB1VHJlZSxcbiAgICAgICAgICAgIHNpZGUsXG4gICAgICAgICAgICBsYW5lWDogdExhbmVYLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiBmYWxzZSxcbiAgICAgICAgICAgIGJhc2VZYXc6IChpICogMS4zKSAlIChNYXRoLlBJICogMiksXG4gICAgICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyA0LiBGcm9udC1yb3cgcmVzaWRlbnRpYWwgaG91c2VzICYgc21hbGwgYXBhcnRtZW50cyAoZXZlcnkgMm5kIHJvdyA9IH4xMy43NW0gc3BhY2luZylcbiAgICAgICAgaWYgKGkgJSAyID09PSAoc2lkZSA9PT0gMSA/IDAgOiAxKSkge1xuICAgICAgICAgIGNvbnN0IGJJZHggPSAoaSAqIDMgKyAoc2lkZSA+IDAgPyAwIDogMikpICUgYnVpbGRpbmdUZW1wbGF0ZXMubGVuZ3RoO1xuICAgICAgICAgIGNvbnN0IGJsZGcgPSBidWlsZGluZ1RlbXBsYXRlc1tiSWR4XS5jbG9uZSh0cnVlKTtcbiAgICAgICAgICBjb25zdCBpc0FwdCA9IGJJZHggPT09IDM7XG4gICAgICAgICAgY29uc3QgYkxhbmVYID0gc2lkZSAqIChpc0FwdCA/IDIzLjYgOiAyMi42ICsgKChpICogNykgJSAzKSAqIDAuNzUpO1xuICAgICAgICAgIGNvbnN0IGJ6ID0geiArIChzaWRlID4gMCA/IDEuMCA6IC0xLjApO1xuICAgICAgICAgIGJsZGcucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKGJ6KSArIGJMYW5lWCwgMS4zOCwgYnopO1xuICAgICAgICAgIGNvbnN0IHNjID0gaXNBcHQgPyAxLjAgOiAwLjk0ICsgKChpICogMTEgKyAoc2lkZSA+IDAgPyAxIDogMykpICUgNCkgKiAwLjA1O1xuICAgICAgICAgIGJsZGcuc2NhbGUuc2V0U2NhbGFyKHNjKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsU2NlbmVyeUdyb3VwLmFkZChibGRnKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsUHJvcHMucHVzaCh7XG4gICAgICAgICAgICBvYmo6IGJsZGcsXG4gICAgICAgICAgICBzaWRlLFxuICAgICAgICAgICAgbGFuZVg6IGJMYW5lWCxcbiAgICAgICAgICAgIGFsaWduVG9SaXZlcjogdHJ1ZSxcbiAgICAgICAgICAgIGJhc2VZYXc6IGZhY2VSaXZlcllhdyxcbiAgICAgICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyA1LiBTZWNvbmQtcm93IGJhY2tncm91bmQgaG91c2VzICYgYXBhcnRtZW50cyBmb3IgcmljaCBuZWlnaGJvcmhvb2QgZGVwdGhcbiAgICAgICAgaWYgKGkgJSAyID09PSAoc2lkZSA9PT0gMSA/IDEgOiAwKSkge1xuICAgICAgICAgIGNvbnN0IGJJZHggPSAoaSAqIDUgKyAoc2lkZSA+IDAgPyAzIDogMSkpICUgYnVpbGRpbmdUZW1wbGF0ZXMubGVuZ3RoO1xuICAgICAgICAgIGNvbnN0IGJsZGcyID0gYnVpbGRpbmdUZW1wbGF0ZXNbYklkeF0uY2xvbmUodHJ1ZSk7XG4gICAgICAgICAgY29uc3QgYkxhbmVYMiA9IHNpZGUgKiAoMzIuOCArICgoaSAqIDMpICUgNCkgKiAxLjQpO1xuICAgICAgICAgIGNvbnN0IGJ6MiA9IHogKyAyLjQ7XG4gICAgICAgICAgYmxkZzIucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKGJ6MikgKyBiTGFuZVgyLCAxLjM4LCBiejIpO1xuICAgICAgICAgIGJsZGcyLnNjYWxlLnNldFNjYWxhcigwLjk1ICsgKChpICogNykgJSAzKSAqIDAuMDgpO1xuICAgICAgICAgIHRoaXMucmVzaWRlbnRpYWxTY2VuZXJ5R3JvdXAuYWRkKGJsZGcyKTtcbiAgICAgICAgICB0aGlzLnJlc2lkZW50aWFsUHJvcHMucHVzaCh7XG4gICAgICAgICAgICBvYmo6IGJsZGcyLFxuICAgICAgICAgICAgc2lkZSxcbiAgICAgICAgICAgIGxhbmVYOiBiTGFuZVgyLFxuICAgICAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICAgICAgYmFzZVlhdzogZmFjZVJpdmVyWWF3LFxuICAgICAgICAgICAgaGlkZU5lYXJEb2NrOiBmYWxzZSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVXJiYW5SYWlsaW5nU2VnbWVudChsZW5ndGhaID0gOC40KTogVEhSRUUuR3JvdXAge1xuICAgIGNvbnN0IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgY29uc3QgcG9zdE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDJhMzEzNywgcm91Z2huZXNzOiAwLjQ4LCBtZXRhbG5lc3M6IDAuNTUgfSk7XG4gICAgY29uc3QgcmFpbE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDM1M2U0Niwgcm91Z2huZXNzOiAwLjQyLCBtZXRhbG5lc3M6IDAuNiB9KTtcblxuICAgIGNvbnN0IHRvcFJhaWwgPSBuZXcgVEhSRUUuTWVzaChuZXcgVEhSRUUuQm94R2VvbWV0cnkoMC4xMCwgMC4xMCwgbGVuZ3RoWiksIHJhaWxNYXQpO1xuICAgIHRvcFJhaWwucG9zaXRpb24uc2V0KDAsIDAuOTYsIDApO1xuICAgIHRvcFJhaWwuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgZ3JvdXAuYWRkKHRvcFJhaWwpO1xuXG4gICAgY29uc3QgbWlkUmFpbCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgwLjA3LCAwLjA3LCBsZW5ndGhaKSwgcmFpbE1hdCk7XG4gICAgbWlkUmFpbC5wb3NpdGlvbi5zZXQoMCwgMC41MiwgMCk7XG4gICAgbWlkUmFpbC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBncm91cC5hZGQobWlkUmFpbCk7XG5cbiAgICBjb25zdCBoYWxmID0gbGVuZ3RoWiAqIDAuNDI7XG4gICAgZm9yIChjb25zdCBweiBvZiBbLWhhbGYsIC1oYWxmICogMC4zMywgaGFsZiAqIDAuMzMsIGhhbGZdKSB7XG4gICAgICBjb25zdCBwb3N0ID0gbmV3IFRIUkVFLk1lc2gobmV3IFRIUkVFLkJveEdlb21ldHJ5KDAuMDksIDEuMCwgMC4wOSksIHBvc3RNYXQpO1xuICAgICAgcG9zdC5wb3NpdGlvbi5zZXQoMCwgMC41LCBweik7XG4gICAgICBwb3N0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgZ3JvdXAuYWRkKHBvc3QpO1xuICAgIH1cblxuICAgIHJldHVybiBncm91cDtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVVcmJhblNjZW5lcnkoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BhbiA9IDE2NTtcblxuICAgIC8vIDEuIExlZnQgYmFuayAoLTEpOiBDb250aW51b3VzIDIwLWJheSBSZWQtQnJpY2sgRWxldmF0ZWQgQXJjaCBWaWFkdWN0IHJpZ2h0IGF0b3AgdGhlIGRlZXAgY29uY3JldGUgd2FsbFxuICAgIGNvbnN0IHZpYWR1Y3RCYXlzID0gMjA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB2aWFkdWN0QmF5czsgaSsrKSB7XG4gICAgICBjb25zdCB6ID0gLTE0MCArIChpIC8gdmlhZHVjdEJheXMpICogc3BhbjtcbiAgICAgIGNvbnN0IGJheSA9IHRoaXMubW9kZWxzLmJyaWNrVmlhZHVjdEJheS5jbG9uZSh0cnVlKTtcbiAgICAgIGNvbnN0IGxhbmVYID0gLTE1LjA1OyAvLyBmcm9udCBicmljayBmYWNlIGF0IC0xMi40NSwgbWV0YWwgcmFpbGluZyBhdCAtMTEuNTMgcmlnaHQgb24gZW1iYW5rbWVudCBlZGdlXG4gICAgICBiYXkucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgbGFuZVgsIDIuNDgsIHopO1xuICAgICAgdGhpcy51cmJhblNjZW5lcnlHcm91cC5hZGQoYmF5KTtcbiAgICAgIHRoaXMudXJiYW5Qcm9wcy5wdXNoKHtcbiAgICAgICAgb2JqOiBiYXksXG4gICAgICAgIHNpZGU6IC0xLFxuICAgICAgICBsYW5lWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiBNYXRoLlBJLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gMi4gUmlnaHQgYmFuayAoKzEpOiBEYXJrIHN0ZWVsIHVyYmFuIHJhaWxpbmdzIGFsb25nIHVwcGVyICYgbG93ZXIgY29uY3JldGUgZW1iYW5rbWVudCBsZWRnZXNcbiAgICBjb25zdCByYWlsUm93cyA9IDIwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmFpbFJvd3M7IGkrKykge1xuICAgICAgY29uc3QgeiA9IC0xNDAgKyAoaSAvIHJhaWxSb3dzKSAqIHNwYW47XG5cbiAgICAgIGNvbnN0IHVwcGVyUmFpbCA9IHRoaXMuY3JlYXRlVXJiYW5SYWlsaW5nU2VnbWVudCg4LjQ1KTtcbiAgICAgIGNvbnN0IHVwcGVyUmFpbFggPSAxNC4zNTtcbiAgICAgIHVwcGVyUmFpbC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgoeikgKyB1cHBlclJhaWxYLCAzLjE2LCB6KTtcbiAgICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAuYWRkKHVwcGVyUmFpbCk7XG4gICAgICB0aGlzLnVyYmFuUHJvcHMucHVzaCh7XG4gICAgICAgIG9iajogdXBwZXJSYWlsLFxuICAgICAgICBzaWRlOiAxLFxuICAgICAgICBsYW5lWDogdXBwZXJSYWlsWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiAwLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIGNvbnN0IGxvd2VyUmFpbCA9IHRoaXMuY3JlYXRlVXJiYW5SYWlsaW5nU2VnbWVudCg4LjQ1KTtcbiAgICAgIGNvbnN0IGxvd2VyUmFpbFggPSAxMS42MjtcbiAgICAgIGxvd2VyUmFpbC5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgoeikgKyBsb3dlclJhaWxYLCAxLjQ0LCB6KTtcbiAgICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAuYWRkKGxvd2VyUmFpbCk7XG4gICAgICB0aGlzLnVyYmFuUHJvcHMucHVzaCh7XG4gICAgICAgIG9iajogbG93ZXJSYWlsLFxuICAgICAgICBzaWRlOiAxLFxuICAgICAgICBsYW5lWDogbG93ZXJSYWlsWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiAwLFxuICAgICAgICBoaWRlTmVhckRvY2s6IHRydWUsXG4gICAgICB9KTtcblxuICAgICAgLy8gT2NjYXNpb25hbCB1cmJhbiBzdHJlZXRsYW1wcyAmIGx1c2ggb3ZlcmhhbmdpbmcgYnJvYWRsZWFmIHRyZWVzIG9uIHRoZSByaWdodCBjb25jcmV0ZSBlbWJhbmttZW50XG4gICAgICBpZiAoaSAlIDMgPT09IDEpIHtcbiAgICAgICAgY29uc3QgbGFtcCA9IHRoaXMubW9kZWxzLnN0cmVldGxhbXAuY2xvbmUodHJ1ZSk7XG4gICAgICAgIHRoaXMuYXR0YWNoU3RyZWV0bGFtcEhhbG8obGFtcCk7XG4gICAgICAgIGNvbnN0IGxhbXBYID0gMTUuMjU7XG4gICAgICAgIGxhbXAucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgbGFtcFgsIDMuMTIsIHopO1xuICAgICAgICB0aGlzLnVyYmFuU2NlbmVyeUdyb3VwLmFkZChsYW1wKTtcbiAgICAgICAgdGhpcy51cmJhblByb3BzLnB1c2goe1xuICAgICAgICAgIG9iajogbGFtcCxcbiAgICAgICAgICBzaWRlOiAxLFxuICAgICAgICAgIGxhbmVYOiBsYW1wWCxcbiAgICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgICAgYmFzZVlhdzogMCxcbiAgICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGlmIChpICUgMyA9PT0gMCkge1xuICAgICAgICBjb25zdCB0cmVlID0gdGhpcy5tb2RlbHMudXJiYW5UcmVlLmNsb25lKHRydWUpO1xuICAgICAgICBjb25zdCB0cmVlWCA9IDE1LjY1O1xuICAgICAgICBjb25zdCB0eiA9IHogKyAxLjg7XG4gICAgICAgIHRyZWUucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHR6KSArIHRyZWVYLCAzLjEwLCB0eik7XG4gICAgICAgIHRyZWUuc2NhbGUuc2V0U2NhbGFyKDEuMzIgKyAoaSAlIDMpICogMC4xNCk7XG4gICAgICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAuYWRkKHRyZWUpO1xuICAgICAgICB0aGlzLnVyYmFuUHJvcHMucHVzaCh7XG4gICAgICAgICAgb2JqOiB0cmVlLFxuICAgICAgICAgIHNpZGU6IDEsXG4gICAgICAgICAgbGFuZVg6IHRyZWVYLFxuICAgICAgICAgIGFsaWduVG9SaXZlcjogZmFsc2UsXG4gICAgICAgICAgYmFzZVlhdzogKGkgKiAxLjkpICUgKE1hdGguUEkgKiAyKSxcbiAgICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBUb3dlcmluZyBNb2Rlcm4gU2t5c2NyYXBlcnMgJiBNaWQtUmlzZSBVcmJhbiBPZmZpY2UgQnVpbGRpbmdzIG9uIGJvdGggc2lkZXMgb2YgdGhlIHJpdmVyXG4gICAgY29uc3QgbGVmdEZyb250VGVtcGxhdGVzID0gW1xuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzLFxuICAgICAgdGhpcy5tb2RlbHMudXJiYW5NaWRyaXNlLFxuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlck9mZmljZSxcbiAgICAgIHRoaXMubW9kZWxzLnNreXNjcmFwZXJHbGFzcyxcbiAgICBdO1xuICAgIGNvbnN0IHJpZ2h0RnJvbnRUZW1wbGF0ZXMgPSBbXG4gICAgICB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2UsXG4gICAgICB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlLFxuICAgICAgdGhpcy5tb2RlbHMudXJiYW5NaWRyaXNlLFxuICAgICAgdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzLFxuICAgIF07XG4gICAgY29uc3QgdG93ZXJSb3dzID0gMTA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0b3dlclJvd3M7IGkrKykge1xuICAgICAgY29uc3QgeiA9IC0xNDAgKyAoaSAvIHRvd2VyUm93cykgKiBzcGFuO1xuXG4gICAgICAvLyBMZWZ0IGJhbmsgZnJvbnQgc2t5bGluZSByaXNpbmcgZGlyZWN0bHkgYmVoaW5kIHRoZSByZWQtYnJpY2sgdmlhZHVjdFxuICAgICAgY29uc3QgbFRwbCA9IGxlZnRGcm9udFRlbXBsYXRlc1tpICUgbGVmdEZyb250VGVtcGxhdGVzLmxlbmd0aF07XG4gICAgICBjb25zdCBsQmxkZyA9IGxUcGwuY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCBsSXNNaWQgPSBsVHBsID09PSB0aGlzLm1vZGVscy51cmJhbk1pZHJpc2U7XG4gICAgICBjb25zdCBsTGFuZVggPSAtKGxJc01pZCA/IDI0LjAgOiAyNS44ICsgKGkgJSAyKSAqIDEuNik7XG4gICAgICBsQmxkZy5wb3NpdGlvbi5zZXQodGhpcy5nZXRSaXZlckNlbnRlclgoeikgKyBsTGFuZVgsIDIuNDgsIHopO1xuICAgICAgY29uc3QgbEhlaWdodFNjYWxlID0gMC45MiArICgoaSAqIDcpICUgNCkgKiAwLjEwO1xuICAgICAgbEJsZGcuc2NhbGUuc2V0KDEuMCwgbEhlaWdodFNjYWxlLCAxLjApO1xuICAgICAgdGhpcy51cmJhblNjZW5lcnlHcm91cC5hZGQobEJsZGcpO1xuICAgICAgdGhpcy51cmJhblByb3BzLnB1c2goe1xuICAgICAgICBvYmo6IGxCbGRnLFxuICAgICAgICBzaWRlOiAtMSxcbiAgICAgICAgbGFuZVg6IGxMYW5lWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiBNYXRoLlBJLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIExlZnQgYmFuayBkZWVwIHNlY29uZC1yb3cgaGlnaC1yaXNlcyBmb3IgZGVuc2UgbWV0cm9wb2xpdGFuIHNreWxpbmUgZGVwdGhcbiAgICAgIGNvbnN0IGxCYWNrVHBsID0gaSAlIDIgPT09IDAgPyB0aGlzLm1vZGVscy5za3lzY3JhcGVyT2ZmaWNlIDogdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzO1xuICAgICAgY29uc3QgbEJhY2sgPSBsQmFja1RwbC5jbG9uZSh0cnVlKTtcbiAgICAgIGNvbnN0IGxCYWNrWCA9IC0oNDEuNSArIChpICUgMykgKiAyLjUpO1xuICAgICAgY29uc3QgbGJ6ID0geiArIDcuNTtcbiAgICAgIGxCYWNrLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWChsYnopICsgbEJhY2tYLCAyLjQ4LCBsYnopO1xuICAgICAgbEJhY2suc2NhbGUuc2V0KDEuMDgsIDEuMDggKyAoaSAlIDMpICogMC4xMiwgMS4wOCk7XG4gICAgICB0aGlzLnVyYmFuU2NlbmVyeUdyb3VwLmFkZChsQmFjayk7XG4gICAgICB0aGlzLnVyYmFuUHJvcHMucHVzaCh7XG4gICAgICAgIG9iajogbEJhY2ssXG4gICAgICAgIHNpZGU6IC0xLFxuICAgICAgICBsYW5lWDogbEJhY2tYLFxuICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgIGJhc2VZYXc6IE1hdGguUEksXG4gICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICB9KTtcblxuICAgICAgLy8gUmlnaHQgYmFuayBmcm9udCB1cmJhbiBvZmZpY2UgdG93ZXJzICYgbWlkLXJpc2UgYnVpbGRpbmdzXG4gICAgICBjb25zdCByVHBsID0gcmlnaHRGcm9udFRlbXBsYXRlc1soaSArIDEpICUgcmlnaHRGcm9udFRlbXBsYXRlcy5sZW5ndGhdO1xuICAgICAgY29uc3QgckJsZGcgPSByVHBsLmNsb25lKHRydWUpO1xuICAgICAgY29uc3QgcklzTWlkID0gclRwbCA9PT0gdGhpcy5tb2RlbHMudXJiYW5NaWRyaXNlO1xuICAgICAgY29uc3QgckxhbmVYID0gcklzTWlkID8gMjIuOCA6IDI0LjggKyAoaSAlIDIpICogMS41O1xuICAgICAgY29uc3QgcmJ6ID0geiArIDQuNTtcbiAgICAgIHJCbGRnLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWChyYnopICsgckxhbmVYLCAzLjEyLCByYnopO1xuICAgICAgckJsZGcuc2NhbGUuc2V0KDEuMCwgMC45MCArICgoaSAqIDUpICUgNCkgKiAwLjA5LCAxLjApO1xuICAgICAgdGhpcy51cmJhblNjZW5lcnlHcm91cC5hZGQockJsZGcpO1xuICAgICAgdGhpcy51cmJhblByb3BzLnB1c2goe1xuICAgICAgICBvYmo6IHJCbGRnLFxuICAgICAgICBzaWRlOiAxLFxuICAgICAgICBsYW5lWDogckxhbmVYLFxuICAgICAgICBhbGlnblRvUml2ZXI6IHRydWUsXG4gICAgICAgIGJhc2VZYXc6IDAsXG4gICAgICAgIGhpZGVOZWFyRG9jazogZmFsc2UsXG4gICAgICB9KTtcblxuICAgICAgLy8gUmlnaHQgYmFuayBzZWNvbmQtcm93IHNreXNjcmFwZXJzXG4gICAgICBjb25zdCByQmFja1RwbCA9IGkgJSAyID09PSAwID8gdGhpcy5tb2RlbHMuc2t5c2NyYXBlckdsYXNzIDogdGhpcy5tb2RlbHMuc2t5c2NyYXBlck9mZmljZTtcbiAgICAgIGNvbnN0IHJCYWNrID0gckJhY2tUcGwuY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCByQmFja1ggPSAzOS41ICsgKGkgJSAzKSAqIDIuMjtcbiAgICAgIGNvbnN0IHJiejIgPSB6ICsgMTEuMDtcbiAgICAgIHJCYWNrLnBvc2l0aW9uLnNldCh0aGlzLmdldFJpdmVyQ2VudGVyWChyYnoyKSArIHJCYWNrWCwgMy4xMiwgcmJ6Mik7XG4gICAgICByQmFjay5zY2FsZS5zZXQoMS4wNSwgMS4wNSArIChpICUgMykgKiAwLjEwLCAxLjA1KTtcbiAgICAgIHRoaXMudXJiYW5TY2VuZXJ5R3JvdXAuYWRkKHJCYWNrKTtcbiAgICAgIHRoaXMudXJiYW5Qcm9wcy5wdXNoKHtcbiAgICAgICAgb2JqOiByQmFjayxcbiAgICAgICAgc2lkZTogMSxcbiAgICAgICAgbGFuZVg6IHJCYWNrWCxcbiAgICAgICAgYWxpZ25Ub1JpdmVyOiB0cnVlLFxuICAgICAgICBiYXNlWWF3OiAwLFxuICAgICAgICBoaWRlTmVhckRvY2s6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVTY2VuZXJ5UHJvcHMoKTogU2NlbmVyeVByb3BbXSB7XG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAnbmF0dXJlJykgcmV0dXJuIHRoaXMubmF0dXJlUHJvcHM7XG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAncmVzaWRlbnRpYWwnKSByZXR1cm4gdGhpcy5yZXNpZGVudGlhbFByb3BzO1xuICAgIHJldHVybiB0aGlzLnVyYmFuUHJvcHM7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2VuZXJ5VHJhbnNmb3JtcygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydERvY2tWaXNpYmxlID0gQm9vbGVhbih0aGlzLnN0YXJ0RG9ja09iaj8udmlzaWJsZSk7XG4gICAgY29uc3Qgc3RhcnREb2NrWiA9IHRoaXMuc3RhcnREb2NrT2JqPy5wb3NpdGlvbi56ID8/IDk5OTk7XG4gICAgY29uc3QgZ29hbERvY2tWaXNpYmxlID0gQm9vbGVhbih0aGlzLmdvYWxEb2NrT2JqPy52aXNpYmxlKTtcbiAgICBjb25zdCBnb2FsRG9ja1ogPSB0aGlzLmdvYWxEb2NrT2JqPy5wb3NpdGlvbi56ID8/IDk5OTk7XG5cbiAgICBjb25zdCBhY3RpdmVQcm9wcyA9IHRoaXMuZ2V0QWN0aXZlU2NlbmVyeVByb3BzKCk7XG4gICAgZm9yIChjb25zdCBzcCBvZiBhY3RpdmVQcm9wcykge1xuICAgICAgY29uc3QgcHogPSBzcC5vYmoucG9zaXRpb24uejtcbiAgICAgIHNwLm9iai5wb3NpdGlvbi54ID0gdGhpcy5nZXRSaXZlckNlbnRlclgocHopICsgc3AubGFuZVg7XG4gICAgICBpZiAoc3AuYWxpZ25Ub1JpdmVyKSB7XG4gICAgICAgIHNwLm9iai5yb3RhdGlvbi55ID0gdGhpcy5nZXRSaXZlcllhdyhweikgKyAoc3AuYmFzZVlhdyA/PyAwKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHNwLmhpZGVOZWFyRG9jayAmJiBzcC5zaWRlID09PSAxICYmIHNwLmxhbmVYIDwgMTkuMCkge1xuICAgICAgICBjb25zdCBibG9ja3NTdGFydCA9IHN0YXJ0RG9ja1Zpc2libGUgJiYgTWF0aC5hYnMocHogLSBzdGFydERvY2taKSA8IDExLjU7XG4gICAgICAgIGNvbnN0IGJsb2Nrc0dvYWwgPSBnb2FsRG9ja1Zpc2libGUgJiYgTWF0aC5hYnMocHogLSBnb2FsRG9ja1opIDwgMTIuNTtcbiAgICAgICAgc3Aub2JqLnZpc2libGUgPSAhKGJsb2Nrc1N0YXJ0IHx8IGJsb2Nrc0dvYWwpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3Aub2JqLnZpc2libGUgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGVUcmFzaE1lc2goa2luZDogVHJhc2hLaW5kKTogVEhSRUUuR3JvdXAge1xuICAgIGNvbnN0IHdyYXBwZXIgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICBjb25zdCBiYXNlID1cbiAgICAgIGtpbmQgPT09ICd0aXJlJ1xuICAgICAgICA/IHRoaXMubW9kZWxzLnRpcmUuY2xvbmUodHJ1ZSlcbiAgICAgICAgOiBraW5kID09PSAnY2FuJ1xuICAgICAgICAgID8gdGhpcy5tb2RlbHMuY2FuLmNsb25lKHRydWUpXG4gICAgICAgICAgOiB0aGlzLm1vZGVscy5ib3R0bGUuY2xvbmUodHJ1ZSk7XG4gICAgd3JhcHBlci5hZGQoYmFzZSk7XG5cbiAgICBjb25zdCByaW5nQ29sb3IgPSBraW5kID09PSAndGlyZScgPyAweGZmZTA0NyA6IGtpbmQgPT09ICdjYW4nID8gMHhmZjkyNzggOiAweDhlZjdmZjtcbiAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjYyLCAwLjg4LCAxNik7XG4gICAgY29uc3QgcmluZ01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogcmluZ0NvbG9yLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjYyLFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIGNvbnN0IHJpbmcgPSBuZXcgVEhSRUUuTWVzaChyaW5nR2VvLCByaW5nTWF0KTtcbiAgICByaW5nLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgcmluZy5wb3NpdGlvbi55ID0gMC4wNTtcbiAgICB3cmFwcGVyLmFkZChyaW5nKTtcblxuICAgIHRoaXMuc2NlbmUuYWRkKHdyYXBwZXIpO1xuICAgIHJldHVybiB3cmFwcGVyO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZU9ic3RhY2xlTWVzaChraW5kOiBPYnN0YWNsZUtpbmQpOiBUSFJFRS5Hcm91cCB7XG4gICAgY29uc3Qgd3JhcHBlciA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIGNvbnN0IGJhc2UgPVxuICAgICAga2luZCA9PT0gJ3NhbmRiYXInXG4gICAgICAgID8gdGhpcy5tb2RlbHMuc2FuZGJhci5jbG9uZSh0cnVlKVxuICAgICAgICA6IGtpbmQgPT09ICdicmlkZ2VfcGllcidcbiAgICAgICAgICA/IHRoaXMubW9kZWxzLmJyaWRnZVBpZXIuY2xvbmUodHJ1ZSlcbiAgICAgICAgICA6IGtpbmQgPT09ICdyaXZlcl9idW95J1xuICAgICAgICAgICAgPyB0aGlzLm1vZGVscy5yaXZlckJ1b3kuY2xvbmUodHJ1ZSlcbiAgICAgICAgICAgIDoga2luZCA9PT0gJ21vb3JlZF9iYXJnZSdcbiAgICAgICAgICAgICAgPyB0aGlzLm1vZGVscy5tb29yZWRCYXJnZS5jbG9uZSh0cnVlKVxuICAgICAgICAgICAgICA6IHRoaXMubW9kZWxzLnJvY2tSZWVmLmNsb25lKHRydWUpO1xuICAgIHdyYXBwZXIuYWRkKGJhc2UpO1xuXG4gICAgY29uc3QgZm9hbVJpbmdzOiBBcnJheTx7IG1lc2g6IFRIUkVFLk1lc2g7IGJhc2VTY2FsZVg6IG51bWJlcjsgYmFzZVNjYWxlWTogbnVtYmVyIH0+ID0gW107XG5cbiAgICBpZiAoa2luZCA9PT0gJ3JvY2tfcmVlZicpIHtcbiAgICAgIGNvbnN0IGlubmVyR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgxLjM4LCAxLjk4LCAxNik7XG4gICAgICBjb25zdCBpbm5lck1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmZmZmZixcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNzIsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBpbm5lciA9IG5ldyBUSFJFRS5NZXNoKGlubmVyR2VvLCBpbm5lck1hdCk7XG4gICAgICBpbm5lci5yb3RhdGlvbi54ID0gLU1hdGguUEkgLyAyO1xuICAgICAgaW5uZXIucG9zaXRpb24ueSA9IDAuMDU1O1xuICAgICAgaW5uZXIuc2NhbGUuc2V0KDEuMDgsIDEuMjQsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZChpbm5lcik7XG4gICAgICBmb2FtUmluZ3MucHVzaCh7IG1lc2g6IGlubmVyLCBiYXNlU2NhbGVYOiAxLjA4LCBiYXNlU2NhbGVZOiAxLjI0IH0pO1xuXG4gICAgICBjb25zdCBvdXRlckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS44NiwgMi4zOCwgMTYpO1xuICAgICAgY29uc3Qgb3V0ZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhkOGZhZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjM2LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3Qgb3V0ZXIgPSBuZXcgVEhSRUUuTWVzaChvdXRlckdlbywgb3V0ZXJNYXQpO1xuICAgICAgb3V0ZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIG91dGVyLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIG91dGVyLnNjYWxlLnNldCgxLjEyLCAxLjI4LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQob3V0ZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBvdXRlciwgYmFzZVNjYWxlWDogMS4xMiwgYmFzZVNjYWxlWTogMS4yOCB9KTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdzYW5kYmFyJykge1xuICAgICAgY29uc3Qgc2hvYWxHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KDEuNTgsIDIuMzIsIDIwKTtcbiAgICAgIGNvbnN0IHNob2FsTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgICAgY29sb3I6IDB4N2VmMmY4LFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC40MixcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IHNob2FsID0gbmV3IFRIUkVFLk1lc2goc2hvYWxHZW8sIHNob2FsTWF0KTtcbiAgICAgIHNob2FsLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICBzaG9hbC5wb3NpdGlvbi55ID0gMC4wNDtcbiAgICAgIHNob2FsLnNjYWxlLnNldCgxLjA0LCAxLjQ0LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoc2hvYWwpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBzaG9hbCwgYmFzZVNjYWxlWDogMS4wNCwgYmFzZVNjYWxlWTogMS40NCB9KTtcblxuICAgICAgY29uc3QgcmlwcGxlR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgxLjU2LCAxLjk0LCAyMCk7XG4gICAgICBjb25zdCByaXBwbGVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmMGZlZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjYyLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgcmlwcGxlID0gbmV3IFRIUkVFLk1lc2gocmlwcGxlR2VvLCByaXBwbGVNYXQpO1xuICAgICAgcmlwcGxlLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICByaXBwbGUucG9zaXRpb24ueSA9IDAuMDU1O1xuICAgICAgcmlwcGxlLnNjYWxlLnNldCgxLjA1LCAxLjQ0LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQocmlwcGxlKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogcmlwcGxlLCBiYXNlU2NhbGVYOiAxLjA1LCBiYXNlU2NhbGVZOiAxLjQ0IH0pO1xuICAgIH0gZWxzZSBpZiAoa2luZCA9PT0gJ2JyaWRnZV9waWVyJykge1xuICAgICAgLy8gQ3Jpc3Agd2hpdGV3YXRlciBjdXJyZW50IGNvbGxhciArIHllbGxvdyBoYXphcmQgdGVsZWdyYXBoIHJpbmcgYXJvdW5kIGNvbmNyZXRlIGJyaWRnZSBwaWVyXG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS40MiwgMS45NiwgMTYpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjcyLFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIGlubmVyLnNjYWxlLnNldCgxLjAyLCAxLjQyLCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoaW5uZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBpbm5lciwgYmFzZVNjYWxlWDogMS4wMiwgYmFzZVNjYWxlWTogMS40MiB9KTtcblxuICAgICAgY29uc3Qgd2FybkdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS44OCwgMi4yOCwgMTYpO1xuICAgICAgY29uc3Qgd2Fybk1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmZTA2NixcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNDIsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB3YXJuID0gbmV3IFRIUkVFLk1lc2god2Fybkdlbywgd2Fybk1hdCk7XG4gICAgICB3YXJuLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICB3YXJuLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdhcm4uc2NhbGUuc2V0KDEuMDQsIDEuNDQsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZCh3YXJuKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogd2FybiwgYmFzZVNjYWxlWDogMS4wNCwgYmFzZVNjYWxlWTogMS40NCB9KTtcbiAgICB9IGVsc2UgaWYgKGtpbmQgPT09ICdtb29yZWRfYmFyZ2UnKSB7XG4gICAgICAvLyBFbG9uZ2F0ZWQgd2F0ZXIgcmlwcGxlICsgYW1iZXIgaGF6YXJkIHJpbmcgYXJvdW5kIG1vb3JlZCB3b3JrIGJhcmdlXG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS41NiwgMi4wMiwgMTgpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjY4LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIGlubmVyLnNjYWxlLnNldCgxLjA1LCAxLjU2LCAxLjApO1xuICAgICAgd3JhcHBlci5hZGQoaW5uZXIpO1xuICAgICAgZm9hbVJpbmdzLnB1c2goeyBtZXNoOiBpbm5lciwgYmFzZVNjYWxlWDogMS4wNSwgYmFzZVNjYWxlWTogMS41NiB9KTtcblxuICAgICAgY29uc3Qgd2FybkdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS45NiwgMi4zNCwgMTgpO1xuICAgICAgY29uc3Qgd2Fybk1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICAgIGNvbG9yOiAweGZmYTg0YyxcbiAgICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICAgIG9wYWNpdHk6IDAuNDQsXG4gICAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB3YXJuID0gbmV3IFRIUkVFLk1lc2god2Fybkdlbywgd2Fybk1hdCk7XG4gICAgICB3YXJuLnJvdGF0aW9uLnggPSAtTWF0aC5QSSAvIDI7XG4gICAgICB3YXJuLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdhcm4uc2NhbGUuc2V0KDEuMDgsIDEuNjAsIDEuMCk7XG4gICAgICB3cmFwcGVyLmFkZCh3YXJuKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogd2FybiwgYmFzZVNjYWxlWDogMS4wOCwgYmFzZVNjYWxlWTogMS42MCB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQnJpZ2h0IGNvbmNlbnRyaWMgd2FybmluZyByaXBwbGVzIGFyb3VuZCBmbG9hdGluZyByaXZlciBidW95XG4gICAgICBjb25zdCBpbm5lckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS4xOCwgMS41NiwgMTgpO1xuICAgICAgY29uc3QgaW5uZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmZmZmYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjc0LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgaW5uZXIgPSBuZXcgVEhSRUUuTWVzaChpbm5lckdlbywgaW5uZXJNYXQpO1xuICAgICAgaW5uZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIGlubmVyLnBvc2l0aW9uLnkgPSAwLjA1NTtcbiAgICAgIHdyYXBwZXIuYWRkKGlubmVyKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogaW5uZXIsIGJhc2VTY2FsZVg6IDEuMCwgYmFzZVNjYWxlWTogMS4wIH0pO1xuXG4gICAgICBjb25zdCBvdXRlckdlbyA9IG5ldyBUSFJFRS5SaW5nR2VvbWV0cnkoMS41MiwgMS45MiwgMTgpO1xuICAgICAgY29uc3Qgb3V0ZXJNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhmZmIzNjYsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjQ0LFxuICAgICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3Qgb3V0ZXIgPSBuZXcgVEhSRUUuTWVzaChvdXRlckdlbywgb3V0ZXJNYXQpO1xuICAgICAgb3V0ZXIucm90YXRpb24ueCA9IC1NYXRoLlBJIC8gMjtcbiAgICAgIG91dGVyLnBvc2l0aW9uLnkgPSAwLjA0NTtcbiAgICAgIHdyYXBwZXIuYWRkKG91dGVyKTtcbiAgICAgIGZvYW1SaW5ncy5wdXNoKHsgbWVzaDogb3V0ZXIsIGJhc2VTY2FsZVg6IDEuMCwgYmFzZVNjYWxlWTogMS4wIH0pO1xuICAgIH1cblxuICAgIHdyYXBwZXIudXNlckRhdGEuZm9hbVJpbmdzID0gZm9hbVJpbmdzO1xuICAgIHRoaXMuc2NlbmUuYWRkKHdyYXBwZXIpO1xuICAgIHJldHVybiB3cmFwcGVyO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVEb2NrU2lnbk1lc2goXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBzdWJ0aXRsZTogc3RyaW5nLFxuICAgIGJnQ29sb3I6IHN0cmluZyxcbiAgICBib3JkZXJDb2xvcjogc3RyaW5nLFxuICAgIHRleHRDb2xvcjogc3RyaW5nLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgaGVpZ2h0OiBudW1iZXIsXG4gICk6IFRIUkVFLk1lc2gge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIGNhbnZhcy53aWR0aCA9IDUxMjtcbiAgICBjYW52YXMuaGVpZ2h0ID0gMTkyO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBiZ0NvbG9yO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCBjYW52YXMud2lkdGgsIGNhbnZhcy5oZWlnaHQpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYm9yZGVyQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE0O1xuICAgIGN0eC5zdHJva2VSZWN0KDEwLCAxMCwgY2FudmFzLndpZHRoIC0gMjAsIGNhbnZhcy5oZWlnaHQgLSAyMCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gdGV4dENvbG9yO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZvbnQgPSAnOTAwIDcycHggXCJIaXJhZ2lubyBNYXJ1IEdvdGhpYyBQcm9OXCIsIFwiWXUgR290aGljIFVJXCIsIFwiTWVpcnlvXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCh0aXRsZSwgY2FudmFzLndpZHRoIC8gMiwgNzQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGJvcmRlckNvbG9yO1xuICAgIGN0eC5mb250ID0gJzgwMCA0MnB4IFwiSGlyYWdpbm8gTWFydSBHb3RoaWMgUHJvTlwiLCBcIll1IEdvdGhpYyBVSVwiLCBcIk1laXJ5b1wiLCBzYW5zLXNlcmlmJztcbiAgICBjdHguZmlsbFRleHQoc3VidGl0bGUsIGNhbnZhcy53aWR0aCAvIDIsIDE0NCk7XG5cbiAgICBjb25zdCB0ZXggPSBuZXcgVEhSRUUuQ2FudmFzVGV4dHVyZShjYW52YXMpO1xuICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHsgbWFwOiB0ZXggfSk7XG4gICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKG5ldyBUSFJFRS5QbGFuZUdlb21ldHJ5KHdpZHRoLCBoZWlnaHQpLCBtYXQpO1xuICAgIHJldHVybiBtZXNoO1xuICB9XG5cbiAgcHVibGljIGVuc3VyZVN0YXJ0RG9jaygpOiBUSFJFRS5Hcm91cCB7XG4gICAgaWYgKCF0aGlzLnN0YXJ0RG9ja09iaikge1xuICAgICAgdGhpcy5zdGFydERvY2tPYmogPSB0aGlzLm1vZGVscy5zdGFydERvY2suY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCBpc05pZ2h0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ25pZ2h0JztcbiAgICAgIGNvbnN0IGlzU3Vuc2V0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ3N1bnNldCc7XG4gICAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG4gICAgICB0aGlzLnN0YXJ0RG9ja0xpZ2h0ID0gbmV3IFRIUkVFLlBvaW50TGlnaHQoXG4gICAgICAgIDB4ZmZjZTczLFxuICAgICAgICBpc05pZ2h0ID8gMTggOiBpc1N1bnNldCA/IDggOiBpc1JhaW4gPyA1IDogMCxcbiAgICAgICAgMjQsXG4gICAgICAgIDEuNixcbiAgICAgICk7XG4gICAgICB0aGlzLnN0YXJ0RG9ja0xpZ2h0LnBvc2l0aW9uLnNldCg5LjQsIDMuNiwgLTEuNSk7XG4gICAgICB0aGlzLnN0YXJ0RG9ja09iai5hZGQodGhpcy5zdGFydERvY2tMaWdodCk7XG4gICAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN0YXJ0RG9ja09iaik7XG4gICAgfVxuICAgIHRoaXMuc3RhcnREb2NrT2JqLnZpc2libGUgPSB0cnVlO1xuICAgIHJldHVybiB0aGlzLnN0YXJ0RG9ja09iajtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlU3RhcnREb2NrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXJ0RG9ja09iaikge1xuICAgICAgdGhpcy5zdGFydERvY2tPYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBlbnN1cmVHb2FsRG9jaygpOiBUSFJFRS5Hcm91cCB7XG4gICAgaWYgKCF0aGlzLmdvYWxEb2NrT2JqKSB7XG4gICAgICB0aGlzLmdvYWxEb2NrT2JqID0gdGhpcy5tb2RlbHMuZ29hbERvY2suY2xvbmUodHJ1ZSk7XG4gICAgICBjb25zdCBpc05pZ2h0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ25pZ2h0JztcbiAgICAgIGNvbnN0IGlzU3Vuc2V0ID0gdGhpcy5jdXJyZW50V2VhdGhlciA9PT0gJ3N1bnNldCc7XG4gICAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG4gICAgICB0aGlzLmdvYWxEb2NrTGlnaHQgPSBuZXcgVEhSRUUuUG9pbnRMaWdodChcbiAgICAgICAgMHhmZmQ0NzgsXG4gICAgICAgIChpc05pZ2h0ID8gMTggOiBpc1N1bnNldCA/IDggOiBpc1JhaW4gPyA1IDogMCkgKiAxLjIsXG4gICAgICAgIDI4LFxuICAgICAgICAxLjUsXG4gICAgICApO1xuICAgICAgdGhpcy5nb2FsRG9ja0xpZ2h0LnBvc2l0aW9uLnNldCg5LjYsIDQuNCwgMS41KTtcbiAgICAgIHRoaXMuZ29hbERvY2tPYmouYWRkKHRoaXMuZ29hbERvY2tMaWdodCk7XG4gICAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmdvYWxEb2NrT2JqKTtcbiAgICB9XG4gICAgdGhpcy5nb2FsRG9ja09iai52aXNpYmxlID0gdHJ1ZTtcbiAgICByZXR1cm4gdGhpcy5nb2FsRG9ja09iajtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlR29hbERvY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ29hbERvY2tPYmopIHtcbiAgICAgIHRoaXMuZ29hbERvY2tPYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGFjZURvY2tBdFooZG9jazogVEhSRUUuR3JvdXAsIHo6IG51bWJlcik6IHZvaWQge1xuICAgIGRvY2sucG9zaXRpb24uc2V0KHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopLCAwLCB6KTtcbiAgICBkb2NrLnJvdGF0aW9uLnkgPSB0aGlzLmdldFJpdmVyWWF3KHopO1xuICB9XG5cbiAgcHVibGljIHNldEJvYXRGbGFzaChpbnZ1bG5UaW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBmbGFzaGluZyA9IGludnVsblRpbWUgPiAwICYmIE1hdGguZmxvb3IoaW52dWxuVGltZSAqIDE0KSAlIDIgPT09IDA7XG4gICAgY29uc3QgaXNOaWdodCA9IHRoaXMuY3VycmVudFdlYXRoZXIgPT09ICduaWdodCc7XG4gICAgY29uc3QgaXNTdW5zZXQgPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAnc3Vuc2V0JztcbiAgICBjb25zdCBpc1JhaW4gPSB0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbic7XG5cbiAgICBmb3IgKGNvbnN0IG1hdCBvZiB0aGlzLmJvYXRNYXRlcmlhbHMpIHtcbiAgICAgIGlmIChmbGFzaGluZykge1xuICAgICAgICBtYXQuZW1pc3NpdmUuc2V0SGV4KDB4ZmYzYjMwKTtcbiAgICAgICAgbWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMC42NTtcbiAgICAgIH0gZWxzZSBpZiAobWF0Lm5hbWUuaW5jbHVkZXMoJ0Vjb0JlYWNvbicpKSB7XG4gICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgzM2YyYTYpO1xuICAgICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSBpc05pZ2h0ID8gMi40IDogaXNTdW5zZXQgPyAxLjYgOiBpc1JhaW4gPyAxLjQgOiAxLjA7XG4gICAgICB9IGVsc2UgaWYgKG1hdC5uYW1lLmluY2x1ZGVzKCdDYWJpbkdsYXNzJykpIHtcbiAgICAgICAgbWF0LmVtaXNzaXZlLnNldEhleCgweGZmZDQ3OCk7XG4gICAgICAgIG1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IGlzTmlnaHQgPyAxLjE1IDogaXNTdW5zZXQgPyAwLjU1IDogaXNSYWluID8gMC4zMiA6IDAuMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1hdC5lbWlzc2l2ZS5zZXRIZXgoMHgwMDAwMDApO1xuICAgICAgICBtYXQuZW1pc3NpdmVJbnRlbnNpdHkgPSAwO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3blBpY2t1cEJ1cnN0KHBvczogVEhSRUUuVmVjdG9yMywga2luZDogVHJhc2hLaW5kKTogdm9pZCB7XG4gICAgY29uc3QgY29sb3IgPSBraW5kID09PSAndGlyZScgPyAweGZmZTA0NyA6IGtpbmQgPT09ICdjYW4nID8gMHhmZjdlNjcgOiAweDc0ZjJmZjtcbiAgICBjb25zdCBjb3VudCA9IGtpbmQgPT09ICd0aXJlJyA/IDE2IDogMTE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogaSAlIDMgPT09IDAgPyAweGZmZmZmZiA6IGNvbG9yLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5wYXJ0aWNsZUdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uc2V0KHBvcy54LCBwb3MueSArIDAuNDUsIHBvcy56KTtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGQgPSAyLjggKyBNYXRoLnJhbmRvbSgpICogMy44O1xuICAgICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgbWVzaCxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZCxcbiAgICAgICAgdnk6IDMuNiArIE1hdGgucmFuZG9tKCkgKiAzLjQsXG4gICAgICAgIHZ6OiBNYXRoLnNpbihhbmdsZSkgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4yNSxcbiAgICAgICAgZ3Jhdml0eTogMTEuNSxcbiAgICAgICAgYmFzZVNjYWxlOiBraW5kID09PSAndGlyZScgPyAxLjM1IDogMS4wLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNwYXduU3BsYXNoQnVyc3QocG9zOiBUSFJFRS5WZWN0b3IzKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweGZmZmZmZiA6IDB4OTlmM2ZmLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5wYXJ0aWNsZUdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uc2V0KHBvcy54LCAwLjM1LCBwb3Mueik7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDIuNSArIE1hdGgucmFuZG9tKCkgKiA1LjA7XG4gICAgICB0aGlzLnNjZW5lLmFkZChtZXNoKTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BkLFxuICAgICAgICB2eTogNC4wICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgdno6IE1hdGguc2luKGFuZ2xlKSAqIHNwZCArIDIuNSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuMixcbiAgICAgICAgZ3Jhdml0eTogMTMuMCxcbiAgICAgICAgYmFzZVNjYWxlOiAxLjIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3Bhd25Hb2FsQ29uZmV0dGkoYm9hdFg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhbGV0dGUgPSBbMHhmZjRkNGYsIDB4ZmZkMTNiLCAweDFjYzVkYywgMHgyY2M3NmYsIDB4ZmY4YzI0XTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIGNvbnN0IG1hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7IGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0gfSk7XG4gICAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2godGhpcy5wYXJ0aWNsZUdlbywgbWF0KTtcbiAgICAgIG1lc2gucG9zaXRpb24uc2V0KGJvYXRYICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNywgMi4yICsgTWF0aC5yYW5kb20oKSAqIDIuNSwgLTEuNSk7XG4gICAgICB0aGlzLnNjZW5lLmFkZChtZXNoKTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBtZXNoLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOCxcbiAgICAgICAgdnk6IDQuNSArIE1hdGgucmFuZG9tKCkgKiA1LjUsXG4gICAgICAgIHZ6OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMC42LFxuICAgICAgICBncmF2aXR5OiA2LjUsXG4gICAgICAgIGJhc2VTY2FsZTogMS4zLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUVudmlyb25tZW50KFxuICAgIGR0OiBudW1iZXIsXG4gICAgc2Nyb2xsU3BlZWQ6IG51bWJlcixcbiAgICBib2F0TGFuZVg6IG51bWJlcixcbiAgICB3YXRlckZsb3dTcGVlZD86IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgdGhpcy53YXRlclRpbWUgKz0gZHQ7XG4gICAgY29uc3QgZGlzdERlbHRhID0gc2Nyb2xsU3BlZWQgKiBkdDtcbiAgICBjb25zdCBmbG93RGVsdGEgPSAod2F0ZXJGbG93U3BlZWQgPz8gc2Nyb2xsU3BlZWQpICogZHQ7XG4gICAgdGhpcy5zY3JvbGxEaXN0YW5jZSArPSBkaXN0RGVsdGE7XG5cbiAgICB0aGlzLnVwZGF0ZUN1cnZlZEdlb21ldHJ5KCk7XG5cbiAgICBjb25zdCBib2F0Q2VudGVyWCA9IHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKDApO1xuICAgIGNvbnN0IGJvYXRXb3JsZFggPSBib2F0Q2VudGVyWCArIGJvYXRMYW5lWDtcbiAgICBjb25zdCBib2F0WWF3ID0gdGhpcy5nZXRSaXZlcllhdygwKTtcblxuICAgIHRoaXMuc3VuLnBvc2l0aW9uLnNldChcbiAgICAgIGJvYXRDZW50ZXJYICsgdGhpcy5zdW5CYXNlT2Zmc2V0LngsXG4gICAgICB0aGlzLnN1bkJhc2VPZmZzZXQueSxcbiAgICAgIHRoaXMuc3VuQmFzZU9mZnNldC56LFxuICAgICk7XG4gICAgdGhpcy5zdW4udGFyZ2V0LnBvc2l0aW9uLnNldChib2F0Q2VudGVyWCwgMCwgLTE4KTtcbiAgICB0aGlzLnN1bi50YXJnZXQudXBkYXRlTWF0cml4V29ybGQoKTtcbiAgICB0aGlzLmhvcml6b25Hcm91cC5wb3NpdGlvbi54ID0gYm9hdENlbnRlclggKiAwLjM1O1xuICAgIHRoaXMuc2t5RG9tZS5wb3NpdGlvbi54ID0gYm9hdENlbnRlclg7XG4gICAgdGhpcy5zdGFyc1BvaW50cy5wb3NpdGlvbi54ID0gYm9hdENlbnRlclg7XG4gICAgdGhpcy5tb29uR3JvdXAucG9zaXRpb24ueCA9IGJvYXRDZW50ZXJYICsgNjI7XG5cbiAgICAvLyBTY3JvbGwgd2F0ZXIgJiByaXZlcmJhbmsgdGV4dHVyZXMgdG93YXJkIHRoZSBib2F0ICgrWilcbiAgICB0aGlzLndhdGVyVGV4Lm9mZnNldC55ICs9IGZsb3dEZWx0YSAqIDAuMTE1O1xuICAgIHRoaXMud2F0ZXJUZXgub2Zmc2V0LnggPSBNYXRoLnNpbih0aGlzLndhdGVyVGltZSAqIDAuOSkgKiAwLjA0O1xuICAgIHRoaXMuZ3Jhc3NUZXgub2Zmc2V0LnkgKz0gZGlzdERlbHRhICogMC4wOTU7XG4gICAgdGhpcy5lbWJhbmttZW50VGV4Lm9mZnNldC55ICs9IGRpc3REZWx0YSAqIDAuMjI7XG4gICAgdGhpcy53YWxrd2F5VGV4Lm9mZnNldC55ICs9IGRpc3REZWx0YSAqIDAuMTk7XG4gICAgdGhpcy51cmJhbkNvbmNyZXRlVGV4Lm9mZnNldC55ICs9IGRpc3REZWx0YSAqIDAuMTg7XG5cbiAgICAvLyBTY3JvbGwgd2F0ZXIgZm9hbSBzdHJlYWtzIGFsb25nIHRoZSBjdXJ2ZWQgcml2ZXJcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuZm9hbVN0cmVha3MpIHtcbiAgICAgIHN0Lm1lc2gucG9zaXRpb24ueiArPSBmbG93RGVsdGEgKiBzdC5zcGVlZE11bHQ7XG4gICAgICBpZiAoc3QubWVzaC5wb3NpdGlvbi56ID4gMjIpIHtcbiAgICAgICAgc3QubWVzaC5wb3NpdGlvbi56ID0gLTE0MCAtIE1hdGgucmFuZG9tKCkgKiAxNTtcbiAgICAgICAgc3QubGFuZVggPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOS41O1xuICAgICAgfVxuICAgICAgY29uc3QgeiA9IHN0Lm1lc2gucG9zaXRpb24uejtcbiAgICAgIHN0Lm1lc2gucG9zaXRpb24ueCA9IHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgc3QubGFuZVg7XG4gICAgICBzdC5tZXNoLnJvdGF0aW9uLnkgPSB0aGlzLmdldFJpdmVyWWF3KHopO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSAzRCBmYWxsaW5nIHJhaW4gc3RyZWFrcyAmIHJpdmVyIHN1cmZhY2UgcmFpbiByaXBwbGVzIHdoZW4gcmFpbmluZ1xuICAgIGlmICh0aGlzLmN1cnJlbnRXZWF0aGVyID09PSAncmFpbicpIHtcbiAgICAgIGNvbnN0IHBvc0F0dHIgPSB0aGlzLnJhaW5MaW5lcy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uIGFzIFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZTtcbiAgICAgIGNvbnN0IHdpbmRYID0gLTMuNjtcbiAgICAgIGNvbnN0IHdpbmRTbGFudFggPSAtMC4xNDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5yYWluRHJvcHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgZCA9IHRoaXMucmFpbkRyb3BzW2ldO1xuICAgICAgICBkLnkgLT0gZC5zcGVlZCAqIGR0O1xuICAgICAgICBkLnggKz0gd2luZFggKiBkdDtcbiAgICAgICAgZC56ICs9IGZsb3dEZWx0YSAqIDAuNDU7XG4gICAgICAgIGlmIChkLnkgPCAwLjAgfHwgZC56ID4gMTgpIHtcbiAgICAgICAgICBkLnkgPSAxOCArIE1hdGgucmFuZG9tKCkgKiA4O1xuICAgICAgICAgIGQueCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDU0O1xuICAgICAgICAgIGQueiA9IC02MiArIE1hdGgucmFuZG9tKCkgKiA3NjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB3eCA9IGJvYXRDZW50ZXJYICsgZC54O1xuICAgICAgICBjb25zdCBpZHggPSBpICogNjtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeF0gPSB3eDtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeCArIDFdID0gZC55O1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgMl0gPSBkLno7XG4gICAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpZHggKyAzXSA9IHd4IC0gd2luZFNsYW50WCAqIGQubGVuO1xuICAgICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgNF0gPSBkLnkgKyBkLmxlbjtcbiAgICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeCArIDVdID0gZC56O1xuICAgICAgfVxuICAgICAgcG9zQXR0ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICAgIGZvciAoY29uc3QgcnAgb2YgdGhpcy5yYWluUmlwcGxlcykge1xuICAgICAgICBycC5hZ2UgKz0gZHQ7XG4gICAgICAgIHJwLm1lc2gucG9zaXRpb24ueiArPSBmbG93RGVsdGEgKiAwLjg1O1xuICAgICAgICBpZiAocnAuYWdlID49IHJwLm1heEFnZSB8fCBycC5tZXNoLnBvc2l0aW9uLnogPiAxNCkge1xuICAgICAgICAgIHJwLmFnZSA9IDA7XG4gICAgICAgICAgcnAubWF4QWdlID0gMC4zNCArIE1hdGgucmFuZG9tKCkgKiAwLjI0O1xuICAgICAgICAgIHJwLm1heFNjYWxlID0gMS40ICsgTWF0aC5yYW5kb20oKSAqIDEuNTtcbiAgICAgICAgICBycC5sYW5lWCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4Ljg7XG4gICAgICAgICAgcnAubWVzaC5wb3NpdGlvbi56ID0gLTUyICsgTWF0aC5yYW5kb20oKSAqIDYyO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IHogPSBycC5tZXNoLnBvc2l0aW9uLno7XG4gICAgICAgIHJwLm1lc2gucG9zaXRpb24ueCA9IHRoaXMuZ2V0Uml2ZXJDZW50ZXJYKHopICsgcnAubGFuZVg7XG4gICAgICAgIGNvbnN0IHUgPSBycC5hZ2UgLyBycC5tYXhBZ2U7XG4gICAgICAgIGNvbnN0IHNjID0gMC4zNSArIHUgKiBycC5tYXhTY2FsZTtcbiAgICAgICAgcnAubWVzaC5zY2FsZS5zZXRTY2FsYXIoc2MpO1xuICAgICAgICBycC5tYXQub3BhY2l0eSA9ICgxIC0gdSkgKiAwLjQ4O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNjcm9sbCBhY3RpdmUgc3RhZ2UncyByaXZlcnNpZGUgc2NlbmVyeSBwcm9wcyBhbG9uZyB0aGUgY3VydmVkIHJpdmVyYmFua3NcbiAgICBjb25zdCBhY3RpdmVQcm9wcyA9IHRoaXMuZ2V0QWN0aXZlU2NlbmVyeVByb3BzKCk7XG4gICAgZm9yIChjb25zdCBzcCBvZiBhY3RpdmVQcm9wcykge1xuICAgICAgc3Aub2JqLnBvc2l0aW9uLnogKz0gZGlzdERlbHRhO1xuICAgICAgaWYgKHNwLm9iai5wb3NpdGlvbi56ID4gMjYpIHtcbiAgICAgICAgc3Aub2JqLnBvc2l0aW9uLnogLT0gMTY1O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN5bmNTY2VuZXJ5VHJhbnNmb3JtcygpO1xuXG4gICAgLy8gQm9hdCBzdGVybiB3YWtlIGJ1YmJsZXMgZW1pdHRlZCBmcm9tIHRoZSBib2F0J3Mgcm90YXRlZCBzdGVybiB3aGVuIHVuZGVyd2F5XG4gICAgdGhpcy53YWtlVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMud2FrZVRpbWVyID49IDAuMDQ1ICYmIHNjcm9sbFNwZWVkID4gMy41KSB7XG4gICAgICB0aGlzLndha2VUaW1lciA9IDA7XG4gICAgICBjb25zdCBjb3NZID0gTWF0aC5jb3MoYm9hdFlhdyk7XG4gICAgICBjb25zdCBzaW5ZID0gTWF0aC5zaW4oYm9hdFlhdyk7XG4gICAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWy0xLCAxXSkge1xuICAgICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICAgIGNvbG9yOiAweGU4ZmNmZixcbiAgICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgICBvcGFjaXR5OiAwLjcyLFxuICAgICAgICB9KTtcbiAgICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKHRoaXMucGFydGljbGVHZW8sIG1hdCk7XG4gICAgICAgIGNvbnN0IGx4ID0gc2lkZSAqIDAuNzU7XG4gICAgICAgIGNvbnN0IGx6ID0gMS44NTtcbiAgICAgICAgbWVzaC5wb3NpdGlvbi5zZXQoXG4gICAgICAgICAgYm9hdFdvcmxkWCArIGx4ICogY29zWSArIGx6ICogc2luWSxcbiAgICAgICAgICAwLjEyLFxuICAgICAgICAgIC1seCAqIHNpblkgKyBseiAqIGNvc1ksXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuc2NlbmUuYWRkKG1lc2gpO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICBtZXNoLFxuICAgICAgICAgIHZ4OiBzaWRlICogKDEuMiArIE1hdGgucmFuZG9tKCkgKiAwLjgpICsgc2luWSAqIHNjcm9sbFNwZWVkICogMC4zNSxcbiAgICAgICAgICB2eTogMC40ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgICAgICB2ejogc2Nyb2xsU3BlZWQgKiAwLjQ4LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC40MixcbiAgICAgICAgICBncmF2aXR5OiAyLjIsXG4gICAgICAgICAgYmFzZVNjYWxlOiAwLjg1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNjZW5lLnJlbW92ZShwLm1lc2gpO1xuICAgICAgICAocC5tZXNoLm1hdGVyaWFsIGFzIFRIUkVFLk1hdGVyaWFsKS5kaXNwb3NlKCk7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5IC09IHAuZ3Jhdml0eSAqIGR0O1xuICAgICAgcC5tZXNoLnBvc2l0aW9uLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC5tZXNoLnBvc2l0aW9uLnkgPSBNYXRoLm1heCgwLjA1LCBwLm1lc2gucG9zaXRpb24ueSArIHAudnkgKiBkdCk7XG4gICAgICBwLm1lc2gucG9zaXRpb24ueiArPSBwLnZ6ICogZHQ7XG4gICAgICBjb25zdCB0ID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIHAubWVzaC5zY2FsZS5zZXRTY2FsYXIocC5iYXNlU2NhbGUgKiB0KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcHJvamVjdFRvU2NyZWVuKHdvcmxkUG9zOiBUSFJFRS5WZWN0b3IzKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCB2ID0gd29ybGRQb3MuY2xvbmUoKS5wcm9qZWN0KHRoaXMuY2FtZXJhKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogKHYueCAqIDAuNSArIDAuNSkgKiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIHk6ICgtdi55ICogMC41ICsgMC41KSAqIHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmNhbWVyYS5hc3BlY3QgPSB3IC8gTWF0aC5tYXgoMSwgaCk7XG4gICAgdGhpcy5jYW1lcmEuZm92ID0gdyA8IGggPyA2OCA6IDU0O1xuICAgIHRoaXMuY2FtZXJhLnVwZGF0ZVByb2plY3Rpb25NYXRyaXgoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFJpdmVyR2FtZSB9IGZyb20gJy4vZ2FtZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykge1xuICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjZ2FtZS1jYW52YXMgZWxlbWVudCcpO1xuICB9XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBSaXZlckdhbWUoY2FudmFzKTtcbiAgd2luZG93LmdhbWUgPSBnYW1lLmdldEhhbmRsZSgpO1xuXG4gIHRyeSB7XG4gICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgIGRvY3VtZW50LmZvbnRzPy5yZWFkeSA/PyBQcm9taXNlLnJlc29sdmUoKSxcbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDYwMCkpLFxuICAgIF0pO1xuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udHMgQVBJIGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICBhd2FpdCBnYW1lLmluaXQoKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBVUEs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TSxPQUFPLEdBQUc7QUFDckIsVUFBTSxLQUFLLEtBQUssSUFBSSxLQUFLLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDL0MsUUFBSSxDQUFDLEtBQUssVUFBVSxLQUFLLEdBQUc7QUFDMUIsV0FBSyxLQUFLLEVBQUU7QUFBQSxJQUNkO0FBQ0EsU0FBSyxNQUFNLE9BQU87QUFBQSxFQUNwQjtBQUFBLEVBRU8sVUFBZ0I7QUFDckIsU0FBSyxVQUFVO0FBQ2YseUJBQXFCLEtBQUssS0FBSztBQUFBLEVBQ2pDO0FBQ0Y7OztBTTVrQ0EsZUFBZSxZQUEyQjtBQUN4QyxRQUFNLFNBQVMsU0FBUyxlQUFlLGFBQWE7QUFDcEQsTUFBSSxDQUFDLFFBQVE7QUFDWCxVQUFNLElBQUksTUFBTSw4QkFBOEI7QUFBQSxFQUNoRDtBQUVBLFFBQU0sT0FBTyxJQUFJLFVBQVUsTUFBTTtBQUNqQyxTQUFPLE9BQU8sS0FBSyxVQUFVO0FBRTdCLE1BQUk7QUFDRixVQUFNLFFBQVEsS0FBSztBQUFBLE1BQ2pCLFNBQVMsT0FBTyxTQUFTLFFBQVEsUUFBUTtBQUFBLE1BQ3pDLElBQUksUUFBUSxDQUFDLFlBQVksV0FBVyxTQUFTLEdBQUcsQ0FBQztBQUFBLElBQ25ELENBQUM7QUFBQSxFQUNILFFBQVE7QUFBQSxFQUVSO0FBRUEsUUFBTSxLQUFLLEtBQUs7QUFDbEI7QUFFQSxLQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkhvd2xlckdsb2JhbCIsICJIb3dsZXIiLCAiZSIsICJpIiwgIkhvd2wiLCAiU291bmQiLCAiVEhSRUUiLCAiY2VudGVyWCIsICJyaXZlcllhdyIsICJ0YXJnZXRBbmdsZSIsICJjYW1UYXJnZXRYIiwgImNhbVRhcmdldFoiLCAiZGlzdFN0ZXAiLCAiYm9hdFdvcmxkWCIsICJ0YXJnZXRDYW1BbmdsZSJdCn0K
