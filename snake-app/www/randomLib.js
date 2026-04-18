/**
 * randomLib.js
 * ============
 * Librería de números aleatorios basada en algoritmos de clase.
 *
 * PROHIBIDO: No usa Math.random()
 *
 * Método principal: Congruencial Lineal (LCG)
 *   Fórmula: Xn = (a * X0 + c) % m
 *   Parámetros:
 *     a = 1103515245
 *     c = 12345
 *     m = 32768
 *
 * Uso:
 *   randomLib.setSeed(12345);
 *   const n = randomLib.next();           // 0.0 a 1.0
 *   const i = randomLib.nextInt(0, 19);   // entero en rango [0, 19]
 *   const lista = randomLib.generateList(10); // lista de 10 números
 */

const randomLib = (function () {
  // Parámetros del generador congruencial lineal (LCG)
  const a = 1103515245;
  const c = 12345;
  const m = 32768;

  let seed = Date.now() % m; // Semilla inicial basada en tiempo

  return {
    /**
     * setSeed(seed) — Establecer semilla manualmente
     */
    setSeed: function (newSeed) {
      seed = newSeed % m;
    },

    /**
     * next() — Número pseudo-aleatorio entre 0 y 1
     * Aplica normalización: Xn / m
     */
    next: function () {
      seed = (a * seed + c) % m;
      return seed / m; // Normalización → valor en [0, 1)
    },

    /**
     * nextInt(min, max) — Entero en rango [min, max] inclusive
     * Usa transformación lineal:
     *   valor = pendiente * normalizado + intercepto
     *   pendiente  = (max - min + 1)
     *   intercepto = min
     */
    nextInt: function (min, max) {
      const normalizado = this.next();     // valor en [0, 1)
      const pendiente   = max - min + 1;   // pendiente (slope)
      const intercepto  = min;             // intercepto (intercept)
      return Math.floor(pendiente * normalizado + intercepto);
    },

    /**
     * generateList(n) — Genera lista de n números entre 0 y 1
     */
    generateList: function (n) {
      const lista = [];
      for (let i = 0; i < n; i++) {
        lista.push(this.next());
      }
      return lista;
    },

    /**
     * middleSquares(seed, digits) — Método de cuadrados medios (opcional)
     * Toma una semilla, la eleva al cuadrado y extrae los dígitos medios.
     */
    middleSquares: function (semilla, digitos = 4) {
      const cuadrado = semilla * semilla;
      const cadena = cuadrado.toString().padStart(digitos * 2, "0");
      const inicio = Math.floor((cadena.length - digitos) / 2);
      const medio = cadena.slice(inicio, inicio + digitos);
      return parseInt(medio, 10);
    },

    /**
     * nextColor() — Genera color RGB aleatorio
     * Retorna string de color en formato "#RRGGBB"
     */
    nextColor: function () {
      const r = this.nextInt(50, 255);
      const g = this.nextInt(50, 255);
      const b = this.nextInt(50, 255);
      const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    },

    /**
     * nextRGB() — Genera componentes RGB aleatorios
     * Retorna objeto {r, g, b} con valores 0-255
     */
    nextRGB: function () {
      return {
        r: this.nextInt(50, 255),
        g: this.nextInt(50, 255),
        b: this.nextInt(50, 255),
      };
    },

    /**
     * probability(percent) — Determina si ocurre un evento con probabilidad N%
     * Ejemplo: randomLib.probability(30) devuelve true ~30% de las veces
     */
    probability: function (percent) {
      return this.next() < (percent / 100);
    },

    /**
     * choice(array) — Selecciona un elemento aleatorio de una array
     * Usa nextInt para índice sin Math.random()
     */
    choice: function (array) {
      const index = this.nextInt(0, array.length - 1);
      return array[index];
    },
  };
})();
