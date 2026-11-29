import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { StatusImagem, StatusOrdem } from '../common/enums/status.enum';
import { DatabaseService } from '../database/database.service';
import { LocalidadesRepository } from '../localidades/localidades.repository';
import { StorageService } from '../storage/storage.service';
import { TiposOcorrenciaRepository } from '../tipos-ocorrencia/tipos-ocorrencia.repository';
import { ProblemMatcherService } from '../vision/problem-matcher.service';
import { VisionService } from '../vision/vision.service';
import { CreateProblemDto } from './dto/create-problem.dto';
import { ValidatedImage } from './pipes/image-file.pipe';
import { ProblemsRepository } from './problems.repository';
import { ProblemsService } from './problems.service';

describe('ProblemsService', () => {
  const image: ValidatedImage = {
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]),
    mimeType: 'image/jpeg',
    size: 4,
  };
  const dto: CreateProblemDto = {
    latitude: -23.6036,
    longitude: -46.9196,
    cep: '06700000',
    idTipoOcorr: 2,
    descricao: 'Buraco na faixa da direita',
  };
  const conn = { tag: 'conn' };

  let db: { transaction: jest.Mock };
  let problems: {
    createImagem: jest.Mock;
    createOcorrencia: jest.Mock;
    createOrdemServico: jest.Mock;
  };
  let localidades: { ensureExists: jest.Mock };
  let tipos: { findById: jest.Mock };
  let storage: { upload: jest.Mock; delete: jest.Mock; getUrl: jest.Mock };
  let vision: { describe: jest.Mock };
  let matcher: { match: jest.Mock };
  let service: ProblemsService;

  beforeEach(() => {
    db = {
      transaction: jest.fn((fn: (c: unknown) => unknown) => fn(conn)),
    };
    problems = {
      createImagem: jest.fn().mockResolvedValue(21),
      createOcorrencia: jest.fn().mockResolvedValue(31),
      createOrdemServico: jest.fn().mockResolvedValue(41),
    };
    localidades = { ensureExists: jest.fn() };
    tipos = { findById: jest.fn().mockResolvedValue({ id: 2 }) };
    storage = {
      upload: jest.fn().mockResolvedValue('problems/abc.jpg'),
      delete: jest.fn().mockResolvedValue(undefined),
      getUrl: jest.fn().mockResolvedValue('http://minio/signed'),
    };
    vision = {
      describe: jest.fn().mockResolvedValue({ caption: 'a pothole' }),
    };
    matcher = {
      match: jest.fn().mockResolvedValue({
        matched: true,
        idTipoSugerido: 2,
        palavras: ['pothole'],
      }),
    };

    service = new ProblemsService(
      db as unknown as DatabaseService,
      problems as unknown as ProblemsRepository,
      localidades as unknown as LocalidadesRepository,
      tipos as unknown as TiposOcorrenciaRepository,
      storage as unknown as StorageService,
      vision as unknown as VisionService,
      matcher as unknown as ProblemMatcherService,
    );
  });

  it('aprovada: grava imagem, ocorrência e abre ordem de serviço', async () => {
    const res = await service.create(7, dto, image);

    expect(localidades.ensureExists).toHaveBeenCalledWith('06700000', conn);
    expect(problems.createImagem).toHaveBeenCalledWith(
      {
        objectKey: 'problems/abc.jpg',
        status: StatusImagem.APROVADA,
        descricaoVlm: 'a pothole',
      },
      conn,
    );
    expect(problems.createOcorrencia).toHaveBeenCalledWith(
      expect.objectContaining({
        idUsuario: 7,
        idTipoOcorr: 2,
        idImagem: 21,
        latitude: -23.6036,
        longitude: -46.9196,
      }),
      conn,
    );
    expect(problems.createOrdemServico).toHaveBeenCalledWith(
      31,
      expect.any(Date),
      conn,
    );
    expect(res).toMatchObject({
      id: 31,
      statusImagem: StatusImagem.APROVADA,
      ordemServico: { id: 41, status: StatusOrdem.ABERTA },
      idTipoSugerido: 2,
      imagemUrl: 'http://minio/signed',
    });
  });

  it('rejeitada: grava como rejeitada, sem ordem de serviço, e responde 422', async () => {
    matcher.match.mockResolvedValue({ matched: false, palavras: [] });

    const err = await service.create(7, dto, image).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect((err as UnprocessableEntityException).getResponse()).toMatchObject({
      id: 31,
      statusImagem: StatusImagem.REJEITADA,
      idTipoSugerido: null,
      descricaoVlm: 'a pothole',
    });
    expect(problems.createImagem).toHaveBeenCalledWith(
      expect.objectContaining({ status: StatusImagem.REJEITADA }),
      conn,
    );
    expect(problems.createOrdemServico).not.toHaveBeenCalled();
    expect(storage.delete).not.toHaveBeenCalled();
  });

  it('tipo inexistente: 400 sem chamar a VLM', async () => {
    tipos.findById.mockResolvedValue(null);

    await expect(service.create(7, dto, image)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(vision.describe).not.toHaveBeenCalled();
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('remove o objeto do MinIO se a transação falhar', async () => {
    const dbError = new Error('deadlock');
    db.transaction.mockRejectedValue(dbError);

    await expect(service.create(7, dto, image)).rejects.toBe(dbError);
    expect(storage.delete).toHaveBeenCalledWith('problems/abc.jpg');
  });
});
