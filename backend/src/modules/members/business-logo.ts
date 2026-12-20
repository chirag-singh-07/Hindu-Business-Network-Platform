import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

type Upload = { buffer: Buffer; mimetype: string };

function signature(buffer: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    return 'png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
    return 'jpeg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP')
    return 'webp';
  return null;
}

export async function normalizeBusinessLogo(file: Upload): Promise<Buffer> {
  if (!file?.buffer?.length)
    throw new BadRequestException('A business logo is required');
  if (file.buffer.length > 5 * 1024 * 1024)
    throw new BadRequestException('Logo must be 5 MB or smaller');

  // Browser MIME types often follow the filename. Decode the actual bytes so
  // a JPEG downloaded with a .png name is accepted without trusting that label.
  const detected = signature(file.buffer);
  if (!detected)
    throw new BadRequestException('Upload a valid PNG, JPEG, or WebP image');
  try {
    const source = sharp(file.buffer, { limitInputPixels: 25_000_000, failOn: 'warning' });
    const metadata = await source.metadata();
    if (metadata.format !== detected || (metadata.pages ?? 1) !== 1) throw Error();
    return await source.rotate()
      .resize(1000, 1000, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
  } catch {
    throw new BadRequestException('Upload a valid still PNG, JPEG, or WebP image up to 25 megapixels');
  }
}
