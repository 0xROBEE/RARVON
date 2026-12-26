import { PDFArray, PDFName, PDFRawStream, PDFRef, decodePDFRawStream } from 'pdf-lib';
import type { PDFDocument, PDFPage } from 'pdf-lib';
import type { PdfTextSpan } from '../../../engine/types';
import type { TextEditAnnotation } from './types';

export interface EditablePdfLine {
  id: string;
  text: string;
  /** Displayed bounding box in page fractions (0..1). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Font size as a fraction of displayed page height. */
  size: number;
  /** Baseline start & bounding box in PDF user space (for stream matching). */
  pdfX: number;
  pdfY: number;
  pdfMinX: number;
  pdfMaxX: number;
  pdfMinY: number;
  pdfMaxY: number;
  rotated: boolean;
}

/** Groups individual pdf.js spans into clickable lines of text. */
export function groupSpansIntoLines(spans: PdfTextSpan[], pageHeightPt: number): EditablePdfLine[] {
  const sorted = [...spans]
    .filter((s) => s.str.trim().length > 0)
    .sort((a, b) => (Math.abs(a.y - b.y) > Math.min(a.h, b.h) * 0.4 ? a.y - b.y : a.x - b.x));

  const lines: EditablePdfLine[] = [];
  let cur: PdfTextSpan[] = [];

  const flush = () => {
    if (!cur.length) return;
    let text = '';
    let prevEnd = cur[0].x;
    for (let i = 0; i < cur.length; i++) {
      const s = cur[i];
      if (i > 0) {
        const gap = s.x - prevEnd;
        if (gap > s.h * 0.18 && !/\s$/.test(text) && !/^\s/.test(s.str)) text += ' ';
      }
      text += s.str;
      prevEnd = s.x + s.w;
    }
    const minX = Math.min(...cur.map((s) => s.x));
    const minY = Math.min(...cur.map((s) => s.y));
    const maxX = Math.max(...cur.map((s) => s.x + s.w));
    const maxY = Math.max(...cur.map((s) => s.y + s.h));
    const avgFontPt = cur.reduce((sum, s) => sum + s.fontSizePt, 0) / cur.length;
    const pdfMinX = Math.min(...cur.map((s) => s.pdfX));
    const pdfMaxX = Math.max(...cur.map((s) => s.pdfX + s.w * pageHeightPt * 0.7));
    const pdfMinY = Math.min(...cur.map((s) => s.pdfY)) - avgFontPt * 0.3;
    const pdfMaxY = Math.max(...cur.map((s) => s.pdfY)) + avgFontPt * 0.9;

    lines.push({
      id: `line-${lines.length}`,
      text: text.trim(),
      x: minX,
      y: minY,
      w: Math.max(0.02, maxX - minX),
      h: Math.max(0.012, maxY - minY),
      size: Math.max(0.01, avgFontPt / pageHeightPt),
      pdfX: cur[0].pdfX,
      pdfY: cur[0].pdfY,
      pdfMinX,
      pdfMaxX,
      pdfMinY,
      pdfMaxY,
      rotated: cur.some((s) => s.rotated),
    });
    cur = [];
  };

  for (const s of sorted) {
    if (!cur.length) {
      cur.push(s);
      continue;
    }
    const last = cur[cur.length - 1];
    const sameLine = Math.abs(s.y - last.y) <= Math.max(s.h, last.h) * 0.45;
    const closeX = s.x - (last.x + last.w) <= Math.max(s.h, last.h) * 2.4;
    if (sameLine && closeX && s.rotated === last.rotated) {
      cur.push(s);
    } else {
      flush();
      cur.push(s);
    }
  }
  flush();
  return lines;
}

// ---------------------------------------------------------------------------
// Low-level PDF content stream text-operator removal
// ---------------------------------------------------------------------------

type Matrix = [number, number, number, number, number, number];
const ID: Matrix = [1, 0, 0, 1, 0, 0];

function mul(m1: Matrix, m2: Matrix): Matrix {
  return [
    m1[0] * m2[0] + m1[1] * m2[2],
    m1[0] * m2[1] + m1[1] * m2[3],
    m1[2] * m2[0] + m1[3] * m2[2],
    m1[2] * m2[1] + m1[3] * m2[3],
    m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
    m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
  ];
}

function applyMat(m: Matrix, x: number, y: number): { x: number; y: number } {
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
}

