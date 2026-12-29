type Details = {
  intro: string;
  source: string;
  result: string;
  limit: string;
  action: string;
  steps: [string, string];
};
const pdf = "Unlocked PDF  ·  Up to 10 MB";
const image = "One image  ·  Up to 32 MB";
const batch = "Up to 6 images  ·  32 MB total";
export const details: Record<string, Details> = {
  photos: {
    intro: "Turn your photos into a single PDF, one image per page.",
    source: "Photo",
    result: "PDF",
    limit: batch,
    action: "Choose images",
    steps: [
      "Arrange your images in page order.",
      "Save the finished A4 PDF on this device.",
    ],
  },
  text: {
    intro: "Convert text or Markdown into a PDF with A4 pages.",
    source: "TXT",
    result: "PDF",
    limit: "TXT or Markdown  ·  Up to 128 KB",
    action: "Choose text file",
    steps: [
      "Choose a UTF-8 text file.",
      "Save the plain text as a PDF on this device.",
    ],
  },
  format: {
    intro: "Change your image format and control the size of your export.",
    source: "Photo",
    result: "JPEG",
    limit: image,
    action: "Choose image",
    steps: [
      "Select a new format and size.",
      "Save a separate image on this device.",
    ],
  },
  read: {
    intro: "Read a PDF and keep individual pages as images.",
    source: "PDF",
    result: "JPEG",
    limit: "One PDF  ·  Up to 32 MB",
    action: "Open PDF",
    steps: [
      "Scroll, pinch to zoom, or enter a page number.",
      "Bookmark a page or tap the image icon to save it as a JPEG.",
    ],
  },
  merge: {
    intro: "Bring multiple documents together in one PDF.",
    source: "PDF",
    result: "PDF",
    limit: "2–10 unlocked PDFs  ·  10 MB total",
    action: "Choose PDFs",
    steps: [
      "Arrange the files in the order you want.",
      "Combine up to 150 pages into one PDF.",
    ],
  },
  pages: {
    intro: "Pick the pages you need and put them in any order.",
    source: "PDF",
    result: "Pages",
    limit: pdf,
    action: "Choose PDF",
    steps: [
      "Enter page numbers or ranges, like 3, 1–2.",
      "Save up to 150 pages as a new PDF.",
    ],
  },
  stamp: {
    intro: "Add a custom text watermark to every page.",
    source: "PDF",
    result: "Stamp",
    limit: pdf,
    action: "Choose PDF",
    steps: [
      "Enter up to 48 Latin characters.",
      "Save a watermarked copy of your PDF.",
    ],
  },
  rotate: {
    intro: "Turn selected pages clockwise without changing the original.",
    source: "PDF",
    result: "90°",
    limit: pdf,
    action: "Choose PDF",
    steps: [
      "Select pages or leave the field blank for all.",
      "Rotate by 90°, 180° or 270° and save a copy.",
    ],
  },
  optimize: {
    intro: "Reduce file size while preserving image dimensions.",
    source: "PDF",
    result: "Smaller",
    limit: pdf,
    action: "Choose PDF",
    steps: [
      "Repack the document without resizing images.",
      "Save a copy if the result is smaller.",
    ],
  },
  note: {
    intro: "Add a header, footer, note or highlight to your document.",
    source: "PDF",
    result: "Note",
    limit: pdf,
    action: "Choose PDF",
    steps: [
      "Choose an annotation and enter your text.",
      "Apply it to every page in a new PDF.",
    ],
  },
  image: {
    intro: "Crop, rotate, resize or mirror your image in a few taps.",
    source: "Photo",
    result: "Edit",
    limit: image,
    action: "Choose image",
    steps: [
      "Pick a transform and output dimensions.",
      "Export a JPEG, PNG or WebP copy.",
    ],
  },
  color: {
    intro: "Sample a pixel to get its color values and matching shades.",
    source: "Photo",
    result: "Swatches",
    limit: image,
    action: "Choose image",
    steps: [
      "Tap a point on a photo or screenshot.",
      "Copy a color code or a matching shade.",
    ],
  },
  studio: {
    intro: "Adjust your photos and preview an effect before saving.",
    source: "Photo",
    result: "Studio",
    limit: batch,
    action: "Choose images",
    steps: [
      "Pick an effect and preview the first photo.",
      "Apply the settings to the entire selection.",
    ],
  },
  palette: {
    intro: "Find the dominant colors in a photo and copy them as CSS.",
    source: "Photo",
    result: "Swatches",
    limit: image,
    action: "Choose image",
    steps: [
      "Extract colors from your photo.",
      "Tap a swatch to copy its CSS value.",
    ],
  },
  unblend: {
    intro: "Remove a known overlay using the original transparent PNG.",
    source: "Photo",
    result: "Layers",
    limit: batch,
    action: "Choose images",
    steps: [
      "Add the matching overlay at its original size.",
      "Preview the result. Opaque areas cannot be restored.",
    ],
  },
  reader: {
    intro: "Read and search local documents, notes and ebooks.",
    source: "DOCX",
    result: "Read",
    limit: "One file  ·  Up to 32 MB",
    action: "Open file",
    steps: [
      "Choose a document on your device.",
      "Search the text, zoom in or export a PDF.",
    ],
  },
  sheets: {
    intro: "Browse spreadsheet tabs and search through rows.",
    source: "XLSX",
    result: "Table",
    limit: "XLSX up to 12 MB  ·  CSV up to 1 MB",
    action: "Open spreadsheet",
    steps: [
      "Pick an XLSX workbook or CSV file.",
      "Switch sheets or search the current rows.",
    ],
  },
  slides: {
    intro: "Read the text in your presentation, slide by slide.",
    source: "PPTX",
    result: "Slides",
    limit: "PPTX  ·  Up to 12 MB",
    action: "Open presentation",
    steps: [
      "Open a PowerPoint presentation.",
      "Browse slides and bookmark your place.",
    ],
  },
  archive: {
    intro: "Explore an archive and extract just the files you want.",
    source: "ZIP",
    result: "Files",
    limit: "ZIP  ·  Up to 12 MB",
    action: "Open ZIP",
    steps: [
      "Search for an entry by name.",
      "Tap an entry to extract it on this device.",
    ],
  },
  office: {
    intro: "Create a PDF from the text in an Office document.",
    source: "DOCX",
    result: "PDF",
    limit: "DOCX, XLSX or PPTX  ·  Up to 12 MB",
    action: "Choose document",
    steps: [
      "Select the document, sheet or slide to export.",
      "Save the text from one part or all parts.",
    ],
  },
  viewer: {
    intro: "Open a photo or illustration and zoom in on the details.",
    source: "Photo",
    result: "View",
    limit: image,
    action: "Open image",
    steps: [
      "Choose a JPG, PNG, GIF, WebP or SVG.",
      "Zoom in and scroll to explore the image.",
    ],
  },
};
