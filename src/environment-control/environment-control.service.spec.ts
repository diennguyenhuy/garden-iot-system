import { Test, TestingModule } from '@nestjs/testing';
import { EnvironmentControlService } from './environment-control.service.js';

describe('EnvironmentControlService', () => {
  let service: EnvironmentControlService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EnvironmentControlService],
    }).compile();

    service = module.get<EnvironmentControlService>(EnvironmentControlService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
