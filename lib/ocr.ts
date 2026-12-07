import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const LANGUAGES = process.env.OCR_LANGUAGES || "eng+ara";
const MAX_PDF_PAGES = 3;
const OPTIONS = { timeout: 60_000, maxBuffer: 5 * 1024 * 1024 };

export class OcrUnavailableError extends Error {}

async function command(name: string, args: string[]) {
  try {
    return (await run(name, args, OPTIONS)).stdout;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new OcrUnavailableError(name);
    throw error;
  }
}

const tesseract = (file: string) => command("tesseract", [file, "stdout", "-l", LANGUAGES]);

/** Text of a scanned document, using the Tesseract and Poppler tools on this server. */
export async function extractText(data: Uint8Array, mimeType: string) {
  const dir = await mkdtemp(path.join(tmpdir(), "arcade-ocr-"));
  try {
    const input = path.join(dir, "input");
    await writeFile(input, data);
    if (mimeType !== "application/pdf") return (await tesseract(input)).trim();

    const pages = ["-f", "1", "-l", String(MAX_PDF_PAGES)];
    // Computer-generated PDFs already contain text; only scans need OCR.
    const embedded = (await command("pdftotext", [...pages, "-layout", input, "-"])).trim();
    if (embedded.replace(/\s/g, "").length > 40) return embedded;

    await command("pdftoppm", [...pages, "-r", "200", "-png", input, path.join(dir, "page")]);
    const images = (await readdir(dir)).filter((f) => f.endsWith(".png")).sort();
    const texts = [];
    for (const image of images) texts.push(await tesseract(path.join(dir, image)));
    return texts.join("\n").trim();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
