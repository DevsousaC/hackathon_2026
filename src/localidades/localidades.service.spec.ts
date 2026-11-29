import { HttpService } from '@nestjs/axios';
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from '../config/env.validation';
import { of, throwError } from 'rxjs';
import { LocalidadesRepository } from './localidades.repository';
import { LocalidadesService } from './localidades.service';

describe('LocalidadesService.resolve', () => {
  let repo: { findByCep: jest.Mock };
  let http: { get: jest.Mock };
  let service: LocalidadesService;

  beforeEach(() => {
    repo = { findByCep: jest.fn().mockResolvedValue(null) };
    http = { get: jest.fn() };
    const config = {
      get: (k: string) =>
        k === 'VIACEP_URL' ? 'https://viacep.test/ws/' : 1000,
    };
    service = new LocalidadesService(
      repo as unknown as LocalidadesRepository,
      http as unknown as HttpService,
      config as unknown as ConfigService<EnvironmentVariables, true>,
    );
  });

  it('usa a localidade do banco quando já tem bairro', async () => {
    const loc = {
      cep: '06700000',
      logradouro: 'Rua das Flores',
      bairro: 'Centro',
      cidade: 'Cotia',
      uf: 'SP',
    };
    repo.findByCep.mockResolvedValue(loc);

    await expect(service.resolve('06700000')).resolves.toBe(loc);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('CEP novo: completa pelo ViaCEP', async () => {
    http.get.mockReturnValue(
      of({
        data: {
          logradouro: 'Praça da Sé',
          bairro: 'Sé',
          localidade: 'São Paulo',
          uf: 'SP',
        },
      }),
    );

    await expect(service.resolve('01001000')).resolves.toEqual({
      cep: '01001000',
      logradouro: 'Praça da Sé',
      bairro: 'Sé',
      cidade: 'São Paulo',
      uf: 'SP',
    });
    expect(http.get).toHaveBeenCalledWith(
      'https://viacep.test/ws/01001000/json/',
      { timeout: 1000 },
    );
  });

  it('CEP inexistente no ViaCEP: 400', async () => {
    http.get.mockReturnValue(of({ data: { erro: 'true' } }));
    await expect(service.resolve('99999999')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('ViaCEP fora do ar: 503', async () => {
    http.get.mockReturnValue(throwError(() => new Error('ECONNREFUSED')));
    await expect(service.resolve('01001000')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
