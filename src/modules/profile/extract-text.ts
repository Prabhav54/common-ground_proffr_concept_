import { extractText, getDocumentProxy } from "unpdf";

export const MAX_PDF_BYTES = 5 * 1024 * 1024;

export class ResumeReadError extends Error {}

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  if (bytes.byteLength === 0) throw new ResumeReadError("The file is empty.");
  if (bytes.byteLength > MAX_PDF_BYTES) throw new ResumeReadError("The PDF is larger than 5 MB.");
  if (String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") {
    throw new ResumeReadError("That file is not a PDF.");
  }
  try {
    const pdf = await getDocumentProxy(bytes);
    const { text } = await extractText(pdf, { mergePages: true });
    const cleaned = cleanText(text);
    if (cleaned.length < 40) {
      throw new ResumeReadError("No text found. The PDF may be a scanned image; paste the text instead.");
    }
    return cleaned;
  } catch (err) {
    if (err instanceof ResumeReadError) throw err;
    throw new ResumeReadError("Could not read this PDF. Try pasting the text instead.");
  }
}

/** Normalises whitespace and joins words split by end-of-line hyphens. */
export function cleanText(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/(\w)-\n(\w)/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
}
