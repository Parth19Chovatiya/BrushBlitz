// Classic 26-color Skribbl.io palette (2 rows x 13 colors)
export const PALETTE = [
  '#ffffff', '#c1c1c1', '#ef130b', '#ff7100', '#ffe400', '#00cc00', '#00ff91',
  '#00b2ff', '#231fd3', '#a300ba', '#df69a7', '#ffac8e', '#a0522d',
  '#000000', '#505050', '#740b07', '#c23800', '#e8a200', '#004619', '#00785d',
  '#00569e', '#0e0865', '#550069', '#873554', '#cc774d', '#63300d',
];

export const BRUSH_SIZES = [4, 8, 16, 26, 40];

function hexToRgba(hex) {
  let clean = hex.replace('#', '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  const rx = w < 0 ? x + w : x;
  const ry = h < 0 ? y + h : y;
  const rw = Math.abs(w);
  const rh = Math.abs(h);
  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.lineTo(rx + rw - rad, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
  ctx.lineTo(rx + rw, ry + rh - rad);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
  ctx.lineTo(rx + rad, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
  ctx.lineTo(rx, ry + rad);
  ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
  ctx.closePath();
}

export class DrawingCanvas {
  constructor(canvasEl, onEmitOp, onCursorMove) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d', { willReadFrequently: true });
    this.onEmitOp = onEmitOp;
    this.onCursorMove = onCursorMove;

    this.width = 800;
    this.height = 600;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvasTheme = 'classic'; // 'classic' | 'cream' | 'chalk' | 'grid'

    this.canDraw = false;
    this.tool = 'brush'; // 'brush' | 'eraser' | 'fill' | 'line' | 'rect' | 'circle'
    this.primaryColor = '#000000';
    this.secondaryColor = '#ffffff';
    this.size = 8;

    this.isPointerDown = false;
    this.activeButton = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.startX = 0;
    this.startY = 0;
    this.isNewStroke = true;
    this.shapeSnapshot = null;
    this.lastCursorEmit = 0;

    this.clearLocal();
    this.bindEvents();
  }

  setCanDraw(flag) {
    this.canDraw = Boolean(flag);
    this.canvas.classList.toggle('drawable', this.canDraw);
    if (!this.canDraw) {
      this.isPointerDown = false;
      this.shapeSnapshot = null;
    }
  }

  setTheme(theme) {
    const allowed = ['classic', 'cream', 'chalk', 'grid'];
    this.canvasTheme = allowed.includes(theme) ? theme : 'classic';
  }

  getBgColor() {
    if (this.canvasTheme === 'cream') return '#fff8e7';
    if (this.canvasTheme === 'chalk') return '#1f2937';
    return '#ffffff';
  }

  clearLocal() {
    this.ctx.fillStyle = this.canvasTheme === 'grid' ? this.getGridPattern() : this.getBgColor();
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  applyOp(op) {
    if (!op) return;
    if (op.type === 'stroke') {
      if (op.tool === 'eraser') {
        this.eraseSegment(op.x1, op.y1, op.x2, op.y2, op.size);
      } else {
        this.drawSegment(op.x1, op.y1, op.x2, op.y2, op.color, op.size);
      }
    } else if (op.type === 'shape') {
      this.drawShape(op.shape);
    } else if (op.type === 'fill') {
      this.floodFill(op.x, op.y, op.color);
    } else if (op.type === 'clear') {
      this.clearLocal();
    }
  }

  getGridPattern() {
    if (!this._gridPattern) {
      const tile = document.createElement('canvas');
      tile.width = 25;
      tile.height = 25;
      const tctx = tile.getContext('2d');
      tctx.fillStyle = '#ffffff';
      tctx.fillRect(0, 0, 25, 25);
      tctx.strokeStyle = '#e2e8f0';
      tctx.lineWidth = 1;
      tctx.beginPath();
      tctx.moveTo(24.5, 0);
      tctx.lineTo(24.5, 25);
      tctx.moveTo(0, 24.5);
      tctx.lineTo(25, 24.5);
      tctx.stroke();
      this._gridPattern = this.ctx.createPattern(tile, 'repeat');
    }
    return this._gridPattern;
  }

  eraseSegment(x1, y1, x2, y2, size) {
    const style = this.canvasTheme === 'grid' ? this.getGridPattern() : this.getBgColor();
    this.drawSegment(x1, y1, x2, y2, style, size);
  }

  replayOps(ops) {
    this.clearLocal();
    if (!Array.isArray(ops)) return;
    for (const op of ops) {
      this.applyOp(op);
    }
  }

  drawShape(s) {
    if (!s || !s.k) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (s.k === 'rect') {
      drawRoundedRectPath(ctx, s.x, s.y, s.w, s.h, s.r || 0);
    } else if (s.k === 'circle') {
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, Math.max(1, s.r), 0, Math.PI * 2);
    } else if (s.k === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(s.cx, s.cy, Math.max(1, s.rx), Math.max(1, s.ry), s.rot || 0, 0, Math.PI * 2);
    } else if (s.k === 'poly' && Array.isArray(s.pts) && s.pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(s.pts[0][0], s.pts[0][1]);
      for (let i = 1; i < s.pts.length; i++) {
        ctx.lineTo(s.pts[i][0], s.pts[i][1]);
      }
      ctx.closePath();
    } else {
      ctx.restore();
      return;
    }

    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill();
    }
    if (s.stroke && (s.lw === undefined || s.lw > 0)) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.lw || 6;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSegment(x1, y1, x2, y2, color, size) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (x1 === x2 && y1 === y2) {
      ctx.beginPath();
      ctx.arc(x1, y1, size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  floodFill(startX, startY, hexColor) {
    const x0 = Math.max(0, Math.min(this.width - 1, Math.floor(startX)));
    const y0 = Math.max(0, Math.min(this.height - 1, Math.floor(startY)));
    const [fr, fg, fb, fa] = hexToRgba(hexColor);

    const img = this.ctx.getImageData(0, 0, this.width, this.height);
    const data = img.data;
    const w = this.width;
    const h = this.height;
    const startIdx = (y0 * w + x0) * 4;
    const sr = data[startIdx];
    const sg = data[startIdx + 1];
    const sb = data[startIdx + 2];

    if (Math.abs(sr - fr) <= 2 && Math.abs(sg - fg) <= 2 && Math.abs(sb - fb) <= 2) return;

    const tolerance = 32;
    const match = (idx) =>
      Math.abs(data[idx] - sr) <= tolerance &&
      Math.abs(data[idx + 1] - sg) <= tolerance &&
      Math.abs(data[idx + 2] - sb) <= tolerance;

    const visited = new Uint8Array(w * h);
    const stack = [x0, y0];

    while (stack.length > 0) {
      const cy = stack.pop();
      let cx = stack.pop();
      let pos = cy * w + cx;

      while (cx >= 0 && !visited[pos] && match(pos * 4)) {
        cx--;
        pos--;
      }
      cx++;
      pos++;

      let spanAbove = false;
      let spanBelow = false;

      while (cx < w && !visited[pos] && match(pos * 4)) {
        visited[pos] = 1;
        const p4 = pos * 4;
        data[p4] = fr;
        data[p4 + 1] = fg;
        data[p4 + 2] = fb;
        data[p4 + 3] = fa;

        if (cy > 0) {
          const up = pos - w;
          if (!visited[up] && match(up * 4)) {
            if (!spanAbove) {
              stack.push(cx, cy - 1);
              spanAbove = true;
            }
          } else {
            spanAbove = false;
          }
        }
        if (cy < h - 1) {
          const dn = pos + w;
          if (!visited[dn] && match(dn * 4)) {
            if (!spanBelow) {
              stack.push(cx, cy + 1);
              spanBelow = true;
            }
          } else {
            spanBelow = false;
          }
        }

        cx++;
        pos++;
      }
    }

    this.ctx.putImageData(img, 0, 0);
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.width / rect.width;
    const scaleY = this.height / rect.height;
    return {
      x: Math.max(0, Math.min(this.width, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(this.height, (e.clientY - rect.top) * scaleY)),
    };
  }

  getStrokeSize(e) {
    if (e.pointerType === 'pen' && e.pressure > 0) {
      return Math.max(2, Math.round(this.size * (0.4 + e.pressure * 0.9)));
    }
    return this.size;
  }

  isShapeTool() {
    return this.tool === 'line' || this.tool === 'rect' || this.tool === 'circle';
  }

  buildShapeOp(x1, y1, x2, y2, color, size) {
    if (this.tool === 'line') {
      return {
        type: 'stroke',
        tool: 'brush',
        color,
        size,
        x1: Math.round(x1),
        y1: Math.round(y1),
        x2: Math.round(x2),
        y2: Math.round(y2),
        isNewStroke: true,
      };
    }
    if (this.tool === 'rect') {
      return {
        type: 'shape',
        shape: {
          k: 'rect',
          x: Math.round(Math.min(x1, x2)),
          y: Math.round(Math.min(y1, y2)),
          w: Math.round(Math.abs(x2 - x1)),
          h: Math.round(Math.abs(y2 - y1)),
          r: 6,
          fill: null,
          stroke: color,
          lw: size,
        },
      };
    }
    // circle / ellipse
    return {
      type: 'shape',
      shape: {
        k: 'ellipse',
        cx: Math.round((x1 + x2) / 2),
        cy: Math.round((y1 + y2) / 2),
        rx: Math.max(2, Math.round(Math.abs(x2 - x1) / 2)),
        ry: Math.max(2, Math.round(Math.abs(y2 - y1) / 2)),
        fill: null,
        stroke: color,
        lw: size,
      },
    };
  }

  bindEvents() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Prevent mobile scroll/bounce while actively drawing
    const preventTouchScroll = (e) => {
      if (this.canDraw) e.preventDefault();
    };
    this.canvas.addEventListener('touchstart', preventTouchScroll, { passive: false });
    this.canvas.addEventListener('touchmove', preventTouchScroll, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.canDraw) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      const { x, y } = this.getCanvasCoords(e);
      this.activeButton = e.button;
      const color = e.button === 2 ? this.secondaryColor : this.primaryColor;

      if (this.tool === 'fill') {
        const op = { type: 'fill', color, x: Math.floor(x), y: Math.floor(y) };
        this.floodFill(op.x, op.y, op.color);
        this.onEmitOp?.(op);
        return;
      }

      this.isPointerDown = true;
      this.startX = x;
      this.startY = y;
      this.lastX = x;
      this.lastY = y;
      this.isNewStroke = true;

      if (this.isShapeTool()) {
        this.shapeSnapshot = this.ctx.getImageData(0, 0, this.width, this.height);
        return;
      }

      const size = this.getStrokeSize(e);
      if (this.tool === 'eraser') {
        this.eraseSegment(x, y, x, y, size);
      } else {
        this.drawSegment(x, y, x, y, color, size);
      }
      this.onEmitOp?.({
        type: 'stroke',
        tool: this.tool,
        color,
        size,
        x1: Math.round(x),
        y1: Math.round(y),
        x2: Math.round(x),
        y2: Math.round(y),
        isNewStroke: true,
      });
      this.isNewStroke = false;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.canDraw) return;
      const { x, y } = this.getCanvasCoords(e);

      const now = performance.now();
      if (this.onCursorMove && now - this.lastCursorEmit > 45) {
        this.lastCursorEmit = now;
        this.onCursorMove(Math.round(x), Math.round(y));
      }

      if (!this.isPointerDown) return;
      e.preventDefault();

      const color = this.activeButton === 2 ? this.secondaryColor : this.primaryColor;
      const size = this.getStrokeSize(e);

      if (this.isShapeTool() && this.shapeSnapshot) {
        this.ctx.putImageData(this.shapeSnapshot, 0, 0);
        const previewOp = this.buildShapeOp(this.startX, this.startY, x, y, color, size);
        this.applyOp(previewOp);
        this.lastX = x;
        this.lastY = y;
        return;
      }

      if (Math.hypot(x - this.lastX, y - this.lastY) < 1.5) return;
      if (this.tool === 'eraser') {
        this.eraseSegment(this.lastX, this.lastY, x, y, size);
      } else {
        this.drawSegment(this.lastX, this.lastY, x, y, color, size);
      }
      this.onEmitOp?.({
        type: 'stroke',
        tool: this.tool,
        color,
        size,
        x1: Math.round(this.lastX),
        y1: Math.round(this.lastY),
        x2: Math.round(x),
        y2: Math.round(y),
        isNewStroke: this.isNewStroke,
      });
      this.isNewStroke = false;
      this.lastX = x;
      this.lastY = y;
    });

    const endPointer = () => {
      if (!this.isPointerDown) return;
      if (this.isShapeTool() && this.shapeSnapshot) {
        this.ctx.putImageData(this.shapeSnapshot, 0, 0);
        const color = this.activeButton === 2 ? this.secondaryColor : this.primaryColor;
        const op = this.buildShapeOp(this.startX, this.startY, this.lastX, this.lastY, color, this.size);
        this.applyOp(op);
        this.onEmitOp?.(op);
        this.shapeSnapshot = null;
      }
      this.isPointerDown = false;
      this.isNewStroke = true;
    };
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
  }

  emitClear() {
    if (!this.canDraw) return;
    this.clearLocal();
    this.onEmitOp?.({ type: 'clear' });
  }

  emitUndo() {
    if (!this.canDraw) return;
    this.onEmitOp?.({ type: 'undo' });
  }

  downloadPNG(filename = 'brushblitz-drawing.png') {
    const a = document.createElement('a');
    a.href = this.canvas.toDataURL('image/png');
    a.download = filename;
    a.click();
  }
}
