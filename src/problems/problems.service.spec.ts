import { UnprocessableEntityException } from '@nestjs/common';
import { CepRepository } from '../cep/cep.repository';
import {
  StatusProblema,
  TipoProblema,
} from '../common/enums/tipo-problema.enum';
import { DatabaseService } from '../database/database.service';
import { StorageService } from '../storage/storage.service';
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
    latitude: -23.5,
    longitude: -46.6,
    cep: '01310100',
  };

  let db: { transaction: jest.Mock };
  let problems: { create: jest.Mock; addImage: jest.Mock };
  let ceps: { ensureExists: jest.Mock };
  let storage: { upload: jest.Mock; delete: jest.Mock; getUrl: jest.Mock };
  let vision: { describe: jest.Mock };
  let matcher: { match: jest.Mock };
  let service: ProblemsService;

  beforeEach(() => {
    db = { transaction: jest.fn((fn: (c: unknown) => unknown) => fn({})) };
    problems = { create: jest.fn(), addImage: jest.fn() };
    ceps = { ensureExists: jest.fn() };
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
        tipoSugerido: TipoProblema.BURACO,
        palavras: ['pothole'],
      }),
    };

    service = new ProblemsService(
      db as unknown as DatabaseService,
      problems as unknown as ProblemsRepository,
      ceps as unknown as CepRepository,
      storage as unknown as StorageService,
      vision as unknown as VisionService,
      matcher as unknown as ProblemMatcherService,
    );
  });

  it('rejeita com 422 e não grava nada quando nenhuma palavra casa', async () => {
    matcher.match.mockResolvedValue({ matched: false, palavras: [] });

    const err = await service
      .create('user-1', dto, image)
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(UnprocessableEntityException);
    expect((err as UnprocessableEntityException).getResponse()).toMatchObject({
      status: StatusProblema.REJEITADO,
      descricaoVlm: 'a pothole',
    });
    expect(storage.upload).not.toHaveBeenCalled();
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('usa o tipo sugerido quando o app não informa', async () => {
    const res = await service.create('user-1', dto, image);

    expect(res).toMatchObject({
      tipoProblema: TipoProblema.BURACO,
      status: StatusProblema.APROVADO,
      cep: '01310100',
      descricaoVlm: 'a pothole',
      imagemUrl: 'http://minio/signed',
    });
    expect(ceps.ensureExists).toHaveBeenCalledWith('01310100', {});
    expect(problems.create).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 'user-1',
        tipoProblema: TipoProblema.BURACO,
      }),
      {},
    );
    expect(problems.addImage).toHaveBeenCalledWith(
      expect.objectContaining({
        objectKey: 'problems/abc.jpg',
        problemaId: res.id,
      }),
      {},
    );
  });

  it('prioriza o tipo informado pelo app', async () => {
    const res = await service.create(
      'user-1',
      { ...dto, tipoProblema: TipoProblema.ENTULHO },
      image,
    );
    expect(res.tipoProblema).toBe(TipoProblema.ENTULHO);
  });

  it('remove o objeto do MinIO se a transação falhar', async () => {
    const dbError = new Error('deadlock');
    db.transaction.mockRejectedValue(dbError);

    await expect(service.create('user-1', dto, image)).rejects.toBe(dbError);
    expect(storage.delete).toHaveBeenCalledWith('problems/abc.jpg');
  });
});
