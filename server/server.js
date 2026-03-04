import { WebSocketServer } from "ws";

const wss = new WebSocketServer({port:3000});

const rooms = new Map(); // roomId -> [socket1, socket2]

wss.on("connection", (socket) => {
  socket.on("message", (message) => {
    const data = JSON.parse(message);

    if (data.type === "join") {
      const { roomId } = data;

      if (!rooms.has(roomId)) {
        rooms.set(roomId, []);
      }

      const room = rooms.get(roomId);

      if (room.length >= 2) {
        socket.send(JSON.stringify({ type: "full" }));
        return;
      }

      room.push(socket);
      socket.roomId = roomId;

      if (room.length === 2) {
        room[0].send(JSON.stringify({ type: "ready" }));
        room[1].send(JSON.stringify({ type: "joined" }));
      }
    }

    // Forward signaling messages
    if (["offer", "answer", "candidate"].includes(data.type)) {
      const room = rooms.get(socket.roomId);
      if (!room) return;

      room.forEach((peer) => {
        if (peer !== socket) {
          peer.send(JSON.stringify(data));
        }
      });
    }
  });

  socket.on("close", () => {
    const room = rooms.get(socket.roomId);
    if (!room) return;

    rooms.set(
      socket.roomId,
      room.filter((peer) => peer !== socket)
    );
  });
});

console.log("Signaling server running on ws://localhost:3000");

