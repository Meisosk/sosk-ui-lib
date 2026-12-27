import { KeyboardEvent, PointerEvent, useRef, useState } from "react";
import {
  Box,
  ButtonBase,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import type { SxProps, Theme } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { toSxArray } from "../utils";
import { PhotoStrip } from "./PhotoStrip";
import { PhotoViewer } from "./PhotoViewer";

const LENS = 240;
const ZOOM = 1.6;

const frameSx = {
  width: "100%",
  aspectRatio: "1 / 1",
  border: 1,
  borderColor: "divider",
  borderRadius: 1,
  bgcolor: "action.hover",
} as const;

const arrowSx = {
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  width: 44,
  height: 44,
  color: "text.primary",
  bgcolor: "background.paper",
  border: 1,
  borderColor: "divider",
  "&:hover": { bgcolor: "background.paper", borderColor: "primary.main" },
} as const;

export interface PhotoGalleryProps {
  photos: string[];
  name: string;
  mainUrl?: string;
  onMove?: (from: number, to: number) => void;
  emptyText?: string;
  viewerBackground?: string;
  sx?: SxProps<Theme>;
}

export function PhotoGallery(props: PhotoGalleryProps) {
  const {
    photos,
    name,
    mainUrl,
    onMove,
    emptyText = "No Image Available",
    viewerBackground,
    sx,
  } = props;
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("sm"), { noSsr: true });
  const touch = useMediaQuery("(hover: none)", { noSsr: true });
  const [shown, setShown] = useState(mainUrl);
  const [lens, setLens] = useState<{
    x: number;
    y: number;
    size: number;
  } | null>(null);
  const [drag, setDrag] = useState(0);
  const [sliding, setSliding] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  // A new order moves the open photo's place, which shouldn't look like a swipe.
  const order = photos.join("\n");
  const [lastOrder, setLastOrder] = useState(order);
  if (order !== lastOrder) {
    setLastOrder(order);
    setSliding(false);
  }

  if (photos.length === 0) {
    return (
      <Box
        sx={[
          {
            ...frameSx,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "text.secondary",
          },
          ...toSxArray(sx),
        ]}
      >
        <Typography>{emptyText}</Typography>
      </Box>
    );
  }

  const index = Math.max(0, photos.indexOf(shown ?? ""));
  const several = photos.length > 1;
  const canReorder = several && !!onMove;

  const show = (next: number) => {
    setSliding(true);
    setShown(photos[next]);
  };

  const go = (step: number) =>
    show((index + step + photos.length) % photos.length);

  const move = (from: number, to: number) => {
    setShown(photos[index]);
    onMove?.(from, to);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!several || viewerOpen || e.shiftKey) return;
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    start.current = { x: e.clientX, y: e.clientY };
    if (e.pointerType !== "mouse")
      e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse") {
      const box = e.currentTarget.getBoundingClientRect();
      setLens({
        x: e.clientX - box.left,
        y: e.clientY - box.top,
        size: box.width,
      });
    } else if (start.current && several) {
      setDrag(e.clientX - start.current.x);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    start.current = null;
    setDrag(0);
    if (Math.hypot(dx, dy) < 8) {
      setLens(null);
      setViewerOpen(true);
    } else if (e.pointerType !== "mouse" && several && Math.abs(dx) > 45) {
      show(Math.min(photos.length - 1, Math.max(0, index + (dx < 0 ? 1 : -1))));
    }
  };

  const handlePointerCancel = () => {
    start.current = null;
    setDrag(0);
  };

  return (
    <Box
      role="group"
      aria-roledescription="carousel"
      aria-label={`Photos of ${name}`}
      onKeyDown={handleKeyDown}
      sx={[{ minWidth: 0 }, ...toSxArray(sx)]}
    >
      <Box sx={{ position: "relative" }}>
        <Box
          data-testid="photo-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={() => setLens(null)}
          sx={{
            ...frameSx,
            position: "relative",
            overflow: "hidden",
            touchAction: "pan-y pinch-zoom",
            userSelect: "none",
          }}
        >
          <Box
            sx={{
              display: "flex",
              height: "100%",
              transform: `translateX(calc(${-index * 100}% + ${drag}px))`,
              transition: drag || !sliding ? "none" : "transform 0.28s ease",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          >
            {photos.map((src, i) => (
              <Box
                key={src}
                component="img"
                src={src}
                alt={
                  several ? `${name}, photo ${i + 1} of ${photos.length}` : name
                }
                aria-hidden={i !== index || undefined}
                loading={Math.abs(i - index) > 1 ? "lazy" : "eager"}
                draggable={false}
                sx={{
                  width: "100%",
                  height: "100%",
                  flexShrink: 0,
                  objectFit: "cover",
                }}
              />
            ))}
          </Box>

          {lens && (
            <Box
              data-testid="photo-lens"
              aria-hidden
              sx={{
                position: "absolute",
                width: LENS,
                height: LENS,
                overflow: "hidden",
                borderRadius: 1,
                border: "1px solid rgba(255, 255, 255, 0.85)",
                boxShadow: "0 4px 18px rgba(0, 0, 0, 0.35)",
                bgcolor: "background.paper",
                pointerEvents: "none",
              }}
              style={{ left: lens.x - LENS / 2, top: lens.y - LENS / 2 }}
            >
              <Box
                component="img"
                src={photos[index]}
                alt=""
                sx={{
                  position: "absolute",
                  maxWidth: "none",
                  objectFit: "cover",
                }}
                style={{
                  width: lens.size * ZOOM,
                  height: lens.size * ZOOM,
                  left: LENS / 2 - 1 - lens.x * ZOOM,
                  top: LENS / 2 - 1 - lens.y * ZOOM,
                }}
              />
            </Box>
          )}
        </Box>

        {several && !compact && (
          <>
            <IconButton
              aria-label="Previous photo"
              onClick={() => go(-1)}
              sx={{ ...arrowSx, left: 12 }}
            >
              <ChevronLeftIcon />
            </IconButton>
            <IconButton
              aria-label="Next photo"
              onClick={() => go(1)}
              sx={{ ...arrowSx, right: 12 }}
            >
              <ChevronRightIcon />
            </IconButton>
          </>
        )}

        {!lens && (
          <ButtonBase
            onClick={() => setViewerOpen(true)}
            aria-label={`Open a larger photo of ${name}`}
            sx={{
              position: "absolute",
              right: 8,
              bottom: 8,
              px: 1,
              borderRadius: 999,
              bgcolor: "background.paper",
              color: "text.primary",
              fontFamily: "inherit",
              fontSize: 11,
              lineHeight: "24px",
              "&.Mui-focusVisible": {
                outline: "2px solid",
                outlineColor: "primary.main",
              },
            }}
          >
            {touch ? "Tap to zoom" : "Hover or click to zoom"}
          </ButtonBase>
        )}
      </Box>

      {several && compact && !canReorder && (
        <Stack
          direction="row"
          sx={{
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "center",
            mt: 0.5,
          }}
        >
          {photos.map((src, i) => (
            <ButtonBase
              key={src}
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-current={i === index || undefined}
              onClick={() => show(i)}
              sx={{ width: 32, height: 32, borderRadius: "50%" }}
            >
              <Box
                sx={{
                  width: i === index ? 10 : 8,
                  height: i === index ? 10 : 8,
                  borderRadius: "50%",
                  bgcolor: i === index ? "primary.main" : "action.disabled",
                }}
              />
            </ButtonBase>
          ))}
        </Stack>
      )}

      {several && (canReorder || !compact) && (
        <PhotoStrip
          photos={photos}
          index={index}
          mainUrl={mainUrl}
          onSelect={show}
          onMove={canReorder ? move : undefined}
        />
      )}

      <PhotoViewer
        open={viewerOpen}
        photos={photos}
        index={index}
        name={name}
        onIndexChange={show}
        onClose={() => setViewerOpen(false)}
        background={viewerBackground}
      />
    </Box>
  );
}

export default PhotoGallery;
