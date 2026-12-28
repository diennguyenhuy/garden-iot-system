import { Test, TestingModule } from '@nestjs/testing';
import { GardensService } from './gardens.service.js';
import { SafeUser } from '../users/users.types.js';
import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

const mockUser = (id: string, role: UserRole): SafeUser => ({
  id,
  email: `${id}@example.com`,
  name: id,
  role,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('GardensService', () => {
  let service: GardensService;
  const prismaMock = {
    garden: {
      findUnique: vi.fn(),
    },
  };

    beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        GardensService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get(GardensService);
  });

  it('throws NotFoundException when garden does not exist', async () => {
    prismaMock.garden.findUnique.mockResolvedValue(null);

    await expect(
      service.assertGardenAccess('garden-1', mockUser('bob', UserRole.USER)),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when a USER accesses another user garden', async () => {
    prismaMock.garden.findUnique.mockResolvedValue({
      id: 'garden-1',
      name: 'Bob Garden',
      ownerId: 'bob',
    });

    await expect(
      service.assertGardenAccess('garden-1', mockUser('charlie', UserRole.USER)),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows owner and ADMIN to access garden', async () => {
    const garden = { id: 'garden-1', name: 'Bob Garden', ownerId: 'bob' };
    prismaMock.garden.findUnique.mockResolvedValue(garden);

    await expect(
      service.assertGardenAccess('garden-1', mockUser('bob', UserRole.USER)),
    ).resolves.toEqual(garden);

    await expect(
      service.assertGardenAccess('garden-1', mockUser('admin', UserRole.ADMIN)),
    ).resolves.toEqual(garden);
  });
});
