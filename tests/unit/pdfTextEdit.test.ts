import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDocument, StandardFonts, decodePDFRawStream, PDFRawStream, PDFRef, PDFName } from 'pdf-lib';
import { groupSpansIntoLines, removeTextFromPageStream } from '../../src/tools/pdf/editor/pdfTextEdit';
import type { TextEditAnnotation } from '../../src/tools/pdf/editor/types';

describe('pdfTextEdit', () => {
  it('groups nearby spans on the same baseline into a single editable line', () => {
    const lines = groupSpansIntoLines(
      [
        { str: 'Amount', x: 0.1, y: 0.2, w: 0.1, h: 0.02, pdfX: 60, pdfY: 600, fontSizePt: 12, rotated: false },
        { str: 'Due:', x: 0.21, y: 0.2, w: 0.06, h: 0.02, pdfX: 126, pdfY: 600, fontSizePt: 12, rotated: false },
        { str: 'Next line', x: 0.1, y: 0.3, w: 0.15, h: 0.02, pdfX: 60, pdfY: 520, fontSizePt: 12, rotated: false },
      ],
      800,
    );
    expect(lines).toHaveLength(2);
    expect(lines[0].text).toBe('Amount Due:');
    expect(lines[1].text).toBe('Next line');
  });

  it('removes targeted text operators from a PDF content stream while keeping other text intact', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([600, 800]);
    page.drawText('Keep This Line', { x: 50, y: 700, size: 14, font });
    page.drawText('Delete Me', { x: 50, y: 600, size: 14, font });

    const saved = await doc.save();
    const loaded = await PDFDocument.load(saved);
    const p = loaded.getPage(0);

    const edit: TextEditAnnotation = {
      id: 'e1',
      pageId: 'p1',
      type: 'text-edit',
      x: 50 / 600,
      y: (800 - 614) / 800,
      w: 0.2,
      h: 0.02,
      originalText: 'Delete Me',
      text: '',
      size: 14 / 800,
      color: '#14171c',
      bgColor: '#ffffff',
      pdfMinX: 45,
      pdfMaxX: 160,
      pdfMinY: 595,
      pdfMaxY: 615,
    };

    const { removedIds, fallbackIds } = removeTextFromPageStream(loaded, p, [edit]);
    expect(removedIds.has('e1')).toBe(true);
    expect(fallbackIds.size).toBe(0);

    const contents = p.node.get(PDFName.of('Contents'));
    const contentsRef = contents instanceof PDFArray ? (contents.get(0) as PDFRef) : (contents as PDFRef);
    const raw = loaded.context.lookup(contentsRef) as PDFRawStream;
    const streamText = Buffer.from(decodePDFRawStream(raw).decode()).toString('latin1');
    // pdf-lib encodes text as hex strings; 2 text-showing operators existed, now only 1 remains.
    const tjCount = (streamText.match(/\bTj\b/g) ?? []).length;
    expect(tjCount).toBe(1);
  });
});
