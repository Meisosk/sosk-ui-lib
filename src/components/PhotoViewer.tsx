import { useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import {
  Box,
  Dialog,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import CloseIcon from "@mui/icons-material/Close";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

type Point = { x: number; y: number };
type View = { scale: number; x: number; y: number };

const MAX = 3;
const DOUBLE_TAP = 1.8;
const WHEEL_ZOOM = 0.002;
const REST: View = { scale: 1, x: 0, y: 0 };

const buttonSx = {
  width: 44,
  height: 44,
  color: "#fff",
  bgcolor: "rgba(255, 255, 255, 0.14)",
  "&:hover": { bgcolor: "rgba(255, 255, 255, 0.24)" },
  "&.Mui-disabled": { color: "rgba(255, 255, 255, 0.35)" },
  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 },
} as const;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface PhotoViewerProps {
  open: boolean;
  photos: string[];
  index: number;
  name: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  background?: string;
}

export function PhotoViewer(props: PhotoViewerProps) {
  const {
    open,
    photos,
    index,
    name,
    onIndexChange,
    onClose,
    background = "grey.900",
  } = props;
  const touch = useMediaQuery("(hover: none)", { noSsr: true });
  const [view, setView] = useState<View>(REST);
  const [swipe, setSwipe] = useState(0);
  const [moving, setMoving] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const origin = useRef<{ view: View; at: Point; gap: number } | null>(null);
  const lastTap = useRef<{ time: number; at: Point } | null>(null);
  const several = photos.length > 1;

  const clamp = (next: View): View => {
    const box = stage.current;
    if (!box || next.scale <= 1.01) return REST;
    const width = photo.current?.naturalWidth || 1;
    const height = photo.current?.naturalHeight || 1;
    const size =
      Math.min(box.clientWidth / width, box.clientHeight / height) * next.scale;
    const maxX = Math.max(0, (width * size - box.clientWidth) / 2);
    const maxY = Math.max(0, (height * size - box.clientHeight) / 2);
    return {
      scale: next.scale,
      x: Math.min(maxX, Math.max(-maxX, next.x)),
      y: Math.min(maxY, Math.max(-maxY, next.y)),
    };
  };

  const fromCentre = (e: { clientX: number; clientY: number }): Point => {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: e.clientX - box.left - box.width / 2,
      y: e.clientY - box.top - box.height / 2,
    };
  };

  const zoomFrom = (from: View, wanted: number, at: Point, to: Point = at) => {
    const scale = Math.min(MAX, Math.max(1, wanted));
    const ratio = scale / from.scale;
    return clamp({
      scale,
      x: to.x - (at.x - from.x) * ratio,
      y: to.y - (at.y - from.y) * ratio,
    });
  };

  const zoomBy = (factor: number) =>
    setView((v) => zoomFrom(v, v.scale * factor, { x: 0, y: 0 }));

  const show = (next: number) => {
    setView(REST);
    onIndexChange((next + photos.length) % photos.length);
  };

  const close = () => {
    pointers.current.clear();
    origin.current = null;
    setMoving(false);
    setSwipe(0);
    setView(REST);
    onClose();
  };

  const begin = () => {
    const [a, b] = [...pointers.current.values()];
    if (!a) {
      origin.current = null;
      return;
    }
    origin.current = {
      view,
      at: b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a,
      gap: b ? distance(a, b) : 0,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, fromCentre(e));
    setMoving(true);
    setSwipe(0);
    begin();
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId) || !origin.current) return;
    pointers.current.set(e.pointerId, fromCentre(e));
    const [a, b] = [...pointers.current.values()];
    const { view: from, at, gap } = origin.current;
    if (b) {
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      setView(zoomFrom(from, (from.scale * distance(a, b)) / Math.max(gap, 1), at, middle));
    } else if (from.scale > 1) {
      setView(clamp({ ...from, x: from.x + a.x - at.x, y: from.y + a.y - at.y }));
    } else if (several) {
      setSwipe(a.x - at.x);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const at = fromCentre(e);
    const from = origin.current;
    const wasPinch = pointers.current.size > 1;
    pointers.current.delete(e.pointerId);
    begin();
    if (pointers.current.size) return;
    setMoving(false);
    setSwipe(0);
    if (wasPinch || !from || e.type === "pointercancel") return;
    const dx = at.x - from.at.x;
    if (distance(at, from.at) < 8) {
      const now = performance.now();
      const last = lastTap.current;
      if (last && now - last.time < 350 && distance(last.at, at) < 30) {
        lastTap.current = null;
        setView((v) => (v.scale > 1 ? REST : zoomFrom(v, DOUBLE_TAP, at)));
      } else {
        lastTap.current = { time: now, at };
      }
    } else if (from.view.scale <= 1 && several && Math.abs(dx) > 50) {
      show(index + (dx < 0 ? 1 : -1));
    }
  };

  const handleWheel = (e: WheelEvent) => {
    const at = fromCentre(e);
    const factor = Math.exp(-e.deltaY * WHEEL_ZOOM);
    setView((v) => zoomFrom(v, v.scale * factor, at));
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (several && e.key === "ArrowLeft") show(index - 1);
    if (several && e.key === "ArrowRight") show(index + 1);
    if (e.key === "+" || e.key === "=") zoomBy(1.5);
    if (e.key === "-") zoomBy(1 / 1.5);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      onKeyDown={handleKeyDown}
      fullScreen
      aria-label={`Larger photos of ${name}`}
      slotProps={{
        paper: {
          sx: {
            bgcolor: background,
            backgroundImage: "none",
            color: "#fff",
            overflow: "hidden",
          },
        },
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", p: 1.5 }}
      >
        <Typography aria-live="polite" sx={{ fontWeight: 600, pl: 0.5 }}>
          {several ? `${index + 1} of ${photos.length}` : name}
        </Typography>
        <IconButton autoFocus aria-label="Close" onClick={close} sx={buttonSx}>
          <CloseIcon />
        </IconButton>
      </Stack>

      <Box sx={{ position: "relative", flex: 1, minHeight: 0 }}>
        <Box
          ref={stage}
          data-testid="viewer-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          sx={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            touchAction: "none",
            userSelect: "none",
            cursor: view.scale > 1 ? "grab" : "default",
          }}
        >
          <Box
            component="img"
            ref={photo}
            data-testid="viewer-photo"
            src={photos[index]}
            alt={several ? `${name}, photo ${index + 1} of ${photos.length}` : name}
            draggable={false}
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              transform: `translate(${view.x + swipe}px, ${view.y}px) scale(${view.scale})`,
              transition: moving ? "none" : "transform 0.2s ease",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          />
        </Box>
        {several && !touch && (
          <>
            <IconButton
              aria-label="Previous photo"
              onClick={() => show(index - 1)}
              sx={{ ...buttonSx, position: "absolute", left: 16, top: "calc(50% - 22px)" }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              aria-label="Next photo"
              onClick={() => show(index + 1)}
              sx={{ ...buttonSx, position: "absolute", right: 16, top: "calc(50% - 22px)" }}
            >
              <ChevronRightIcon />
            </IconButton>
          </>
        )}
      </Box>

      <Stack spacing={1} sx={{ alignItems: "center", p: 1.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <IconButton
            aria-label="Zoom out"
            onClick={() => zoomBy(1 / 1.5)}
            disabled={view.scale <= 1}
            sx={buttonSx}
          >
            <RemoveIcon />
          </IconButton>
          <Typography data-testid="zoom-level" sx={{ minWidth: 48, textAlign: "center" }}>
            {Math.round(view.scale * 100)}%
          </Typography>
          <IconButton
            aria-label="Zoom in"
            onClick={() => zoomBy(1.5)}
            disabled={view.scale >= MAX}
            sx={buttonSx}
          >
            <AddIcon />
          </IconButton>
        </Stack>
        <Typography variant="body2" sx={{ color: "rgba(255, 255, 255, 0.78)" }}>
          {touch
            ? `Pinch or double-tap to zoom${several ? ", swipe for more" : ""}`
            : "Scroll or double-click to zoom, drag to move"}
        </Typography>
      </Stack>
    </Dialog>
  );
}

export default PhotoViewer;
