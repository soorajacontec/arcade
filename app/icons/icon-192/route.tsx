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
          borderRadius: 32,
        }}
      >
        <span style={{ fontSize: 96, fontWeight: 700, color: "#fafafa" }}>A</span>
      </div>
    ),
    { width: 192, height: 192 },
  );
}
