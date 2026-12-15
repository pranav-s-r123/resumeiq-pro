const pdf: (buffer: Buffer) => Promise<{ text?: string }> = require("pdf-parse");

function extractFallbackAsciiText(buffer: Buffer): string {
  // Extract parenthesized PDF text literals like (Hello World) Tj when pdf-parse fails
  const latin1 = buffer.toString("latin1");
  const literalMatches = latin1.match(/\(([^()\\]{2,})\)/g);
  const literalText = literalMatches
    ? literalMatches
        .map((m) => m.slice(1, -1))
        .filter((s) => /[a-zA-Z]{2,}/.test(s))
        .join(" ")
    : "";

  if (literalText.trim().length >= 30) {
    return literalText.replace(/\s+/g, " ").trim();
  }

  return latin1
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract readable text from a PDF buffer using pdf-parse, with an ASCII/literal fallback.
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const data = await pdf(buffer);
    const parsed = (data?.text || "").replace(/\s+/g, " ").trim();
    if (parsed.length >= 20) {
      return parsed;
    }
  } catch (error) {
    console.error("PDF parsing error:", error);
  }

  return extractFallbackAsciiText(buffer);
}
