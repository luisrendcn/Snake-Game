# 🎮 Snake Game en Android + Música del Celular

## ¿Se puede jugar en Android?

### ✅ SÍ, de 3 formas:

---

## 📱 OPCIÓN 1: Navegador Móvil (La Más Fácil)

### ¿Cómo?
- Abre `http://localhost:5000` en Chrome/Firefox de Android
- El juego funciona con Web Audio API sintetizada
- **Limitación:** Solo funciona en red local

### Ventajas:
✅ Sin instalación  
✅ Instantáneo  
✅ Funciona como está

### Desventajas:
❌ Necesita estar conectado a la misma WiFi  
❌ No puede acceder a archivos del celular  
❌ No se puede descargar

---

## 📦 OPCIÓN 2: APK Cordova (La Recomendada)

### ¿Por qué?
- Tu proyecto **YA TIENE config.xml Cordova**
- Puedes acceder a archivos de música del celular
- Se descarga como app normal
- Funciona sin internet

### ¿Cómo compilar a APK?

#### **Paso 1: Instalar dependencias**

```bash
# Instalar Cordova globalmente
npm install -g cordova

# Instalar Java JDK 17+
# Descargar desde: https://www.oracle.com/java/technologies/downloads/

# Instalar Android Studio
# Descargar desde: https://developer.android.com/studio
```

#### **Paso 2: Preparar el proyecto**

```bash
cd c:\Users\luisr\OneDrive\Proyectos\Snake-Game\snake-app

# Agregar plataforma Android
cordova platform add android

# Verificar instalación
cordova requirements
```

#### **Paso 3: Compilar**

```bash
# Build de debug (más rápido para pruebas)
cordova build android

# Build de release (para Google Play Store)
cordova build android --release
```

#### **Paso 4: Generar APK**

```bash
# El APK estará en:
# snake-app/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

#### **Paso 5: Instalar en dispositivo**

```bash
# Conecta Android via USB (con debugging habilitado)
cordova run android

# O arrastra manualmente el APK al dispositivo
```

---

## 🎵 OPCIÓN 3: Acceder a Música del Celular

### Crear plugin para acceder a archivos

Crea archivo: `musicStorage.js`

```javascript
/**
 * musicStorage.js
 * ===============
 * Accede a archivos de música del celular en Android
 * Usa Cordova File Plugin + randomLib para reproducción aleatoria
 */

const musicStorage = (function () {
  let musicFiles = [];
  let currentAudio = null;

  /**
   * Inicializar acceso a archivos de música
   * Requiere plugin Cordova: cordova-plugin-file
   */
  function initMusicAccess() {
    if (typeof cordova === "undefined") {
      console.warn("Cordova no disponible - modo navegador");
      return;
    }

    // Rutas típicas de música en Android
    const musicPaths = [
      cordova.file.externalRootDirectory + "Music/",
      cordova.file.externalRootDirectory + "Download/",
      cordova.file.documentDirectory,
    ];

    musicPaths.forEach((path) => {
      scanDirectory(path);
    });
  }

  /**
   * Escanea directorio para encontrar archivos de música
   */
  function scanDirectory(path) {
    const fileSystem = window.resolveLocalFileSystemURL;

    fileSystem(
      path,
      function (dirEntry) {
        const reader = dirEntry.createReader();
        reader.readEntries(
          function (entries) {
            entries.forEach((entry) => {
              if (
                entry.name.match(/\.(mp3|wav|m4a|aac|flac|ogg)$/i)
              ) {
                musicFiles.push({
                  name: entry.name,
                  path: entry.fullPath,
                  uri: entry.toURL(),
                });
              }
            });
            console.log("🎵 Música encontrada:", musicFiles.length);
          },
          function () {
            // Error al leer - ignorar
          }
        );
      },
      function () {
        // Directorio no existe - ignorar
      }
    );
  }

  /**
   * Obtiene lista de canciones disponibles
   */
  function getMusicList() {
    return musicFiles;
  }

  /**
   * Reproduce una canción aleatoria usando randomLib
   */
  function playRandomMusic() {
    if (musicFiles.length === 0) {
      console.warn("No hay archivos de música disponibles");
      return false;
    }

    // Seleccionar canción aleatoria con randomLib
    const selectedMusic = randomLib.choice(musicFiles);

    console.log("🎵 Reproduciendo:", selectedMusic.name);

    // Crear elemento de audio
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }

    const audio = new Audio(selectedMusic.uri);
    audio.volume = 0.15; // Volumen bajo (15%)
    audio.loop = true;
    audio.play().catch((e) => {
      console.error("Error reproduciendo música:", e);
    });

    currentAudio = audio;
    return selectedMusic.name;
  }

  /**
   * Reproduce canción específica por nombre
   */
  function playMusic(fileName) {
    const track = musicFiles.find((f) => f.name === fileName);
    if (!track) {
      console.error("Canción no encontrada:", fileName);
      return;
    }

    if (currentAudio) {
      currentAudio.pause();
    }

    const audio = new Audio(track.uri);
    audio.volume = 0.15;
    audio.loop = true;
    audio.play();

    currentAudio = audio;
  }

  /**
   * Pausa música actual
   */
  function pause() {
    if (currentAudio) {
      currentAudio.pause();
    }
  }

  /**
   * Reanuda música
   */
  function resume() {
    if (currentAudio) {
      currentAudio.play();
    }
  }

  /**
   * Detiene y libera recursos
   */
  function stop() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
  }

  /**
   * Ajusta volumen (0.0 a 1.0)
   */
  function setVolume(level) {
    if (currentAudio) {
      currentAudio.volume = Math.max(0, Math.min(1, level));
    }
  }

  return {
    init: initMusicAccess,
    getList: getMusicList,
    playRandom: playRandomMusic,
    play: playMusic,
    pause: pause,
    resume: resume,
    stop: stop,
    setVolume: setVolume,
  };
})();

