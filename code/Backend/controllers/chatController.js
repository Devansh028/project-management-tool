import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { emitToRoom, emitToUser } from "../services/socketService.js";

const resolveUserId = (req) =>
  req.user?.id || req.user?._id || req.query.userId || req.body?.userId || req.body?.senderId;

export const getConversations = async (req, res) => {
  try {
    const userId = resolveUserId(req);
    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const conversations = await Conversation.find({
      participants: userId,
    })
      .populate("participants", "name email role avatar")
      .populate({
        path: "lastMessage",
        populate: { path: "senderId", select: "name" },
      })
      .sort({ lastMessageAt: -1 });

    res.status(200).json(conversations);
  } catch (err) {
    console.error("getConversations error:", err);
    res.status(500).json({ message: "Failed to fetch conversations" });
  }
};

export const createConversation = async (req, res) => {
  try {
    const { name, type = "direct", participantIds, projectId, teamId, description } = req.body;
    const userId = resolveUserId(req);

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const members = new Set([userId.toString()]);
    if (participantIds && Array.isArray(participantIds)) {
      participantIds.forEach((id) => members.add(id.toString()));
    }

    const participantsArray = Array.from(members);

    // If direct message, check if one already exists between these 2 users
    if (type === "direct" && participantsArray.length === 2) {
      const existing = await Conversation.findOne({
        type: "direct",
        participants: { $all: participantsArray, $size: 2 },
      }).populate("participants", "name email role avatar");

      if (existing) {
        return res.status(200).json(existing);
      }
    }

    // If project or team room, check if exists
    if (type === "project" && projectId) {
      const existingProjectRoom = await Conversation.findOne({
        type: "project",
        projectId,
      }).populate("participants", "name email role avatar");
      if (existingProjectRoom) return res.status(200).json(existingProjectRoom);
    }

    if (type === "team" && teamId) {
      const existingTeamRoom = await Conversation.findOne({
        type: "team",
        teamId,
      }).populate("participants", "name email role avatar");
      if (existingTeamRoom) return res.status(200).json(existingTeamRoom);
    }

    const newConv = await Conversation.create({
      name: name || (type === "direct" ? "Direct Message" : "Group Chat"),
      type,
      participants: participantsArray,
      adminIds: [userId],
      projectId: projectId || undefined,
      teamId: teamId || undefined,
      description: description || "",
    });

    const populated = await Conversation.findById(newConv._id).populate(
      "participants",
      "name email role avatar"
    );

    // Notify participants via socket
    participantsArray.forEach((uid) => {
      emitToUser(uid, "conversation_created", populated);
    });

    res.status(201).json(populated);
  } catch (err) {
    console.error("createConversation error:", err);
    res.status(500).json({ message: "Failed to create conversation" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, before } = req.query;

    const query = { conversationId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await Message.find(query)
      .populate("senderId", "name email avatar")
      .populate("mentions", "name email")
      .populate({
        path: "replyToId",
        select: "content senderId type",
        populate: { path: "senderId", select: "name" },
      })
      .sort({ createdAt: 1 })
      .limit(Number(limit));

    res.status(200).json(messages);
  } catch (err) {
    console.error("getMessages error:", err);
    res.status(500).json({ message: "Failed to fetch messages" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { conversationId, content, type = "text", attachments = [], mentions = [], replyToId } = req.body;
    const senderId = resolveUserId(req);

    if (!senderId || !conversationId) {
      return res.status(400).json({ message: "senderId and conversationId are required" });
    }

    const message = await Message.create({
      conversationId,
      senderId,
      content: content || "",
      type,
      attachments,
      mentions,
      replyToId: replyToId || undefined,
      readBy: [{ userId: senderId, readAt: new Date() }],
      deliveredTo: [{ userId: senderId, deliveredAt: new Date() }],
    });

    const populated = await Message.findById(message._id)
      .populate("senderId", "name email avatar")
      .populate("mentions", "name email")
      .populate({
        path: "replyToId",
        select: "content senderId type",
        populate: { path: "senderId", select: "name" },
      });

    // Update conversation lastMessage
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      lastMessageAt: new Date(),
    });

    // Broadcast real-time socket event
    emitToRoom(conversationId, "receive_message", populated);
    emitToRoom(conversationId, "message_sent", populated);

    // Send notifications to mentioned users
    if (mentions && mentions.length > 0) {
      for (const uid of mentions) {
        if (uid.toString() !== senderId.toString()) {
          const notifMsg = `You were mentioned in a chat message by ${populated.senderId?.name || "a team member"}`;
          await Notification.create({
            recipientId: uid,
            senderId: senderId,
            type: "mention",
            title: "Chat Mention",
            message: notifMsg,
            link: `/chat?room=${conversationId}`,
            isRead: false,
          });
          emitToUser(uid, "new_notification", { message: notifMsg, link: `/chat?room=${conversationId}` });
        }
      }
    }

    res.status(201).json(populated);
  } catch (err) {
    console.error("sendMessage error:", err);
    res.status(500).json({ message: "Failed to send message" });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    const userId = resolveUserId(req);

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: "Message not found" });
    if (msg.senderId.toString() !== userId?.toString()) {
      return res.status(403).json({ message: "Only the sender can edit this message" });
    }

    msg.content = content;
    msg.isEdited = true;
    await msg.save();

    const populated = await Message.findById(msg._id)
      .populate("senderId", "name email avatar")
      .populate("mentions", "name email");

    emitToRoom(msg.conversationId.toString(), "message_edited", populated);
    res.status(200).json(populated);
  } catch (err) {
    console.error("editMessage error:", err);
    res.status(500).json({ message: "Failed to edit message" });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = resolveUserId(req);

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: "Message not found" });
    if (userId && msg.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Only the sender can delete this message" });
    }

    msg.deleted = true;
    msg.content = "This message was deleted";
    msg.attachments = [];
    await msg.save();

    emitToRoom(msg.conversationId.toString(), "message_deleted", {
      messageId: msg._id,
      conversationId: msg.conversationId,
    });
    res.status(200).json({ message: "Message deleted successfully", messageId: msg._id });
  } catch (err) {
    console.error("deleteMessage error:", err);
    res.status(500).json({ message: "Failed to delete message" });
  }
};

