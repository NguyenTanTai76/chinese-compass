function imagePdf(jpeg: Uint8Array, width: number, height: number) {
  const encoder = new TextEncoder();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const offsets = [0];
  let size = 0;
  function append(value: string | Uint8Array) {
    const bytes = typeof value === "string" ? encoder.encode(value) : new Uint8Array(value);
    chunks.push(bytes);
    size += bytes.length;
  }
  function obj(id: number, value: string) {
    offsets[id] = size;
    append(`${id} 0 obj\n${value}\nendobj\n`);
  }
  append("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Art 4 0 R >> >> /Contents 5 0 R >>");
  offsets[4] = size;
  append(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  append(jpeg);
  append("\nendstream\nendobj\n");
  const draw = "q\n842 0 0 595 0 0 cm\n/Art Do\nQ\n";
  obj(5, `<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
  const xref = size;
  append("xref\n0 6\n0000000000 65535 f \n");
  for (const offset of offsets.slice(1)) append(`${String(offset).padStart(10, "0")} 00000 n \n`);
  append(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}

export async function downloadCertificate(name: string, level: number, score: number, at: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1684;
  canvas.height = 1190;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#20705c";
  ctx.lineWidth = 8;
  ctx.strokeRect(51, 51, 1582, 1088);
  ctx.strokeStyle = "#a27636";
  ctx.lineWidth = 2;
  ctx.strokeRect(68, 68, 1548, 1054);
  ctx.fillStyle = "#18332e";
  ctx.textAlign = "center";
  const line = (text: string, y: number, font: string) => { ctx.font = font; ctx.fillText(text, 842, y, 1450); };
  line("Chinese Compass", 230, "600 53px Arial");
  line("Chứng nhận hoàn thành cấp độ", 374, "700 76px Arial");
  line(name.trim() || "Người học Chinese Compass", 560, "600 64px Arial");
  line(`HSK ${level} · Gate Test đạt ${score}%`, 690, "46px Arial");
  line(new Date(at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), 792, "39px Arial");
  line("Chứng nhận học tập nội bộ Chinese Compass", 976, "32px Arial");
  const jpeg = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("JPEG unavailable")), "image/jpeg", 0.92));
  const url = URL.createObjectURL(imagePdf(new Uint8Array(await jpeg.arrayBuffer()), canvas.width, canvas.height));
  const link = document.createElement("a");
  link.href = url;
  link.download = `chinese-compass-hsk-${level}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
