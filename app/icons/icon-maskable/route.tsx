import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#7f1d1d",
        }}
      >
        <span style={{ fontSize: 200, fontWeight: 700, color: "#fafafa" }}>A</span>
      </div>
    ),
    { width: 512, height: 512 },
  );
}
