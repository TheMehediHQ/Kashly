const express = require("express");
const { createChatController } = require("../controllers/chat.controller");

const createChatRoutes = (optionalAuthMiddleware, services) => {
  const router = express.Router();
  const { handleChatMessage } = createChatController(services);

  if (optionalAuthMiddleware) {
    router.post("/chat", optionalAuthMiddleware, handleChatMessage);
  } else {
    router.post("/chat", handleChatMessage);
  }

  return router;
};

module.exports = createChatRoutes;
