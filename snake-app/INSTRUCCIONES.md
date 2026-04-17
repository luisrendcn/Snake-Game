# Snake Game — Instrucciones

## Estructura del proyecto

```
snake-app/
  ├── www/
  │     ├── index.html     ← Página principal del juego
  │     ├── styles.css     ← Estilos visuales
  │     ├── script.js      ← Lógica del juego
  │     └── randomLib.js   ← Librería LCG (sin Math.random())
  ├── config.xml           ← Configuración de Cordova
  └── package.json
```

---

## Ejecutar en VS Code

1. Abre la carpeta `snake-app/` en VS Code
2. Instala la extensión **Live Server** (Ritwick Dey)
3. Haz clic derecho sobre `www/index.html` → **Open with Live Server**
4. El juego se abre en `http://localhost:5500`

> También puedes abrir `www/index.html` directamente en el navegador.

---

## Exportar desde Replit sin errores

1. En Replit, abre el explorador de archivos
2. Haz clic en los tres puntos (⋯) → **Download as zip**
3. Descomprime el archivo
4. Entra a la carpeta `snake-app/` — esa es la versión portable

---

## Generar APK Android (Apache Cordova)

### 1. Instalar dependencias

```bash
npm install -g cordova
```

### 2. Crear proyecto Cordova

```bash
cordova create snakeApp com.snake.game SnakeGame
cd snakeApp
cordova platform add android
```

### 3. Copiar archivos del juego

```bash
# Reemplaza el contenido de www/ con los archivos del juego
cp -r /ruta/snake-app/www/* snakeApp/www/
```

### 4. Construir el APK

```bash
cordova build android
```

El APK se genera en:
```
snakeApp/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

### 5. Instalar en dispositivo Android

```bash
cordova run android
# o instalar manualmente el APK en el dispositivo
```

---

## Requisitos para el APK

- Node.js 18+
- Java JDK 17+
- Android SDK (Android Studio)
- Gradle 8+

---

## Controles del juego

| Tecla | Acción |
|-------|--------|
| ↑ / W | Mover arriba |
| ↓ / S | Mover abajo |
| ← / A | Mover izquierda |
| → / D | Mover derecha |
| Espacio / Enter | Iniciar / reiniciar |
| Toque / swipe | Control táctil (móvil) |

---

## Librería randomLib.js — Algoritmos implementados

### Generador Congruencial Lineal (LCG) — Método principal

```
Fórmula: Xn = (a × X₀ + c) % m
  a = 1103515245
  c = 12345
  m = 32768

Normalización: Xn / m   → valor en [0, 1)
Transformación: pendiente × normalizado + intercepto
```

### Funciones disponibles

```javascript
randomLib.setSeed(semilla)          // Establecer semilla
randomLib.next()                    // Número entre 0 y 1
randomLib.nextInt(min, max)         // Entero en [min, max]
randomLib.generateList(n)           // Lista de n números
randomLib.middleSquares(semilla)    // Cuadrados medios (opcional)
```

### Uso en el juego

```javascript
// La posición de la comida se genera con randomLib:
foodX = randomLib.nextInt(0, GRID_SIZE - 1)
foodY = randomLib.nextInt(0, GRID_SIZE - 1)
```
