import { Test, TestingModule } from '@nestjs/testing';
import { EnvironmentControlController } from './environment-control.controller.js';

describe('EnvironmentControlController', () => {
  let controller: EnvironmentControlController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EnvironmentControlController],
    }).compile();

    controller = module.get<EnvironmentControlController>(EnvironmentControlController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
