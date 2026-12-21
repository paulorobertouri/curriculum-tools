import { describe, expect, it } from 'vitest';

import { MAX_FILE_SIZE_BYTES, extractTextFromFile } from '@/common/extractText';

describe('extractTextFromFile', () => {
  it('extracts plain text files', async () => {
    const file = new File(['CV text'], 'resume.txt', { type: 'text/plain' });

    await expect(extractTextFromFile(file)).resolves.toBe('CV text');
  });

  it('rejects empty text files', async () => {
    const file = new File(['   '], 'empty.txt', { type: 'text/plain' });

    await expect(extractTextFromFile(file)).rejects.toThrow('empty');
  });

  it('rejects files larger than the 10 MB limit', async () => {
    const largeFile = new File(['x'], 'huge.txt', { type: 'text/plain' });
    Object.defineProperty(largeFile, 'size', {
      value: MAX_FILE_SIZE_BYTES + 1,
    });

    await expect(extractTextFromFile(largeFile)).rejects.toThrow('10 MB');
  });

  it('rejects legacy doc files with a clear message', async () => {
    const file = new File(['binary'], 'resume.doc');

    await expect(extractTextFromFile(file)).rejects.toThrow('Legacy .doc');
  });
});
