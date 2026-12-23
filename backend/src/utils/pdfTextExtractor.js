import zlib from 'node:zlib';

const MAX_REPORT_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Extracts readable text from a plain-text or PDF Buffer (<= 2 MB) using
 * Node built-ins (zlib FlateDecode + PDF text stream operators) with zero external deps.
 */
export function extractTextFromReportBuffer(buffer, { mimeType = '', fileName = '' } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_REPORT_BYTES) {
    throw new Error('Uploaded file exceeds the 2 MB size limit.');
  }

  const lowerName = String(fileName || '').toLowerCase();
  const isPdf =
    mimeType === 'application/pdf' ||
    lowerName.endsWith('.pdf') ||
    buffer.subarray(0, 5).toString('ascii') === '%PDF-';

  if (!isPdf) {
    const text = buffer.toString('utf8').replace(/\u0000/g, '').trim();
    if (text.length < 20) {
      throw new Error('Report text must be at least 20 characters.');
    }
    return text;
  }

  const rawLatin = buffer.toString('latin1');
  const extractedSegments = [];

  // Attempt to inflate compressed FlateDecode streams and extract Tj/TJ text tokens
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = streamRegex.exec(rawLatin)) !== null) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    let decoded = '';
    try {
      decoded = zlib.inflateSync(streamBytes).toString('latin1');
    } catch {
      decoded = match[1];
    }

    const tjMatches = decoded.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g) || [];
    for (const token of tjMatches) {
      const inner = token.replace(/^\(/, '').replace(/\)\s*Tj$/, '');
      extractedSegments.push(unescapePdfString(inner));
    }

    const tjArrayMatches = decoded.match(/\[([\s\S]*?)\]\s*TJ/g) || [];
    for (const arr of tjArrayMatches) {
      const parts = arr.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) || [];
      const line = parts.map((p) => unescapePdfString(p.slice(1, -1))).join('');
      if (line.trim()) extractedSegments.push(line);
    }
  }

  // Fallback for uncompressed PDFs or text blocks outside FlateDecode
  if (extractedSegments.join(' ').trim().length < 20) {
    const fallbackMatches = rawLatin.match(/\(([^()\\]{4,})\)/g) || [];
    for (const m of fallbackMatches) {
      const clean = unescapePdfString(m.slice(1, -1));
      if (/[a-zA-Z]{2,}/.test(clean)) {
        extractedSegments.push(clean);
      }
    }
  }

  const combined = extractedSegments
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (combined.length < 20) {
    throw new Error(
      'Could not extract readable text from this PDF. Please try a text-based PDF or paste the report text directly.',
    );
  }

  return combined;
}

function unescapePdfString(str) {
  return String(str || '')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}
