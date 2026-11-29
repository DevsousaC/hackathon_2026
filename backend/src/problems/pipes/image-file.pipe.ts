import {
  BadRequestException,
  Injectable,
  PayloadTooLargeException,
  PipeTransform,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export type ImageMimeType = 'image/jpeg' | 'image/png';

export interface ValidatedImage {
  buffer: Buffer;
  mimeType: ImageMimeType;
  size: number;
}

/** Detecta o tipo pelos bytes iniciais, sem confiar no Content-Type do cliente. */
function sniffMimeType(buf: Buffer): ImageMimeType | null {
  if (
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= png.length && png.every((b, i) => buf[i] === b)) {
    return 'image/png';
  }
  return null;
}

/**
 * Valida o arquivo do multipart: ausente → 400, acima de 10 MB → 413,
 * diferente de JPEG/PNG → 415.
 */
@Injectable()
export class ImageFilePipe implements PipeTransform<
  Express.Multer.File | undefined,
  ValidatedImage
> {
  transform(file: Express.Multer.File | undefined): ValidatedImage {
    if (!file?.buffer?.length) {
      throw new BadRequestException('O campo "imagem" é obrigatório');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new PayloadTooLargeException('Imagem acima de 10 MB');
    }
    const mimeType = sniffMimeType(file.buffer);
    if (!mimeType) {
      throw new UnsupportedMediaTypeException('A imagem deve ser JPEG ou PNG');
    }
    return { buffer: file.buffer, mimeType, size: file.size };
  }
}
