import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SafeUser } from '../users/users.types.js';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { JwtPayload } from '../auth/auth.types.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { OnEvent } from '@nestjs/event-emitter';
import { SENSOR_DATA_RECORDED_EVENT, type SensorDataRecordedEvent } from '../sensor-data/sensor-data.events.js';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: SafeUser;
  };
}

function extractToken(client: Socket): string | null {
  const authToken = client.handshake.auth.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, '').trim();
  }

  const authHeader = client.handshake.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.trim()) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }

  const queryToken = client.handshake.query.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.replace(/^Bearer\s+/i, '').trim();
  }
  return null;
}

function gardenRoom(gardenId: string): string {
  return `garden:${gardenId}`;
}

@WebSocketGateway({
  namespace: '/realtime',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;
  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly gardensService: GardensService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token = extractToken(client);
      if (!token) {
        client.emit('auth_error', { message: 'Missing authentication token' });
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        client.emit('auth_error', { message: 'User no longer exists' });
        client.disconnect(true);
        return;
      }

      client.data.user = user;
      this.logger.log(`Client connected: ${client.id} (user=${user.email}, role=${user.role})`);
    } catch {
      client.emit('auth_error', { message: 'Invalid or expired token' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const email = client.data.user?.email ?? 'unauthenticated';
    this.logger.log(`Client disconnected: ${client.id} (${email})`);
  }

  @SubscribeMessage('subscribe_garden')
  async handleSubscribeGarden(
    @ConnectedSocket() client: AuthenticatedSocket, 
    @MessageBody() payload: { gardenId?: unknown }
  ) {
    const user = client.data.user;
    if (!user) {
      return {
        ok: false,
        error: 'Unauthorized',
      };
    }

    const parsedId = uuidSchema.safeParse(payload.gardenId);
    if (!parsedId.success) {
      return {
        ok: false,
        error: 'Invalid gardenId (must be a valid UUID)',
      };
    }

    try {
      await this.gardensService.assertGardenAccess(parsedId.data, user);
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : 'Access denied',
      };
    }

    const room = gardenRoom(parsedId.data);
    await client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);

    return {
      ok: true,
      gardenId: parsedId.data,
      room,
    };
  }

  @SubscribeMessage('unsubscribe_garden')
  async handleUnsubscribeGarden(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { gardenId?: unknown }
  ) {
    const parsedId = uuidSchema.safeParse(payload.gardenId);
    if (!parsedId.success) {
      return {
        ok: false,
        error: 'Invalid gardenId (must be a valid UUID)',
      };
    }

    const room = gardenRoom(parsedId.data);
    await client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);

    return {
      ok: true,
      gardenId: parsedId.data,
      room,
    };
  }

  @OnEvent(SENSOR_DATA_RECORDED_EVENT)
  handleSensorDataRecorded(event: SensorDataRecordedEvent) {
    const room = gardenRoom(event.gardenId);
    this.server.to(room).emit('telemetry', event);
    this.logger.log(`Broadcasted telemetry to room ${room}: device=${event.deviceIdentifier}, temp=${event.temperature}, hum=${event.humidity}`);
  }
}
