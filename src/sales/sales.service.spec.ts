import { Test, TestingModule } from '@nestjs/testing';
import { SalesService } from './sales.service.js';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { GardensService } from '../gardens/gardens.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { SafeUser } from '../users/users.types.js';

const bob: SafeUser = {
  id: 'bob',
  email: 'bob@example.com',
  name: 'Bob',
  role: UserRole.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('SalesService', () => {
  let service: SalesService;
  const txMock = {
    vegetable: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    sale: {
      create: vi.fn(),
    },
  };
  const prismaMock = {
    $transaction: vi.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
  };
  const gardensServiceMock = {
    assertGardenAccess: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    gardensServiceMock.assertGardenAccess.mockResolvedValue({
      id: 'garden-1',
      name: 'Bob Garden',
      ownerId: 'bob',
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: GardensService, useValue: gardensServiceMock },
      ],
    }).compile();

    service = moduleRef.get(SalesService);
  });

  it('throws NotFoundException when a vegetable is missing', async () => {
    txMock.vegetable.findMany.mockResolvedValue([]);

    await expect(
      service.create(
        { gardenId: 'garden-1', items: [{ vegetableId: 'veg-404', quantity: 1 }] },
        bob,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when a vegetable belongs to another garden', async () => {
    txMock.vegetable.findMany.mockResolvedValue([
      {
        id: 'veg-other',
        name: 'Tomato',
        gardenId: 'garden-2',
        quantityImported: 50,
        quantitySold: 0,
        sellingPrice: new Prisma.Decimal(10000),
      },
    ]);

    await expect(
      service.create(
        { gardenId: 'garden-1', items: [{ vegetableId: 'veg-other', quantity: 1 }] },
        bob,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws BadRequestException when requested quantity exceeds available stock', async () => {
    txMock.vegetable.findMany.mockResolvedValue([
      {
        id: 'veg-1',
        name: 'Spinach',
        gardenId: 'garden-1',
        quantityImported: 10,
        quantitySold: 8,
        sellingPrice: new Prisma.Decimal(15000),
      },
    ]);

    await expect(
      service.create(
        { gardenId: 'garden-1', items: [{ vegetableId: 'veg-1', quantity: 3 }] },
        bob,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(txMock.vegetable.update).not.toHaveBeenCalled();
  });

  it('computes exact Decimal totalAmount, increments quantitySold, and creates snapshot items', async () => {
    txMock.vegetable.findMany.mockResolvedValue([
      {
        id: 'veg-1',
        name: 'Spinach',
        gardenId: 'garden-1',
        quantityImported: 20,
        quantitySold: 0,
        sellingPrice: new Prisma.Decimal('15000.50'),
      },
      {
        id: 'veg-2',
        name: 'Kale',
        gardenId: 'garden-1',
        quantityImported: 10,
        quantitySold: 0,
        sellingPrice: new Prisma.Decimal('25000.25'),
      },
    ]);
    txMock.sale.create.mockImplementation(({ data }: { data: unknown }) => data);

    const result = (await service.create(
      {
        gardenId: 'garden-1',
        items: [
          { vegetableId: 'veg-1', quantity: 2 },
          { vegetableId: 'veg-2', quantity: 4 },
        ],
      },
      bob,
    )) as { totalAmount: Prisma.Decimal; gardenName: string };

    // 2 * 15000.50 + 4 * 25000.25 = 30001.00 + 100001.00 = 130002.00
    expect(result.totalAmount.toFixed(2)).toBe('130002.00');
    expect(result.gardenName).toBe('Bob Garden');
    expect(txMock.vegetable.update).toHaveBeenCalledTimes(2);
  });
});
