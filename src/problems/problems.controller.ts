import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiPayloadTooLargeResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator';
import {
  CreateProblemDto,
  CreateProblemMultipartDto,
} from './dto/create-problem.dto';
import {
  ProblemRejectedDto,
  ProblemResponseDto,
} from './dto/problem-response.dto';
import {
  ImageFilePipe,
  MAX_IMAGE_BYTES,
  type ValidatedImage,
} from './pipes/image-file.pipe';
import { ProblemsService } from './problems.service';

@ApiTags('problems')
@ApiBearerAuth()
@Controller('problems')
@UseGuards(JwtAuthGuard)
export class ProblemsController {
  constructor(private readonly problemsService: ProblemsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('imagem', {
      // Sem `storage`: o multer mantém o arquivo em memória (file.buffer).
      // Multer corta acima do limite e o Nest responde 413.
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: CreateProblemMultipartDto })
  @ApiCreatedResponse({
    type: ProblemResponseDto,
    description: 'Ocorrência aprovada: gravada com ordem de serviço aberta',
  })
  @ApiBadRequestResponse({
    description:
      'Campos inválidos, idTipoOcorr inexistente ou imagem ausente/corrompida',
  })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido ou expirado',
  })
  @ApiPayloadTooLargeResponse({ description: 'Imagem acima de 10 MB' })
  @ApiUnsupportedMediaTypeResponse({ description: 'Imagem não é JPEG/PNG' })
  @ApiUnprocessableEntityResponse({
    type: ProblemRejectedDto,
    description:
      'Nenhuma palavra-chave casou com a legenda. A ocorrência fica gravada com a imagem rejeitada e sem ordem de serviço.',
  })
  @ApiServiceUnavailableResponse({ description: 'Serviço VLM indisponível' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateProblemDto,
    @UploadedFile(ImageFilePipe) image: ValidatedImage,
  ): Promise<ProblemResponseDto> {
    return this.problemsService.create(user.id, dto, image);
  }
}
