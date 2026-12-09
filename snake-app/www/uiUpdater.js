const UIUpdater = {
  update(options) {
    const {
      state,
      currentScoreEl,
      highScoreEl,
      bottomBar,
      infoBar,
      snakeShapes,
      onStartGame,
      onShowMusicSelector,
    } = options;

    currentScoreEl.textContent = state.score;
    highScoreEl.textContent = state.highScore;
    bottomBar.innerHTML = "";

    const btn = document.createElement("button");
    btn.className = "btn";
    if (state.status === "playing") {
      btn.textContent = "Reiniciar";
      btn.classList.add("btn-restart");
    } else {
      btn.textContent = state.status === "gameover" ? "Jugar de nuevo" : "Iniciar juego";
      btn.classList.add("btn-start");
    }
    btn.addEventListener("click", onStartGame);
    bottomBar.appendChild(btn);

    const musicBtn = document.createElement("button");
    musicBtn.className = "btn btn-music";
    if (state.musicSource === "game") {
      musicBtn.textContent = "🎵 Juego";
      musicBtn.classList.add("music-on");
    } else if (state.musicSource === "phone") {
      musicBtn.textContent = "📱 Celular";
      musicBtn.classList.add("music-on");
    } else {
      musicBtn.textContent = "🔇 Apagar";
      musicBtn.classList.remove("music-on");
      musicBtn.classList.add("music-off");
    }
    musicBtn.addEventListener("click", onShowMusicSelector);
    bottomBar.appendChild(musicBtn);

    if (state.status === "playing") {
      const shapeLabel = snakeShapes.find((s) => s.name === state.snakeShape)?.label || "Forma";
      let infoText = `${shapeLabel}  |  Longitud: ${state.snake.length}  |  Velocidad: ${Math.round((150 - state.speed) / 70 * 100)}%`;
      if (state.activeEffects.doubleScore) {
        infoText += ` | 2x PUNTOS (${state.activeEffects.doubleScoreCounter})`;
      }
      if (state.activeEffects.immunity) {
        infoText += ` | 🛡️ INMUNE`;
      }
      infoBar.textContent = infoText;
    } else {
      infoBar.textContent = "";
    }
  },
};
