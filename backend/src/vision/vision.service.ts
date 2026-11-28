import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';
import { EnvironmentVariables } from '../config/env.validation';

export interface DescribeResult {
  caption: string;
}

/** Cliente HTTP do serviço VLM (FastAPI). Só devolve a legenda da imagem. */
@Injectable()
export class VisionService {
  private readonly logger = new Logger(VisionService.name);
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(
    private readonly http: HttpService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.baseUrl = config.get('VLM_URL', { infer: true }).replace(/\/+$/, '');
    this.timeout = config.get('VLM_TIMEOUT_MS', { infer: true });
  }

  async describe(buffer: Buffer, mimeType: string): Promise<DescribeResult> {
    const form = new FormData();
    const ext = mimeType === 'image/png' ? 'png' : 'jpg';
    form.append(
      'imagem',
      new Blob([new Uint8Array(buffer)], { type: mimeType }),
      `imagem.${ext}`,
    );

    try {
      const { data } = await firstValueFrom(
        this.http.post<DescribeResult>(`${this.baseUrl}/describe`, form, {
          timeout: this.timeout,
        }),
      );
      if (typeof data?.caption !== 'string') {
        throw new Error('Resposta da VLM sem "caption"');
      }
      return { caption: data.caption };
    } catch (err) {
      // 400 da VLM = a imagem não pôde ser aberta (passou pela checagem de
      // bytes mágicos, mas está corrompida).
      if (isAxiosError(err) && err.response?.status === 400) {
        throw new BadRequestException('Imagem inválida');
      }
      this.logger.error(`Falha ao chamar a VLM: ${(err as Error).message}`);
      throw new ServiceUnavailableException(
        'Serviço de análise de imagem indisponível. Tente novamente.',
      );
    }
  }
}
