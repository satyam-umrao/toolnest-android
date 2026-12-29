import type { Ionicons } from "@expo/vector-icons";
export const groups = [
  "PDF Tools",
  "Image Tools",
  "File Converter",
  "Color Picker",
];
export const colors = ["#EAE4D3", "#FCE068", "#BCE899", "#FBB85D"];
export type Tool = {
  id: string;
  title: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  group: number;
  route?: "/reader" | "/studio";
};
export const tools: Tool[] = [
  {
    id: "read",
    title: "Read PDF",
    hint: "Open a PDF for reading",
    icon: "book-outline",
    group: 0,
  },
  {
    id: "merge",
    title: "Merge PDFs",
    hint: "Combine two or more documents",
    icon: "layers-outline",
    group: 0,
  },
  {
    id: "pages",
    title: "Split & reorder",
    hint: "Extract, remove or rearrange pages",
    icon: "cut-outline",
    group: 0,
  },
  {
    id: "stamp",
    title: "Watermark",
    hint: "Stamp text across every page",
    icon: "text-outline",
    group: 0,
  },
  {
    id: "rotate",
    title: "Rotate PDF",
    hint: "Turn selected pages clockwise by 90°",
    icon: "refresh-outline",
    group: 0,
  },
  {
    id: "optimize",
    title: "Optimize PDF",
    hint: "Repack objects without resizing images",
    icon: "contract-outline",
    group: 0,
  },
  {
    id: "image",
    title: "Edit image",
    hint: "Crop, rotate, flip, resize or compress",
    icon: "options-outline",
    group: 1,
  },
  {
    id: "photos",
    title: "Images to PDF",
    hint: "Fit up to six images to A4 pages",
    icon: "images-outline",
    group: 2,
  },
  {
    id: "text",
    title: "Text to PDF",
    hint: "Print UTF-8 text or Markdown as plain text",
    icon: "document-text-outline",
    group: 2,
  },
  {
    id: "format",
    title: "Convert image",
    hint: "Save as JPEG, WebP, PNG or still GIF",
    icon: "swap-horizontal-outline",
    group: 2,
  },
  {
    id: "note",
    title: "Annotate PDF",
    hint: "Text, headers, notes and highlights",
    icon: "create-outline",
    group: 0,
  },
  {
    id: "reader",
    title: "Document reader",
    hint: "DOCX, EPUB, TXT, Markdown, XML and JSON",
    icon: "book-outline",
    group: 2,
    route: "/reader",
  },
  {
    id: "sheets",
    title: "Spreadsheets",
    hint: "Read XLSX sheets and CSV tables",
    icon: "grid-outline",
    group: 2,
    route: "/reader",
  },
  {
    id: "slides",
    title: "Slide reader",
    hint: "Browse PPTX slide text",
    icon: "albums-outline",
    group: 2,
    route: "/reader",
  },
  {
    id: "archive",
    title: "ZIP explorer",
    hint: "Browse and extract individual files",
    icon: "archive-outline",
    group: 2,
    route: "/reader",
  },
  {
    id: "office",
    title: "Office to PDF",
    hint: "Export document, sheet or slide text as PDF",
    icon: "document-text-outline",
    group: 2,
    route: "/reader",
  },
  {
    id: "studio",
    title: "Photo studio",
    hint: "Filters, cutouts, crop, retouch and batch export",
    icon: "sparkles-outline",
    group: 1,
    route: "/studio",
  },
  {
    id: "unblend",
    title: "Remove overlay",
    hint: "Reverse a watermark with its matching transparent PNG",
    icon: "layers-outline",
    group: 1,
    route: "/studio",
  },
  {
    id: "palette",
    title: "Extract palette",
    hint: "Dominant colors and developer snippets",
    icon: "eyedrop-outline",
    group: 3,
    route: "/studio",
  },
  {
    id: "viewer",
    title: "Image viewer",
    hint: "Preview JPG, PNG, WebP, GIF and SVG",
    icon: "image-outline",
    group: 1,
    route: "/reader",
  },
  {
    id: "color",
    title: "Color picker",
    hint: "Sample a photo or screenshot and copy color codes",
    icon: "color-palette-outline",
    group: 3,
  },
];
