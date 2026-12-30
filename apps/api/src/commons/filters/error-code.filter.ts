import { type ArgumentsHost, Catch, HttpException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

import { type ERROR_CODE, errorCodeSchema } from '@base/contracts';
import { ERROR_CODE_BY_STATUS } from '@commons/constants';

@Catch(HttpException)
export class ErrorCodeFilter extends BaseExceptionFilter<HttpException> {
  override catch(exception: HttpException, host: ArgumentsHost): void {
    const body = this.convertExceptionToResponseBody(exception);

    super.catch(new HttpException(body, exception.getStatus()), host);
  }

  private convertExceptionToResponseBody(exception: HttpException): Record<string, unknown> {
    const response = exception.getResponse();
    const details =
      typeof response === 'string'
        ? { statusCode: exception.getStatus(), message: response }
        : response;

    return {
      ...details,
      errorCode: undefined,
      code: this.findErrorCode(exception),
    };
  }

  private findErrorCode(exception: HttpException): ERROR_CODE | undefined {
    const ownCode = errorCodeSchema.safeParse(exception.errorCode);

    return ownCode.success ? ownCode.data : ERROR_CODE_BY_STATUS[exception.getStatus()];
  }
}
