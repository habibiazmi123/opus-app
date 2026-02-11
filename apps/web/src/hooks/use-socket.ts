'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from './use-auth-store';
import { projectKeys } from './use-projects';
import { clipKeys } from './use-clips';
import type { ProcessingUpdate, ClipReadyEvent } from '@viralclip/shared';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface UseSocketOptions {
  /** Project ID to subscribe to for processing updates */
  projectId?: string;
  /** Callback when processing status changes */
  onProcessingUpdate?: (update: ProcessingUpdate) => void;
  /** Callback when a new clip is ready */
  onClipReady?: (event: ClipReadyEvent) => void;
}

/**
 * WebSocket hook for real-time updates.
 * Automatically connects when authenticated and subscribes to project-specific rooms.
 */
export function useSocket(options: UseSocketOptions = {}) {
  const { projectId, onProcessingUpdate, onClipReady } = options;
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { token } = useAuthStore();
  const queryClient = useQueryClient();

  // Store callbacks in refs to avoid reconnection on every render
  const onProcessingUpdateRef = useRef(onProcessingUpdate);
  const onClipReadyRef = useRef(onClipReady);
  onProcessingUpdateRef.current = onProcessingUpdate;
  onClipReadyRef.current = onClipReady;

  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);

      // Join the project room if specified
      if (projectId) {
        socket.emit('join:project', projectId);
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Listen for processing updates
    socket.on('processing:update', (update: ProcessingUpdate) => {
      // Invalidate the project query so UI refreshes
      queryClient.invalidateQueries({
        queryKey: projectKeys.detail(update.projectId),
      });
      onProcessingUpdateRef.current?.(update);
    });

    // Listen for clip-ready events
    socket.on('clip:ready', (event: ClipReadyEvent) => {
      // Invalidate clips for the current project
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: clipKeys.byProject(projectId),
        });
      }
      onClipReadyRef.current?.(event);
    });

    socket.on('connect_error', (err) => {
      console.warn('Socket connection error:', err.message);
    });

    return () => {
      if (projectId) {
        socket.emit('leave:project', projectId);
      }
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [token, projectId, queryClient]);

  const emit = useCallback((event: string, data?: unknown) => {
    socketRef.current?.emit(event, data);
  }, []);

  return {
    isConnected,
    socket: socketRef.current,
    emit,
  };
}
