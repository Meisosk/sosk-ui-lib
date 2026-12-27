import { Box } from "@mui/material";

interface ImageShadeProps {
  height: number;
  touchHeight?: number;
}

export function ImageShade(props: ImageShadeProps) {
  const { height, touchHeight = height } = props;

  return (
    <Box
      sx={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height,
        pointerEvents: "none",
        background:
          "linear-gradient(rgba(0, 0, 0, 0.56), rgba(0, 0, 0, 0.45) 55%, rgba(0, 0, 0, 0))",
        "@media (pointer: coarse)": { height: touchHeight },
      }}
    />
  );
}
