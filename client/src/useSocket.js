import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL, getToken } from './api.js';

// Opens one Socket.IO connection while the page is on screen and closes it when the page is left.
// Returns the socket and "live" (true while the connection is open), used by the Live indicator.
export function useSocket() {
  const [socket, setSocket] = useState(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    // The token (if any) tells the server who we are, so it can put us in the right room.
    const s = io(API_URL || undefined, { auth: { token: getToken() } });
    s.on('connect', () => setLive(true));
    s.on('disconnect', () => setLive(false));
    setSocket(s);

    return () => {
      s.disconnect();
      setLive(false);
    };
  }, []);

  return { socket, live };
}