interface Token {
  kind: 'op' | 'num' | 'str' | 'hex' | 'array' | 'other';
  start: number;
  end: number;
  raw: string;
  num?: number;
}

function isDelim(ch: number) {
  return ch === 0x28 || ch === 0x29 || ch === 0x3c || ch === 0x3e || ch === 0x5b || ch === 0x5d || ch === 0x7b || ch === 0x7d || ch === 0x2f || ch === 0x25;
}
function isSpace(ch: number) {
  return ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x0d || ch === 0x0c || ch === 0x00;
}

/** Tokenizes a decoded PDF content stream while keeping exact byte offsets. */
function tokenizeStream(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const ch = src.charCodeAt(i);
    if (isSpace(ch)) {
      i++;
      continue;
    }
    if (ch === 0x25) {
      while (i < n && src.charCodeAt(i) !== 0x0a && src.charCodeAt(i) !== 0x0d) i++;
      continue;
    }
    // Literal string (...)
    if (ch === 0x28) {
      const start = i++;
      let depth = 1;
      while (i < n && depth > 0) {
        const c = src.charCodeAt(i);
        if (c === 0x5c) i += 2;
        else {
          if (c === 0x28) depth++;
          else if (c === 0x29) depth--;
          i++;
        }
      }
      tokens.push({ kind: 'str', start, end: i, raw: src.slice(start, i) });
      continue;
    }
    // Hex string <...> or dict <<...>>
    if (ch === 0x3c) {
      const start = i;
      if (i + 1 < n && src.charCodeAt(i + 1) === 0x3c) {
        i += 2;
        tokens.push({ kind: 'other', start, end: i, raw: '<<' });
      } else {
        i++;
        while (i < n && src.charCodeAt(i) !== 0x3e) i++;
        if (i < n) i++;
        tokens.push({ kind: 'hex', start, end: i, raw: src.slice(start, i) });
      }
      continue;
    }
    if (ch === 0x3e && i + 1 < n && src.charCodeAt(i + 1) === 0x3e) {
      tokens.push({ kind: 'other', start: i, end: i + 2, raw: '>>' });
      i += 2;
      continue;
    }
    // Array [...]
    if (ch === 0x5b) {
      const start = i++;
      let depth = 1;
      while (i < n && depth > 0) {
        const c = src.charCodeAt(i);
        if (c === 0x28) {
          i++;
          let sDepth = 1;
          while (i < n && sDepth > 0) {
            if (src.charCodeAt(i) === 0x5c) i += 2;
            else {
              if (src.charCodeAt(i) === 0x28) sDepth++;
              else if (src.charCodeAt(i) === 0x29) sDepth--;
              i++;
            }
          }
        } else {
          if (c === 0x5b) depth++;
          else if (c === 0x5d) depth--;
          i++;
        }
      }
      tokens.push({ kind: 'array', start, end: i, raw: src.slice(start, i) });
      continue;
    }
    // Name /Foo
    if (ch === 0x2f) {
      const start = i++;
      while (i < n && !isSpace(src.charCodeAt(i)) && !isDelim(src.charCodeAt(i))) i++;
      tokens.push({ kind: 'other', start, end: i, raw: src.slice(start, i) });
      continue;
    }
    // Regular token (number or operator)
    const start = i;
    while (i < n && !isSpace(src.charCodeAt(i)) && !isDelim(src.charCodeAt(i))) i++;
    if (i === start) {
      i++;
      continue;
    }
    const raw = src.slice(start, i);
    const num = Number(raw);
    if (!Number.isNaN(num) && /^[-+]?(\d+\.?\d*|\.\d+)$/.test(raw)) {
      tokens.push({ kind: 'num', start, end: i, raw, num });
    } else {
      tokens.push({ kind: 'op', start, end: i, raw });
    }
  }
  return tokens;
}

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return out;
}

function latin1ToBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

function matchesTarget(tx: number, ty: number, edit: TextEditAnnotation): boolean {
  const tolY = Math.max(8, (edit.pdfMaxY - edit.pdfMinY) * 0.6);
  const tolX = 16;
  return (
    tx >= edit.pdfMinX - tolX &&
    tx <= edit.pdfMaxX + tolX &&
    ty >= edit.pdfMinY - tolY &&
    ty <= edit.pdfMaxY + tolY
  );
}

