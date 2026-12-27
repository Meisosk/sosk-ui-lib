import { forwardRef } from "react";
import { IconButton, IconButtonProps } from "@mui/material";

const overlaySx = {
  position: "absolute",
  top: 0,
  zIndex: 1,
  borderRadius: 1,
  color: "common.white",
  filter: "drop-shadow(0 0 1px rgba(0, 0, 0, 0.9))",
  "&:hover": { bgcolor: "transparent" },
  "&:hover svg": { transform: "scale(1.15)" },
  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: -4 },
} as const;

export const OverlayIconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function OverlayIconButton(props, ref) {
    const { sx = [], ...rest } = props;

    return (
      <IconButton
        ref={ref}
        sx={[overlaySx, ...(Array.isArray(sx) ? sx : [sx])]}
        {...rest}
      />
    );
  }
);
