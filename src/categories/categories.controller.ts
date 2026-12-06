import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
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
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateCategoryService } from './services/create-category.service';
import { DeleteCategoryService } from './services/delete-category.service';
import { FindAllCategoriesService } from './services/find-all-categories.service';

@UseGuards(JwtGuard)
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly createCategoryService: CreateCategoryService,
    private readonly findAllCategoriesService: FindAllCategoriesService,
    private readonly deleteCategoryService: DeleteCategoryService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateCategoryDto) {
    return this.createCategoryService.createCategory(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllCategoriesService.findAllCategories(userId);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) categoryId: string,
  ) {
    return this.deleteCategoryService.deleteCategory(userId, categoryId);
  }
}
