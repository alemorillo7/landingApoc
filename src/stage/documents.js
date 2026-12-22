// Los papeles de la escena, dibujados en canvas: lo que una empresa usa antes de tener un sistema.
// Sin nombres ni importes inventados: la letra a mano son trazos.

const W = 380;
const H = 500;
const INK = "#26302a";
const PEN = "#2d4a7a";
const RULE = "#bcc4bd";
const FONT = "Archivo, system-ui, sans-serif";

function randomFrom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function handwriting(ctx, rnd, x, y, width, color = PEN) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  let cx = x;
  while (cx < x + width) {
    const word = 22 + rnd() * 46;
    ctx.moveTo(cx, y);
    for (let i = 0; i < word; i += 5) {
      ctx.quadraticCurveTo(cx + i + 1, y - 5 - rnd() * 9, cx + i + 5, y - rnd() * 3);
    }
    cx += word + 12;
  }
  ctx.stroke();
}

function heading(ctx, title) {
  ctx.fillStyle = INK;
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText(title, 30, 62);
  ctx.fillRect(30, 80, W - 60, 3);
}

function lines(ctx, from, step, count) {
  ctx.fillStyle = RULE;
  for (let i = 0; i < count; i += 1) ctx.fillRect(30, from + i * step, W - 60, 1.5);
}

const DRAW = {
  Remito(ctx, rnd) {
    heading(ctx, "Remito");
    lines(ctx, 150, 38, 7);
    for (let i = 0; i < 5; i += 1) handwriting(ctx, rnd, 38, 144 + i * 38, 90 + rnd() * 170);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(200, 420, 150, 50);
    handwriting(ctx, rnd, 216, 455, 90);
  },
  Planilla(ctx, rnd) {
    ctx.fillStyle = "#dfe8e0";
    ctx.fillRect(0, 0, W, 46);
    ctx.fillRect(0, 0, 44, H);
    ctx.fillStyle = "#a9b4ab";
    for (let x = 44; x < W; x += 84) ctx.fillRect(x, 0, 1.5, H);
    for (let y = 46; y < H; y += 30) ctx.fillRect(0, y, W, 1.5);
    ctx.fillStyle = INK;
    ctx.font = `600 18px ${FONT}`;
    ["A", "B", "C", "D"].forEach((c, i) => ctx.fillText(c, 80 + i * 84, 30));
    for (let r = 0; r < 14; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        if (rnd() < 0.24) continue;
        const wrong = rnd() < 0.07;
        if (wrong) {
          ctx.fillStyle = "#f3d9c9";
          ctx.fillRect(46 + c * 84, 48 + r * 30, 81, 27);
        }
        ctx.fillStyle = wrong ? "#b3412f" : "#6c776f";
        ctx.fillRect(54 + c * 84, 58 + r * 30, 24 + rnd() * 42, 8);
      }
    }
  },
  Presupuesto(ctx, rnd) {
    heading(ctx, "Presupuesto");
    ctx.fillStyle = "#8b968e";
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(30, 124 + i * 40, 120 + rnd() * 90, 9);
      ctx.fillRect(296, 124 + i * 40, 54, 9);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(30, 384, W - 60, 3);
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText("Total", 30, 424);
    handwriting(ctx, rnd, 250, 424, 80);
  },
  Chat(ctx, rnd) {
    ctx.fillStyle = "#e6ebe6";
    ctx.fillRect(0, 0, W, H);
    let y = 30;
    for (let i = 0; i < 7; i += 1) {
      const mine = i % 3 === 1;
      const w = 170 + rnd() * 110;
      const h = rnd() > 0.5 ? 66 : 44;
      ctx.fillStyle = mine ? "#c5d8c8" : "#ffffff";
      ctx.beginPath();
      ctx.roundRect(mine ? W - w - 22 : 22, y, w, h, 10);
      ctx.fill();
      ctx.fillStyle = "#7d8980";
      const x = (mine ? W - w - 22 : 22) + 14;
      ctx.fillRect(x, y + 16, w - 40, 8);
      if (h > 50) ctx.fillRect(x, y + 38, (w - 40) * 0.6, 8);
      y += h + 14;
    }
  },
  Caja(ctx, rnd) {
    heading(ctx, "Caja diaria");
    lines(ctx, 136, 32, 11);
    ctx.fillStyle = RULE;
    ctx.fillRect(236, 104, 1.5, 354);
    for (let i = 0; i < 9; i += 1) {
      handwriting(ctx, rnd, 38, 130 + i * 32, 60 + rnd() * 110);
      handwriting(ctx, rnd, 256, 130 + i * 32, 40);
    }
  },
  Nota(ctx, rnd) {
    ctx.fillStyle = "#ece9d8";
    ctx.fillRect(0, 0, W, H);
    lines(ctx, 70, 36, 11);
    for (let i = 0; i < 8; i += 1) handwriting(ctx, rnd, 40, 64 + i * 36, 130 + rnd() * 150, i % 4 === 3 ? "#a23c2c" : PEN);
    ctx.strokeStyle = "#a23c2c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(150, 200, 120, 26, -0.05, 0, Math.PI * 2);
    ctx.stroke();
  },
};

// Un tipo de papel por módulo, en el mismo orden que MODULES
const KINDS = ["Remito", "Planilla", "Presupuesto", "Chat", "Caja", "Nota"];

export function drawDocuments() {
  return KINDS.map((kind, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f4f5f1";
    ctx.fillRect(0, 0, W, H);
    DRAW[kind](ctx, randomFrom(97 + i * 131));
    return canvas;
  });
}

export function drawLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fontStretch = "expanded";
  ctx.font = `700 66px ${FONT}`;
  ctx.fillText(text, 48, 552, canvas.width - 96);
  return canvas;
}