/**
 * Removes text-showing operators (`Tj`, `TJ`, `'`, `"`) in the page's content
 * streams whose tracked PDF user-space position falls inside any `edits` box.
 * Returns the IDs of edits whose operators were actually removed from the stream,
 * and those that were not found (e.g. inside Form XObjects) so the caller can
 * fall back safely.
 */
export function removeTextFromPageStream(
  doc: PDFDocument,
  page: PDFPage,
  edits: TextEditAnnotation[],
): { removedIds: Set<string>; fallbackIds: Set<string> } {
  const removedIds = new Set<string>();
  const fallbackIds = new Set<string>();
  if (!edits.length) return { removedIds, fallbackIds };

  const contents = page.node.get(PDFName.of('Contents'));
  const refs: PDFRef[] = [];
  if (contents instanceof PDFRef) refs.push(contents);
  else if (contents instanceof PDFArray) {
    for (let i = 0; i < contents.size(); i++) {
      const item = contents.get(i);
      if (item instanceof PDFRef) refs.push(item);
    }
  }

  for (const ref of refs) {
    const obj = doc.context.lookup(ref);
    if (!(obj instanceof PDFRawStream)) continue;
    let decoded: Uint8Array;
    try {
      decoded = decodePDFRawStream(obj).decode();
    } catch {
      continue;
    }
    const src = bytesToLatin1(decoded);
    const tokens = tokenizeStream(src);

    let ctm: Matrix = [...ID];
    const ctmStack: Matrix[] = [];
    let tm: Matrix = [...ID];
    let tlm: Matrix = [...ID];
    let tl = 0;
    let inText = false;
    const args: Token[] = [];
    const replacements: { start: number; end: number; text: string }[] = [];

    for (const tok of tokens) {
      if (tok.kind !== 'op') {
        args.push(tok);
        continue;
      }
      const op = tok.raw;
      if (op === 'q') ctmStack.push([...ctm]);
      else if (op === 'Q') ctm = ctmStack.pop() ?? [...ID];
      else if (op === 'cm' && args.length >= 6) {
        const nums = args.slice(-6).map((a) => a.num ?? 0) as Matrix;
        ctm = mul(nums, ctm);
      } else if (op === 'BT') {
        inText = true;
        tm = [...ID];
        tlm = [...ID];
      } else if (op === 'ET') {
        inText = false;
      } else if (inText && op === 'Tm' && args.length >= 6) {
        const nums = args.slice(-6).map((a) => a.num ?? 0) as Matrix;
        tm = nums;
        tlm = [...nums];
      } else if (inText && (op === 'Td' || op === 'TD') && args.length >= 2) {
        const tx = args[args.length - 2].num ?? 0;
        const ty = args[args.length - 1].num ?? 0;
        if (op === 'TD') tl = -ty;
        tlm = mul([1, 0, 0, 1, tx, ty], tlm);
        tm = [...tlm];
      } else if (inText && op === 'TL' && args.length >= 1) {
        tl = args[args.length - 1].num ?? 0;
      } else if (inText && op === 'T*') {
        tlm = mul([1, 0, 0, 1, 0, -tl], tlm);
        tm = [...tlm];
      } else if (inText && (op === 'Tj' || op === 'TJ' || op === "'" || op === '"')) {
        if (op === "'" || op === '"') {
          tlm = mul([1, 0, 0, 1, 0, -tl], tlm);
          tm = [...tlm];
        }
        const pos = applyMat(ctm, tm[4], tm[5]);
        const hits = edits.filter((e) => matchesTarget(pos.x, pos.y, e));
        if (hits.length > 0) {
          for (const h of hits) removedIds.add(h.id);
          const argCount = op === '"' ? 3 : 1;
          const firstArg = args[args.length - argCount];
          if (firstArg) {
            const replacement = op === "'" || op === '"' ? 'T*' : '';
            replacements.push({
              start: firstArg.start,
              end: tok.end,
              text: replacement.padEnd(tok.end - firstArg.start, ' '),
            });
          }
        }
      }
      args.length = 0;
    }

    if (replacements.length > 0) {
      let out = '';
      let cursor = 0;
      for (const r of replacements) {
        out += src.slice(cursor, r.start) + r.text;
        cursor = r.end;
      }
      out += src.slice(cursor);
      const newStream = doc.context.flateStream(latin1ToBytes(out));
      doc.context.assign(ref, newStream);
    }
  }

  for (const e of edits) {
    if (!removedIds.has(e.id)) fallbackIds.add(e.id);
  }
  return { removedIds, fallbackIds };
}
