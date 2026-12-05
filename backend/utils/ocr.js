import Tesseract from 'tesseract.js';
import { PDFParse } from 'pdf-parse';

export async function extractTextFromFile(buffer, mimetype) {
  if (mimetype === 'application/pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const { text } = await parser.getText();
      if (text && text.trim().length > 50) return text;
      throw new Error('This PDF looks scanned (no text layer). Please upload it as a JPG/PNG image.');
    } finally {
      await parser.destroy();
    }
  }
  const { data } = await Tesseract.recognize(buffer, 'eng');
  return data.text;
}
