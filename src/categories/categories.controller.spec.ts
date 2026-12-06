import { CategoriesController } from './categories.controller';

describe('CategoriesController', () => {
  const userId = 'user-1';
  const services = {
    create: { createCategory: jest.fn() },
    findAll: { findAllCategories: jest.fn() },
    delete: { deleteCategory: jest.fn() },
  };
  const controller = new CategoriesController(
    services.create as never,
    services.findAll as never,
    services.delete as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('deve delegar cada rota ao service com o userId autenticado', () => {
    const dto = { name: 'Mercado', parentId: 'root-1' };

    void controller.create(userId, dto);
    void controller.findAll(userId);
    void controller.delete(userId, 'category-1');

    expect(services.create.createCategory).toHaveBeenCalledWith(userId, dto);
    expect(services.findAll.findAllCategories).toHaveBeenCalledWith(userId);
    expect(services.delete.deleteCategory).toHaveBeenCalledWith(
      userId,
      'category-1',
    );
  });

  it('deve retornar o resultado do service', () => {
    const categories = [{ id: 'category-1' }];
    services.findAll.findAllCategories.mockReturnValue(categories);

    expect(controller.findAll(userId)).toBe(categories);
  });
});
