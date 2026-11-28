import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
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
  let problems: {
    create: jest.Mock;
    addImage: jest.Mock;
    addStatusHistory: jest.Mock;
    findStatusForUpdate: jest.Mock;
    updateStatus: jest.Mock;
    exists: jest.Mock;
    findStatusHistory: jest.Mock;
  };
  let ceps: { ensureExists: jest.Mock };
  let storage: { upload: jest.Mock; delete: jest.Mock; getUrl: jest.Mock };
  let vision: { describe: jest.Mock };
  let matcher: { match: jest.Mock };
  let service: ProblemsService;

  beforeEach(() => {
    db = { transaction: jest.fn((fn: (c: unknown) => unknown) => fn({})) };
    problems = {
      create: jest.fn(),
      addImage: jest.fn(),
      addStatusHistory: jest.fn(),
      findStatusForUpdate: jest.fn(),
      updateStatus: jest.fn(),
      exists: jest.fn(),
      findStatusHistory: jest.fn(),
    };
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

  it('registra a criação no histórico de status', async () => {
    const res = await service.create('user-1', dto, image);

    expect(problems.addStatusHistory).toHaveBeenCalledWith(
      expect.objectContaining({
        problemaId: res.id,
        statusAnterior: null,
        statusNovo: StatusProblema.APROVADO,
        alteradoPor: 'user-1',
      }),
      {},
    );
  });

  describe('updateStatus', () => {
    it('muda o status e grava o histórico na mesma transação', async () => {
      problems.findStatusForUpdate.mockResolvedValue(StatusProblema.APROVADO);

      const res = await service.updateStatus('prob-1', 'gestor-1', {
        status: StatusProblema.EM_ANALISE,
        observacao: 'Vistoria agendada',
      });

      expect(res).toMatchObject({
        problemaId: 'prob-1',
        statusAnterior: StatusProblema.APROVADO,
        statusNovo: StatusProblema.EM_ANALISE,
        observacao: 'Vistoria agendada',
        alteradoPor: 'gestor-1',
      });
      expect(problems.updateStatus).toHaveBeenCalledWith(
        'prob-1',
        StatusProblema.EM_ANALISE,
        {},
      );
      expect(problems.addStatusHistory).toHaveBeenCalledWith(res, {});
    });

    it('recusa com 409 uma mudança fora do fluxo', async () => {
      problems.findStatusForUpdate.mockResolvedValue(StatusProblema.APROVADO);

      await expect(
        service.updateStatus('prob-1', 'gestor-1', {
          status: StatusProblema.RESOLVIDO,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(problems.updateStatus).not.toHaveBeenCalled();
      expect(problems.addStatusHistory).not.toHaveBeenCalled();
    });

    it('responde 404 quando a ocorrência não existe', async () => {
      problems.findStatusForUpdate.mockResolvedValue(null);

      await expect(
        service.updateStatus('prob-x', 'gestor-1', {
          status: StatusProblema.EM_ANALISE,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('getStatusHistory', () => {
    it('responde 404 quando a ocorrência não existe', async () => {
      problems.exists.mockResolvedValue(false);

      await expect(service.getStatusHistory('prob-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('converte as linhas do banco', async () => {
      const createdAt = new Date('2026-11-28T12:00:00Z');
      problems.exists.mockResolvedValue(true);
      problems.findStatusHistory.mockResolvedValue([
        {
          id: 'h-1',
          problema_id: 'prob-1',
          status_anterior: null,
          status_novo: StatusProblema.APROVADO,
          observacao: null,
          alterado_por: 'user-1',
          created_at: createdAt,
        },
      ]);

      await expect(service.getStatusHistory('prob-1')).resolves.toEqual([
        {
          id: 'h-1',
          problemaId: 'prob-1',
          statusAnterior: null,
          statusNovo: StatusProblema.APROVADO,
          observacao: null,
          alteradoPor: 'user-1',
          createdAt,
        },
      ]);
    });
  });
});
