import {
  useId,
  useState,
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  FormEvent,
} from "react";
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Stack,
} from "@mui/material";
import {
  PhotoAttachments,
  usePhotoAttachments,
} from "./Form/PhotoAttachments";
import { TextField } from "./Form/TextField";
import { DismissibleAlert } from "./DismissibleAlert";
import { visuallyHidden } from "../utils";

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormProps {
  onSubmit: (data: ContactFormData, photos: Blob[]) => Promise<void>;
  submitLabel?: string;
  submittingLabel?: string;
  successMessage?: string;
  errorMessage?: string;
  subjectOptions?: string[];
  subjectPlaceholder?: string;
  maxPhotos?: number;
  maxPhotoSizeMB?: number;
  photosErrorMessage?: string;
}

const SUCCESS_MESSAGE_MS = 10_000;

const emptyForm: ContactFormData = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

export function ContactForm(props: ContactFormProps) {
  const {
    onSubmit,
    submitLabel = "Send message",
    submittingLabel = "Sending…",
    successMessage = "Your message has been sent!",
    errorMessage = "There was an issue sending your message. Please try again.",
    subjectOptions,
    subjectPlaceholder = "Choose a subject",
    maxPhotos = 0,
    maxPhotoSizeMB,
    photosErrorMessage = "There was an issue sending your message. Please try again, or send it without the photos.",
  } = props;
  const subjectId = useId();
  const [values, setValues] = useState<ContactFormData>(emptyForm);
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [dropping, setDropping] = useState(false);
  const photos = usePhotoAttachments(maxPhotos, { maxSizeMB: maxPhotoSizeMB });
  const takesPhotos = maxPhotos > 0;
  const sending = status === "submitting";
  const busy = sending || photos.adding;

  const handleChange =
    (field: keyof ContactFormData) => (e: ChangeEvent<HTMLInputElement>) =>
      setValues((prev) => ({ ...prev, [field]: e.target.value }));

  const handlePaste = (e: ClipboardEvent) => {
    const files = [...e.clipboardData.files];
    if (!files.length) return;
    e.preventDefault();
    if (!sending) void photos.addFiles(files);
  };

  const handleDragOver = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setDropping(true);
  };

  const handleDrop = (e: DragEvent) => {
    setDropping(false);
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    if (!sending) void photos.addFiles([...e.dataTransfer.files]);
  };

  const photoHandlers = takesPhotos && {
    onPaste: handlePaste,
    onDragOver: handleDragOver,
    onDragLeave: () => setDropping(false),
    onDrop: handleDrop,
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setStatus("submitting");
    photos.setProblems([]);
    try {
      await onSubmit(
        values,
        photos.attachments.map((photo) => photo.file)
      );
      setValues(emptyForm);
      photos.clear();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} {...photoHandlers}>
      <Stack spacing={2}>
        <TextField
          label="Name"
          value={values.name}
          onChange={handleChange("name")}
          required
          fullWidth
        />
        <TextField
          label="Email Address"
          type="email"
          value={values.email}
          onChange={handleChange("email")}
          required
          fullWidth
        />
        {subjectOptions ? (
          <TextField
            label="Subject"
            select
            value={values.subject}
            onChange={handleChange("subject")}
            required
            fullWidth
            id={subjectId}
            slotProps={{
              select: {
                labelId: `${subjectId}-label`,
                displayEmpty: true,
                renderValue: (value) =>
                  value ? (
                    String(value)
                  ) : (
                    <Box component="span" sx={{ color: "text.secondary" }}>
                      {subjectPlaceholder}
                    </Box>
                  ),
              },
            }}
          >
            {subjectOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="Subject"
            value={values.subject}
            onChange={handleChange("subject")}
            fullWidth
          />
        )}
        <TextField
          label="Your message"
          value={values.message}
          onChange={handleChange("message")}
          required
          fullWidth
          multiline
          minRows={4}
        />
        {takesPhotos && (
          <PhotoAttachments
            photos={photos}
            sending={sending}
            dropping={dropping}
          />
        )}

        {status === "success" && (
          <DismissibleAlert
            severity="success"
            autoHideMs={SUCCESS_MESSAGE_MS}
            onClose={() => setStatus("idle")}
          >
            {successMessage}
          </DismissibleAlert>
        )}
        {status === "error" && (
          <DismissibleAlert severity="error" onClose={() => setStatus("idle")}>
            {photos.attachments.length ? photosErrorMessage : errorMessage}
          </DismissibleAlert>
        )}

        <Button
          type="submit"
          variant="contained"
          disabled={busy}
          fullWidth
        >
          {sending ? (
            <>
              <CircularProgress size={22} color="inherit" aria-hidden />
              <span style={visuallyHidden}>{submittingLabel}</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </Stack>
    </Box>
  );
}
