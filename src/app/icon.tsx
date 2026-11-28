import { EighthNote, Footprints } from "lucide-static";
import { ImageResponse } from "next/og";

export const size = { height: 64, width: 64 };
export const contentType = "image/png";

function magentaIcon(svg: string) {
  const coloredSvg = svg
    .replace("currentColor", "#ff00ff")
    .replace('stroke-width="2"', 'stroke-width="2.6"');
  return `data:image/svg+xml,${encodeURIComponent(coloredSvg)}`;
}

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        backgroundColor: "#000000",
        display: "flex",
        height: "100%",
        position: "relative",
        width: "100%",
      }}
    >
      <img
        alt=""
        height={46}
        src={magentaIcon(Footprints)}
        style={{ bottom: 4, left: 4, position: "absolute" }}
        width={46}
      />
      <img
        alt=""
        height={23}
        src={magentaIcon(EighthNote)}
        style={{ position: "absolute", right: 5, top: 4 }}
        width={23}
      />
    </div>,
    size,
  );
}