export const reactToMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = resolveUserId(req);

    if (!userId || !emoji) return res.status(400).json({ message: "userId and emoji are required" });

    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: "Message not found" });

    const existingIdx = msg.reactions.findIndex(
      (r) => r.userId.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingIdx !== -1) {
      // Toggle off
      msg.reactions.splice(existingIdx, 1);
    } else {
      msg.reactions.push({ emoji, userId, createdAt: new Date() });
    }

    await msg.save();

    emitToRoom(msg.conversationId.toString(), "message_reaction", {
      messageId: msg._id,
      reactions: msg.reactions,
      conversationId: msg.conversationId,
    });
    res.status(200).json(msg.reactions);
  } catch (err) {
    console.error("reactToMessage error:", err);
    res.status(500).json({ message: "Failed to react to message" });
  }
};

export const pinMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await Message.findById(messageId);
    if (!msg) return res.status(404).json({ message: "Message not found" });

    msg.pinned = !msg.pinned;
    await msg.save();

    emitToRoom(msg.conversationId.toString(), "message_pinned", {
      messageId: msg._id,
      pinned: msg.pinned,
      conversationId: msg.conversationId,
    });
    res.status(200).json({ pinned: msg.pinned });
  } catch (err) {
    console.error("pinMessage error:", err);
    res.status(500).json({ message: "Failed to pin message" });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { name, addParticipantIds = [], removeParticipantId } = req.body;

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: "Conversation not found" });

    if (name) conv.name = name;

    if (addParticipantIds && addParticipantIds.length > 0) {
      addParticipantIds.forEach((id) => {
        if (!conv.participants.includes(id)) {
          conv.participants.push(id);
        }
      });
    }

    if (removeParticipantId) {
      conv.participants = conv.participants.filter(
        (id) => id.toString() !== removeParticipantId.toString()
      );
    }

    await conv.save();
    const populated = await Conversation.findById(conv._id).populate(
      "participants",
      "name email role avatar"
    );

    emitToRoom(conversationId, "group_updated", populated);
    res.status(200).json(populated);
  } catch (err) {
    console.error("updateGroup error:", err);
    res.status(500).json({ message: "Failed to update group" });
  }
};
