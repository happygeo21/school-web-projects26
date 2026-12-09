// Decorative originals, plus a bounded image placement shared by preview and export.
function paintArtwork(ctx, kind, accent, y, scale) {
  ctx.save();
  ctx.translate(360, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;
  if (kind === "world") {
    ctx.globalAlpha = .20;
    ctx.fill(equalEarthOutline);
    ctx.globalAlpha = .52;
    ctx.lineWidth = 1.5;
    ctx.stroke(equalEarthGrid);
    ctx.globalAlpha = .86;
    ctx.fill(equalEarthLand, "evenodd");
    ctx.lineWidth = 2;
    ctx.stroke(equalEarthOutline);
  } else if (kind === "contour") {
    ctx.globalAlpha = .78;
    for (let contour = 1; contour <= 8; contour += 1) {
      ctx.beginPath();
      for (let step = 0; step <= 120; step += 1) {
        const angle = step / 120 * Math.PI * 2;
        const radius = 20 + contour * 22 + 11 * Math.sin(angle * 3 + contour * .3);
        const x = Math.cos(angle) * radius * 1.28;
        const py = Math.sin(angle) * radius * .7 + Math.cos(angle * 2) * 22;
        if (step === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else if (kind === "bloom") {
    for (let petal = 0; petal < 8; petal += 1) {
      ctx.save();
      ctx.rotate(petal * Math.PI / 4);
      ctx.beginPath();
      ctx.ellipse(0, -74, 32, 66, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 31, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "stars") {
    ctx.beginPath();
    ctx.ellipse(0, 0, 215, 71, -.3, 0, Math.PI * 2);
    ctx.stroke();
    const points = [[0,0,74],[-157,-62,23],[156,47,28],[105,-106,15],[-92,104,12]];
    for (const [x, py, size] of points) {
      ctx.beginPath();
      ctx.moveTo(x, py - size);
      ctx.quadraticCurveTo(x + 6, py - 6, x + size, py);
      ctx.quadraticCurveTo(x + 6, py + 6, x, py + size);
      ctx.quadraticCurveTo(x - 6, py + 6, x - size, py);
      ctx.quadraticCurveTo(x - 6, py - 6, x, py - size);
      ctx.fill();
    }
  } else if (kind === "quote") {
    ctx.globalAlpha = .85;
    ctx.beginPath();
    ctx.arc(0, 0, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "bold 250px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("“", 0, 106);
  }
  ctx.restore();
}

function paintPhoto(ctx, image, { left = 50, top, width = 620, height, crop, radius = 10 }) {
  const horizontal = width / image.naturalWidth;
  const vertical = height / image.naturalHeight;
  const scale = crop ? Math.max(horizontal, vertical) : Math.min(horizontal, vertical);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, left + (width - w) / 2, top + (height - h) / 2, w, h);
  ctx.restore();
}

function paintImageBackground(ctx, image, height) {
  paintPhoto(ctx, image, { left: 0, top: 0, width: 720, height, crop: true, radius: 0 });
  const overlay = ctx.createLinearGradient(0, 0, 0, height);
  overlay.addColorStop(0, "rgba(13, 16, 31, .76)");
  overlay.addColorStop(.24, "rgba(13, 16, 31, .22)");
  overlay.addColorStop(.40, "rgba(13, 16, 31, .73)");
  overlay.addColorStop(1, "rgba(13, 16, 31, .89)");
  ctx.fillStyle = overlay;
  ctx.fillRect(0, 0, 720, height);
}
