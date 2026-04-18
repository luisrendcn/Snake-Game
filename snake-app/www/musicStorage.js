/**
 * musicStorage.js
 * ===============
 * Accede a archivos de música del celular en Android
 * Usa Cordova File Plugin + randomLib para reproducción aleatoria
 *
 * REQUISITOS:
 * - cordova-plugin-file
 * - cordova-plugin-android-permissions (para Android 6+)
 *
 * INSTALACIÓN:
 * cordova plugin add cordova-plugin-file
 * cordova plugin add cordova-plugin-android-permissions
 */

const musicStorage = (function () {
  let musicFiles = [];
  let currentAudio = null;
  let isInitialized = false;
  let useLocalMusic = true; // Flag para fallback

  /**
   * Pedir permisos de lectura en Android 6+
   */
  function requestPermissions() {
    if (typeof cordova === "undefined" || !cordova.plugins) {
      console.log("❌ Cordova no disponible - permisos no necesarios");
      return Promise.resolve();
    }

    try {
      const permissions = cordova.plugins.permissions;
      const perms = [
        permissions.PERMISSION.READ_EXTERNAL_STORAGE,
        permissions.PERMISSION.WRITE_EXTERNAL_STORAGE,
      ];

      return new Promise((resolve, reject) => {
        permissions.hasPermission(
          perms,
          function (status) {
            if (!status.hasPermission) {
              console.log("📱 Pidiendo permisos de acceso a almacenamiento...");
              permissions.requestPermission(
                perms,
                function () {
                  console.log("✅ Permisos otorgados");
                  resolve();
                },
                function () {
                  console.warn("⚠️ Permisos denegados");
                  useLocalMusic = false;
                  resolve(); // Continuar sin música local
                }
              );
            } else {
              console.log("✅ Permisos ya otorgados");
              resolve();
            }
          },
          function (err) {
            console.error("Error pidiendo permisos:", err);
            resolve(); // Continuar sin música local
          }
        );
      });
    } catch (e) {
      console.warn("Plugin de permisos no disponible:", e);
      return Promise.resolve();
    }
  }

  /**
   * Inicializar acceso a archivos de música
   */
  async function initMusicAccess() {
    if (typeof cordova === "undefined") {
      console.log("💻 Modo navegador - música local no disponible");
      useLocalMusic = false;
      isInitialized = true;
      return;
    }

    try {
      console.log("📱 Inicializando acceso a música del celular...");

      // Pedir permisos primero
      await requestPermissions();

      // Rutas típicas de música en Android
      const musicPaths = [];

      // /sdcard/Music/
      if (cordova.file.externalRootDirectory) {
        musicPaths.push(cordova.file.externalRootDirectory + "Music/");
        musicPaths.push(cordova.file.externalRootDirectory + "Downloads/");
        musicPaths.push(cordova.file.externalRootDirectory + "Download/");
      }

      // Documents y caché local
      if (cordova.file.documentsDirectory) {
        musicPaths.push(cordova.file.documentsDirectory);
      }

      console.log("🔍 Escaneando rutas:", musicPaths);

      // Escanear todas las rutas en paralelo
      await Promise.all(musicPaths.map((path) => scanDirectoryAsync(path)));

      console.log(`✅ Música encontrada: ${musicFiles.length} archivos`);

      if (musicFiles.length === 0) {
        console.warn("⚠️ No se encontraron archivos de música");
        useLocalMusic = false;
      } else {
        // Log primeros archivos encontrados
        musicFiles.slice(0, 3).forEach((f) => {
          console.log(`  🎵 ${f.name}`);
        });
      }

      isInitialized = true;
    } catch (e) {
      console.error("❌ Error inicializando música:", e);
      useLocalMusic = false;
      isInitialized = true;
    }
  }

  /**
   * Escanea directorio para encontrar archivos de música (versión Promise)
   */
  function scanDirectoryAsync(path) {
    return new Promise((resolve) => {
      try {
        window.resolveLocalFileSystemURL(
          path,
          function (dirEntry) {
            const reader = dirEntry.createReader();

            reader.readEntries(
              function (entries) {
                entries.forEach((entry) => {
                  // Buscar archivos de audio
                  if (
                    entry.isFile &&
                    entry.name.match(
                      /\.(mp3|wav|m4a|aac|flac|ogg|wma|opus)$/i
                    )
                  ) {
                    musicFiles.push({
                      name: entry.name,
                      path: entry.fullPath,
                      uri: entry.toURL(),
                      size: entry.size,
                      ext: entry.name.split(".").pop(),
                    });
                  }
                });
                resolve();
              },
              function (err) {
                console.warn(`Error leyendo ${path}:`, err);
                resolve();
              }
            );
          },
          function (err) {
            console.warn(`Ruta no accesible: ${path}`, err);
            resolve();
          }
        );
      } catch (e) {
        console.warn(`Excepción escaneando ${path}:`, e);
        resolve();
      }
    });
  }

  /**
   * Obtiene lista de canciones disponibles
   */
  function getMusicList() {
    return musicFiles;
  }

  /**
   * Obtiene información de la música disponible
   */
  function getMusicStats() {
    return {
      total: musicFiles.length,
      initialized: isInitialized,
      enabled: useLocalMusic,
      extensions: [...new Set(musicFiles.map((f) => f.ext))],
    };
  }

  /**
   * Reproduce una canción aleatoria usando randomLib
   * Retorna el nombre de la canción o null si no hay archivos
   */
  function playRandomMusic() {
    if (!useLocalMusic || musicFiles.length === 0) {
      console.warn("❌ Música local no disponible");
      return null;
    }

    try {
      // Seleccionar canción aleatoria con randomLib ← IMPORTANTE
      const randomIndex = randomLib.nextInt(0, musicFiles.length - 1);
      const selectedMusic = musicFiles[randomIndex];

      console.log(`🎲 randomLib.nextInt(0, ${musicFiles.length - 1}) = ${randomIndex}`);
      console.log(`🎵 Reproduciendo desde celular: [${randomIndex + 1}/${musicFiles.length}] ${selectedMusic.name}`);

      playAudioFile(selectedMusic);
      return selectedMusic.name;
    } catch (e) {
      console.error("Error reproduciendo música aleatoria:", e);
      return null;
    }
  }

  /**
   * Reproduce canción específica por nombre
   */
  function playMusic(fileName) {
    if (!useLocalMusic) {
      console.warn("Música local deshabilitada");
      return null;
    }

    const track = musicFiles.find(
      (f) =>
        f.name.toLowerCase() === fileName.toLowerCase() ||
        f.path.includes(fileName)
    );

    if (!track) {
      console.error("Canción no encontrada:", fileName);
      return null;
    }

    console.log("🎵 Reproduciendo:", track.name);
    playAudioFile(track);
    return track.name;
  }

  /**
   * Reproduce archivo de audio (función interna)
   */
  function playAudioFile(track) {
    try {
      // Detener anterior si existe
      if (currentAudio) {
        try {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        } catch (e) {
          // Ignorar errores al detener
        }
      }

      // Crear elemento de audio
      const audio = new Audio();
      audio.src = track.uri;
      audio.volume = 0.15; // Volumen bajo (15%)
      audio.loop = true;
      audio.crossOrigin = "anonymous";

      // Event listeners
      audio.onplay = () => console.log("▶️ Reproduciendo:", track.name);
      audio.onpause = () => console.log("⏸️ Pausado");
      audio.onerror = (e) => {
        console.error("❌ Error en audio:", e);
        console.warn("Reintentando con formato diferente...");
      };

      // Intentar reproducir
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.error("Error reproduciendo audio:", error);
          // Fallback a sintetizada
          if (typeof musicPlayer !== "undefined") {
            console.log("↩️ Fallback a música sintetizada");
            musicPlayer.playRandom();
          }
        });
      }

      currentAudio = audio;
    } catch (e) {
      console.error("Excepción reproduciendo audio:", e);
    }
  }

  /**
   * Reproduce lista de canciones aleatoria (shuffle)
   */
  function playPlaylist() {
    if (!useLocalMusic || musicFiles.length === 0) {
      console.warn("No hay canciones disponibles");
      return [];
    }

    // Crear copia y mezclar con randomLib
    let playlist = [...musicFiles];

    // Shuffle simple usando randomLib
    for (let i = playlist.length - 1; i > 0; i--) {
      const j = randomLib.nextInt(0, i);
      [playlist[i], playlist[j]] = [playlist[j], playlist[i]];
    }

    console.log("🎵 Reproduciendo lista de reproducción aleatoria");
    playAudioFile(playlist[0]);
    return playlist;
  }

  /**
   * Pausa música actual
   */
  function pause() {
    if (currentAudio) {
      currentAudio.pause();
      console.log("⏸️ Música pausada");
    }
  }

  /**
   * Reanuda música
   */
  function resume() {
    if (currentAudio) {
      try {
        currentAudio.play();
        console.log("▶️ Música reanudada");
      } catch (e) {
        console.error("Error reanudando:", e);
      }
    }
  }

  /**
   * Detiene y libera recursos
   */
  function stop() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
      } catch (e) {
        // Ignorar
      }
    }
  }

  /**
   * Ajusta volumen (0.0 a 1.0)
   */
  function setVolume(level) {
    const normalizedLevel = Math.max(0, Math.min(1, level));
    if (currentAudio) {
      currentAudio.volume = normalizedLevel;
      console.log(`🔊 Volumen: ${Math.round(normalizedLevel * 100)}%`);
    }
  }

  /**
   * Obtiene estado actual de reproducción
   */
  function getStatus() {
    return {
      isPlaying: currentAudio ? !currentAudio.paused : false,
      currentTrack: currentAudio ? currentAudio.src : null,
      volume: currentAudio ? currentAudio.volume : 0.15,
      isInitialized: isInitialized,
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
    playPlaylist: playPlaylist,
    pause: pause,
    resume: resume,
    stop: stop,
    setVolume: setVolume,
    getStatus: getStatus,
  };
})();

// ── INICIALIZACIÓN AUTOMÁTICA ────────────────────────────────────────────────

// En Cordova, esperar evento deviceready
if (typeof document !== "undefined") {
  document.addEventListener("deviceready", () => {
    console.log("📱 Dispositivo listo - Inicializando música");
    musicStorage.init();
  });
}

// En navegador web, inicializar directamente
if (typeof cordova === "undefined") {
  console.log("💻 Cordova no detectado - Modo navegador");
}
