import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";

@Injectable()
export class HttpLoggerMiddleware implements NestMiddleware {
    private readonly logger = new Logger('HTTP');

    use(req: Request, res: Response, next: NextFunction) {
        const startTime = Date.now();
        const { method, originalUrl } = req;

        res.on('finish', () => {
            const durationMs = Date.now() - startTime;
            const statusCode = res.statusCode;
            const line = `${method} ${originalUrl} ${statusCode} - ${durationMs}ms`;

            if (statusCode >= 500) {
                this.logger.error(line);
            } else if (statusCode >= 400) {
                this.logger.warn(line);
            } else {
                this.logger.log(line);
            }
        });

        next();
    }
}