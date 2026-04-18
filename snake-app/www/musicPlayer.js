/**
 * musicPlayer.js
 * ===============
 * Generador de música de fondo para Snake Game
 * Usa Web Audio API para crear melodías sintetizadas
 * La selección de tema es aleatoria usando randomLib
 *
 * 4 TEMAS disponibles:
 * 1. CHILL_SYNTH - Sintetizador relajante
 * 2. RETRO_BEEP - Estilo clásico arcade suave
 * 3. AMBIENT_PADS - Pads ambientes suaves
 * 4. LOFI_VIBES - Vibraciones lo-fi relajantes
 */

const musicPlayer = (function () {
  let audioContext = null;
  let isPlaying = false;
  let currentTheme = null;
  let masterGain = null;
  let oscillators = [];
  let envelopes = [];

  // Inicializar Audio Context
  function initContext() {
    if (!audioContext) {
      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = audioContext.createGain();
        masterGain.connect(audioContext.destination);
        masterGain.gain.value = 0.15; // Volumen suave (15%)
      } catch (e) {
        console.warn("Web Audio API no disponible:", e);
      }
    }
  }

  // Detener todos los osciladores activos
  function stopAllOscillators() {
    oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch (e) {
        // Ya parado
      }
    });
    oscillators = [];
    envelopes = [];
  }

  // ── TEMA 1: CHILL_SYNTH ──────────────────────────────────────────────────
  /**
   * Sintetizador relajante con notes pentátonicas
   * Notas: G4, A4, B4, D5, E5 (pentatónica menor)
   */
  function playChillSynth() {
    const notes = [392, 440, 494, 587, 659]; // G4, A4, B4, D5, E5
    const noteDuration = 0.8;
    const delayBetweenNotes = 1.0;
    let noteIndex = 0;

    function playNextNote() {
      if (!isPlaying) return;

      const freq = notes[noteIndex % notes.length];
      const now = audioContext.currentTime;

      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = "sine";
      osc.frequency.value = freq;

      // Envelope suave (ADSR)
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.1); // Attack
      gain.gain.exponentialRampToValueAtTime(0.15, now + noteDuration * 0.5); // Decay
      gain.gain.exponentialRampToValueAtTime(0.01, now + noteDuration); // Release

      osc.start(now);
      osc.stop(now + noteDuration);

      oscillators.push(osc);

      noteIndex++;
      if (isPlaying) {
        setTimeout(playNextNote, delayBetweenNotes * 1000);
      }
    }

    playNextNote();
  }

  // ── TEMA 2: RETRO_BEEP ──────────────────────────────────────────────────
  /**
   * Estilo clásico arcade suave
   * Notas de videojuego antiguo
   */
  function playRetroBeep() {
    const sequence = [
      { freq: 523.25, duration: 0.3 }, // C5
      { freq: 587.33, duration: 0.3 }, // D5
      { freq: 659.25, duration: 0.3 }, // E5
      { freq: 587.33, duration: 0.3 }, // D5
      { freq: 523.25, duration: 0.6 }, // C5 (más largo)
      { freq: 392, duration: 0.3 },    // G4
      { freq: 440, duration: 0.3 },    // A4
      { freq: 392, duration: 0.6 },    // G4
    ];

    let sequenceIndex = 0;

    function playSequence() {
      if (!isPlaying) return;

      const note = sequence[sequenceIndex % sequence.length];
      const now = audioContext.currentTime;

      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = "square";
      osc.frequency.value = note.freq;

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + note.duration);

      osc.start(now);
      osc.stop(now + note.duration);

      oscillators.push(osc);

      sequenceIndex++;
      if (isPlaying) {
        setTimeout(playSequence, note.duration * 1000 + 50);
      }
    }

    playSequence();
  }

  // ── TEMA 3: AMBIENT_PADS ────────────────────────────────────────────────
  /**
   * Pads ambientes largos y suaves
   * Notas que se solapan creando texturas
   */
  function playAmbientPads() {
    const notes = [196, 247, 330]; // G3, B3, E4
    const padDuration = 4; // 4 segundos por pad
    const delayBetweenPads = 2; // Iniciar nuevo pad cada 2 segundos

    function playPad(freq) {
      if (!isPlaying) return;

      const now = audioContext.currentTime;
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = "sine";
      osc.frequency.value = freq;

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.5); // Attack suave
      gain.gain.exponentialRampToValueAtTime(0.01, now + padDuration); // Release largo

      osc.start(now);
      osc.stop(now + padDuration);

      oscillators.push(osc);
    }

    let padIndex = 0;

    function playNextPad() {
      if (!isPlaying) return;

      const freq = notes[padIndex % notes.length];
      playPad(freq);

      padIndex++;
      if (isPlaying) {
        setTimeout(playNextPad, delayBetweenPads * 1000);
      }
    }

    playNextPad();
  }

  // ── TEMA 4: LOFI_VIBES ──────────────────────────────────────────────────
  /**
   * Vibraciones lo-fi relajantes
   * Notas con mucho sustain y variación suave
   */
  function playLofiVibes() {
    const notes = [293.66, 349.23, 392, 440]; // D4, F4, G4, A4
    let noteIndex = 0;
    const noteDuration = 1.5;
    const delayBetweenNotes = 1.8;

    function playNoteWithVibrato() {
      if (!isPlaying) return;

      const freq = notes[noteIndex % notes.length];
      const now = audioContext.currentTime;

      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const vibratoOsc = audioContext.createOscillator();
      const vibratoGain = audioContext.createGain();

      // Vibrato LFO
      vibratoOsc.frequency.value = 5; // 5 Hz vibrato
      vibratoGain.gain.value = 15; // 15 Hz de modulación

      vibratoOsc.connect(vibratoGain);
      vibratoGain.connect(osc.frequency);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.type = "sine";
      osc.frequency.value = freq;

      // Envelope
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.2); // Attack
      gain.gain.exponentialRampToValueAtTime(0.01, now + noteDuration); // Release

      osc.start(now);
      osc.stop(now + noteDuration);
      vibratoOsc.start(now);
      vibratoOsc.stop(now + noteDuration);

      oscillators.push(osc);
      oscillators.push(vibratoOsc);

      noteIndex++;
      if (isPlaying) {
        setTimeout(playNoteWithVibrato, delayBetweenNotes * 1000);
      }
    }

    playNoteWithVibrato();
  }

  // ── API PÚBLICA ──────────────────────────────────────────────────────────

  return {
    /**
     * Inicia reproducción con un tema aleatorio
     * randomLib debe estar disponible globalmente
     */
    playRandom: function () {
      initContext();
      if (!audioContext || isPlaying) return;

      const themes = ["CHILL_SYNTH", "RETRO_BEEP", "AMBIENT_PADS", "LOFI_VIBES"];
      currentTheme = randomLib.choice(themes);

      console.log("🎵 Iniciando música de fondo:", currentTheme);
      isPlaying = true;

      switch (currentTheme) {
        case "CHILL_SYNTH":
          playChillSynth();
          break;
        case "RETRO_BEEP":
          playRetroBeep();
          break;
        case "AMBIENT_PADS":
          playAmbientPads();
          break;
        case "LOFI_VIBES":
          playLofiVibes();
          break;
      }
    },

    /**
     * Inicia reproducción con un tema específico
     */
    play: function (themeName) {
      initContext();
      if (!audioContext) return;

      currentTheme = themeName;
      stopAllOscillators();
      isPlaying = true;

      switch (themeName) {
        case "CHILL_SYNTH":
          playChillSynth();
          break;
        case "RETRO_BEEP":
          playRetroBeep();
          break;
        case "AMBIENT_PADS":
          playAmbientPads();
          break;
        case "LOFI_VIBES":
          playLofiVibes();
          break;
      }
    },

    /**
     * Pausa la música actual
     */
    pause: function () {
      isPlaying = false;
      stopAllOscillators();
    },

    /**
     * Detiene completamente la música
     */
    stop: function () {
      isPlaying = false;
      stopAllOscillators();
      if (masterGain) {
        masterGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      }
    },

    /**
     * Ajusta el volumen (0.0 a 1.0)
     */
    setVolume: function (level) {
      initContext();
      if (masterGain) {
        masterGain.gain.value = Math.max(0, Math.min(1, level)); // Clamp entre 0 y 1
      }
    },

    /**
     * Obtiene el tema actual
     */
    getCurrentTheme: function () {
      return currentTheme;
    },

    /**
     * Verifica si está reproduciendo
     */
    isPlaying: function () {
      return isPlaying;
    },

    /**
     * Obtiene lista de temas disponibles
     */
    getAvailableThemes: function () {
      return ["CHILL_SYNTH", "RETRO_BEEP", "AMBIENT_PADS", "LOFI_VIBES"];
    },
  };
})();
