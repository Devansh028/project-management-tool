import express from "express";
import {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  pinMessage,
  updateGroup,
} from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/conversations", getConversations);
router.post("/conversations", createConversation);
router.put("/conversations/:conversationId", updateGroup);

router.get("/messages/:conversationId", getMessages);
router.post("/messages", sendMessage);
router.put("/messages/:messageId", editMessage);
router.delete("/messages/:messageId", deleteMessage);
router.post("/messages/:messageId/react", reactToMessage);
router.put("/messages/:messageId/pin", pinMessage);

export default router;
