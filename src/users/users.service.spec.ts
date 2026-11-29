import { ConflictException, NotFoundException } from '@nestjs/common';
import { Papel } from '../common/enums/status.enum';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

describe('UsersService.updatePapel', () => {
  let repo: { findById: jest.Mock; updatePapel: jest.Mock };
  let service: UsersService;

  beforeEach(() => {
    repo = {
      findById: jest.fn().mockResolvedValue({
        id_usuario: 20,
        nome: 'Ana',
        papel: Papel.CIDADAO,
      }),
      updatePapel: jest.fn(),
    };
    service = new UsersService(repo as unknown as UsersRepository);
  });

  it('promove cidadão a gestor', async () => {
    const res = await service.updatePapel(11, 20, Papel.GESTOR);
    expect(repo.updatePapel).toHaveBeenCalledWith(20, Papel.GESTOR);
    expect(res).toEqual({ id: 20, nome: 'Ana', papel: Papel.GESTOR });
  });

  it('gestor não rebaixa a si mesmo: 409', async () => {
    await expect(
      service.updatePapel(11, 11, Papel.CIDADAO),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(repo.updatePapel).not.toHaveBeenCalled();
  });

  it('usuário inexistente: 404', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(
      service.updatePapel(11, 999, Papel.GESTOR),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
