// VLM de mentira para rodar o projeto sem o serviço real (FastAPI + Moondream).
// Mesmo contrato: POST /describe (multipart, campo `imagem`) → { caption }.
//
// A legenda sai, nesta ordem:
//   1. do texto `CAPTION=<legenda>` gravado dentro do arquivo (as imagens de
//      teste em test/fixtures trazem isso num chunk de texto do PNG);
//   2. da variável DEFAULT_CAPTION.
// Assim o resultado é previsível: a mesma imagem sempre recebe a mesma legenda.
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT ?? 8000);
const DEFAULT_CAPTION = process.env.DEFAULT_CAPTION ?? 'a pothole in the road';

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const json = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return json(res, 200, { status: 'ok', stub: true });
  }
  if (req.method === 'POST' && req.url === '/describe') {
    const body = await readBody(req);
    if (body.length === 0) return json(res, 400, { detail: 'imagem ausente' });
    const embedded = body.toString('latin1').match(/CAPTION=([^\x00\r\n]{1,300})/);
    const caption = embedded ? embedded[1].trim() : DEFAULT_CAPTION;
    console.log(`describe: ${body.length} bytes → "${caption}"`);
    return json(res, 200, { caption });
  }
  json(res, 404, { detail: 'not found' });
}).listen(PORT, () => console.log(`vlm-stub ouvindo em :${PORT}`));
