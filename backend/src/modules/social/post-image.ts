import {
  BadRequestException,
  Logger,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Types } from 'mongoose';

export type Photo = { buffer: Buffer };
const folder = join(process.cwd(), 'uploads', 'post-images');
const file = (id: Types.ObjectId) => join(folder, id.toHexString() + '.webp');

export async function savePhoto(id: Types.ObjectId, photo: Photo) {
  let result;
  try {
    const data = photo.buffer;
    const header = data.subarray(0, 12).toString('hex');
    if (!/^(ffd8ff|89504e470d0a1a0a|52494646........57454250)/.test(header))
      throw Error();
    const image = sharp(data, {
      limitInputPixels: 25000000,
      failOn: 'warning',
    });
    const meta = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1)
      throw Error();
    result = await image
      .rotate()
      .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new BadRequestException(
      'Choose a valid, still JPEG, PNG or WebP up to 25 megapixels.',
    );
  }
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try {
    await writeFile(file(id), result.data, { flag: 'wx', mode: 0o600 });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') await removePhoto(id);
    throw e;
  }
  return { width: result.info.width, height: result.info.height };
}
export async function removePhoto(id: Types.ObjectId) {
  try {
    await rm(file(id), { force: true });
  } catch {
    Logger.error('Post photo cleanup failed for ' + String(id), 'PostImage');
  }
}
export async function readPhoto(id: Types.ObjectId) {
  try {
    return new StreamableFile(await readFile(file(id)), { type: 'image/webp' });
  } catch {
    throw new NotFoundException('Image unavailable');
  }
}
