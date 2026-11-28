import {
  Injectable,
  Logger,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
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
import {
  ProblemRejectedDto,
  ProblemResponseDto,
} from './dto/problem-response.dto';
import { ValidatedImage } from './pipes/image-file.pipe';
import { ProblemsRepository } from './problems.repository';

const ER_NO_REFERENCED_ROW_2 = 'ER_NO_REFERENCED_ROW_2';

@Injectable()
export class ProblemsService {
  private readonly logger = new Logger(ProblemsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly problems: ProblemsRepository,
    private readonly ceps: CepRepository,
    private readonly storage: StorageService,
    private readonly vision: VisionService,
    private readonly matcher: ProblemMatcherService,
  ) {}

  async create(
    usuarioId: string,
    dto: CreateProblemDto,
    image: ValidatedImage,
  ): Promise<ProblemResponseDto> {
    // 1) Descreve a imagem e valida contra as palavras-chave.
    const { caption } = await this.vision.describe(
      image.buffer,
      image.mimeType,
    );
    const match = await this.matcher.match(caption);
    if (!match.matched) {
      const body: ProblemRejectedDto = {
        statusCode: 422,
        status: StatusProblema.REJEITADO,
        message: 'A imagem não parece mostrar um problema urbano reconhecido',
        descricaoVlm: caption,
      };
      throw new UnprocessableEntityException(body);
    }

    // 2) Tipo informado pelo app tem prioridade; senão, o sugerido pelo match.
    const tipoProblema = (dto.tipoProblema ??
      match.tipoSugerido) as TipoProblema;

    // 3) Upload para o MinIO.
    const objectKey = await this.storage.upload(image.buffer, image.mimeType);

    // 4) Grava tudo numa transação.
    const id = randomUUID();
    const createdAt = new Date();
    const status = StatusProblema.APROVADO;
    try {
      await this.db.transaction(async (conn) => {
        await this.ceps.ensureExists(dto.cep, conn);
        await this.problems.create(
          {
            id,
            usuarioId,
            tipoProblema,
            status,
            latitude: dto.latitude,
            longitude: dto.longitude,
            cep: dto.cep,
            descricaoVlm: caption,
            createdAt,
          },
          conn,
        );
        await this.problems.addImage(
          {
            id: randomUUID(),
            problemaId: id,
            objectKey,
            mimeType: image.mimeType,
            tamanhoBytes: image.size,
            createdAt,
          },
          conn,
        );
      });
    } catch (err) {
      // 5) Compensação: não deixa arquivo órfão no bucket.
      await this.storage
        .delete(objectKey)
        .catch((delErr: Error) =>
          this.logger.error(
            `Falha ao remover objeto órfão ${objectKey}: ${delErr.message}`,
          ),
        );
      // FK de usuario_id: o token é válido, mas o usuário não existe mais.
      if ((err as { code?: string })?.code === ER_NO_REFERENCED_ROW_2) {
        throw new UnauthorizedException('Usuário não encontrado');
      }
      throw err;
    }

    // 6) Resposta com URL assinada.
    return {
      id,
      tipoProblema,
      status,
      latitude: dto.latitude,
      longitude: dto.longitude,
      cep: dto.cep,
      descricaoVlm: caption,
      imagemUrl: await this.storage.getUrl(objectKey),
      createdAt,
    };
  }
}