// Inicializar cuando Cordova esté listo
if (typeof document !== "undefined") {
  document.addEventListener("deviceready", () => {
    musicStorage.init();
  });
}
```

---

## ⚙️ Instalación de Plugins Cordova

```bash
cd snake-app

# Plugin para acceso a archivos
cordova plugin add cordova-plugin-file

# Plugin para permisos (Android 6+)
cordova plugin add cordova-plugin-android-permissions

# Plugin para acceso a música
cordova plugin add cordova-plugin-media

# Plugin para estado de dispositivo
cordova plugin add cordova-plugin-device
```

---

## 📝 Integración en index.html

```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
  <title>Snake Game</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="game-wrapper">
    <div id="score-bar">
      <div class="score-block">
        <span class="score-label">Puntaje</span>
        <span class="score-value" id="current-score">0</span>
      </div>
      <div class="game-title">🐍 SNAKE</div>
      <div class="score-block right">
        <span class="score-label">🏆 Mejor</span>
        <span class="score-value" id="high-score">0</span>
      </div>
    </div>

    <canvas id="gameCanvas"></canvas>

    <div id="bottom-bar"></div>
    <div id="info-bar"></div>
  </div>

  <!-- Cordova (solo en Android) -->
  <script src="cordova.js"></script>

  <!-- Librerías del juego -->
  <script src="randomLib.js"></script>
  <script src="musicPlayer.js"></script>
  
  <!-- 🆕 Música del celular (solo en Android) -->
  <script src="musicStorage.js"></script>
  
  <script src="script.js"></script>

  <script>
    // Inicializar selector de música según plataforma
    document.addEventListener("deviceready", () => {
      console.log("📱 Dispositivo listo - Seleccionar fuente de música");

      // En Android: intentar música local
      if (cordova) {
        musicStorage.init();
      }
    });
  </script>
