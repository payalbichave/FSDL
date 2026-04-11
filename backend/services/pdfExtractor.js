const fs = require('fs');
const path = require('path');

/**
 * Extract text from a PDF file using pdf-parse v2.
 * Falls back to empty string if extraction fails.
 */
async function extractTextFromPDF(filePath) {
  try {
    const { PDFParse } = require('pdf-parse');
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.join(__dirname, '..', filePath);
    const buffer = fs.readFileSync(absolutePath);
    const uint8 = new Uint8Array(buffer);
    const parser = new PDFParse(uint8);
    const result = await parser.getText();
    // pdf-parse v2 returns { pages: [{ text, num }] }
    if (result && result.pages) {
      return result.pages.map((p) => p.text).join('\n');
    }
    return typeof result === 'string' ? result : '';
  } catch (err) {
    console.error('PDF extraction failed:', err.message);
    return '';
  }
}

/**
 * Extract text from a text file.
 */
function extractTextFromFile(filePath) {
  try {
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.join(__dirname, '..', filePath);
    return fs.readFileSync(absolutePath, 'utf-8');
  } catch {
    return '';
  }
}

/**
 * Extract text based on file type.
 */
async function extractNoteContent(fileUrl, fileType) {
  if (fileType === 'pdf') return extractTextFromPDF(fileUrl);
  if (fileType === 'text') return extractTextFromFile(fileUrl);
  return ''; // images — no text extraction
}

module.exports = { extractTextFromPDF, extractTextFromFile, extractNoteContent };
