import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CurrentUserId } from '../shared/decorators/current-user-id.decorator';
import {
  READ_RATE_LIMIT,
  WRITE_RATE_LIMIT,
} from '../shared/constants/rate-limit.constants';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { CreateCardService } from './services/create-card.service';
import { DeleteCardService } from './services/delete-card.service';
import { FindAllCardsService } from './services/find-all-cards.service';
import { UpdateCardService } from './services/update-card.service';
import { ChangeDefaultCardService } from './services/change-default-card.service';

@UseGuards(JwtGuard)
@Controller('cards')
export class CardsController {
  constructor(
    private readonly createCardService: CreateCardService,
    private readonly findAllCardsService: FindAllCardsService,
    private readonly updateCardService: UpdateCardService,
    private readonly deleteCardService: DeleteCardService,
    private readonly changeDefaultCardService: ChangeDefaultCardService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateCardDto) {
    return this.createCardService.createCard(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllCardsService.findAllCards(userId);
  }

  @Patch(':id')
  @Throttle(WRITE_RATE_LIMIT)
  update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) cardId: string,
    @Body() dto: UpdateCardDto,
  ) {
    return this.updateCardService.updateCard(userId, cardId, dto);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) cardId: string,
  ) {
    return this.deleteCardService.deleteCard(userId, cardId);
  }

  @Patch('default/:id')
  @Throttle(WRITE_RATE_LIMIT)
  change(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) cardId: string,
  ) {
    return this.changeDefaultCardService.changeDefaultCard(userId, cardId);
  }
}
