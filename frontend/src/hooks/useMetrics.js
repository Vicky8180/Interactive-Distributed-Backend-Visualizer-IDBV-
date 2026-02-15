import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

/**
 * Custom hook for real-time metrics via WebSocket
 */
function useMetrics() {
  const [metrics, setMetrics] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [config, setConfig] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Connect to metrics service
    const socket = io('http://localhost:3004', {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Connected to metrics service');
      setIsConnected(true);

      // Request metrics history on connect
      socket.emit('request-history', 100);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from metrics service');
      setIsConnected(false);
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    socket.on('metrics', (data) => {
      setMetrics(data);
    });

    socket.on('metrics-history', (history) => {
      if (history && history.length > 0) {
        setMetrics(history[history.length - 1]);
      }
    });

    // Fetch system configuration
    fetch('http://localhost:3004/metrics/config')
      .then((res) => res.json())
      .then((data) => setConfig(data))
      .catch((err) => console.error('Failed to fetch config:', err));

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, []);

  return { metrics, isConnected, config, socket: socketRef.current };
}

export default useMetrics;
