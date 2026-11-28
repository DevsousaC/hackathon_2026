import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { Papel } from '../src/common/enums/tipo-problema.enum';
import { StorageService } from '../src/storage/storage.service';

const PROBLEMA_ID = '6f1c2a4e-3b7d-4c8e-9a10-2b3c4d5e6f70';

// Smoke test sem infraestrutura (env em setup-env.ts, MinIO mockado). O fluxo
// completo (cadastro → login → envio) precisa do MySQL, MinIO e VLM mockada.

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(StorageService)
      .useValue({ onModuleInit: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health', () =>
    request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' }));

  it('POST /problems sem token → 401', () =>
    request(app.getHttpServer()).post('/problems').expect(401));

  it('POST /problems com token inválido → 401', () =>
    request(app.getHttpServer())
      .post('/problems')
      .set('Authorization', 'Bearer abc')
      .expect(401));

  const token = (papel: Papel) =>
    app.get(JwtService).sign({ sub: 'user-1', papel });

  it('PATCH /problems/:id/status como cidadão → 403', () =>
    request(app.getHttpServer())
      .patch(`/problems/${PROBLEMA_ID}/status`)
      .set('Authorization', `Bearer ${token(Papel.CIDADAO)}`)
      .send({ status: 'EM_ANALISE' })
      .expect(403));

  it('PATCH /problems/:id/status como gestor com status inválido → 400', () =>
    request(app.getHttpServer())
      .patch(`/problems/${PROBLEMA_ID}/status`)
      .set('Authorization', `Bearer ${token(Papel.GESTOR)}`)
      .send({ status: 'QUALQUER' })
      .expect(400));

  it('GET /problems/:id/historico com id que não é UUID → 400', () =>
    request(app.getHttpServer())
      .get('/problems/abc/historico')
      .set('Authorization', `Bearer ${token(Papel.CIDADAO)}`)
      .expect(400));

  it('POST /users com dados inválidos → 400', () =>
    request(app.getHttpServer())
      .post('/users')
      .send({ email: 'x', cpf: '11111111111' })
      .expect(400));
});
