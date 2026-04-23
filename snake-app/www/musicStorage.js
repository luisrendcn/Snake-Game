/**
 * musicStorage.js
 * ===============
 * Acceso confiable a música local usando un plugin nativo basado en MediaStore.
 * La selección aleatoria sigue ocurriendo en JS con randomLib.
 */

const musicStorage = (function () {
  let musicFiles = [];
  let currentTrack = null;
  let isInitialized = false;
  let useLocalMusic = true;
  let lastKnownStatus = {
    isPlaying: false,
    currentTrackUri: null,
    volume: 0.15,
    available: false,
    totalTracks: 0,
  };

  function getPlugin() {
    if (typeof cordova === "undefined" || !cordova.plugins) {
      return null;
    }

    return cordova.plugins.mediaLibrary || null;
  }

  function normalizeTrack(rawTrack) {
    return {
      id: rawTrack.id,
      name: rawTrack.displayName || rawTrack.title || `audio-${rawTrack.id}`,
      title: rawTrack.title || rawTrack.displayName || `audio-${rawTrack.id}`,
      artist: rawTrack.artist || "Desconocido",
      uri: rawTrack.uri,
      duration: rawTrack.duration || 0,
      mimeType: rawTrack.mimeType || "audio/*",
      size: rawTrack.size || 0,
      ext: (rawTrack.displayName || "").split(".").pop() || "",
    };
  }

  function updateCachedStatus(status) {
    if (!status || typeof status !== "object") return;

    lastKnownStatus = {
      ...lastKnownStatus,
      ...status,
      available: useLocalMusic && musicFiles.length > 0,
      totalTracks: musicFiles.length,
    };
  }

  function callPlugin(methodName, arg) {
    const plugin = getPlugin();

    if (!plugin || typeof plugin[methodName] !== "function") {
      return Promise.reject(new Error("Plugin MediaLibrary no disponible"));
    }

    return new Promise((resolve, reject) => {
      const onSuccess = (result) => resolve(result);
      const onError = (error) => reject(error);

      if (typeof arg === "undefined") {
        plugin[methodName](onSuccess, onError);
      } else {
        plugin[methodName](arg, onSuccess, onError);
      }
    });
  }

  async function initMusicAccess() {
    if (!getPlugin()) {
      console.log("💻 MediaLibrary no disponible - música local solo funciona en Android/Cordova");
      useLocalMusic = false;
      isInitialized = true;
      return;
    }

    try {
      console.log("📱 Inicializando biblioteca musical local...");
      const result = await callPlugin("prepareLibrary");

      musicFiles = Array.isArray(result.tracks)
        ? result.tracks.map(normalizeTrack)
        : [];

      useLocalMusic = !!result.granted && musicFiles.length > 0;
      isInitialized = true;
      updateCachedStatus();

      console.log(`✅ Biblioteca musical cargada: ${musicFiles.length} pistas`);
      if (!result.granted) {
        console.warn("⚠️ Permiso de audio no concedido");
      } else if (musicFiles.length === 0) {
        console.warn("⚠️ No se encontraron canciones locales indexadas por Android");
      }
    } catch (e) {
      console.error("❌ Error inicializando MediaLibrary:", e);
      musicFiles = [];
      useLocalMusic = false;
      isInitialized = true;
      updateCachedStatus();
    }
  }

  function getMusicList() {
    return musicFiles;
  }

  function getMusicStats() {
    return {
      total: musicFiles.length,
      initialized: isInitialized,
      enabled: useLocalMusic,
      extensions: [...new Set(musicFiles.map((f) => f.ext).filter(Boolean))],
    };
  }

  async function playAudioFile(track, loop = true) {
    try {
      const status = await callPlugin("play", { uri: track.uri, loop });
      currentTrack = track;
      updateCachedStatus(status);
      console.log(`▶️ Reproduciendo desde MediaStore: ${track.name}`);
    } catch (e) {
      console.error("❌ Error reproduciendo audio local:", e);
      if (typeof musicPlayer !== "undefined") {
        console.log("↩️ Fallback a música sintetizada");
        musicPlayer.playRandom();
      }
    }
  }

  function playRandomMusic() {
    if (!useLocalMusic || musicFiles.length === 0) {
      console.warn("❌ Música local no disponible");
      return null;
    }

    const randomIndex = randomLib.nextInt(0, musicFiles.length - 1);
    const selectedMusic = musicFiles[randomIndex];

    console.log(`🎲 randomLib.nextInt(0, ${musicFiles.length - 1}) = ${randomIndex}`);
    console.log(`🎵 Reproduciendo aleatoria: [${randomIndex + 1}/${musicFiles.length}] ${selectedMusic.name}`);
    void playAudioFile(selectedMusic);

    return selectedMusic.name;
  }

  function playMusic(fileName) {
    if (!useLocalMusic) {
      console.warn("Música local deshabilitada");
      return null;
    }

    const track = musicFiles.find(
      (file) =>
        file.name.toLowerCase() === fileName.toLowerCase() ||
        file.title.toLowerCase() === fileName.toLowerCase()
    );

    if (!track) {
      console.error("Canción no encontrada:", fileName);
      return null;
    }

    void playAudioFile(track);
    return track.name;
  }

  function playPlaylist() {
    if (!useLocalMusic || musicFiles.length === 0) {
      console.warn("No hay canciones disponibles");
      return [];
    }

    const playlist = [...musicFiles];
    for (let i = playlist.length - 1; i > 0; i--) {
      const j = randomLib.nextInt(0, i);
      [playlist[i], playlist[j]] = [playlist[j], playlist[i]];
    }

    void playAudioFile(playlist[0]);
    return playlist;
  }

  function pause() {
    if (!getPlugin()) return;
    void callPlugin("pause")
      .then((status) => {
        updateCachedStatus(status);
      })
      .catch((error) => {
        console.error("Error pausando música local:", error);
      });
  }

  function resume() {
    if (!getPlugin()) return;
    void callPlugin("resume")
      .then((status) => {
        updateCachedStatus(status);
      })
      .catch((error) => {
        console.error("Error reanudando música local:", error);
      });
  }

  function stop() {
    currentTrack = null;

    if (!getPlugin()) return;
    void callPlugin("stop")
      .then((status) => {
        updateCachedStatus(status);
      })
      .catch((error) => {
        console.error("Error deteniendo música local:", error);
      });
  }

  function setVolume(level) {
    const normalizedLevel = Math.max(0, Math.min(1, level));
    lastKnownStatus.volume = normalizedLevel;

    if (!getPlugin()) return;
    void callPlugin("setVolume", normalizedLevel)
      .then((status) => {
        updateCachedStatus(status);
      })
      .catch((error) => {
        console.error("Error ajustando volumen:", error);
      });
  }

  function getStatus() {
    return {
      isPlaying: !!lastKnownStatus.isPlaying,
      currentTrack: currentTrack ? currentTrack.name : null,
      currentTrackUri: lastKnownStatus.currentTrackUri,
      volume: lastKnownStatus.volume,
      isInitialized,
      available: useLocalMusic && musicFiles.length > 0,
      totalTracks: musicFiles.length,
    };
  }

  return {
    init: initMusicAccess,
    getList: getMusicList,
    getStats: getMusicStats,
    playRandom: playRandomMusic,
    play: playMusic,
    playPlaylist,
    pause,
    resume,
    stop,
    setVolume,
    getStatus,
  };
})();

if (typeof document !== "undefined") {
  document.addEventListener("deviceready", () => {
    console.log("📱 Dispositivo listo - Inicializando MediaLibrary");
    void musicStorage.init();
  });
}

if (typeof cordova === "undefined") {
  console.log("💻 Cordova no detectado - Modo navegador");
}
