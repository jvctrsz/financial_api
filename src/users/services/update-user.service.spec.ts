import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { makePrisma, MockPrismaService } from '../test-utils/mock-prisma';
import { UpdateUserService } from './update-user.service';
import { userPublicSelect } from './user-public-select';

describe('UpdateUserService', () => {
  let prisma: MockPrismaService;
  let service: UpdateUserService;

  const currentPassword = 'current-password';
  let currentUser: { id: string; email: string; passwordHash: string };

  beforeAll(async () => {
    currentUser = {
      id: 'user-1',
      email: 'joao@example.com',
      passwordHash: await argon2.hash(currentPassword),
    };
  });

  const publicUser = {
    id: 'user-1',
    name: 'Joao',
    email: 'joao@example.com',
    createdAt: new Date('2026-06-17T00:00:00.000Z'),
  };

  beforeEach(() => {
    prisma = makePrisma();
    service = new UpdateUserService(prisma as unknown as PrismaService);
    prisma.user.findUnique.mockResolvedValue(currentUser);
    prisma.user.update.mockResolvedValue(publicUser);
  });

  it('deve atualizar nome isoladamente', async () => {
    await expect(
      service.updateUser('user-1', { name: 'Joao Atualizado' }),
    ).resolves.toBe(publicUser);

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { name: 'Joao Atualizado' },
      select: userPublicSelect,
    });
  });

  it('deve atualizar email isoladamente validando unicidade', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(currentUser)
      .mockResolvedValueOnce(null);

    await service.updateUser('user-1', {
      email: 'novo@example.com',
      currentPassword,
    });

    expect(prisma.user.findUnique).toHaveBeenNthCalledWith(2, {
      where: { email: 'novo@example.com' },
      select: { id: true },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { email: 'novo@example.com' },
      select: userPublicSelect,
    });
  });

  it('deve rejeitar email ja em uso por outro usuario', async () => {
    prisma.user.findUnique
      .mockResolvedValueOnce(currentUser)
      .mockResolvedValueOnce({ id: 'user-2' });

    await expect(
      service.updateUser('user-1', {
        email: 'usado@example.com',
        currentPassword,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('deve permitir manter o proprio email atual sem erro de unicidade', async () => {
    await service.updateUser('user-1', { email: 'joao@example.com' });

    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { email: 'joao@example.com' },
      select: userPublicSelect,
    });
  });

  it('deve atualizar senha gerando novo hash Argon2 sem retornar passwordHash', async () => {
    const plainPassword = 'password-123';

    const result = await service.updateUser('user-1', {
      password: plainPassword,
      currentPassword,
    });

    const savedHash = prisma.user.update.mock.calls[0][0].data.passwordHash;

    expect(savedHash).toEqual(expect.any(String));
    expect(savedHash).not.toBe(plainPassword);
    await expect(argon2.verify(savedHash, plainPassword)).resolves.toBe(true);
    expect(result).not.toHaveProperty('passwordHash');
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: savedHash, tokenVersion: { increment: 1 } },
      select: userPublicSelect,
    });
  });

  it('deve rejeitar atualizacao de usuario inexistente', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.updateUser('user-1', { name: 'Joao' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve rejeitar body sem nenhum campo informado', async () => {
    await expect(service.updateUser('user-1', {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it.each([
    ['senha', { password: 'new-password-123' }],
    ['email', { email: 'novo@example.com' }],
  ])('deve exigir senha atual para trocar %s', async (_, dto) => {
    await expect(service.updateUser('user-1', dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('deve rejeitar senha atual incorreta', async () => {
    await expect(
      service.updateUser('user-1', {
        password: 'new-password-123',
        currentPassword: 'wrong-password',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('nao deve exigir senha atual nem revogar sessoes ao trocar so o nome', async () => {
    await service.updateUser('user-1', { name: 'Joao' });

    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
