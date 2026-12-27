
export type EditorTool = 'select' | 'edit-text' | 'text' | 'draw' | 'highlight' | 'underline' | 'shape' | 'image' | 'note' | 'signature' | 'redact';

export type ShapeKind = 'rect' | 'ellipse' | 'line' | 'arrow';
export type TextAlign = 'left' | 'center' | 'right';

export interface PageInstance {
  id: string;
  originalIndex: number;
  extraRotation: number;
  blank?: { width: number; height: number };
}

interface AnnotationBase {
  id: string;
  pageId: string;
  x: number;
  y: number;
}

export interface TextAnnotation extends AnnotationBase {
  type: 'text';
  text: string;
  size: number;
  color: string;
  align?: TextAlign;
  w?: number;
  rotation?: number;
}

export interface DrawAnnotation extends AnnotationBase {
  type: 'draw';
  points: { x: number; y: number }[];
  color: string;
  strokeWidth: number;
}

export interface HighlightAnnotation extends AnnotationBase {
  type: 'highlight';
  w: number;
  h: number;
  color: string;
}

export interface UnderlineAnnotation extends AnnotationBase {
  type: 'underline';
  w: number;
  h: number;
  color: string;
}

export interface ShapeAnnotation extends AnnotationBase {
  type: 'shape';
  kind: ShapeKind;
  w: number;
  h: number;
  color: string;
  strokeWidth: number;
}

export interface SignatureAnnotation extends AnnotationBase {
  type: 'signature';
  w: number;
  h: number;
  dataUrl: string;
}

export interface ImageAnnotation extends AnnotationBase {
  type: 'image';
  w: number;
  h: number;
  dataUrl: string;
}

export interface NoteAnnotation extends AnnotationBase {
  type: 'note';
  text: string;
  color: string;
}

export interface RedactAnnotation extends AnnotationBase {
  type: 'redact';
  w: number;
  h: number;
}

export interface TextEditAnnotation extends AnnotationBase {
  type: 'text-edit';
  w: number;
  h: number;
  originalText: string;
  text: string;
  size: number;
  color: string;
  bgColor: string;
  pdfMinX: number;
  pdfMaxX: number;
  pdfMinY: number;
  pdfMaxY: number;
  rotated?: boolean;
  align?: TextAlign;
  rotation?: number;
}

export interface TextStylePatch {
  size?: number;
  align?: TextAlign;
  w?: number;
  h?: number;
  rotation?: number;
  color?: string;
}

export type Annotation =
  | TextAnnotation
  | TextEditAnnotation
  | DrawAnnotation
  | HighlightAnnotation
  | UnderlineAnnotation
  | ShapeAnnotation
  | SignatureAnnotation
  | ImageAnnotation
  | NoteAnnotation
  | RedactAnnotation;

export interface EditorSnapshot {
  pages: PageInstance[];
  annotations: Annotation[];
}

export function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const TEXT_BASELINE = 0.88;
export const NOTE_ICON_PT = 22;
export const UNDERLINE_THICKNESS = 0.0022;
