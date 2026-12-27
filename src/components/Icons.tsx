import { SvgIcon } from "@mui/material";

const lineSx = {
  fontSize: 20,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function ThinX() {
  return (
    <SvgIcon sx={lineSx}>
      <path d="M6 6l12 12M18 6L6 18" />
    </SvgIcon>
  );
}

export function ThinStar(props: { filled: boolean }) {
  const { filled } = props;

  return (
    <SvgIcon sx={{ ...lineSx, fill: filled ? "currentColor" : "none" }}>
      <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
    </SvgIcon>
  );
}
