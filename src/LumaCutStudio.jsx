import React, { useEffect, useMemo, useRef, useState } from "react";

const GOOGLE_FONTS = [
  "Inter",
  "Montserrat",
  "Playfair Display",
  "Oswald",
  "Bebas Neue",
  "Lora",
  "Poppins",
  "Space Grotesk",
];

const PHOTO_PRESETS = [
  { name: "Original", exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temp: 0, tint: 0, clarity: 0, dehaze: 0, vignette: 0, grain: 0, sharpen: 0 },
  { name: "Crisp Pop", exposure: 12, contrast: 24, highlights: -10, shadows: 18, whites: 10, blacks: -12, temp: 6, tint: 2, clarity: 28, dehaze: 14, vignette: 12, grain: 4, sharpen: 26 },
  { name: "Warm Film", exposure: 6, contrast: 14, highlights: -16, shadows: 22, whites: 6, blacks: -6, temp: 28, tint: 8, clarity: 10, dehaze: 6, vignette: 24, grain: 22, sharpen: 12 },
  { name: "Moody Matte", exposure: -8, contrast: -12, highlights: -22, shadows: 26, whites: -14, blacks: 28, temp: -10, tint: 4, clarity: -6, dehaze: 8, vignette: 32, grain: 18, sharpen: 8 },
  { name: "Teal & Orange", exposure: 4, contrast: 20, highlights: -8, shadows: 14, whites: 8, blacks: -10, temp: 16, tint: -12, clarity: 18, dehaze: 12, vignette: 18, grain: 8, sharpen: 18 },
  { name: "B&W Noir", exposure: 2, contrast: 32, highlights: -14, shadows: 10, whites: 12, blacks: -20, temp: -100, tint: 0, clarity: 30, dehaze: 20, vignette: 38, grain: 28, sharpen: 24 },
  { name: "Golden Hour", exposure: 14, contrast: 12, highlights: -12, shadows: 20, whites: 16, blacks: -4, temp: 44, tint: 12, clarity: 12, dehaze: 4, vignette: 15, grain: 10, sharpen: 14 },
  { name: "Cyber Fade", exposure: -2, contrast: 18, highlights: 12, shadows: 16, whites: 10, blacks: 10, temp: -24, tint: 24, clarity: 20, dehaze: 12, vignette: 26, grain: 14, sharpen: 16 },
];

const HSL_CHANNELS = ["Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Magenta"];
const TRANSITIONS = ["none", "crossfade", "dip-black", "slide-left", "zoom-in"];
const ANIMATIONS = ["none", "fade-in", "pop-in", "slide-up", "pulse"];
const SPEED_CURVES = {
  linear: { label: "Linear", points: [1, 1, 1, 1, 1] },
  bullet: { label: "Bullet", points: [0.5, 2.2, 0.4, 2.5, 1] },
  montage: { label: "Montage", points: [1.6, 0.6, 1.8, 0.7, 1.4] },
  hero: { label: "Hero Slow", points: [1.4, 0.45, 0.45, 1.5, 1] },
  jump: { label: "Jump Cut", points: [2.2, 2.2, 0.6, 2.4, 2] },
};

const defaultWheel = () => ({ x: 0, y: 0, lum: 0 });
const defaultHsl = () =>
  Object.fromEntries(HSL_CHANNELS.map((c) => [c, { h: 0, s: 0, l: 0 }]));

const defaultPhotoState = () => ({
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temp: 0,
  tint: 0,
  clarity: 0,
  dehaze: 0,
  vignette: 0,
  grain: 0,
  sharpen: 0,
  hsl: defaultHsl(),
  wheels: { shadows: defaultWheel(), midtones: defaultWheel(), highlights: defaultWheel() },
  cropRatio: "free",
  rotation: 0,
  flipH: false,
  flipV: false,
  bgColor: "",
  bgTolerance: 42,
  texts: [],
});

function createDemoClip(id, label, duration = 12) {
  return {
    id,
    name: label,
    url: null,
    isDemo: true,
    duration,
    trimStart: 0,
    trimEnd: duration,
    speed: 1,
    speedCurve: "linear",
    volume: 1,
    muted: false,
    filter: "none",
    brightness: 100,
    contrast: 100,
    saturation: 100,
    transitionIn: "crossfade",
    animation: "none",
    chromaKey: { enabled: false, color: "#22c55e", similarity: 45, smoothness: 15 },
    wheels: { shadows: defaultWheel(), midtones: defaultWheel(), highlights: defaultWheel() },
  };
}

function hexToRgb(hex) {
  const clean = (hex || "#22c55e").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 34, g: 197, b: 94 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function ColorWheel({ label, value, onChange }) {
  const padRef = useRef(null);
  const updateFromPointer = (clientX, clientY) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const r = rect.width / 2;
    let dx = (clientX - (rect.left + r)) / r;
    let dy = (clientY - (rect.top + r)) / r;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      dx /= dist;
      dy /= dist;
    }
    onChange({ ...value, x: Number(dx.toFixed(2)), y: Number(dy.toFixed(2)) });
  };

  return (
    <div className="bg-[#15181e] border border-white/10 rounded-xl p-2.5 flex flex-col items-center gap-2">
      <div className="flex items-center justify-between w-full text-[11px]">
        <span className="text-zinc-300 font-medium">{label}</span>
        <button
          type="button"
          onClick={() => onChange(defaultWheel())}
          className="text-amber-400 hover:underline text-[10px]"
        >
          Reset
        </button>
      </div>
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pressure > 0) updateFromPointer(e.clientX, e.clientY);
        }}
        className="relative w-20 h-20 rounded-full touch-none cursor-crosshair border border-white/15"
        style={{
          background:
            "radial-gradient(circle, #1e222a 0%, transparent 65%), conic-gradient(from 0deg, #ff4d4d, #facc15, #4ade80, #22d3ee, #60a5fa, #c084fc, #ff4d4d)",
        }}
      >
        <div
          className="absolute w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full border-2 border-white bg-amber-400/80 shadow pointer-events-none"
          style={{
            left: `${50 + value.x * 42}%`,
            top: `${50 + value.y * 42}%`,
          }}
        />
      </div>
      <div className="w-full">
        <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
          <span>Luma</span>
          <span>{value.lum}</span>
        </div>
        <input
          type="range"
          min={-50}
          max={50}
          value={value.lum}
          onChange={(e) => onChange({ ...value, lum: Number(e.target.value) })}
          className="w-full accent-amber-400"
        />
      </div>
    </div>
  );
}

