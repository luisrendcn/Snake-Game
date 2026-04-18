# 🐍 Snake Game — Mejoras con Pseudoaleatoriedad + Música de Fondo

## ✨ 5 Mejoras Principales + Música Sintetizada

Todas las mejoras utilizan **randomLib.js** (Sin `Math.random()`) basado en el algoritmo **Congruencial Lineal (LCG)**.

---

## 1. 🍎 **Tipos de Comida** 
### Implementación: `randomLib.nextInt(1, 3)`

La comida aparece en 3 tipos seleccionados aleatoriamente:

| Tipo | Visual | Puntos | Descripción |
|------|--------|--------|-------------|
| **Normal** 🔴 | Manzana roja | +1 | Comida base |
| **Especial** ⭐ | Estrella dorada | +3 | Bonus de puntos |
| **Negativa** ☠️ | Calavera gris | -1 | Reduce puntuación |

---

## 2. 🎨 **Color Dinámico de la Serpiente**
### Implementación: `randomLib.nextColor()`

Cada comida genera un color RGB aleatorio para la serpiente.

**Método en randomLib:**
```javascript
nextColor: function () {
  const r = this.nextInt(50, 255);
  const g = this.nextInt(50, 255);
  const b = this.nextInt(50, 255);
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
```

---

## 3. ⚡ **Velocidad Dinámica**
### Implementación: `randomLib.nextInt(-20, 20)`

Cada 3 comidas, la velocidad varía aleatoriamente en ±20ms.

**Rango:** 80ms (rápido) a 200ms (lento)

---

## 4. 🎯 **Power-ups Aleatorios**
### Implementación: `randomLib.probability(15)` + `randomLib.choice()`

15% de probabilidad de spawnar power-ups.

| Tipo | Efecto |
|------|--------|
| **2x PUNTOS** 📦 | Duplica puntos (5 comidas) |
| **INMUNIDAD** 🛡️ | No colisiones (3 tics) |

---

## 5. 🎵 **Sonidos Dinámicos**
### Implementación: `randomLib.nextInt(200, 1000)`

Frecuencias aleatorias según tipo de comida:
- **Normal:** 200-800 Hz (square)
- **Especial:** 600-1200 Hz (sine)

---

## 🎶 **NUEVA: 4 Temas Musicales Sintetizados**

### Implementación: `randomLib.choice(themes)`

Archivo nuevo: **musicPlayer.js** — Genera 4 temas completamente con Web Audio API.

### Los 4 Temas:

| # | Tema | Tipo | Descripción |
|---|------|------|-------------|
| 1️⃣ | **CHILL_SYNTH** 🌊 | Sintetizador | Notas pentatónicas suaves, wave sine, relajante |
| 2️⃣ | **RETRO_BEEP** 🎮 | Arcade | Melodía clásica videojuego, square wave |
| 3️⃣ | **AMBIENT_PADS** 🌫️ | Ambiente | Pads largos que se solapan, atmósfera |
| 4️⃣ | **LOFI_VIBES** 🎧 | Lo-fi | Notas con vibrato (LFO), muy relajante |

### Características Técnicas:

**Selección Aleatoria:**
```javascript
const themes = ["CHILL_SYNTH", "RETRO_BEEP", "AMBIENT_PADS", "LOFI_VIBES"];
currentTheme = randomLib.choice(themes); // ← Se elige UNA cada vez
```

**Generación Procedural:**
- ✅ Cada tema crea su propia secuencia de notas
- ✅ Reproducción en loop automático
- ✅ Envelopes ADSR (Attack, Decay, Sustain, Release)
- ✅ Modulaciones de vibrato en algunos temas
- ✅ **Sin archivos de audio** — Todo sintetizado en tiempo real

**Controles:**
- 🎵 **Botón "Música ON/OFF"** en la interfaz
- ⏸️ Pausa automática al perder
- 🔄 Nuevo tema aleatorio al volver a jugar
- 🔊 Volumen suave (15%) para no distraer

### Código de Reproducción:

```javascript
// Reproducir tema aleatorio al iniciar
function startGame() {
  if (state.musicEnabled) {
    musicPlayer.playRandom(); // ← Selecciona y reproduce uno
  }
}

// Pausar cuando termina el juego
if (gameOver) {
  musicPlayer.pause();
}

// Toggle manual
musicBtn.addEventListener("click", () => {
  state.musicEnabled = !state.musicEnabled;
  if (state.musicEnabled) {
    musicPlayer.playRandom();
  } else {
    musicPlayer.pause();
  }
});
```

---

