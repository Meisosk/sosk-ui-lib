import {
  ChangeEvent,
  DragEvent,
  ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import {
  Box,
  Button,
  ButtonBase,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import {
  DEFAULT_MAX_PHOTO_MB,
  PHOTO_TYPES,
  preparePhotos,
} from "../../photos";
import { ErrorList } from "../ErrorList";
import { ThinStar, ThinX } from "../Icons";
import { ImageShade } from "../ImageShade";
import { OverlayIconButton } from "../OverlayIconButton";

export interface PhotosFieldItem {
  url: string;
  file?: Blob;
}

export interface PhotosFieldValue {
  items: PhotosFieldItem[];
  mainUrl: string | null;
}

export interface PhotosFieldProps {
  value: PhotosFieldValue;
  onChange: (value: PhotosFieldValue) => void;
  onBusyChange?: (busy: boolean) => void;
  label?: string;
  helperText?: ReactNode;
  maxPhotos?: number;
  maxSizeMB?: number;
  disabled?: boolean;
}

const iconButtonSx = {
  width: 34,
  height: 34,
  "@media (pointer: coarse)": { width: 44, height: 44 },
} as const;

export function PhotosField(props: PhotosFieldProps) {
  const {
    value,
    onChange,
    onBusyChange,
    label = "Photos",
    helperText,
    maxPhotos,
    maxSizeMB = DEFAULT_MAX_PHOTO_MB,
    disabled: fieldDisabled = false,
  } = props;
  const { items, mainUrl } = value;
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [removedFrom, setRemovedFrom] = useState<PhotosFieldValue | null>(
    null
  );
  const [adding, setAdding] = useState(false);
  const disabled = fieldDisabled || adding;
  const hasRoom = maxPhotos === undefined || items.length < maxPhotos;
  const count =
    maxPhotos === undefined
      ? `${items.length} ${items.length === 1 ? "photo" : "photos"}`
      : `${items.length} of ${maxPhotos}`;

  const setItems = (next: PhotosFieldItem[], nextMainUrl = mainUrl) => {
    const keepsMain = next.some((photo) => photo.url === nextMainUrl);
    setRemovedFrom(null);
    onChange({
      items: next,
      mainUrl: keepsMain ? nextMainUrl : next[0]?.url ?? null,
    });
  };

  const remove = (url: string) => {
    setItems(items.filter((photo) => photo.url !== url));
    setRemovedFrom(value);
  };

  const addFiles = async (files: File[]) => {
    if (disabled || !files.length) return;
    setAdding(true);
    onBusyChange?.(true);
    const { photos, problems: found } = await preparePhotos(files, {
      max: maxPhotos,
      alreadyAdded: items.length,
      maxSizeMB,
    });
    setAdding(false);
    onBusyChange?.(false);
    setProblems(found);
    if (!photos.length) return;
    setItems([
      ...items,
      ...photos.map(({ file }) => ({ url: URL.createObjectURL(file), file })),
    ]);
  };

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    void addFiles([...(e.target.files ?? [])]);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    void addFiles([...e.dataTransfer.files]);
  };

  return (
    <Box
      role="group"
      aria-labelledby={labelId}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "baseline" }}
      >
        <Typography id={labelId} variant="body2" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {count}
        </Typography>
      </Stack>
      {helperText && (
        <Typography variant="body2" color="text.secondary">
          {helperText}
        </Typography>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr 1fr",
            sm: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1.25,
          mt: 1.25,
        }}
      >
        {items.map(({ url }, i) => (
          <Box
            key={url}
            data-testid="photo-tile"
            sx={{
              position: "relative",
              overflow: "hidden",
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
            }}
          >
            <Box
              component="img"
              src={url}
              alt={`Photo ${i + 1}`}
              draggable={false}
              sx={{
                display: "block",
                width: "100%",
                aspectRatio: "1 / 1",
                objectFit: "cover",
              }}
            />
            <ImageShade height={46} touchHeight={60} />
            {url === mainUrl && (
              <Box
                sx={{
                  position: "absolute",
                  left: 6,
                  bottom: 6,
                  px: 1,
                  borderRadius: 999,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  fontSize: 12,
                  fontWeight: 700,
                  lineHeight: "22px",
                }}
              >
                Main photo
              </Box>
            )}
            <Tooltip title={url === mainUrl ? "" : "Make this the main photo"}>
              <OverlayIconButton
                aria-label={`Make photo ${i + 1} the main photo`}
                aria-pressed={url === mainUrl}
                onClick={() => setItems(items, url)}
                disabled={disabled}
                sx={{ ...iconButtonSx, left: 0 }}
              >
                <ThinStar filled={url === mainUrl} />
              </OverlayIconButton>
            </Tooltip>
            <Tooltip title="Remove">
              <OverlayIconButton
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => remove(url)}
                disabled={disabled}
                sx={{ ...iconButtonSx, right: 0 }}
              >
                <ThinX />
              </OverlayIconButton>
            </Tooltip>
          </Box>
        ))}

        {hasRoom && (
          <ButtonBase
            onClick={() => input.current?.click()}
            disabled={disabled}
            sx={{
              flexDirection: "column",
              gap: 0.75,
              minHeight: 140,
              p: 1,
              border: "2px dashed",
              borderColor: "divider",
              borderRadius: 1,
              color: "text.secondary",
              bgcolor: "background.paper",
              "&:hover, &.Mui-focusVisible": {
                borderColor: "primary.main",
                bgcolor: "action.hover",
              },
            }}
          >
            <AddPhotoAlternateOutlinedIcon />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Add photos
            </Typography>
            <Typography variant="caption" sx={{ lineHeight: 1.3 }}>
              up to {maxSizeMB} MB each
            </Typography>
          </ButtonBase>
        )}
      </Box>

      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        multiple
        hidden
        onChange={handleInput}
        aria-label="Choose photos"
      />

      <Box aria-live="polite">
        {removedFrom && (
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              mt: 1.25,
              pl: 1.5,
              pr: 0.5,
              py: 0.25,
              borderRadius: 1,
              bgcolor: "action.hover",
            }}
          >
            <Typography variant="body2">
              Photo removed. It's only deleted once you save.
            </Typography>
            <Button
              size="small"
              onClick={() => setItems(removedFrom.items, removedFrom.mainUrl)}
              disabled={disabled}
            >
              Undo
            </Button>
          </Stack>
        )}
      </Box>
      <ErrorList errors={problems} onDismiss={() => setProblems([])} />
    </Box>
  );
}

export default PhotosField;
