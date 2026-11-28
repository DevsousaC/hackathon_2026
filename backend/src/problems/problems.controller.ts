import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator';
import { Papel } from '../common/enums/tipo-problema.enum';
import {
  CreateProblemDto,
  CreateProblemMultipartDto,
} from './dto/create-problem.dto';
import {
  ProblemRejectedDto,
  ProblemResponseDto,
} from './dto/problem-response.dto';
import {
  StatusHistoryEntryDto,
  UpdateStatusDto,
} from './dto/update-status.dto';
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
    description: 'Ocorrência aprovada e registrada',
  })
  @ApiBadRequestResponse({
    description: 'Campos inválidos ou imagem ausente/corrompida',
  })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido ou expirado',
  })
  @ApiPayloadTooLargeResponse({ description: 'Imagem acima de 10 MB' })
  @ApiUnsupportedMediaTypeResponse({ description: 'Imagem não é JPEG/PNG' })
  @ApiUnprocessableEntityResponse({
    type: ProblemRejectedDto,
    description: 'Nenhuma palavra-chave casou com a descrição da imagem',
  })
  @ApiServiceUnavailableResponse({ description: 'Serviço VLM indisponível' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateProblemDto,
    @UploadedFile(ImageFilePipe) image: ValidatedImage,
  ): Promise<ProblemResponseDto> {
    return this.problemsService.create(user.id, dto, image);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Papel.GESTOR)
  @ApiOkResponse({
    type: StatusHistoryEntryDto,
    description: 'Status alterado; devolve o registro do histórico',
  })
  @ApiBadRequestResponse({ description: 'Status inválido ou id não é UUID' })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido ou expirado',
  })
  @ApiForbiddenResponse({ description: 'Usuário não é gestor' })
  @ApiNotFoundResponse({ description: 'Ocorrência não encontrada' })
  @ApiConflictResponse({ description: 'Mudança de status não permitida' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateStatusDto,
  ): Promise<StatusHistoryEntryDto> {
    return this.problemsService.updateStatus(id, user.id, dto);
  }

  @Get(':id/historico')
  @ApiOkResponse({ type: StatusHistoryEntryDto, isArray: true })
  @ApiUnauthorizedResponse({
    description: 'Token ausente, inválido ou expirado',
  })
  @ApiNotFoundResponse({ description: 'Ocorrência não encontrada' })
  getStatusHistory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StatusHistoryEntryDto[]> {
    return this.problemsService.getStatusHistory(id);
  }
}