## 📁 **Archivos Implementados**

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| **musicPlayer.js** | 150+ | 🆕 Gestor de música con 4 temas sintetizados |
| **script.js** | 700+ | Integración de música + 5 mejoras originales |
| **randomLib.js** | 145+ | +6 métodos: `nextColor()`, `probability()`, `choice()`, etc. |
| **styles.css** | 145+ | Estilos + botón música con efectos |
| **index.html** | 47 | Incluye musicPlayer.js en el orden correcto |

---

## 📊 **Resumen de Cambios Totales**

- ✅ **1 archivo nuevo:** musicPlayer.js (150+ líneas)
- ✅ **3 métodos nuevos en randomLib:** nextColor(), nextRGB(), probability(), choice()
- ✅ **350+ líneas de código nueva** en script.js
- ✅ **Control UI:** Botón de música en la barra inferior
- ✅ **Documentación completa:** Comentarios en musicPlayer.js

---

## 🎮 **Cómo Funciona en Tiempo de Juego**

### Al Presionar "Iniciar Juego":

1. **Selección de Tema:** 
   - randomLib.choice() elige 1 de 4 temas
   - Console muestra: "🎵 Iniciando música: CHILL_SYNTH"

2. **Reproducción:**
   - Comienza la música de fondo suave
   - Volumen bajo (15%) para no distraer
   - Loop continuo mientras juegas

3. **Durante el Juego:**
   - Música sigue sonando
   - Puedes togglear ON/OFF con botón
   - Al comer → sonidos dinámicos adicionales
   - Música + SFX se mezclan bien

4. **Al Perder:**
   - Música se pausa automáticamente
   - Pantalla de GAME OVER
   - Botón "Jugar de nuevo" relanza con nuevo tema

### Combinación de Sonidos:

- 🎶 **Música de fondo:** Continua, suave (15% volumen)
- 🎵 **Comida normal:** Beep dinámico 200-800 Hz
- ⭐ **Comida especial:** Tono más agudo 600-1200 Hz
- 🛡️ **Power-up:** Tono tono bonus especial

---

## 🕹️ **Controles**

| Entrada | Acción |
|---------|--------|
| ↑↓←→ o WASD | Mover serpiente |
| ESPACIO o ENTER | Iniciar/Reiniciar |
| Toque/Swipe | Móvil |
| 🎵 Botón | Música ON/OFF |

---

## ✅ **Requisitos Cumplidos**

✓ **Sin Math.random()** — 100% randomLib.js  
✓ **3-4 temas de música** — 4 temas sintetizados  
✓ **Música aleatoria** — randomLib.choice() selecciona tema  
✓ **Música suave de fondo** — Volumen 15%, no distrae  
✓ **Controles de música** — Botón ON/OFF en interfaz  
✓ **Retroalimentación visual** — Canvas + UI actualizada  
✓ **Integración perfecta** — Funciona con todas las 5 mejoras  
✓ **Sin librerías externas** — Solo Web Audio API nativa  
✓ **Código limpio** — Commentado y estructura clara  
✓ **Totalmente funcional** — VS Code compatible  

---

## 🎵 **Ejemplos de Temas Musicales**

### CHILL_SYNTH
- Notas: G4, A4, B4, D5, E5 (pentatónica menor)
- Wave: Sine
- Tempo: ~1s por nota
- Vibe: Relajante, meditativo

### RETRO_BEEP
- Secuencia: C5-D5-E5-D5-C5-G4-A4-G4
- Wave: Square
- Tempo: Variable
- Vibe: Arcade clásico

### AMBIENT_PADS
- Notas: G3, B3, E4
- Wave: Sine
- Sustain: 4 segundos por pad
- Vibe: Atmosférico

### LOFI_VIBES
- Notas: D4, F4, G4, A4
- Wave: Sine + vibrato
- LFO: 5 Hz
- Vibe: Lo-fi relajante

---

## 📝 **Cómo Extender la Música**

Para agregar más temas, edita `musicPlayer.js`:

```javascript
// Agregar nuevo tema en getAvailableThemes()
return ["CHILL_SYNTH", "RETRO_BEEP", "AMBIENT_PADS", "LOFI_VIBES", "TU_NUEVO_TEMA"];

// Crear la función del tema
function playTuNuevoTema() {
  // Tu lógica aquí
}

// Agregar al switch en play()
case "TU_NUEVO_TEMA":
  playTuNuevoTema();
  break;
```

---

**Desarrollado con:** 
- JavaScript puro (ES5/ES6)
- Web Audio API (síntesis procedural)
- Pseudoaleatoriedad LCG (randomLib.js)
- HTML5 Canvas (renderizado)
- CSS3 (estilos y animaciones)

**Sin dependencias externas.** 🎮🎵
