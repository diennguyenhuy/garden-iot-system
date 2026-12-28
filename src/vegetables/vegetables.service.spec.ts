import { Test, TestingModule } from '@nestjs/testing';
import { VegetablesService } from './vegetables.service.js';
import { SafeUser } from '../users/users.types.js';
import { BadRequestException } from '@nestjs/common';
import { GardensService } from '../gardens/gardens.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

const bob: SafeUser = {
  id: 'bob',
  email: 'bob@example.com',
  name: 'Bob',
  role: UserRole.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('VegetablesService', () => {
  let service: VegetablesService;
  const txMock = {
    vegetablePrice: {
      findFirst: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    vegetable: {
      update: vi.fn(),
    },
  };
  const prismaMock = {
    vegetable: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
  };
  const gardensServiceMock = {
    assertGardenAccess: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        VegetablesService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: GardensService, useValue: gardensServiceMock },
      ],
    }).compile();

    service = moduleRef.get(VegetablesService);
  });

  it('rejects update when quantitySold exceeds quantityImported', async () => {
    prismaMock.vegetable.findUnique.mockResolvedValue({
      id: 'veg-1',
      name: 'Spinach',
      gardenId: 'garden-1',
      quantityImported: 20,
      quantitySold: 5,
      sellingPrice: new Prisma.Decimal(15000),
      garden: { id: 'garden-1', name: 'Bob Garden', ownerId: 'bob' },
    });

    await expect(
      service.update('veg-1', { quantitySold: 25 }, bob),
    ).rejects.toThrow(BadRequestException);
    expect(prismaMock.vegetable.update).not.toHaveBeenCalled();
  });

  it('closes previous active price with effectiveTo > effectiveFrom on updatePrice', async () => {
    const futureEffectiveFrom = new Date(Date.now() + 5000);
    prismaMock.vegetable.findUnique.mockResolvedValue({
      id: 'veg-1',
      name: 'Spinach',
      gardenId: 'garden-1',
      quantityImported: 20,
      quantitySold: 0,
      sellingPrice: new Prisma.Decimal(15000),
      garden: { id: 'garden-1', name: 'Bob Garden', ownerId: 'bob' },
    });
    txMock.vegetablePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      effectiveFrom: futureEffectiveFrom,
      effectiveTo: null,
    });
    txMock.vegetablePrice.create.mockResolvedValue({
      id: 'price-2',
      price: new Prisma.Decimal(20000),
      effectiveTo: null,
    });
    txMock.vegetable.update.mockResolvedValue({
      id: 'veg-1',
      sellingPrice: new Prisma.Decimal(20000),
    });

    await service.updatePrice('veg-1', { price: 20000 }, bob);

    const updateCall = txMock.vegetablePrice.update.mock.calls[0][0] as {
      data: { effectiveTo: Date };
    };
    expect(updateCall.data.effectiveTo.getTime()).toBeGreaterThan(
      futureEffectiveFrom.getTime(),
    );
  });
});
