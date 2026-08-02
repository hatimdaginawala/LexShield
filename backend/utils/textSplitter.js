// backend/utils/textSplitter.js

/**
 * Split text into semantic chunks for embedding
 * Preserves legal document structure when possible
 */
class TextSplitter {
  constructor(options = {}) {
    this.chunkSize = options.chunkSize || 1000;
    this.chunkOverlap = options.chunkOverlap || 200;
    this.minChunkSize = options.minChunkSize || 100;
  }

  /**
   * Split text into chunks with overlap
   */
  splitText(text) {
    if (!text || text.length === 0) {
      return [];
    }

    // Clean text
    const cleanText = this.cleanText(text);
    
    // Try to split by paragraphs first
    let chunks = this.splitByParagraphs(cleanText);
    
    // If paragraphs are too large, split by sentences
    if (chunks.some(chunk => chunk.length > this.chunkSize * 2)) {
      chunks = this.splitBySentences(cleanText);
    }
    
    // If still too large, split by fixed size
    if (chunks.some(chunk => chunk.length > this.chunkSize * 2)) {
      chunks = this.splitByFixedSize(cleanText);
    }
    
    // Ensure minimum chunk size and add overlap
    return this.ensureMinChunkSize(chunks);
  }

  /**
   * Clean text by normalizing whitespace
   */
  cleanText(text) {
    return text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Split by paragraphs (double newlines)
   */
  splitByParagraphs(text) {
    const paragraphs = text.split(/\n\s*\n/);
    const chunks = [];
    let currentChunk = '';

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) continue;

      if (currentChunk.length + trimmed.length <= this.chunkSize) {
        currentChunk += (currentChunk ? ' ' : '') + trimmed;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk);
        }
        currentChunk = trimmed;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk);
    }

    return chunks;
  }

  /**
   * Split by sentences (periods, question marks, exclamation points)
   */
  splitBySentences(text) {
    // Split by sentence boundaries
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const chunks = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;

      if (currentChunk.length + trimmed.length <= this.chunkSize) {
        currentChunk += (currentChunk ? ' ' : '') + trimmed;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk);
        }
        currentChunk = trimmed;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk);
    }

    return chunks;
  }

  /**
   * Split by fixed size with overlap
   */
  splitByFixedSize(text) {
    const chunks = [];
    let start = 0;
    const textLength = text.length;

    while (start < textLength) {
      let end = Math.min(start + this.chunkSize, textLength);
      
      // Try to find a natural break point (space, newline)
      if (end < textLength) {
        const searchStart = Math.max(start, end - 50);
        const searchEnd = Math.min(end + 50, textLength);
        const segment = text.substring(searchStart, searchEnd);
        
        // Look for paragraph break
        let breakPoint = segment.lastIndexOf('\n\n');
        if (breakPoint === -1 || breakPoint < 20) {
          // Look for sentence break
          breakPoint = segment.lastIndexOf('. ');
          if (breakPoint === -1 || breakPoint < 20) {
            // Look for space
            breakPoint = segment.lastIndexOf(' ');
          }
        }
        
        if (breakPoint > 20 && breakPoint < segment.length - 20) {
          end = searchStart + breakPoint + 1;
        }
      }
      
      chunks.push(text.substring(start, end).trim());
      start = end - this.chunkOverlap;
      
      if (start < 0) start = 0;
      if (start >= textLength - this.minChunkSize) break;
    }

    return chunks.filter(chunk => chunk.length >= this.minChunkSize);
  }

  /**
   * Ensure all chunks meet minimum size
   */
  ensureMinChunkSize(chunks) {
    if (chunks.length <= 1) return chunks;

    const result = [];
    let currentChunk = '';

    for (const chunk of chunks) {
      if (!currentChunk) {
        currentChunk = chunk;
      } else if (currentChunk.length + chunk.length <= this.chunkSize) {
        currentChunk += ' ' + chunk;
      } else {
        if (currentChunk.length >= this.minChunkSize) {
          result.push(currentChunk);
        } else if (result.length > 0) {
          // Merge with previous chunk if too small
          const last = result[result.length - 1];
          if (last.length + currentChunk.length <= this.chunkSize) {
            result[result.length - 1] = last + ' ' + currentChunk;
          } else {
            result.push(currentChunk);
          }
        } else {
          result.push(currentChunk);
        }
        currentChunk = chunk;
      }
    }

    if (currentChunk) {
      if (currentChunk.length < this.minChunkSize && result.length > 0) {
        const last = result[result.length - 1];
        if (last.length + currentChunk.length <= this.chunkSize) {
          result[result.length - 1] = last + ' ' + currentChunk;
        } else {
          result.push(currentChunk);
        }
      } else {
        result.push(currentChunk);
      }
    }

    return result;
  }

  /**
   * Create overlapping chunks from a single text
   */
  createOverlappingChunks(text, chunkSize = 1000, overlap = 200) {
    this.chunkSize = chunkSize;
    this.chunkOverlap = overlap;
    return this.splitText(text);
  }
}

module.exports = TextSplitter;