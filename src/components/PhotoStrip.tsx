import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Box, ButtonBase, Stack } from "@mui/material";

const HOLD_MS = 250;

type Point = { x: number; y: number };
type Drag = { from: number; to: number; dx: number; dy: number; slots: Point[] };

interface PhotoStripProps {
  photos: string[];
  index: number;
  mainUrl?: string;
  onSelect: (index: number) => void;
  onMove?: (from: number, to: number) => void;
}

export function PhotoStrip(props: PhotoStripProps) {
  const { photos, index, mainUrl, onSelect, onMove } = props;
  const sortable = !!onMove;
  const helpId = useId();
  const strip = useRef<HTMLDivElement>(null);
  const press = useRef<{ from: number; at: Point; id: number; hold?: number } | null>(null);
  const active = useRef(false);
  const dragged = useRef(false);
  const refocus = useRef<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  useEffect(() => {
    const box = strip.current;
    const stopScroll = (e: TouchEvent) => {
      if (active.current) e.preventDefault();
    };
    box?.addEventListener("touchmove", stopScroll, { passive: false });
    return () => box?.removeEventListener("touchmove", stopScroll);
  }, []);

  useLayoutEffect(() => {
    if (refocus.current === null) return;
    (strip.current?.children[refocus.current] as HTMLElement | undefined)?.focus();
    refocus.current = null;
  }, [photos]);

  const lift = () => {
    const start = press.current;
    if (!start || !strip.current) return;
    const slots = [...strip.current.children].map((child) => {
      const box = child.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
    active.current = true;
    dragged.current = true;
    strip.current.setPointerCapture(start.id);
    setDrag({ from: start.from, to: start.from, dx: 0, dy: 0, slots });
  };

  const release = () => {
    clearTimeout(press.current?.hold);
    press.current = null;
    active.current = false;
    setDrag(null);
  };

  const handlePointerDown = (from: number) => (e: PointerEvent) => {
    dragged.current = false;
    if (!sortable || e.button !== 0 || !e.isPrimary) return;
    press.current = {
      from,
      at: { x: e.clientX, y: e.clientY },
      id: e.pointerId,
      hold: e.pointerType === "mouse" ? undefined : window.setTimeout(lift, HOLD_MS),
    };
  };

  const handlePointerMove = (e: PointerEvent) => {
    const start = press.current;
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.at.x;
    const dy = e.clientY - start.at.y;
    if (!active.current) {
      if (Math.hypot(dx, dy) < 6) return;
      if (e.pointerType !== "mouse") return release();
      lift();
    }
    setDrag((lifted) => {
      if (!lifted) return lifted;
      const home = lifted.slots[lifted.from];
      const gaps = lifted.slots.map((slot) =>
        Math.hypot(slot.x - home.x - dx, slot.y - home.y - dy)
      );
      return { ...lifted, to: gaps.indexOf(Math.min(...gaps)), dx, dy };
    });
  };

  const handlePointerUp = () => {
    if (drag && drag.from !== drag.to) onMove?.(drag.from, drag.to);
    release();
  };

  const handleKeyDown = (from: number) => (e: KeyboardEvent) => {
    if (e.key === "Escape" && active.current) return release();
    if (!sortable || !e.shiftKey || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const to = from + (e.key === "ArrowRight" ? 1 : -1);
    if (to < 0 || to >= photos.length) return;
    refocus.current = to;
    onMove?.(from, to);
  };

  const shift = (i: number) => {
    if (!drag) return undefined;
    if (i === drag.from) return `translate(${drag.dx}px, ${drag.dy}px) scale(1.08)`;
    const { from, to, slots } = drag;
    const seat = i > from && i <= to ? i - 1 : i < from && i >= to ? i + 1 : i;
    const at = slots[i];
    const next = slots[seat];
    return `translate(${next.x - at.x}px, ${next.y - at.y}px)`;
  };

  return (
    <>
      <Stack
        ref={strip}
        data-testid="photo-strip"
        direction="row"
        useFlexGap
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={release}
        onContextMenu={(e) => press.current?.hold && e.preventDefault()}
        sx={{ flexWrap: "wrap", gap: { xs: 1, sm: 1.25 }, mt: 1.5 }}
      >
        {photos.map((src, i) => {
          const lifted = drag?.from === i;
          return (
            <ButtonBase
              key={src}
              aria-label={`Show photo ${i + 1} of ${photos.length}${
                sortable && src === mainUrl ? ", main photo" : ""
              }`}
              aria-current={i === index || undefined}
              aria-describedby={sortable ? helpId : undefined}
              onPointerDown={handlePointerDown(i)}
              onKeyDown={handleKeyDown(i)}
              onClick={(e) => (e.detail === 0 || !dragged.current) && onSelect(i)}
              disableRipple={sortable}
              sx={{
                position: "relative",
                width: { xs: 64, sm: 76 },
                height: { xs: 64, sm: 76 },
                overflow: "hidden",
                borderRadius: 1,
                border: 2,
                borderColor: i === index ? "primary.main" : "divider",
                "&:hover": { borderColor: "primary.main" },
                "&.Mui-focusVisible": {
                  outline: "2px solid",
                  outlineColor: "primary.main",
                  outlineOffset: 2,
                },
                ...(sortable && {
                  cursor: drag ? "grabbing" : "grab",
                  userSelect: "none",
                  WebkitTouchCallout: "none",
                  zIndex: lifted ? 1 : 0,
                  boxShadow: lifted ? "0 8px 20px rgba(0, 0, 0, 0.35)" : "none",
                  transition: drag && !lifted ? "transform 0.18s ease" : "none",
                  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                }),
              }}
              style={{ transform: shift(i) }}
            >
              <Box
                component="img"
                src={src}
                alt=""
                draggable={false}
                sx={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
              />
              {sortable && src === mainUrl && (
                <Box
                  component="span"
                  sx={{
                    position: "absolute",
                    left: 3,
                    bottom: 3,
                    px: 0.75,
                    borderRadius: 999,
                    bgcolor: "primary.main",
                    color: "primary.contrastText",
                    fontFamily: "body1.fontFamily",
                    fontSize: 11,
                    fontWeight: 700,
                    lineHeight: "17px",
                  }}
                >
                  Main
                </Box>
              )}
            </ButtonBase>
          );
        })}
      </Stack>
      {sortable && (
        <Box id={helpId} hidden>
          Hold Shift and press the left or right arrow key to move this photo.
        </Box>
      )}
    </>
  );
}
