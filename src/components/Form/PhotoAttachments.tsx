import { ChangeEvent, useRef, useState } from "react";
import { Box, InputAdornment, Stack } from "@mui/material";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import {
  PHOTO_TYPES,
  PreparedPhoto,
  preparePhotos,
  tooManyPhotos,
} from "../../photos";
import { ErrorList } from "../ErrorList";
import { ThinX } from "../Icons";
import { ImageShade } from "../ImageShade";
import { OverlayIconButton } from "../OverlayIconButton";
import { TextField } from "./TextField";

export type PhotoAttachment = PreparedPhoto & { url: string };

type PhotoAttachmentsState = [
  PhotoAttachment[],
  (update: (prev: PhotoAttachment[]) => PhotoAttachment[]) => void,
];

interface PhotoAttachmentsOptions {
  maxSizeMB?: number;
  keepOriginal?: boolean;
  state?: PhotoAttachmentsState;
}

// Pass `state` to keep the photos somewhere else, such as one list per item.
// With `keepOriginal`, photos aren't shrunk.
export function usePhotoAttachments(
  max: number,
  options: PhotoAttachmentsOptions = {}
) {
  const { maxSizeMB, keepOriginal, state } = options;
  const ownState = useState<PhotoAttachment[]>([]);
  const [attachments, setAttachments] = state ?? ownState;
  const [problems, setProblems] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);

  const addFiles = async (files: File[]) => {
    if (adding || !files.length) return;
    setAdding(true);
    const { photos, problems: found } = await preparePhotos(files, {
      max,
      alreadyAdded: attachments.length,
      maxSizeMB,
      keepOriginal,
    });
    setAdding(false);
    setProblems(found);
    setAttachments((prev) => [
      ...prev,
      ...photos.map((photo) => ({
        ...photo,
        url: URL.createObjectURL(photo.file),
      })),
    ]);
  };

  const remove = (url: string) => {
    URL.revokeObjectURL(url);
    setAttachments((prev) => prev.filter((photo) => photo.url !== url));
    setProblems([]);
  };

  const clear = () => {
    attachments.forEach((photo) => URL.revokeObjectURL(photo.url));
    setAttachments(() => []);
  };

  return {
    max,
    attachments,
    problems,
    setProblems,
    adding,
    addFiles,
    remove,
    clear,
  };
}

interface PhotoAttachmentsProps {
  photos: ReturnType<typeof usePhotoAttachments>;
  sending: boolean;
  dropping?: boolean;
  label?: string;
  size?: "small" | "medium";
  required?: boolean;
  error?: boolean;
}

export function PhotoAttachments(props: PhotoAttachmentsProps) {
  const {
    photos,
    sending,
    dropping,
    label = "Photos",
    size,
    required,
    error,
  } = props;
  const { max, attachments, problems, setProblems, adding, addFiles, remove } =
    photos;
  const input = useRef<HTMLInputElement>(null);
  const disabled = sending || adding;
  const count = attachments.length;

  const handleFieldClick = () => {
    if (disabled) return;
    if (count >= max) setProblems([tooManyPhotos(max)]);
    else input.current?.click();
  };

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    void addFiles([...(e.target.files ?? [])]);
    e.target.value = "";
  };

  return (
    <Box>
      <TextField
        type="button"
        label={label}
        size={size}
        required={required}
        error={error}
        disabled={disabled}
        value={count > 0 ? `${count} ${count === 1 ? "photo" : "photos"}` : "Choose photos"}
        onClick={handleFieldClick}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <AddPhotoAlternateOutlinedIcon />
              </InputAdornment>
            ),
            sx: {
              cursor: "pointer",
              ...(dropping && { bgcolor: "action.hover" }),
            },
          },
          htmlInput: {
            sx: {
              cursor: "pointer",
              textAlign: "left",
              opacity: count > 0 ? 1 : 0.42,
            },
          },
        }}
      />
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        multiple
        hidden
        onChange={handleInput}
        aria-label="Choose photos to send"
      />

      {count > 0 && (
        <Stack
          component="ul"
          direction="row"
          aria-label="Photos to send"
          sx={{
            flexWrap: "wrap",
            gap: 1,
            m: 0,
            mt: 1,
            p: 0,
            listStyle: "none",
          }}
        >
          {attachments.map(({ url, name }) => (
            <Box
              component="li"
              key={url}
              sx={{
                position: "relative",
                width: 64,
                height: 64,
                overflow: "hidden",
                borderRadius: 1,
              }}
            >
              <Box
                component="img"
                src={url}
                alt={name}
                title={name}
                sx={{
                  display: "block",
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: sending ? 0.5 : 1,
                }}
              />
              <ImageShade height={38} />
              <OverlayIconButton
                aria-label={`Remove ${name}`}
                onClick={() => remove(url)}
                disabled={sending}
                sx={{
                  right: 0,
                  p: 0.5,
                  width: 28,
                  height: 28,
                  alignItems: "flex-start",
                  justifyContent: "flex-end",
                  "@media (pointer: coarse)": { width: 40, height: 40 },
                }}
              >
                <ThinX />
              </OverlayIconButton>
            </Box>
          ))}
        </Stack>
      )}
      <ErrorList errors={problems} onDismiss={() => setProblems([])} />
    </Box>
  );
}
