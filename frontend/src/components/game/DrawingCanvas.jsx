import { useEffect, useRef, useState, useCallback } from "react";

const COLORS = [
  "#ffffff", "#f43f5e", "#fb923c", "#facc15",
  "#4ade80", "#3ee6c1", "#38bdf8", "#8b7bff",
  "#ec4899", "#0f172a",
];
const BRUSH_SIZES = [3, 6, 12];
const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 460;

function drawStroke(ctx, stroke) {
  if (!stroke.points || stroke.points.length === 0) return;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = stroke.width;
  if (stroke.tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = stroke.color;
  }

  if (stroke.points.length === 1) {
    const [x, y] = stroke.points[0];
    ctx.beginPath();
    ctx.arc(x, y, stroke.width / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(stroke.points[0][0], stroke.points[0][1]);
  for (let i = 1; i < stroke.points.length; i++) {
    ctx.lineTo(stroke.points[i][0], stroke.points[i][1]);
  }
  ctx.stroke();
  ctx.restore();
}

export default function DrawingCanvas({ strokes, isArtist, onStrokeComplete, onClear, onUndo }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const currentPointsRef = useRef([]);
  const [color, setColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(6);
  const [tool, setTool] = useState("brush");

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach((s) => drawStroke(ctx, s));
  }, [strokes]);

  useEffect(() => {
    redrawAll();
  }, [redrawAll]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return [(clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY];
  };

  const handlePointerDown = (e) => {
    if (!isArtist) return;
    drawingRef.current = true;
    const pos = getPos(e);
    currentPointsRef.current = [pos];
  };

  const handlePointerMove = (e) => {
    if (!isArtist || !drawingRef.current) return;
    const pos = getPos(e);
    currentPointsRef.current.push(pos);
    const ctx = canvasRef.current.getContext("2d");
    drawStroke(ctx, {
      points: currentPointsRef.current.slice(-2),
      color,
      width: brushSize,
      tool,
    });
  };

  const finishStroke = () => {
    if (!isArtist || !drawingRef.current) return;
    drawingRef.current = false;
    if (currentPointsRef.current.length > 0) {
      const stroke = {
        points: currentPointsRef.current,
        color,
        width: brushSize,
        tool,
      };
      onStrokeComplete(stroke);
    }
    currentPointsRef.current = [];
  };

  return (
    <div className="glass flex flex-col gap-3 rounded-2xl p-4">
      <div className="overflow-hidden rounded-xl border border-white/10 bg-base-900">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className={`w-full touch-none ${isArtist ? "cursor-crosshair" : "cursor-not-allowed"}`}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={finishStroke}
          onMouseLeave={finishStroke}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={finishStroke}
        />
      </div>

      {isArtist && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  setColor(c);
                  setTool("brush");
                }}
                style={{ backgroundColor: c }}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  color === c && tool === "brush"
                    ? "scale-110 border-accent-400"
                    : "border-white/20"
                }`}
              />
            ))}
          </div>

          <div className="flex gap-1.5">
            {BRUSH_SIZES.map((size) => (
              <button
                key={size}
                onClick={() => setBrushSize(size)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border transition-all ${
                  brushSize === size
                    ? "border-accent-500/60 bg-accent-500/20"
                    : "border-white/10 bg-white/[0.03]"
                }`}
              >
                <span
                  className="rounded-full bg-white"
                  style={{ width: size, height: size }}
                />
              </button>
            ))}
          </div>

          <button
            onClick={() => setTool("eraser")}
            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
              tool === "eraser"
                ? "border-accent-500/60 bg-accent-500/20 text-accent-200"
                : "border-white/10 bg-white/[0.03] text-slate-400"
            }`}
          >
            Eraser
          </button>

          <div className="ml-auto flex gap-2">
            <button onClick={onUndo} className="btn-secondary px-3 py-1.5 text-xs">
              Undo
            </button>
            <button onClick={onClear} className="btn-secondary px-3 py-1.5 text-xs">
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
