import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(AllExceptionsFilter.name);
    catch(exception: unknown, host: ArgumentsHost) {
        if (host.getType() !== 'http') throw exception;

        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
        let error = 'Internal Server Error';
        let message: string | string[] = 'Internal server error';

        if (exception instanceof HttpException) {
            statusCode = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (typeof exceptionResponse === 'string') {
                message = exceptionResponse;
                error = HttpStatus[statusCode] ?? 'Error';
            } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
                const resObj = exceptionResponse as Record<string, unknown>;
                message = (resObj.message as string | string[]) ?? exception.message;
                error = typeof resObj.error === 'string' ? resObj.error : (HttpStatus[statusCode] ?? 'Error');
            }
        } else {
            this.logger.error(`Unhandled exception on ${request.method} ${request.originalUrl}`, exception instanceof Error ? exception.stack : String(exception));
        }

        response.status(statusCode).json({
            statusCode,
            error,
            message,
            path: request.originalUrl,
            timestamp: new Date().toISOString(),
        });
    }
}