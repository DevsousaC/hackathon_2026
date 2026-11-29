import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator';
import { Papel } from '../common/enums/status.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdatePapelDto, UsuarioPapelDto } from './dto/update-papel.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({ type: UserResponseDto, description: 'Usuário criado' })
  @ApiBadRequestResponse({ description: 'Dados inválidos' })
  @ApiConflictResponse({ description: 'CPF já cadastrado' })
  create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    return this.usersService.create(dto);
  }

  @Patch(':id/papel')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Papel.GESTOR)
  @ApiOkResponse({
    type: UsuarioPapelDto,
    description: 'Papel alterado; vale a partir do próximo login',
  })
  @ApiForbiddenResponse({ description: 'Só gestor' })
  @ApiNotFoundResponse({ description: 'Usuário inexistente' })
  @ApiConflictResponse({ description: 'Gestor tentando rebaixar a si mesmo' })
  updatePapel(
    @CurrentUser() gestor: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePapelDto,
  ): Promise<UsuarioPapelDto> {
    return this.usersService.updatePapel(gestor.id, id, dto.papel);
  }
}
