import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';
import { normalizeBusinessLogo } from '../../../src/modules/members/business-logo';

describe('business logo upload', () => {
  const image = () => sharp({ create: { width: 817, height: 1024,
    channels: 3, background: '#aa7744' } });

  it('accepts JPEG bytes even when the browser calls the file PNG', async () => {
    const jpeg = await image().withMetadata({ orientation: 6 }).jpeg().toBuffer();
    expect((await sharp(jpeg).metadata()).exif).toBeDefined();
    const stored = await normalizeBusinessLogo({ buffer: jpeg, mimetype: 'image/png' });
    const metadata = await sharp(stored).metadata();
    expect(metadata.format).toBe('webp');
    expect(metadata.width).toBeLessThanOrEqual(1000);
    expect(metadata.height).toBeLessThanOrEqual(1000);
    expect(metadata.exif).toBeUndefined();
  });

  it.each(['png', 'webp'] as const)('accepts valid %s data', async format => {
    const buffer = await image().toFormat(format).toBuffer();
    await expect(normalizeBusinessLogo({ buffer, mimetype: `image/${format}` }))
      .resolves.toBeInstanceOf(Buffer);
  });

  it('rejects a filename or MIME label without supported image bytes', async () => {
    await expect(normalizeBusinessLogo({ buffer: Buffer.from('not an image'),
      mimetype: 'image/png' })).rejects.toThrow(BadRequestException);
  });
});
