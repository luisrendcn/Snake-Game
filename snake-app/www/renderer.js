const Renderer = {
  drawSnakeSegment(seg, index, isHead, state, ctx, cellSize) {
    const sx = seg.x * cellSize;
    const sy = seg.y * cellSize;
    const ratio = index / state.snake.length;
    const col = state.snakeColor.replace("#", "");
    const r = parseInt(col.substring(0, 2), 16);
    const g = parseInt(col.substring(2, 4), 16);
    const b = parseInt(col.substring(4, 6), 16);

    if (isHead) {
      const grad = ctx.createLinearGradient(sx, sy, sx + cellSize, sy + cellSize);
      grad.addColorStop(0, state.snakeColor);
      grad.addColorStop(1, `${state.snakeColor}dd`);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.3 + ratio * 0.7})`;
    }

    switch (state.snakeShape) {
      case "SQUARE":
        ctx.beginPath();
        ctx.roundRect(sx + 1, sy + 1, cellSize - 2, cellSize - 2, isHead ? 5 : 3);
        ctx.fill();
        break;
      case "CIRCLE":
        ctx.beginPath();
        ctx.arc(sx + cellSize / 2, sy + cellSize / 2, cellSize / 2 - 1, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "TRIANGLE":
        ctx.beginPath();
        ctx.moveTo(sx + cellSize / 2, sy + 1);
        ctx.lineTo(sx + cellSize - 1, sy + cellSize - 1);
        ctx.lineTo(sx + 1, sy + cellSize - 1);
        ctx.closePath();
        ctx.fill();
        break;
      case "THICK_LINE":
        ctx.beginPath();
        ctx.roundRect(sx + 2, sy + 5, cellSize - 4, cellSize - 10, 3);
        ctx.fill();
        break;
      case "DIAMOND":
        ctx.beginPath();
        ctx.moveTo(sx + cellSize / 2, sy + 1);
        ctx.lineTo(sx + cellSize - 1, sy + cellSize / 2);
        ctx.lineTo(sx + cellSize / 2, sy + cellSize - 1);
        ctx.lineTo(sx + 1, sy + cellSize / 2);
        ctx.closePath();
        ctx.fill();
        break;
      case "STAR":
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const angle = (p * 4 * Math.PI) / 5 - Math.PI / 2;
          const x = sx + cellSize / 2 + Math.cos(angle) * 7;
          const y = sy + cellSize / 2 + Math.sin(angle) * 7;
          if (p === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case "HEXAGON":
        ctx.beginPath();
        for (let h = 0; h < 6; h++) {
          const angle = (h * Math.PI) / 3;
          const x = sx + cellSize / 2 + Math.cos(angle) * 8;
          const y = sy + cellSize / 2 + Math.sin(angle) * 8;
          if (h === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        break;
      case "OVAL":
        ctx.beginPath();
        ctx.ellipse(sx + cellSize / 2, sy + cellSize / 2, cellSize / 2 - 1, cellSize / 3 - 1, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      case "ROUNDED_SQUARE":
        ctx.beginPath();
        ctx.roundRect(sx + 1, sy + 1, cellSize - 2, cellSize - 2, cellSize / 2);
        ctx.fill();
        break;
      case "CROSS":
        ctx.beginPath();
        ctx.rect(sx + 4, sy + 8, cellSize - 8, cellSize - 12);
        ctx.fill();
        ctx.beginPath();
        ctx.rect(sx + 8, sy + 4, cellSize - 12, cellSize - 8);
        ctx.fill();
        break;
      case "OCTAGON": {
        ctx.beginPath();
        const octSize = 0.3 * cellSize;
        const octX = sx + cellSize / 2;
        const octY = sy + cellSize / 2;
        for (let o = 0; o < 8; o++) {
          const angle = (o * Math.PI) / 4;
          const x = octX + Math.cos(angle) * octSize;
          const y = octY + Math.sin(angle) * octSize;
          if (o === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        break;
      }
    }

    if (isHead) {
      ctx.fillStyle = "white";
      const dir = state.direction;
      let e1;
      let e2;
      const o = 4;
      const eo = 5;

      if (dir === "RIGHT") {
        e1 = [sx + cellSize - o, sy + eo];
        e2 = [sx + cellSize - o, sy + cellSize - eo];
      } else if (dir === "LEFT") {
        e1 = [sx + o, sy + eo];
        e2 = [sx + o, sy + cellSize - eo];
      } else if (dir === "UP") {
        e1 = [sx + eo, sy + o];
        e2 = [sx + cellSize - eo, sy + o];
      } else {
        e1 = [sx + eo, sy + cellSize - o];
        e2 = [sx + cellSize - eo, sy + cellSize - o];
      }

      ctx.beginPath();
      ctx.arc(e1[0], e1[1], 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e2[0], e2[1], 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(e1[0], e1[1], 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(e2[0], e2[1], 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  draw(options) {
    const { state, ctx, canvasSize, gridSize, cellSize, foodTypes, powerUpTypes } = options;
    const bgGrad = ctx.createLinearGradient(0, 0, canvasSize, canvasSize);
    const bgStyle = state.background;

    if (bgStyle.includes("gradient")) {
      const colors = bgStyle.match(/#[0-9a-f]{6}/gi) || ["#1a3a1a", "#1a3a1a"];
      bgGrad.addColorStop(0, colors[0]);
      bgGrad.addColorStop(1, colors[1] || colors[0]);
      ctx.fillStyle = bgGrad;
    } else {
      ctx.fillStyle = bgStyle;
    }
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvasSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvasSize, i * cellSize);
      ctx.stroke();
    }

    state.foods.forEach((food) => {
      const fx = food.x * cellSize;
      const fy = food.y * cellSize;
      switch (food.type) {
        case foodTypes.NORMAL:
          ctx.fillStyle = "#e53935";
          ctx.beginPath();
          ctx.roundRect(fx + 2, fy + 4, cellSize - 4, cellSize - 6, 4);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.3)";
          ctx.beginPath();
          ctx.ellipse(fx + 7, fy + 7, 2.5, 3.5, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#4caf50";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(fx + cellSize / 2, fy + 3);
          ctx.quadraticCurveTo(fx + cellSize / 2 + 3, fy, fx + cellSize / 2 + 4, fy + 1);
          ctx.stroke();
          break;
        case foodTypes.SPECIAL:
          ctx.fillStyle = "#ffd54f";
          ctx.save();
          ctx.translate(fx + cellSize / 2, fy + cellSize / 2);
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const x = Math.cos(angle) * 7;
            const y = Math.sin(angle) * 7;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.strokeStyle = "rgba(255, 213, 79, 0.5)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(fx + cellSize / 2, fy + cellSize / 2, 8, 0, Math.PI * 2);
          ctx.stroke();
          break;
        case foodTypes.NEGATIVE:
          ctx.fillStyle = "#757575";
          ctx.beginPath();
          ctx.arc(fx + cellSize / 2, fy + cellSize / 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.arc(fx + cellSize / 2 - 2, fy + cellSize / 2 - 1, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(fx + cellSize / 2 + 2, fy + cellSize / 2 - 1, 1.5, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
    });

    state.powerUps.forEach((pu) => {
      const px = pu.x * cellSize;
      const py = pu.y * cellSize;
      if (pu.type === powerUpTypes.DOUBLE_SCORE) {
        ctx.fillStyle = "rgba(156, 39, 176, 0.9)";
        ctx.beginPath();
        ctx.roundRect(px + 2, py + 2, cellSize - 4, cellSize - 4, 3);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("2x", px + cellSize / 2, py + cellSize / 2);
      } else if (pu.type === powerUpTypes.IMMUNITY) {
        ctx.fillStyle = "rgba(0, 188, 212, 0.9)";
        ctx.beginPath();
        ctx.arc(px + cellSize / 2, py + cellSize / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#000";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("S", px + cellSize / 2, py + cellSize / 2);
      }
    });

    state.snake.forEach((seg, i) => {
      Renderer.drawSnakeSegment(seg, i, i === 0, state, ctx, cellSize);
    });

    if (state.activeEffects.immunity && Math.floor(Date.now() / 200) % 2 === 0) {
      ctx.strokeStyle = "rgba(0, 188, 212, 0.5)";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, canvasSize - 4, canvasSize - 4);
    }

    if (state.activeEffects.doubleScore) {
      ctx.font = "bold 16px Arial";
      ctx.fillStyle = "rgba(156, 39, 176, 0.3)";
      ctx.textAlign = "right";
      ctx.fillText("2x PUNTOS", canvasSize - 5, 20);
    }

    if (state.status === "idle" || state.status === "gameover") {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, 0, canvasSize, canvasSize);
      ctx.textAlign = "center";
      if (state.status === "gameover") {
        ctx.fillStyle = "#ef5350";
        ctx.font = "bold 32px 'Segoe UI', sans-serif";
        ctx.fillText("GAME OVER", canvasSize / 2, canvasSize / 2 - 30);
        ctx.fillStyle = "#fff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText("Puntaje: " + state.score, canvasSize / 2, canvasSize / 2 + 5);
      } else {
        ctx.fillStyle = "#81c784";
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.fillText("🐍 SNAKE", canvasSize / 2, canvasSize / 2 - 30);
      }
      ctx.fillStyle = "#c8e6c9";
      ctx.font = "16px 'Segoe UI', sans-serif";
      ctx.fillText("Presiona ESPACIO o toca para iniciar", canvasSize / 2, canvasSize / 2 + 38);
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText("Flechas o WASD para mover", canvasSize / 2, canvasSize / 2 + 62);
    }
  },
};
