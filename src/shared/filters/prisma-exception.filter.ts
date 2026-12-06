import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const PRISMA_ERRORS: Record<string, [HttpStatus, string]> = {
  P2000: [HttpStatus.BAD_REQUEST, 'Valor muito longo para o campo.'],
  P2002: [HttpStatus.CONFLICT, 'Registro já existe.'],
  P2003: [HttpStatus.CONFLICT, 'Registro vinculado a outros dados.'],
  P2020: [HttpStatus.BAD_REQUEST, 'Valor fora do intervalo permitido.'],
  P2023: [HttpStatus.BAD_REQUEST, 'Identificador inválido.'],
  P2025: [HttpStatus.NOT_FOUND, 'Registro não encontrado.'],
};

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const mapped = PRISMA_ERRORS[error.code];

    if (!mapped) {
      return super.catch(error, host);
    }

    const [status, message] = mapped;

    return super.catch(new HttpException(message, status), host);
  }
}