</body>
</html>
```

---

## 🎮 Modificar script.js para usar música del celular

En la función `startGame()`:

```javascript
// ── Inicio / reinicio ────────────────────────────────────────────────────────
function startGame() {
  stopTick();
  const hs = state.highScore;
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  
  // Inicializar Audio Context necesario para sonidos
  initAudioContext();

  // 🎵 Iniciar música
  if (state.musicEnabled) {
    // Detectar si estamos en Android o navegador
    if (typeof cordova !== "undefined" && typeof musicStorage !== "undefined") {
      // 📱 ANDROID: Intentar música del celular
      const musicName = musicStorage.playRandom();
      if (!musicName) {
        // Si no hay música local, usar sintetizada
        musicPlayer.playRandom();
      }
      console.log("🎵 Reproduciendo desde celular:", musicName);
    } else {
      // 💻 NAVEGADOR: Usar música sintetizada
      musicPlayer.playRandom();
    }
  }

  state = {
    snake,
    snakeColor: "#42a5f5",
    food: generateFood(snake),
    powerUps: [],
    direction: "RIGHT",
    nextDirection: "RIGHT",
    score: 0,
    highScore: hs,
    status: "playing",
    speed: 150,
    eatenCount: 0,
    musicEnabled: true,
    activeEffects: {
      doubleScore: false,
      doubleScoreCounter: 0,
      immunity: false,
      immunityCounter: 0,
    },
  };

  draw();
  updateUI();
  scheduleTick();
}
```

---

## 📋 Comparativa de Opciones

| Aspecto | Navegador | Cordova | Capacitor |
|--------|-----------|---------|-----------|
| **Instalación** | No | Compleja | Moderada |
| **Acceso a archivos** | ❌ | ✅ | ✅ |
| **Música del celular** | ❌ | ✅ | ✅ |
| **Sin internet** | ❌ | ✅ | ✅ |
| **Más fácil** | ✅ | ❌ | ⚠️ |
| **Actualizar** | Inmediato | Recompilar | Recompilar |

---

## 🚀 Flujo Completo para Android

### 1️⃣ Preparar música
```
/sdcard/Music/
  ├── cancion1.mp3
  ├── cancion2.wav
  └── cancion3.m4a
```

### 2️⃣ Compilar a APK
```bash
cd snake-app
cordova build android
```

### 3️⃣ Instalar en dispositivo
```bash
# Opción 1: Por cable USB
cordova run android

# Opción 2: Transferir APK manualmente
# snake-app/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

### 4️⃣ Jugar
```
✅ Abre la app en Android
✅ Presiona ESPACIO
✅ La música del celular se reproduce aleatoriamente con randomLib
✅ Sonidos de comida se mezclan con la música
✅ Botón 🎵 para activar/desactivar
```

---

## 📊 Flujo de Música Propuesto

```
┌─────────────────────────────────────────────────────────────┐
│ INICIO DEL JUEGO                                             │
└─────────────────────────────────────────────────────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
    EN ANDROID           EN NAVEGADOR
        │                       │
        ▼                       ▼
  musicStorage.init()    musicPlayer.playRandom()
  (escanea /Music/)      (sintetiza melodía)
        │                       │
        ▼                       ▼
  randomLib.choice()      (4 temas disponibles)
  pick_random_song()            │
        │                       │
        ├───────────────────────┤
        │                       │
        ▼                       ▼
    Música de fondo reproduce 🎵
    (Volumen 15%)
```

---

## 💡 Código Alternativo: Capacitor (Más Moderno)

Si prefieres Capacitor (más fácil que Cordova):

```bash
# Crear proyecto Capacitor
npm install -g @capacitor/cli
npx cap init snake-game com.snake.game

# Agregar plugins
npx cap plugin add @capacitor/filesystem
npx cap plugin add @capacitor/device

# Build Android
npm run build
npx cap sync
npx cap build android
```

---

## ✅ Resumen: ¿Cómo Jugar en Android?

### 🟢 Opción Fácil (Hoy):
1. Conecta Android a WiFi
2. Abre `http://[IP-PC]:5000` en Chrome
3. Juega con música sintetizada

### 🟡 Opción Completa (Recomendada):
1. Compila a APK con Cordova
2. Instala en Android
3. Copia canciones a `/sdcard/Music/`
4. Abre la app y juega con música del celular

### 🔴 Opción PRO (Capacitor):
1. Migra a Capacitor
2. Compila a APK
3. Acceso nativo a archivos + música

---

**¿Quieres que implemente alguna de estas opciones?** Puedo:
- ✅ Crear musicStorage.js completo
- ✅ Configurar Cordova para compilar APK
- ✅ Guía paso a paso para compilación
