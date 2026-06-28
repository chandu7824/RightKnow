import Tesseract from 'tesseract.js';

/**
 * Extract text from an image or PDF URL using Tesseract.js.
 * For PDFs, Tesseract works on image-based PDFs.
 */
export const extractTextFromFile = async (fileUrl) => {
  try {
    const { data: { text } } = await Tesseract.recognize(fileUrl, 'eng+hin', {
      logger: () => {}, // suppress logs
    });
    return text.trim();
  } catch (err) {
    throw new Error(`OCR failed: ${err.message}`);
  }
};
