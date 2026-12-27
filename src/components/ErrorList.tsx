import { Alert, Box } from "@mui/material";

interface ErrorListProps {
  errors: string[];
  onDismiss: () => void;
}

export function ErrorList(props: ErrorListProps) {
  const { errors, onDismiss } = props;

  return (
    <Box aria-live="polite">
      {errors.length > 0 && (
        <Alert severity="error" onClose={onDismiss} sx={{ mt: 1.25 }}>
          {errors.map((error) => (
            <Box key={error} sx={{ overflowWrap: "anywhere" }}>
              {error}
            </Box>
          ))}
        </Alert>
      )}
    </Box>
  );
}
