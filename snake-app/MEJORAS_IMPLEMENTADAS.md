# 🐍 Snake Game — Mejoras con Pseudoaleatoriedad

## ✨ 5 Mejoras Implementadas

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

**Código:**
```javascript
const foodType = randomLib.nextInt(1, 3); // Selecciona tipo aleatoriamente
```

**Cómo se ve:**
- La función `generateFood()` valida la posición y asigna un tipo aleatorio
- En cada render, `draw()` dibuja la comida según su tipo
- Los puntos se aplican según el tipo comido

---

## 2. 🎨 **Color Dinámico de la Serpiente**
### Implementación: `randomLib.nextColor()`

Cada vez que la serpiente come, cambia de color RGB aleatorio.

**Nuevo método en randomLib:**
```javascript
nextColor: function () {
  const r = this.nextInt(50, 255);
  const g = this.nextInt(50, 255);
  const b = this.nextInt(50, 255);
  const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
```

**Efecto en el juego:**
```javascript
if (ateFood) {
  state.snakeColor = randomLib.nextColor(); // ← Nuevo color cada comida
}
```

---

## 3. ⚡ **Velocidad Dinámica**
### Implementación: `randomLib.nextInt(-20, 20)`

La velocidad del juego se modifica de forma aleatoria cada 3 comidas.

**Variación controlada:**
```javascript
if (state.eatenCount % 3 === 0) {
  // Variar velocidad entre -20 y +20 ms
  const speedVariation = randomLib.nextInt(-20, 20);
  state.speed = Math.max(80, Math.min(200, state.speed + speedVariation));
}
```

**Rango:** 80ms (máx rápido) a 200ms (máx lento)

---

## 4. 🎯 **Power-ups Aleatorios**
### Implementación: `randomLib.probability(15)`

Power-ups aparecen ocasionalmente en el mapa con probabilidad del 15%.

**Nuevos métodos en randomLib:**
```javascript
probability: function (percent) {
  return this.next() < (percent / 100);
},

choice: function (array) {
  const index = this.nextInt(0, array.length - 1);
  return array[index];
}
```

**Tipos de Power-ups:**

| Tipo | Visual | Efecto | Duración |
|------|--------|--------|----------|
| **2x PUNTOS** 📦 | Cuadrado púrpura | Duplica puntos | 5 comidas |
| **INMUNIDAD** 🛡️ | Círculo cian | No colisiones | 3 tics |

**Código:**
```javascript
if (!randomLib.probability(15)) return null; // 15% chance
const type = randomLib.choice([POWERUP_TYPES.DOUBLE_SCORE, POWERUP_TYPES.IMMUNITY]);
```

---

## 5. 🎵 **Sonido Dinámico**
### Implementación: `randomLib.nextInt(200, 1000)`

Web Audio API genera sonidos con frecuencias aleatorias.

**Función:**
```javascript
function playDynamicSound(duration = 0.1, isBonus = false) {
  const minFreq = isBonus ? 600 : 200;
  const maxFreq = isBonus ? 1200 : 800;
  const frequency = randomLib.nextInt(minFreq, maxFreq); // ← Pseudoaleatorio
  
  const osc = audioContext.createOscillator();
  osc.frequency.setValueAtTime(frequency, audioContext.currentTime);
  osc.type = isBonus ? "sine" : "square";
  // ... reproduce sonido
}
```

**Casos de uso:**
- **Comida normal:** Sonido cuadrado (200-800 Hz)
- **Comida especial:** Sonido sine más agudo (600-1200 Hz)
- **Power-up:** Sonido sine bonus

---

## 📊 **Resumen de Cambios**

| Archivo| Cambios |
|--------|---------|
| **randomLib.js** | +4 métodos: `nextColor()`, `nextRGB()`, `probability()`, `choice()` |
| **script.js** | +200 líneas: Estado expandido, 5 mejoras, manejo de effects |
| **styles.css** | Mejora visual con box-shadow |

---

## 🎮 **Cómo Funciona Todo Junto**

1. **Inicio del juego:** Audio context se inicializa
2. **Cada tick:** Se verifica si comió comida/power-up
3. **Al comer comida:**
   - Color se cambia aleatoriamente → `randomLib.nextColor()`
   - Puntos según tipo → generado con `randomLib.nextInt(1, 3)`
   - Velocidad cambia cada 3 comidas → `randomLib.nextInt(-20, 20)`
   - Sonido dinámico → `randomLib.nextInt(200, 1000)` Hz
4. **Power-ups aleatorios:**
   - 15% de probabilidad → `randomLib.probability(15)`
   - Tipo seleccionado → `randomLib.choice(tipos)`
5. **Efectos activos:** Se counters, se muestran visualmente

---

## ✅ **Requisitos Cumplidos**

✓ **Sin Math.random()** — Todo usa randomLib.js  
✓ **Código comentado** — Documentado en script.js  
✓ **Archivos separados** — script.js, randomLib.js, styles.css  
✓ **Totalmente funcional** — Compatible con VS Code  
✓ **Sin librerías externas** — Solo Web Audio API nativa  
✓ **Variabilidad visible** — Colores, comida, velocidad, sonidos  
✓ **Pseudoaleatoriedad demostrada** — 5 usos diferentes de randomLib  

---

## 🎯 **Cómo Jugar**

| Control | Acción |
|---------|--------|
| ↑↓←→ o WASD | Mover |
| ESPACIO / ENTER | Iniciar/Reiniciar |
| Toque / Swipe | Móvil |

**Tips:**
- 🍎 Come comida especial (⭐) para +3 puntos
- 🛡️ Recoge power-ups para efectos especiales
- 💨 La velocidad cambia aleatoriamente cada 3 comidas
- 🎨 La serpiente cambia color cada vez que come

---

**Desarrollado con:** JavaScript puro + Web Audio API + pseudoaleatoriedad LCG
