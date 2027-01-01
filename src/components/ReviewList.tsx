import { useState } from "react";
import {
  alpha,
  Avatar,
  Box,
  ButtonBase,
  IconButton,
  Typography,
} from "@mui/material";
import type { SxProps, Theme } from "@mui/material";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import { toSxArray } from "../utils";
import { PhotoViewer } from "./PhotoViewer";

const AVATAR_COLORS = ["secondary", "success", "warning", "info"] as const;

export interface ReviewListItem {
  id: string | number;
  name: string;
  quote: string;
  image?: string;
  anonymous?: boolean;
}

export interface ReviewListProps<T extends ReviewListItem = ReviewListItem> {
  items: T[];
  onRemove?: (item: T) => void;
  cardBackground?: string;
  viewerBackground?: string;
  sx?: SxProps<Theme>;
}

export function ReviewList<T extends ReviewListItem>(
  props: ReviewListProps<T>
) {
  const {
    items,
    onRemove,
    cardBackground = "background.paper",
    viewerBackground,
    sx,
  } = props;
  const [shown, setShown] = useState<T | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  return (
    <>
      <Box
        component="ul"
        sx={[
          {
            columns: "3 300px",
            columnGap: 3,
            m: 0,
            mb: -3,
            p: 0,
            listStyle: "none",
          },
          ...toSxArray(sx),
        ]}
      >
        {items.map((item, index) => (
          <Box
            component="li"
            key={item.id}
            sx={{ breakInside: "avoid", pb: 3 }}
          >
            <Box
              component="figure"
              sx={{
                m: 0,
                p: 3,
                borderRadius: "12px",
                bgcolor: cardBackground,
              }}
            >
              <Box
                component="figcaption"
                sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
              >
                <Avatar
                  aria-hidden
                  sx={{
                    width: 46,
                    height: 46,
                    fontSize: "1.25rem",
                    fontWeight: 700,
                    color: "text.primary",
                    bgcolor: (theme) =>
                      alpha(
                        theme.palette[
                          AVATAR_COLORS[index % AVATAR_COLORS.length]
                        ].main,
                        0.55
                      ),
                  }}
                >
                  {item.anonymous ? (
                    <PersonOutlinedIcon />
                  ) : (
                    Array.from(item.name.trim())[0]?.toUpperCase()
                  )}
                </Avatar>
                <Typography
                  component="span"
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    fontWeight: 700,
                    overflowWrap: "anywhere",
                  }}
                >
                  {item.name}
                </Typography>
                {onRemove && (
                  <IconButton
                    size="small"
                    aria-label={`Remove review by ${item.name}`}
                    onClick={() => onRemove(item)}
                  >
                    <DeleteOutlinedIcon fontSize="small" />
                  </IconButton>
                )}
              </Box>
              <Typography
                component="blockquote"
                sx={{
                  m: 0,
                  mt: 2,
                  fontSize: "1.1875rem",
                  lineHeight: 1.45,
                  whiteSpace: "pre-line",
                  overflowWrap: "anywhere",
                }}
              >
                {item.quote}
              </Typography>
              {item.image && (
                <ButtonBase
                  aria-label={`Open photo, review by ${item.name}`}
                  onClick={() => {
                    setShown(item);
                    setViewerOpen(true);
                  }}
                  sx={{
                    display: "block",
                    width: "100%",
                    mt: 2.25,
                    borderRadius: "8px",
                    "&.Mui-focusVisible": {
                      outline: "2px solid",
                      outlineColor: "primary.main",
                      outlineOffset: 2,
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={item.image}
                    alt=""
                    loading="lazy"
                    sx={{
                      display: "block",
                      width: "100%",
                      aspectRatio: "4 / 3",
                      objectFit: "cover",
                      borderRadius: "8px",
                    }}
                  />
                </ButtonBase>
              )}
            </Box>
          </Box>
        ))}
      </Box>

      {shown?.image && (
        <PhotoViewer
          open={viewerOpen}
          photos={[shown.image]}
          index={0}
          name={`Review by ${shown.name}`}
          onIndexChange={() => {}}
          onClose={() => setViewerOpen(false)}
          background={viewerBackground}
        />
      )}
    </>
  );
}

export default ReviewList;
