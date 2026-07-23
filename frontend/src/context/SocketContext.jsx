import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";
import { API_BASE_URL } from "../services/api";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef(new Map());

  const getSocket = useCallback(() => {
    if (socketRef.current) return socketRef.current;
    const socket = io(API_BASE_URL, {
      autoConnect: false,
      transports: ["websocket"],
      auth: { token },
    });
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socketRef.current = socket;
    return socket;
  }, [token]);

  const connect = useCallback(() => {
    const socket = getSocket();
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }, [getSocket, token]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  }, []);

  const emit = useCallback(
    (event, payload) => {
      const socket = getSocket();
      socket.emit(event, payload);
    },
    [getSocket]
  );

  const on = useCallback(
    (event, handler) => {
      const socket = getSocket();
      socket.on(event, handler);
      return () => socket.off(event, handler);
    },
    [getSocket]
  );

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  return (
    <SocketContext.Provider value={{ connect, disconnect, emit, on, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
