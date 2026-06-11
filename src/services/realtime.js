import { io } from "socket.io-client";

let socket;

export const getRealtimeSocket = () => {
  if (!socket) {
    socket = io(process.env.REACT_APP_API_URL || "http://localhost:5000", {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });
  }

  return socket;
};

export const disconnectRealtimeSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
