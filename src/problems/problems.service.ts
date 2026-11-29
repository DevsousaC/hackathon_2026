import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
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
    private readonly localidades: LocalidadesRepository,
    private readonly tipos: TiposOcorrenciaRepository,
    private readonly storage: StorageService,
    private readonly vision: VisionService,
    private readonly matcher: ProblemMatcherService,
  ) {}

  /**
   * Fluxo síncrono:
   *  1. confere o tipo escolhido;
   *  2. VLM descreve a imagem e a legenda é comparada às palavras-chave;
   *  3. sobe a imagem no MinIO (aprovada ou rejeitada, ambas ficam guardadas);
   *  4. transação: localidade → imagem → ocorrência → ordem de serviço
   *     (esta só quando aprovada);
   *  5. se a transação falhar, remove o objeto do MinIO;
   *  6. aprovada → 201; rejeitada → 422 (já gravada para auditoria).
   */
  async create(
    idUsuario: number,
    dto: CreateProblemDto,
    image: ValidatedImage,
  ): Promise<ProblemResponseDto> {
    // 1) Valida o tipo antes de gastar uma chamada à VLM.
    if (!(await this.tipos.findById(dto.idTipoOcorr))) {
      throw new BadRequestException('idTipoOcorr inexistente');
    }

    // 2) Descreve e valida.
    const { caption } = await this.vision.describe(
      image.buffer,
      image.mimeType,
    );
    const match = await this.matcher.match(caption);
    const statusImagem = match.matched
      ? StatusImagem.APROVADA
      : StatusImagem.REJEITADA;

    // 3) Upload.
    const objectKey = await this.storage.upload(image.buffer, image.mimeType);

    // 4) Persistência.
    const createdAt = new Date();
    let ids: { idOcorrencia: number; idOrdem: number | null };
    try {
      ids = await this.db.transaction(async (conn) => {
        await this.localidades.ensureExists(dto.cep, conn);
        const idImagem = await this.problems.createImagem(
          { objectKey, status: statusImagem, descricaoVlm: caption },
          conn,
        );
        const idOcorrencia = await this.problems.createOcorrencia(
          {
            idUsuario,
            idTipoOcorr: dto.idTipoOcorr,
            cep: dto.cep,
            latitude: dto.latitude,
            longitude: dto.longitude,
            idImagem,
            descricao: dto.descricao ?? null,
            createdAt,
          },
          conn,
        );
        const idOrdem = match.matched
          ? await this.problems.createOrdemServico(
              idOcorrencia,
              createdAt,
              conn,
            )
          : null;
        return { idOcorrencia, idOrdem };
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
      // Token válido, mas o usuário não existe mais.
      const e = err as { code?: string; message?: string };
      if (
        e?.code === ER_NO_REFERENCED_ROW_2 &&
        e.message?.includes('fk_ocorr_usuario')
      ) {
        throw new UnauthorizedException('Usuário não encontrado');
      }
      throw err;
    }

    const base = {
      id: ids.idOcorrencia,
      idTipoOcorr: dto.idTipoOcorr,
      idTipoSugerido: match.idTipoSugerido ?? null,
      latitude: dto.latitude,
      longitude: dto.longitude,
      cep: dto.cep,
      descricao: dto.descricao ?? null,
      descricaoVlm: caption,
    };

    // 6) Resposta.
    if (ids.idOrdem === null) {
      const body: ProblemRejectedDto = {
        ...base,
        statusCode: 422,
        statusImagem,
        message: 'A imagem não parece mostrar um problema urbano reconhecido',
      };
      throw new UnprocessableEntityException(body);
    }

    return {
      ...base,
      statusImagem,
      ordemServico: { id: ids.idOrdem, status: StatusOrdem.ABERTA },
      imagemUrl: await this.storage.getUrl(objectKey),
      createdAt,
    };
  }
}
