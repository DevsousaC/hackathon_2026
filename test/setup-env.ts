// Variáveis mínimas para o ConfigModule validar sem um .env real.
// O pool do mysql2 só conecta na primeira query; o MinIO é mockado no teste.
Object.assign(process.env, {
  DB_HOST: '127.0.0.1',
  DB_USER: 'test',
  DB_NAME: 'test',
  JWT_SECRET: 'test-secret',
  MINIO_ENDPOINT: 'localhost',
  MINIO_ACCESS_KEY: 'test',
  MINIO_SECRET_KEY: 'test-secret',
  VLM_URL: 'http://localhost:8000',
});
