import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { EnvironmentVariables } from '../config/env.validation';
import { Localidade, LocalidadesRepository } from './localidades.repository';

interface ViaCepResponse {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

/**
 * Endereço completo a partir do CEP. Usa `localidades` quando o bairro já
 * está lá; senão consulta o ViaCEP. Sem fallback: ViaCEP fora do ar → 503.
 */
@Injectable()
export class LocalidadesService {
  private readonly logger = new Logger(LocalidadesService.name);
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(
    private readonly repo: LocalidadesRepository,
    private readonly http: HttpService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.baseUrl = config
      .get('VIACEP_URL', { infer: true })
      .replace(/\/+$/, '');
    this.timeout = config.get('VIACEP_TIMEOUT_MS', { infer: true });
  }

  async resolve(cep: string): Promise<Localidade> {
    const existing = await this.repo.findByCep(cep);
    if (existing?.bairro) return existing;

    const data = await this.fetchViaCep(cep);
    if (data.erro === true || data.erro === 'true') {
      throw new BadRequestException('CEP não encontrado');
    }
    return {
      cep,
      logradouro: data.logradouro || null,
      bairro: data.bairro || null,
      cidade: data.localidade || null,
      uf: data.uf || null,
    };
  }

  private async fetchViaCep(cep: string): Promise<ViaCepResponse> {
    try {
      const { data } = await firstValueFrom(
        this.http.get<ViaCepResponse>(`${this.baseUrl}/${cep}/json/`, {
          timeout: this.timeout,
        }),
      );
      return data ?? {};
    } catch (err) {
      this.logger.error(
        `Falha ao consultar o ViaCEP: ${(err as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'Serviço de CEP indisponível. Tente novamente.',
      );
    }
  }
}
