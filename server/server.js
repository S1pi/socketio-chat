import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Server } from "socket.io";

const app = express();
const server = createServer(app);
const io = new Server(server);

const __dirname = dirname(fileURLToPath(import.meta.url));

app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(join(__dirname, "index.html"));
});

io.on("connection", (socket) => {
  socket.data.nickname = "Anonymous";
  socket.data.currentRoom = "lobby";

  socket.join("lobby");
  socket.emit("message", "Welcome to the lobby!");
  socket
    .to("lobby")
    .emit("systemMessage", `${socket.data.nickname} has joined the lobby`);

  socket.on("setNickname", (nickname, ack) => {
    const trimmed = String(nickname || "")
      .trim()
      .slice(0, 24);

    socket.data.nickname = trimmed || "Anonymous";
    if (typeof ack === "function") {
      ack(socket.data.nickname);
    }
  });

  socket.on("joinRoom", (roomName, ack) => {
    const nextRoom = String(roomName || "").trim() || "lobby";
    const prevRoom = socket.data.currentRoom;

    if (prevRoom !== nextRoom) {
      socket.leave(prevRoom);
      socket.join(nextRoom);
      socket.data.currentRoom = nextRoom;

      // Notify users in the previous room
      io.to(prevRoom).emit(
        "systemMessage",
        `${socket.data.nickname} has left the room`
      );
      io.to(nextRoom).emit(
        "systemMessage",
        `${socket.data.nickname} has joined the room`
      );
    }
    if (typeof ack === "function") {
      ack(socket.data.currentRoom);
    }
  });

  socket.on("chatMsg", (msg) => {
    const message = String(msg || "").slice(0, 500);
    const nickname = socket.data.nickname || "Anonymous";
    const room = socket.data.currentRoom || "lobby";

    if (message) {
      io.to(room).emit("chatMsg", {
        nickname,
        text: message,
        room,
        time: Date.now(),
      });
    }
  });

  console.log("a user connected");
  socket.on("disconnect", () => {
    const room = socket.data.currentRoom || "lobby";
    io.to(room).emit(
      "systemMessage",
      `${socket.data.nickname} has disconnected`
    );
    console.log("user disconnected");
  });
});

server.listen(3000, () => {
  console.log("server running at http://localhost:3000");
});
