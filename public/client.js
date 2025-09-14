const socket = io();

console.log("Socket.IO client started");

// DOM elements
const $messages = document.querySelector("#messages");
const $form = document.querySelector("#form");
const $input = $form.querySelector("input");
const $nick = document.querySelector("#nick");
const $saveNick = document.querySelector("#saveNick");
const $roomButtons = document.querySelectorAll(".room-btn");
const $currentRoom = document.querySelector("#currentRoom");
const $messagesContainer = document.querySelector(".messages-container");
const $scrollToBottom = document.querySelector("#scrollToBottom");

let currentRoom = "lobby";
let isAtBottom = true;

// Initialize with random nickname
socket.emit(
  "setNickname",
  `User-${Math.floor(Math.random() * 1000)}`,
  (ackNick) => {
    $nick.value = ackNick;
  }
);

// Nickname functionality
$saveNick.addEventListener("click", (e) => {
  alert("Nickname changed!");
  socket.emit("setNickname", $nick.value.trim(), (ackNick) => {
    $nick.value = ackNick;
  });
});

// Room button functionality
$roomButtons.forEach((button) => {
  button.addEventListener("click", (e) => {
    const roomName = button.dataset.room;

    // Update UI immediately
    $roomButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");

    // Join the room
    socket.emit("joinRoom", roomName, (ackRoom) => {
      currentRoom = ackRoom;
      $currentRoom.textContent = ackRoom;
    });
  });
});

// Chat form functionality
$form.addEventListener("submit", (e) => {
  e.preventDefault();
  const message = $input.value.trim();
  if (!message) return;
  socket.emit("chatMsg", message);
  $input.value = "";
});

// Scroll detection and scroll-to-bottom functionality
$messagesContainer.addEventListener("scroll", () => {
  const { scrollTop, scrollHeight, clientHeight } = $messagesContainer;
  isAtBottom = scrollTop + clientHeight >= scrollHeight - 5; // 5px threshold

  // Show/hide scroll to bottom button
  if (isAtBottom) {
    $scrollToBottom.classList.remove("visible");
  } else {
    $scrollToBottom.classList.add("visible");
  }
});

$scrollToBottom.addEventListener("click", () => {
  scrollToBottom(true);
});

// Function to scroll to bottom
const scrollToBottom = (force = false) => {
  if (isAtBottom || force) {
    $messagesContainer.scrollTo({
      top: $messagesContainer.scrollHeight,
      behavior: "smooth",
    });
  }
};

// Socket event handlers
socket.on("chatMsg", ({ nickname, text, room }) => {
  renderMessage(
    `<div class="message-content">
      <strong>${escapeHtml(nickname)}</strong>: ${escapeHtml(text)}
      <span class="room-tag">${escapeHtml(room)}</span>
    </div>`
  );
});

socket.on("systemMessage", (msg) => {
  renderMessage(`<div class="message-content">${escapeHtml(msg)}</div>`, true);
});

const renderMessage = (html, isSystem = false) => {
  const li = document.createElement("li");
  if (isSystem) {
    li.classList.add("system-message");
  }
  li.innerHTML = html;

  // Add a subtle entrance animation
  li.style.opacity = "0";
  li.style.transform = "translateY(10px)";

  $messages.appendChild(li);

  // Animate the message in
  requestAnimationFrame(() => {
    li.style.transition = "all 0.3s ease";
    li.style.opacity = "1";
    li.style.transform = "translateY(0)";
  });

  // Auto-scroll to bottom only if user is already at bottom
  setTimeout(() => {
    if (isAtBottom) {
      scrollToBottom();
    }
  }, 100);
};

// Small utility to prevent XSS attacks
const escapeHtml = (unsafe) => {
  return String(unsafe)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
};