function drawDemoFrame(ctx, w, h, timeSec, showWatermark = true) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#103b35");
  grad.addColorStop(0.55, "#192622");
  grad.addColorStop(1, "#332610");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const baseR = Math.min(w, h) * 0.24;
  const rings = [
    { cx: w * 0.5 + Math.cos(timeSec * 0.9) * 18, cy: h * 0.44 + Math.sin(timeSec * 0.8) * 12, r: baseR * 1.15, alpha: 0.55 },
    { cx: w * 0.54 + Math.cos(timeSec * 0.7 + 1.4) * 20, cy: h * 0.5, r: baseR * 0.95, alpha: 0.45 },
    { cx: w * 0.46 + Math.sin(timeSec * 1.1) * 16, cy: h * 0.56, r: baseR * 0.78, alpha: 0.35 },
  ];
  rings.forEach((ring) => {
    ctx.beginPath();
    ctx.arc(ring.cx, ring.cy, ring.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(45, 212, 191, ${ring.alpha})`;
    ctx.lineWidth = Math.max(2, w * 0.0045);
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = `600 ${Math.max(13, Math.round(w * 0.03))}px Inter, sans-serif`;
  ctx.fillText("DEMO VIDEO PREVIEW", w / 2, h * 0.49);

  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.font = `400 ${Math.max(11, Math.round(w * 0.024))}px Inter, sans-serif`;
  ctx.fillText("Upload MP4/WebM to edit your clip", w / 2, h * 0.545);

  if (showWatermark) {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `800 ${Math.max(22, Math.round(w * 0.056))}px Bebas Neue, Inter, sans-serif`;
    ctx.fillText("LUMACUT STUDIO", w / 2, h * 0.73);
  }
  ctx.restore();
}

function getCssFilterString(photo) {
  const b = 1 + photo.exposure / 120 + photo.shadows / 320 + photo.wheels.midtones.lum / 180;
  const c = 1 + photo.contrast / 120 + photo.clarity / 280 + photo.dehaze / 260;
  const s = 1 + (photo.temp * 0.002) + (photo.wheels.shadows.x + photo.wheels.highlights.x) * 0.08;
  const hue = photo.tint * 0.6 + photo.wheels.midtones.x * 25;
  return `brightness(${Math.max(0.25, b.toFixed(3))}) contrast(${Math.max(0.3, c.toFixed(3))}) saturate(${Math.max(0, s.toFixed(3))}) hue-rotate(${hue.toFixed(1)}deg)`;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export default function LumaCutStudio() {
  const [screen, setScreen] = useState("home");
  const [toast, setToast] = useState("");

  // Photo studio state
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoState, setPhotoState] = useState(defaultPhotoState);
  const [photoTab, setPhotoTab] = useState("light");
  const [customPresets, setCustomPresets] = useState([]);
  const [exportFormat, setExportFormat] = useState("image/png");
  const [showBeforePhoto, setShowBeforePhoto] = useState(false);
  const [photoTextDraft, setPhotoTextDraft] = useState("LumaCut Studio");
  const [photoFont, setPhotoFont] = useState("Bebas Neue");
  const [photoTextColor, setPhotoTextColor] = useState("#f59e0b");
  const [photoTextSize, setPhotoTextSize] = useState(42);
  const [eraserMode, setEraserMode] = useState("magic");
  const [brushSize, setBrushSize] = useState(28);
  const [isErasing, setIsErasing] = useState(false);

  const photoImgRef = useRef(null);
  const photoCanvasRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const photoFileInputRef = useRef(null);

  // Video studio state
  const [clips, setClips] = useState(() => [createDemoClip("clip-1", "Demo Clip 1", 12)]);
  const [activeClipId, setActiveClipId] = useState("clip-1");
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [videoTab, setVideoTab] = useState("trim");
  const [videoRatio, setVideoRatio] = useState("9:16");
  const [showWatermark, setShowWatermark] = useState(true);
  const [videoTexts, setVideoTexts] = useState([]);
  const [videoTextDraft, setVideoTextDraft] = useState("LUMACUT STUDIO");
  const [videoFont, setVideoFont] = useState("Bebas Neue");
  const [videoColor, setVideoColor] = useState("#ffffff");
  const [isRecording, setIsRecording] = useState(false);
  const [exportPreviewUrl, setExportPreviewUrl] = useState(null);

  const videoElRef = useRef(null);
  const videoCanvasRef = useRef(null);
  const chromaWorkRef = useRef(null);
  const videoFileInputRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const rafRef = useRef(null);

  const activeClip = useMemo(
    () => clips.find((c) => c.id === activeClipId) || clips[0],
    [clips, activeClipId]
  );

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + Math.max(0.5, (c.trimEnd ?? c.duration) - (c.trimStart ?? 0)), 0),
    [clips]
  );

  const notify = (msg) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const id = "lumacut-gfonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${GOOGLE_FONTS.map((f) =>
      f.replace(/\s+/g, "+")
    ).join("&family=")}&display=swap`;
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      clips.forEach((c) => {
        if (c.url) URL.revokeObjectURL(c.url);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateActiveClip = (patch) => {
    setClips((prev) =>
      prev.map((c) => (c.id === activeClip.id ? { ...c, ...patch } : c))
    );
  };

  const updateClipWheel = (wheelKey, val) => {
    updateActiveClip({
      wheels: { ...activeClip.wheels, [wheelKey]: val },
    });
  };

  const updateClipChroma = (patch) => {
    updateActiveClip({
      chromaKey: { ...activeClip.chromaKey, ...patch },
    });
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
    maskCanvasRef.current = null;
    setPhotoState(defaultPhotoState());
    notify(`Loaded ${file.name}`);
    e.target.value = "";
  };

  useEffect(() => {
    if (screen !== "photo") return;
    const canvas = photoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const render = () => {
      const img = photoImgRef.current;
      const w = img && img.naturalWidth ? Math.min(1280, img.naturalWidth) : 900;
      const h = img && img.naturalHeight ? Math.round((img.naturalHeight / img.naturalWidth) * w) : 640;
      canvas.width = w;
      canvas.height = h;

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      if (photoState.bgColor) {
        ctx.fillStyle = photoState.bgColor;
        ctx.fillRect(0, 0, w, h);
      }

      if (!showBeforePhoto) {
        ctx.filter = getCssFilterString(photoState);
      }

      ctx.translate(w / 2, h / 2);
      ctx.rotate((photoState.rotation * Math.PI) / 180);
      ctx.scale(photoState.flipH ? -1 : 1, photoState.flipV ? -1 : 1);

      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } else {
        drawDemoFrame(ctx, w, h, 0, false);
      }
      ctx.restore();

      if (!showBeforePhoto && maskCanvasRef.current) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(maskCanvasRef.current, 0, 0, w, h);
        ctx.restore();
      }

      if (!showBeforePhoto && photoState.vignette > 0) {
        const rad = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.72);
        rad.addColorStop(0, "rgba(0,0,0,0)");
        rad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, photoState.vignette / 115)})`);
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
      }

      photoState.texts.forEach((t) => {
        ctx.save();
        ctx.font = `700 ${t.size}px "${t.font}", sans-serif`;
        ctx.fillStyle = t.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.65)";
        ctx.shadowBlur = 8;
        ctx.fillText(t.text, w * t.x, h * t.y);
        ctx.restore();
      });
    };

    render();
  }, [screen, photoUrl, photoState, showBeforePhoto]);

  const ensureMaskCanvas = (w, h) => {
    if (!maskCanvasRef.current) {
      const m = document.createElement("canvas");
      m.width = w;
      m.height = h;
      maskCanvasRef.current = m;
    }
    return maskCanvasRef.current;
  };

  const handlePhotoCanvasPointerDown = (e) => {
    if (photoTab !== "eraser") return;
    const canvas = photoCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const py = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);

    const mask = ensureMaskCanvas(canvas.width, canvas.height);
    const mctx = mask.getContext("2d");

    if (eraserMode === "magic") {
      const ctx = canvas.getContext("2d");
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      const idx = (py * canvas.width + px) * 4;
      const tr = data[idx], tg = data[idx + 1], tb = data[idx + 2];
      const tol = photoState.bgTolerance * 2.2;

      const mImg = mctx.getImageData(0, 0, mask.width, mask.height);
      const mData = mImg.data;
      for (let i = 0; i < data.length; i += 4) {
        const dist = Math.hypot(data[i] - tr, data[i + 1] - tg, data[i + 2] - tb);
        if (dist <= tol) {
          mData[i] = 255;
          mData[i + 1] = 255;
          mData[i + 2] = 255;
          mData[i + 3] = 255;
        }
      }
      mctx.putImageData(mImg, 0, 0);
      setPhotoState((s) => ({ ...s, grain: s.grain }));
      notify("Magic cutout applied");
    } else {
      setIsErasing(true);
      mctx.fillStyle = "#fff";
      mctx.beginPath();
      mctx.arc(px, py, brushSize, 0, Math.PI * 2);
      mctx.fill();
      setPhotoState((s) => ({ ...s, grain: s.grain }));
    }
  };

  const handlePhotoCanvasPointerMove = (e) => {
    if (!isErasing || photoTab !== "eraser" || eraserMode !== "brush") return;
    const canvas = photoCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!canvas || !mask) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const mctx = mask.getContext("2d");
    mctx.fillStyle = "#fff";
    mctx.beginPath();
    mctx.arc(px, py, brushSize, 0, Math.PI * 2);
    mctx.fill();
    setPhotoState((s) => ({ ...s, grain: s.grain }));
  };

  const saveBlobAndroidSafe = async (blob, filename) => {
    const url = URL.createObjectURL(blob);
    setExportPreviewUrl(url);

    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        notify(`Shared ${filename} — choose Save/Gallery if prompted`);
        return;
      }
    } catch {
      // Fallback to anchor download
    }

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify(`Exported ${filename} (check Downloads or long-press preview)`);
  };

  const exportPhoto = async () => {
    const canvas = photoCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const ext = exportFormat === "image/jpeg" ? "jpg" : exportFormat === "image/webp" ? "webp" : "png";
      saveBlobAndroidSafe(blob, `lumacut-photo-${Date.now()}.${ext}`);
    }, exportFormat, 0.92);
  };

  const handleVideoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const newClips = files.map((file, idx) => {
      const url = URL.createObjectURL(file);
      return {
        id: `clip-${Date.now()}-${idx}`,
        name: file.name,
        url,
        isDemo: false,
        duration: 12,
        trimStart: 0,
        trimEnd: 12,
        speed: 1,
        speedCurve: "linear",
        volume: 1,
        muted: false,
        filter: "none",
        brightness: 100,
        contrast: 100,
        saturation: 100,
        transitionIn: "crossfade",
        animation: "none",
        chromaKey: { enabled: false, color: "#22c55e", similarity: 45, smoothness: 15 },
        wheels: { shadows: defaultWheel(), midtones: defaultWheel(), highlights: defaultWheel() },
      };
    });

    setClips((prev) => {
      const withoutPureDemo = prev.length === 1 && prev[0].isDemo ? [] : prev;
      return [...withoutPureDemo, ...newClips];
    });
    setActiveClipId(newClips[0].id);
    setPlayhead(0);
    setIsPlaying(false);
    notify(`Added ${newClips.length} video clip${newClips.length > 1 ? "s" : ""}`);
    e.target.value = "";
  };

  const loadDemoVideo = () => {
    const demo = createDemoClip(`demo-${Date.now()}`, "Demo Clip", 12);
    setClips([demo]);
    setActiveClipId(demo.id);
    setPlayhead(0);
    setIsPlaying(false);
    notify("Loaded LumaCut Demo preview");
  };

  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    if (activeClip?.url && !activeClip.isDemo) {
      vid.src = activeClip.url;
      vid.muted = activeClip.muted;
      vid.volume = activeClip.volume;
      vid.load();
    } else {
      vid.removeAttribute("src");
    }
  }, [activeClip?.id, activeClip?.url, activeClip?.isDemo]);

  useEffect(() => {
    if (screen !== "video") return;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const canvas = videoCanvasRef.current;
      const vid = videoElRef.current;
      const clip = activeClip;

      let currentPlayhead = playhead;
      if (isPlaying && clip) {
        const clipLen = Math.max(0.5, (clip.trimEnd ?? clip.duration) - (clip.trimStart ?? 0));
        const curve = SPEED_CURVES[clip.speedCurve] || SPEED_CURVES.linear;
        const ratioPos = Math.min(4, Math.floor((currentPlayhead / clipLen) * curve.points.length));
        const curveMult = curve.points[ratioPos] || 1;
        const effectiveSpeed = clip.speed * curveMult;

        if (!clip.isDemo && vid && vid.readyState >= 2) {
          vid.playbackRate = Math.max(0.25, Math.min(4, effectiveSpeed));
          if (vid.paused) vid.play().catch(() => {});
          currentPlayhead = Math.max(0, vid.currentTime - (clip.trimStart || 0));
          if (vid.currentTime >= (clip.trimEnd || clip.duration || 12)) {
            const nextIdx = clips.findIndex((c) => c.id === clip.id) + 1;
            if (nextIdx < clips.length) {
              const next = clips[nextIdx];
              setActiveClipId(next.id);
              vid.currentTime = next.trimStart || 0;
              currentPlayhead = 0;
            } else {
              vid.pause();
              setIsPlaying(false);
            }
          }
        } else {
          currentPlayhead += dt * effectiveSpeed;
          if (currentPlayhead >= clipLen) {
            const nextIdx = clips.findIndex((c) => c.id === clip.id) + 1;
            if (nextIdx < clips.length) {
              const next = clips[nextIdx];
              setActiveClipId(next.id);
              currentPlayhead = 0;
            } else {
              setIsPlaying(false);
              currentPlayhead = 0;
            }
          }
        }
        setPlayhead(currentPlayhead);
      } else if (vid && !vid.paused) {
        vid.pause();
      }

      if (canvas && clip) {
        const ctx = canvas.getContext("2d");
        const w = videoRatio === "16:9" ? 960 : videoRatio === "1:1" ? 720 : 540;
        const h = videoRatio === "16:9" ? 540 : videoRatio === "1:1" ? 720 : 960;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        ctx.fillStyle = "#0b0d10";
        ctx.fillRect(0, 0, w, h);

        const wheelHue = clip.wheels.midtones.x * 25;
        const wheelLum = clip.wheels.midtones.lum / 180;
        const filterMap = {
          none: "",
          vivid: "saturate(1.45) contrast(1.12)",
          cinematic: "contrast(1.22) saturate(0.82) sepia(0.16)",
          noir: "grayscale(1) contrast(1.3)",
          warm: "sepia(0.32) saturate(1.25)",
        };
        const baseFilter = `${filterMap[clip.filter] || ""} brightness(${
          (clip.brightness / 100) + wheelLum
        }) contrast(${clip.contrast / 100}) saturate(${clip.saturation / 100}) hue-rotate(${wheelHue}deg)`.trim();

        ctx.save();
        ctx.filter = baseFilter;

        if (!clip.isDemo && vid && vid.readyState >= 2) {
          const scale = Math.min(w / (vid.videoWidth || w), h / (vid.videoHeight || h));
          const dw = (vid.videoWidth || w) * scale;
          const dh = (vid.videoHeight || h) * scale;
          const dx = (w - dw) / 2;
          const dy = (h - dh) / 2;

          if (clip.chromaKey?.enabled) {
            if (!chromaWorkRef.current) chromaWorkRef.current = document.createElement("canvas");
            const work = chromaWorkRef.current;
            work.width = Math.max(1, Math.round(dw));
            work.height = Math.max(1, Math.round(dh));
            const wctx = work.getContext("2d");
            wctx.drawImage(vid, 0, 0, work.width, work.height);
            const frame = wctx.getImageData(0, 0, work.width, work.height);
            const d = frame.data;
            const keyRgb = hexToRgb(clip.chromaKey.color);
            const threshold = clip.chromaKey.similarity * 2.2;
            const feather = Math.max(8, clip.chromaKey.smoothness * 2.5);

            for (let i = 0; i < d.length; i += 4) {
              const dist = Math.hypot(d[i] - keyRgb.r, d[i + 1] - keyRgb.g, d[i + 2] - keyRgb.b);
              if (dist < threshold) {
                d[i + 3] = 0;
              } else if (dist < threshold + feather) {
                d[i + 3] = Math.round(((dist - threshold) / feather) * d[i + 3]);
              }
            }
            wctx.putImageData(frame, 0, 0);
            ctx.drawImage(work, dx, dy);
          } else {
            ctx.drawImage(vid, dx, dy, dw, dh);
          }
        } else {
          drawDemoFrame(ctx, w, h, currentPlayhead, showWatermark);
        }
        ctx.restore();

        if (clip.transitionIn === "crossfade" && currentPlayhead < 0.6) {
          const alpha = 1 - currentPlayhead / 0.6;
          ctx.fillStyle = `rgba(11,13,16,${alpha * 0.7})`;
          ctx.fillRect(0, 0, w, h);
        } else if (clip.transitionIn === "dip-black" && currentPlayhead < 0.45) {
          ctx.fillStyle = `rgba(0,0,0,${1 - currentPlayhead / 0.45})`;
          ctx.fillRect(0, 0, w, h);
        }

        videoTexts.forEach((t) => {
          ctx.save();
          ctx.font = `800 ${Math.round(w * 0.06)}px "${t.font}", sans-serif`;
          ctx.fillStyle = t.color;
          ctx.textAlign = "center";
          ctx.shadowColor = "rgba(0,0,0,0.7)";
          ctx.shadowBlur = 10;
          ctx.fillText(t.text, w * t.x, h * t.y);
          ctx.restore();
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [screen, isPlaying, playhead, activeClip, clips, videoRatio, showWatermark, videoTexts]);

  const splitActiveClip = () => {
    const start = activeClip.trimStart || 0;
    const end = activeClip.trimEnd || activeClip.duration || 12;
    const splitAt = start + playhead;
    if (splitAt <= start + 0.4 || splitAt >= end - 0.4) {
      notify("Move playhead inside the clip to split");
      return;
    }
    const first = { ...activeClip, trimEnd: splitAt };
    const second = {
      ...activeClip,
      id: `clip-${Date.now()}`,
      name: `${activeClip.name} (part 2)`,
      trimStart: splitAt,
      trimEnd: end,
      transitionIn: "crossfade",
    };
    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === activeClip.id);
      const copy = [...prev];
      copy.splice(idx, 1, first, second);
      return copy;
    });
    setActiveClipId(second.id);
    setPlayhead(0);
    notify("Clip split into two segments");
  };

  const moveClip = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= clips.length) return;
    setClips((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const deleteClip = (id) => {
    if (clips.length <= 1) {
      notify("Keep at least one clip in the timeline");
      return;
    }
    const remaining = clips.filter((c) => c.id !== id);
    setClips(remaining);
    if (activeClipId === id) setActiveClipId(remaining[0].id);
  };

  const exportVideo = () => {
    const canvas = videoCanvasRef.current;
    if (!canvas || typeof canvas.captureStream !== "function") {
      notify("Video recording not supported in this browser");
      return;
    }
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      return;
    }

    const stream = canvas.captureStream(24);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    chunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      setIsRecording(false);
      setIsPlaying(false);
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      saveBlobAndroidSafe(blob, `lumacut-video-${Date.now()}.webm`);
    };

    recorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);
    setPlayhead(0);
    setIsPlaying(true);
    notify("Recording export… tap Export again to finish");
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-zinc-100 flex flex-col">
      <input
        ref={photoFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />
      <input
        ref={videoFileInputRef}
        type="file"
        accept="video/*,.mp4,.mov,.webm,.3gp"
        multiple
        className="hidden"
        onChange={handleVideoUpload}
      />
      <video
        ref={videoElRef}
        playsInline
        preload="auto"
        className="hidden"
        onLoadedMetadata={(e) => {
          const dur = Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0
            ? Number(e.currentTarget.duration.toFixed(1))
            : 12;
          updateActiveClip({ duration: dur, trimEnd: dur });
        }}
      />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-amber-400/50 text-amber-200 text-xs px-4 py-2 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {screen === "home" && (
        <div className="max-w-xl w-full mx-auto p-5 flex-1 flex flex-col justify-center gap-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
              Offline-First Creative Suite
            </p>
            <h1 className="text-3xl font-black tracking-tight">LumaCut Studio</h1>
            <p className="text-sm text-zinc-400">
              Lightroom-grade photo grading & CapCut-style multi-clip video editing.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setScreen("photo")}
              className="text-left p-5 rounded-2xl bg-[#14171d] border border-white/10 hover:border-amber-400/60 transition"
            >
              <div className="text-amber-400 text-xs font-semibold uppercase mb-1">Photo Studio</div>
              <div className="text-lg font-bold">Lightroom Mode</div>
              <p className="text-xs text-zinc-400 mt-1">
                3-way color wheels, 8-channel HSL, magic/brush eraser, presets & PNG/JPG/WebP export.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setScreen("video")}
              className="text-left p-5 rounded-2xl bg-[#14171d] border border-white/10 hover:border-amber-400/60 transition"
            >
              <div className="text-teal-400 text-xs font-semibold uppercase mb-1">Video Studio</div>
              <div className="text-lg font-bold">CapCut Mode</div>
              <p className="text-xs text-zinc-400 mt-1">
                Multi-clip timeline, split, speed curves, chroma key green-screen, wheels & export.
              </p>
            </button>
          </div>
        </div>
      )}

      {screen === "photo" && (
        <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col p-3 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#14171d] border border-white/10 rounded-xl px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScreen("home")}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs"
              >
                ← Home
              </button>
              <span className="font-bold text-sm text-amber-400">Photo Studio</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => setShowBeforePhoto(true)}
                onPointerUp={() => setShowBeforePhoto(false)}
                onPointerLeave={() => setShowBeforePhoto(false)}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 text-xs"
              >
                Hold Before
              </button>
              <button
                type="button"
                onClick={() => photoFileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium"
              >
                ↑ Photo
              </button>
              <button
                type="button"
                onClick={exportPhoto}
                className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold text-xs"
              >
                ↓ Export
              </button>
            </div>
          </div>

          {photoUrl && (
            <img
              ref={photoImgRef}
              src={photoUrl}
              alt="Source"
              className="hidden"
              onLoad={() => setPhotoState((s) => ({ ...s, grain: s.grain }))}
            />
          )}

          <div className="bg-[#111419] border border-white/10 rounded-2xl p-2 flex items-center justify-center min-h-[260px]">
            <canvas
              ref={photoCanvasRef}
              onPointerDown={handlePhotoCanvasPointerDown}
              onPointerMove={handlePhotoCanvasPointerMove}
              onPointerUp={() => setIsErasing(false)}
              className="max-h-[46vh] w-auto rounded-xl touch-none"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {["light", "color", "wheels", "hsl", "effects", "presets", "eraser", "crop", "text"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPhotoTab(t)}
                className={`px-3 py-1.5 rounded-lg text-xs capitalize whitespace-nowrap ${
                  photoTab === t ? "bg-amber-400 text-black font-semibold" : "bg-[#15181e] text-zinc-300"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="bg-[#14171d] border border-white/10 rounded-xl p-3 space-y-3">
            {photoTab === "light" && (
              <div className="grid sm:grid-cols-2 gap-3">
                {["exposure", "contrast", "highlights", "shadows", "whites", "blacks"].map((k) => (
                  <label key={k} className="text-xs text-zinc-300">
                    <div className="flex justify-between capitalize mb-1">
                      <span>{k}</span>
                      <span>{photoState[k]}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={photoState[k]}
                      onChange={(e) => setPhotoState((s) => ({ ...s, [k]: Number(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            )}

            {photoTab === "color" && (
              <div className="grid sm:grid-cols-2 gap-3">
                {["temp", "tint"].map((k) => (
                  <label key={k} className="text-xs text-zinc-300">
                    <div className="flex justify-between capitalize mb-1">
                      <span>{k}</span>
                      <span>{photoState[k]}</span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={photoState[k]}
                      onChange={(e) => setPhotoState((s) => ({ ...s, [k]: Number(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            )}

            {photoTab === "wheels" && (
              <div className="grid grid-cols-3 gap-2">
                {["shadows", "midtones", "highlights"].map((wKey) => (
                  <ColorWheel
                    key={wKey}
                    label={wKey[0].toUpperCase() + wKey.slice(1)}
                    value={photoState.wheels[wKey]}
                    onChange={(val) =>
                      setPhotoState((s) => ({
                        ...s,
                        wheels: { ...s.wheels, [wKey]: val },
                      }))
                    }
                  />
                ))}
              </div>
            )}

            {photoTab === "hsl" && (
              <div className="grid sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {HSL_CHANNELS.map((ch) => (
                  <div key={ch} className="bg-[#0e1116] p-2 rounded-lg border border-white/5 space-y-1">
                    <div className="text-xs font-medium text-amber-300">{ch}</div>
                    {["h", "s", "l"].map((axis) => (
                      <label key={axis} className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span className="uppercase w-3">{axis}</span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          value={photoState.hsl[ch][axis]}
                          onChange={(e) =>
                            setPhotoState((s) => ({
                              ...s,
                              hsl: {
                                ...s.hsl,
                                [ch]: { ...s.hsl[ch], [axis]: Number(e.target.value) },
                              },
                            }))
                          }
                          className="flex-1 accent-amber-400"
                        />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {photoTab === "effects" && (
              <div className="grid sm:grid-cols-2 gap-3">
                {["clarity", "dehaze", "vignette", "grain", "sharpen"].map((k) => (
                  <label key={k} className="text-xs text-zinc-300">
                    <div className="flex justify-between capitalize mb-1">
                      <span>{k}</span>
                      <span>{photoState[k]}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={photoState[k]}
                      onChange={(e) => setPhotoState((s) => ({ ...s, [k]: Number(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                ))}
              </div>
            )}

            {photoTab === "presets" && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {[...PHOTO_PRESETS, ...customPresets].map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setPhotoState((s) => ({ ...s, ...p }))}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-amber-400 hover:text-black text-xs"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const name = `Custom ${customPresets.length + 1}`;
                    setCustomPresets((prev) => [...prev, { ...photoState, name }]);
                    notify(`Saved ${name}`);
                  }}
                  className="text-xs text-amber-400 hover:underline"
                >
                  + Save current adjustments as preset
                </button>
              </div>
            )}

            {photoTab === "eraser" && (
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEraserMode("magic")}
                    className={`px-3 py-1.5 rounded-lg ${
                      eraserMode === "magic" ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                    }`}
                  >
                    Magic Cutout (Tap photo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setEraserMode("brush")}
                    className={`px-3 py-1.5 rounded-lg ${
                      eraserMode === "brush" ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                    }`}
                  >
                    Manual Brush
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      maskCanvasRef.current = null;
                      setPhotoState((s) => ({ ...s, bgColor: "", grain: s.grain }));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/5 text-zinc-300"
                  >
                    Clear Mask
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label>
                    <div className="flex justify-between mb-1">
                      <span>Tolerance</span>
                      <span>{photoState.bgTolerance}</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={photoState.bgTolerance}
                      onChange={(e) => setPhotoState((s) => ({ ...s, bgTolerance: Number(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label>
                    <div className="flex justify-between mb-1">
                      <span>Brush Size</span>
                      <span>{brushSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={8}
                      max={80}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span>Replacement BG:</span>
                  {["", "#000000", "#ffffff", "#10b981", "#f59e0b"].map((c) => (
                    <button
                      key={c || "transparent"}
                      type="button"
                      onClick={() => setPhotoState((s) => ({ ...s, bgColor: c }))}
                      className="px-2 py-1 rounded border border-white/15 text-[11px]"
                      style={{ backgroundColor: c || "#15181e", color: c === "#ffffff" ? "#000" : "#fff" }}
                    >
                      {c ? c : "None"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {photoTab === "crop" && (
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPhotoState((s) => ({ ...s, rotation: (s.rotation + 90) % 360 }))}
                  className="px-3 py-1.5 rounded-lg bg-white/10"
                >
                  Rotate 90° ({photoState.rotation}°)
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoState((s) => ({ ...s, flipH: !s.flipH }))}
                  className="px-3 py-1.5 rounded-lg bg-white/10"
                >
                  Flip H
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoState((s) => ({ ...s, flipV: !s.flipV }))}
                  className="px-3 py-1.5 rounded-lg bg-white/10"
                >
                  Flip V
                </button>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0e1116] border border-white/15"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
            )}

            {photoTab === "text" && (
              <div className="flex flex-wrap gap-2 items-center text-xs">
                <input
                  value={photoTextDraft}
                  onChange={(e) => setPhotoTextDraft(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#0e1116] border border-white/15 flex-1 min-w-[140px]"
                />
                <select
                  value={photoFont}
                  onChange={(e) => setPhotoFont(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0e1116] border border-white/15"
                >
                  {GOOGLE_FONTS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <input
                  type="color"
                  value={photoTextColor}
                  onChange={(e) => setPhotoTextColor(e.target.value)}
                  className="w-8 h-8 rounded bg-transparent"
                />
                <input
                  type="number"
                  min={16}
                  max={140}
                  value={photoTextSize}
                  onChange={(e) => setPhotoTextSize(Number(e.target.value))}
                  className="w-16 px-2 py-1.5 rounded-lg bg-[#0e1116] border border-white/15"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPhotoState((s) => ({
                      ...s,
                      texts: [
                        ...s.texts,
                        {
                          id: Date.now(),
                          text: photoTextDraft,
                          font: photoFont,
                          color: photoTextColor,
                          size: photoTextSize,
                          x: 0.5,
                          y: 0.82,
                        },
                      ],
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold"
                >
                  Add Text
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {screen === "video" && (
        <div className="max-w-xl w-full mx-auto flex-1 flex flex-col p-3 gap-3">
          <div className="flex items-center justify-between gap-2 bg-[#14171d] border border-white/10 rounded-xl px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScreen("home")}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs"
              >
                ← Home
              </button>
              <span className="font-bold text-sm text-amber-400">Video Studio</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadDemoVideo}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-400/30 text-xs font-medium"
              >
                Demo
              </button>
              <button
                type="button"
                onClick={() => videoFileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium"
              >
                ↑ Clip
              </button>
              <button
                type="button"
                onClick={exportVideo}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  isRecording ? "bg-rose-500 text-white" : "bg-amber-400 text-black"
                }`}
              >
                {isRecording ? "Stop" : "↓ Export"}
              </button>
            </div>
          </div>

          <div className="bg-[#111419] border border-white/10 rounded-2xl p-2 flex items-center justify-center">
            <canvas
              ref={videoCanvasRef}
              className="max-h-[40vh] w-auto rounded-xl bg-black"
            />
          </div>

          <div className="flex items-center gap-3 bg-[#14171d] border border-white/10 rounded-xl px-3 py-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="w-9 h-9 rounded-full bg-amber-400 text-black font-bold flex items-center justify-center shrink-0"
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>
            <span className="text-xs font-mono text-zinc-300">{formatTime(playhead)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(0.5, (activeClip?.trimEnd ?? 12) - (activeClip?.trimStart ?? 0))}
              step={0.1}
              value={playhead}
              onChange={(e) => {
                const val = Number(e.target.value);
                setPlayhead(val);
                if (videoElRef.current && !activeClip?.isDemo) {
                  videoElRef.current.currentTime = (activeClip?.trimStart || 0) + val;
                }
              }}
              className="flex-1 accent-amber-400"
            />
            <span className="text-xs font-mono text-zinc-400">{formatTime(totalDuration)}</span>
          </div>

          <div className="bg-[#14171d] border border-white/10 rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300 font-medium">Timeline ({clips.length} clips)</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={splitActiveClip}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-amber-300"
                >
                  ✂ Split
                </button>
                <button
                  type="button"
                  onClick={() => videoFileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15"
                >
                  + Add Clip
                </button>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {clips.map((c, idx) => (
                <div
                  key={c.id}
                  onClick={() => {
                    setActiveClipId(c.id);
                    setPlayhead(0);
                  }}
                  className={`min-w-[132px] p-2 rounded-lg border cursor-pointer text-xs space-y-1 ${
                    c.id === activeClip?.id
                      ? "bg-amber-400/15 border-amber-400"
                      : "bg-[#0e1116] border-white/10"
                  }`}
                >
                  <div className="font-semibold truncate">{c.name}</div>
                  <div className="text-[10px] text-zinc-400">
                    {((c.trimEnd ?? c.duration) - (c.trimStart ?? 0)).toFixed(1)}s · {c.speed}x · {c.transitionIn}
                  </div>
                  <div className="flex gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveClip(idx, -1);
                      }}
                      className="px-1.5 py-0.5 rounded bg-white/10 text-[10px]"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveClip(idx, 1);
                      }}
                      className="px-1.5 py-0.5 rounded bg-white/10 text-[10px]"
                    >
                      ▶
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteClip(c.id);
                      }}
                      className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] ml-auto"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {[
              ["trim", "Edit / Trim"],
              ["curves", "Speed Curves"],
              ["color", "Color Wheels"],
              ["chroma", "Chroma Key"],
              ["filter", "Filters"],
              ["ratio", "Ratio"],
              ["text", "Text"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setVideoTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${
                  videoTab === id ? "bg-amber-400 text-black font-semibold" : "bg-[#15181e] text-zinc-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeClip && (
            <div className="bg-[#14171d] border border-white/10 rounded-xl p-3 space-y-3 text-xs">
              {videoTab === "trim" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      <div className="flex justify-between mb-1">
                        <span>Trim Start</span>
                        <span>{activeClip.trimStart.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0.5, activeClip.trimEnd - 0.5)}
                        step={0.1}
                        value={activeClip.trimStart}
                        onChange={(e) => updateActiveClip({ trimStart: Number(e.target.value) })}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label>
                      <div className="flex justify-between mb-1">
                        <span>Trim End</span>
                        <span>{activeClip.trimEnd.toFixed(1)}s</span>
                      </div>
                      <input
                        type="range"
                        min={Math.min(activeClip.duration, activeClip.trimStart + 0.5)}
                        max={activeClip.duration}
                        step={0.1}
                        value={activeClip.trimEnd}
                        onChange={(e) => updateActiveClip({ trimEnd: Number(e.target.value) })}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2, 3].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => updateActiveClip({ speed: spd })}
                        className={`px-2.5 py-1 rounded-lg ${
                          activeClip.speed === spd ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span>Transition In:</span>
                    {TRANSITIONS.map((tr) => (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => updateActiveClip({ transitionIn: tr })}
                        className={`px-2 py-1 rounded ${
                          activeClip.transitionIn === tr ? "bg-teal-400 text-black font-semibold" : "bg-white/10"
                        }`}
                      >
                        {tr}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updateActiveClip({ muted: !activeClip.muted })}
                      className="px-2.5 py-1 rounded bg-white/10"
                    >
                      {activeClip.muted ? "Muted" : "Audio"}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={activeClip.volume}
                      onChange={(e) => updateActiveClip({ volume: Number(e.target.value) })}
                      className="flex-1 accent-amber-400"
                    />
                  </label>
                </>
              )}

              {videoTab === "curves" && (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(SPEED_CURVES).map(([key, cfg]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateActiveClip({ speedCurve: key })}
                      className={`px-3 py-1.5 rounded-lg ${
                        activeClip.speedCurve === key ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  ))}
                </div>
              )}

              {videoTab === "color" && (
                <div className="grid grid-cols-3 gap-2">
                  {["shadows", "midtones", "highlights"].map((wKey) => (
                    <ColorWheel
                      key={wKey}
                      label={wKey[0].toUpperCase() + wKey.slice(1)}
                      value={activeClip.wheels[wKey]}
                      onChange={(val) => updateClipWheel(wKey, val)}
                    />
                  ))}
                </div>
              )}

              {videoTab === "chroma" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        checked={activeClip.chromaKey.enabled}
                        onChange={(e) => updateClipChroma({ enabled: e.target.checked })}
                      />
                      Enable Chroma Key (Green Screen)
                    </label>
                    <input
                      type="color"
                      value={activeClip.chromaKey.color}
                      onChange={(e) => updateClipChroma({ color: e.target.value })}
                      className="w-8 h-8 rounded bg-transparent"
                    />
                  </div>
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>Similarity</span>
                      <span>{activeClip.chromaKey.similarity}</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={activeClip.chromaKey.similarity}
                      onChange={(e) => updateClipChroma({ similarity: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between mb-1">
                      <span>Edge Feather</span>
                      <span>{activeClip.chromaKey.smoothness}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={activeClip.chromaKey.smoothness}
                      onChange={(e) => updateClipChroma({ smoothness: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>
              )}

              {videoTab === "filter" && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2">
                    {["none", "vivid", "cinematic", "noir", "warm"].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => updateActiveClip({ filter: f })}
                        className={`px-3 py-1.5 rounded-lg capitalize ${
                          activeClip.filter === f ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ANIMATIONS.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => updateActiveClip({ animation: a })}
                        className={`px-2 py-1 rounded ${
                          activeClip.animation === a ? "bg-teal-400 text-black font-semibold" : "bg-white/10"
                        }`}
                      >
                        Anim: {a}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {videoTab === "ratio" && (
                <div className="flex flex-wrap items-center gap-2">
                  {["9:16", "1:1", "16:9"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setVideoRatio(r)}
                      className={`px-3 py-1.5 rounded-lg ${
                        videoRatio === r ? "bg-amber-400 text-black font-semibold" : "bg-white/10"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                  <label className="flex items-center gap-2 ml-auto">
                    <input
                      type="checkbox"
                      checked={showWatermark}
                      onChange={(e) => setShowWatermark(e.target.checked)}
                    />
                    Demo Watermark
                  </label>
                </div>
              )}

              {videoTab === "text" && (
                <div className="flex flex-wrap gap-2">
                  <input
                    value={videoTextDraft}
                    onChange={(e) => setVideoTextDraft(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#0e1116] border border-white/15 flex-1"
                  />
                  <select
                    value={videoFont}
                    onChange={(e) => setVideoFont(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0e1116] border border-white/15"
                  >
                    {GOOGLE_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <input
                    type="color"
                    value={videoColor}
                    onChange={(e) => setVideoColor(e.target.value)}
                    className="w-8 h-8 rounded bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVideoTexts((prev) => [
                        ...prev,
                        { id: Date.now(), text: videoTextDraft, font: videoFont, color: videoColor, x: 0.5, y: 0.78 },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-semibold"
                  >
                    Add
                  </button>
                </div>
              )}
            </div>
          )}

          {exportPreviewUrl && (
            <div className="bg-[#14171d] border border-white/10 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <span className="text-zinc-300">Last export ready</span>
              <a
                href={exportPreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-amber-400 underline"
              >
                Open / Long-press to Save
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
