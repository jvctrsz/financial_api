import { CardsController } from './cards.controller';

describe('CardsController', () => {
  const userId = 'user-1';
  const services = {
    create: { createCard: jest.fn() },
    findAll: { findAllCards: jest.fn() },
    update: { updateCard: jest.fn() },
    delete: { deleteCard: jest.fn() },
    changeDefault: { changeDefaultCard: jest.fn() },
  };
  const controller = new CardsController(
    services.create as never,
    services.findAll as never,
    services.update as never,
    services.delete as never,
    services.changeDefault as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('deve delegar cada rota ao service com o userId autenticado', () => {
    const dto = { name: 'Nubank', closingDay: 6 };

    void controller.create(userId, dto);
    void controller.findAll(userId);
    void controller.update(userId, 'card-1', { name: 'Inter' });
    void controller.delete(userId, 'card-1');
    void controller.change(userId, 'card-1');

    expect(services.create.createCard).toHaveBeenCalledWith(userId, dto);
    expect(services.findAll.findAllCards).toHaveBeenCalledWith(userId);
    expect(services.update.updateCard).toHaveBeenCalledWith(userId, 'card-1', {
      name: 'Inter',
    });
    expect(services.delete.deleteCard).toHaveBeenCalledWith(userId, 'card-1');
    expect(services.changeDefault.changeDefaultCard).toHaveBeenCalledWith(
      userId,
      'card-1',
    );
  });

  it('deve retornar o resultado do service', () => {
    const cards = [{ id: 'card-1' }];
    services.findAll.findAllCards.mockReturnValue(cards);

    expect(controller.findAll(userId)).toBe(cards);
  });
});
