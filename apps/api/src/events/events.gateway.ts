import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(private jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'secretKey',
      });
      
      client.data.user = payload;
      client.join(`user:${payload.sub}`); // Join user-specific room
      this.logger.log(`Client connected: ${client.id}, User: ${payload.sub}`);
    } catch (e) {
        this.logger.error('Connection unauthorized');
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:project')
  handleJoinProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() projectId: string,
  ) {
    client.join(`project:${projectId}`);
    this.logger.log(`User ${client.data.user?.sub} joined project room: ${projectId}`);
    return { event: 'joined:project', data: projectId };
  }

  @SubscribeMessage('leave:project')
  handleLeaveProject(
    @ConnectedSocket() client: Socket,
    @MessageBody() projectId: string,
  ) {
    client.leave(`project:${projectId}`);
    return { event: 'left:project', data: projectId };
  }

  // Method to emit events to project room and user room
  emitProjectUpdate(projectId: string, data: any, userId?: string) {
    // Ensure projectId is in the payload
    const payload = { projectId, ...data };
    
    // Emit to project room
    this.server.to(`project:${projectId}`).emit('processing:update', payload);
    
    // Emit to user room if userId is provided
    if (userId) {
      this.server.to(`user:${userId}`).emit('processing:update', payload);
    }
  }

  emitClipReady(projectId: string, data: any) {
      const payload = { projectId, ...data };
      this.server.to(`project:${projectId}`).emit('clip:ready', payload);
  }
  
  private extractToken(client: Socket): string | undefined {
      // Check auth object (standard for socket.io-client)
      if (client.handshake.auth?.token) {
        return client.handshake.auth.token;
      }
      
      // Check headers (fallback)
      const authHeader = client.handshake.headers.authorization;
      if (authHeader && authHeader.split(' ')[0] === 'Bearer') {
          return authHeader.split(' ')[1];
      }
      return undefined;
  }
}
