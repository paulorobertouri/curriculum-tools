import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

export type ExtractedFile = {
  id: string;
  filename: string;
  text: string;
};

export const SUPPORTED_FILE_TYPES = '.txt,.pdf,.doc,.docx';
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const extractTextFromFile = async (file: File): Promise<string> => {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      'File exceeds the 10 MB browser processing limit. Compress the file or paste the CV text directly.',
    );
  }

  const extension = getFileExtension(file.name);

  if (extension === 'txt') {
    const text = (await file.text()).trim();
    if (!text) {
      throw new Error('The uploaded text file is empty.');
    }
    return text;
  }

  if (extension === 'pdf') {
    const text = await extractPdfText(file);
    if (!text) {
      throw new Error(
        'No readable text was found in this PDF. It may be an image-only scan; run OCR or paste the CV text directly.',
      );
    }
    return text;
  }

  if (extension === 'docx') {
    const text = await extractDocxText(file);
    if (!text) {
      throw new Error('No readable text was found in this .docx file.');
    }
    return text;
  }

  if (extension === 'doc') {
    throw new Error(
      'Legacy .doc files are not reliably supported in the browser. Convert this file to .docx or PDF, or paste the CV text.',
    );
  }

  throw new Error('Use a .txt, .pdf, or .docx file.');
};

const getFileExtension = (filename: string) =>
  filename.split('.').pop()?.toLowerCase() ?? '';

const extractPdfText = async (file: File): Promise<string> => {
  const pdfjs = await import('pdfjs-dist');
  const data = await file.arrayBuffer();
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const document = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(
      content.items
        .map(item => ('str' in item ? item.str : ''))
        .filter(Boolean)
        .join(' '),
    );
  }

  return pages.join('\n\n').trim();
};

const extractDocxText = async (file: File): Promise<string> => {
  const mammoth = await import('mammoth/mammoth.browser');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });

  return result.value.trim();
};
