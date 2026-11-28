import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { StorageService } from '../src/storage/storage.service';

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

  it('POST /users com dados inválidos → 400', () =>
    request(app.getHttpServer())
      .post('/users')
      .send({ email: 'x', cpf: '11111111111' })
      .expect(400));
});
