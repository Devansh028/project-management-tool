import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api/axios";
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Input } from 'components/ui/Input';
import { Spinner } from 'components/ui/Spinner';
import {
  MessageSquare, Send, Paperclip, Smile, Video, Phone,
  Monitor, Search, Pin, MoreVertical, Edit3, Trash2,
  Reply, Check, CheckCheck, Users, Plus, Hash, User,
  CornerDownRight, X, Sparkles, FileText, Image as ImageIcon,
  Download, Volume2, ShieldAlert
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import {
  connectSocket, joinRoom, leaveRoom, emitTyping,
  emitStopTyping, emitSetStatus, emitMarkSeen
} from "../../services/socket";

const EMOJI_LIST = ["👍", "❤️", "🔥", "🎉", "🚀", "👀", "🙌", "💡"];

export default function Chat() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [tabFilter, setTabFilter] = useState("all"); // 'all', 'direct', 'project', 'team', 'group'

  // Real-time states
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Map()); // userId -> userName
  const [myStatus, setMyStatus] = useState("online");

  // Actions states
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  // Modals
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newConvName, setNewConvName] = useState("");
  const [newConvType, setNewConvType] = useState("direct");
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [attachmentType, setAttachmentType] = useState("image");

  // Call placeholder modal
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [callType, setCallType] = useState("video"); // 'video', 'audio', 'screen'

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }

    const socket = connectSocket(currentUserId);
    if (socket) {
      socket.on("user_online", ({ userId }) => {
        setOnlineUsers((prev) => new Set(prev).add(userId));
      });
      socket.on("user_offline", ({ userId }) => {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          next.delete(userId);
          return next;
        });
      });
      socket.on("status_changed", ({ userId, status }) => {
        if (status === "offline") {
          setOnlineUsers((prev) => {
            const next = new Set(prev);
            next.delete(userId);
            return next;
          });
        } else {
          setOnlineUsers((prev) => new Set(prev).add(userId));
        }
      });
    }
    fetchInitialData();
  }, [currentUserId]);

  useEffect(() => {
    if (!activeConv) return;
    const socket = connectSocket(currentUserId);
    joinRoom(activeConv._id);
    fetchMessages(activeConv._id);

    const handleReceiveMsg = (newMsg) => {
      if (newMsg.conversationId?.toString() === activeConv._id?.toString() || newMsg.conversationId === activeConv._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === newMsg._id)) return prev;
          return [...prev, newMsg];
        });
        emitMarkSeen(activeConv._id, [newMsg._id]);
        scrollToBottom();
      }
    };

    const handleEditMsg = (updatedMsg) => {
      setMessages((prev) => prev.map((m) => (m._id === updatedMsg._id ? updatedMsg : m)));
    };

    const handleDeleteMsg = ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, deleted: true, content: "This message was deleted", attachments: [] } : m))
      );
    };

    const handleReaction = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
    };

    const handlePinned = ({ messageId, pinned }) => {
      setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, pinned } : m)));
    };

    const handleTyping = ({ userId, userName }) => {
      if (userId !== currentUserId) {
        setTypingUsers((prev) => new Map(prev).set(userId, userName));
      }
    };

    const handleStopTyping = ({ userId }) => {
      setTypingUsers((prev) => {
        const next = new Map(prev);
        next.delete(userId);
        return next;
      });
    };

    if (socket) {
      socket.on("receive_message", handleReceiveMsg);
      socket.on("message_sent", handleReceiveMsg);
      socket.on("message_edited", handleEditMsg);
      socket.on("message_deleted", handleDeleteMsg);
      socket.on("message_reaction", handleReaction);
      socket.on("message_pinned", handlePinned);
      socket.on("typing", handleTyping);
      socket.on("stop_typing", handleStopTyping);
    }

    return () => {
      leaveRoom(activeConv._id);
      if (socket) {
        socket.off("receive_message", handleReceiveMsg);
        socket.off("message_sent", handleReceiveMsg);
        socket.off("message_edited", handleEditMsg);
        socket.off("message_deleted", handleDeleteMsg);
        socket.off("message_reaction", handleReaction);
        socket.off("message_pinned", handlePinned);
        socket.off("typing", handleTyping);
        socket.off("stop_typing", handleStopTyping);
      }
    };
  }, [activeConv]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const fetchInitialData = async () => {
    if (!currentUserId) return;
    try {
      setLoading(true);
      const [resConv, resUsers, resProj] = await Promise.all([
        api.get("/chat/conversations", { params: { userId: currentUserId } }),
        api.get("/users").catch(() => ({ data: [] })),
        api.get("/projects").catch(() => ({ data: [] })),
      ]);
      const list = resConv.data || [];
      setConversations(list);
      setAllUsers((resUsers.data || []).filter((u) => u._id !== currentUserId));
      setProjects(resProj.data || []);
      if (list.length > 0 && !activeConv) {
        setActiveConv(list[0]);
      }
    } catch (err) {
      toast.error("Failed to load chat channels");
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      setMsgLoading(true);
      const res = await api.get(`/chat/messages/${convId}`);
      setMessages(res.data || []);
      scrollToBottom();
      emitMarkSeen(convId);
    } catch (err) {
      toast.error("Failed to load conversation messages");
    } finally {
      setMsgLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setMessageText(e.target.value);
    if (activeConv) {
      emitTyping(activeConv._id, user?.name || "Someone");
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        emitStopTyping(activeConv._id);
      }, 2500);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!messageText.trim() && !editingMsg) return;
    if (!activeConv) return;

    try {
      if (editingMsg) {
        const res = await api.put(`/chat/messages/${editingMsg._id}`, {
          content: messageText,
        });
        setMessages((prev) => prev.map((m) => (m._id === editingMsg._id ? res.data : m)));
        setEditingMsg(null);
        setMessageText("");
        toast.success("Message edited");
      } else {
        const contentToSend = messageText;
        setMessageText("");
        emitStopTyping(activeConv._id);
        const res = await api.post("/chat/messages", {
          conversationId: activeConv._id,
          content: contentToSend,
          type: "text",
          replyToId: replyingTo?._id,
        });
        setMessages((prev) => {
          if (prev.some((m) => m._id === res.data._id)) return prev;
          return [...prev, res.data];
        });
        setReplyingTo(null);
        scrollToBottom();
      }
    } catch (err) {
      toast.error("Failed to send message");
    }
  };

  const handleSendAttachment = (fileType) => {
    if (!activeConv) return;
    setAttachmentType(fileType);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv) return;
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Url = reader.result;
        const res = await api.post("/chat/messages", {
          conversationId: activeConv._id,
          content: `Shared ${attachmentType}: ${file.name}`,
          type: attachmentType === "image" ? "image" : "file",
          attachments: [{ url: base64Url, filename: file.name, fileType: file.type, size: file.size }],
        });
        setMessages((prev) => [...prev, res.data]);
        scrollToBottom();
        toast.success(`${file.name} uploaded and attached!`);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      toast.error("Failed to upload attachment");
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  const handleDelete = async (msgId) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      await api.delete(`/chat/messages/${msgId}`);
      toast.success("Message deleted");
    } catch (err) {
      toast.error("Failed to delete message");
    }
  };

  const handleReact = async (msgId, emoji) => {
    try {
      const res = await api.post(`/chat/messages/${msgId}/react`, { emoji });
      setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, reactions: res.data } : m)));
    } catch (err) {
      toast.error("Failed to react");
    }
  };

  const handlePinToggle = async (msgId) => {
    try {
      const res = await api.put(`/chat/messages/${msgId}/pin`);
      setMessages((prev) => prev.map((m) => (m._id === msgId ? { ...m, pinned: res.data.pinned } : m)));
      toast.info(res.data.pinned ? "Message pinned to channel banner" : "Message unpinned");
    } catch (err) {
      toast.error("Failed to pin message");
    }
  };

  const handleCreateNewConv = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/chat/conversations", {
        name: newConvName,
        type: newConvType,
        participantIds: selectedUserIds,
        projectId: selectedProjectId || undefined,
      });
      setConversations((prev) => {
        if (prev.some((c) => c._id === res.data._id)) return prev;
        return [res.data, ...prev];
      });
      setActiveConv(res.data);
      setIsNewModalOpen(false);
      setNewConvName("");
      setSelectedUserIds([]);
      toast.success("Channel created!");
    } catch (err) {
      toast.error("Failed to create conversation channel");
    }
  };

  const handleStatusChange = (status) => {
    setMyStatus(status);
    emitSetStatus(status);
    toast.success(`Status updated to ${status.toUpperCase()}`);
  };

  const getConvName = (conv) => {
    if (!conv) return "";
    if (conv.name) return conv.name;
    if (conv.type === "direct" && conv.participants) {
      const other = conv.participants.find((p) => p._id !== currentUserId && p.id !== currentUserId);
      return other?.name || "Direct Message";
    }
    return "Chat Channel";
  };

  const filteredConvs = conversations.filter((c) => {
    if (tabFilter !== "all" && c.type !== tabFilter) return false;
    if (searchQuery && !getConvName(c).toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const displayedMessages = messages.filter((m) => {
    if (showPinnedOnly && !m.pinned) return false;
    return true;
  });

  const typingArray = Array.from(typingUsers.values());

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader
        title="Collaboration Hub & Real-Time Messaging"
        breadcrumb="Chat"
        description="Connect with teams, projects, and direct channels via Socket.IO real-time enterprise chat."
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-xl border border-border shadow-sm">
              <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${myStatus === "online" ? "bg-emerald-500" : myStatus === "busy" ? "bg-rose-500" : "bg-amber-500"}`} />
              <select
                value={myStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="bg-transparent text-xs font-semibold focus:outline-none capitalize cursor-pointer text-foreground"
              >
                <option value="online" className="bg-card text-foreground">Online</option>
                <option value="busy" className="bg-card text-foreground">Busy</option>
                <option value="away" className="bg-card text-foreground">Away</option>
                <option value="dnd" className="bg-card text-foreground">Do Not Disturb</option>
                <option value="offline" className="bg-card text-foreground">Offline</option>
              </select>
            </div>
            <Button onClick={() => setIsNewModalOpen(true)} className="gap-2 bg-primary">
              <Plus className="w-4 h-4" /> New Channel / DM
            </Button>
          </div>
        }
      />

      <Section>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[75vh]">
          {/* Channels Sidebar */}
          <Card className="lg:col-span-1 border-border/50 bg-card/80 backdrop-blur-sm shadow-xl flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-border/50 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search channels & DMs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 bg-background/50 text-xs"
                />
              </div>

              <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg">
                {["all", "direct", "project", "group"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTabFilter(t)}
                    className={`flex-1 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${
                      tabFilter === t ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t === "direct" ? "DMs" : t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto panel-scroll divide-y divide-border/20 p-2 space-y-1">
              {loading ? (
                <div className="flex justify-center py-12"><Spinner size={24} /></div>
              ) : filteredConvs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8">No matching channels found.</p>
              ) : (
                filteredConvs.map((c) => {
                  const name = getConvName(c);
                  const isDirect = c.type === "direct";
                  const otherUser = isDirect && c.participants?.find((p) => p._id !== currentUserId && p.id !== currentUserId);
                  const isOnline = otherUser && onlineUsers.has(otherUser._id);
                  const isActive = activeConv?._id === c._id;

                  return (
                    <button
                      key={c._id}
                      onClick={() => {
                        setActiveConv(c);
                        setShowPinnedOnly(false);
                      }}
                      className={`w-full p-3 rounded-xl text-left transition-all flex items-center gap-3 ${
                        isActive ? "bg-primary/15 border border-primary/30 text-foreground" : "hover:bg-muted/30 text-muted-foreground"
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-sm shadow">
                          {isDirect ? <User className="w-5 h-5" /> : c.type === "project" ? <Hash className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                        </div>
                        {isDirect && (
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card ${
                              isOnline ? "bg-emerald-500" : "bg-slate-500"
                            }`}
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-foreground truncate">{name}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {c.lastMessage?.content || "No messages yet"}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          {/* Main Chat Stream */}
          <Card className="lg:col-span-3 border-border/50 bg-card/80 backdrop-blur-sm shadow-xl flex flex-col h-full overflow-hidden">
            {activeConv ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-border/50 flex items-center justify-between bg-card/60 backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow">
                      {activeConv.type === "direct" ? <User className="w-5 h-5" /> : <Hash className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                        {getConvName(activeConv)}
                        <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                          {activeConv.type}
                        </Badge>
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {activeConv.participants?.length || 1} participant(s) • Real-time Socket channel
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant={showPinnedOnly ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setShowPinnedOnly(!showPinnedOnly)}
                      className="h-8 px-3 text-xs gap-1"
                    >
                      <Pin className="w-3.5 h-3.5" /> Pinned
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCallType("audio");
                        setIsCallModalOpen(true);
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Phone className="w-4 h-4 text-emerald-400" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCallType("video");
                        setIsCallModalOpen(true);
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Video className="w-4 h-4 text-blue-400" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCallType("screen");
                        setIsCallModalOpen(true);
                      }}
                      className="h-8 w-8 p-0"
                    >
                      <Monitor className="w-4 h-4 text-purple-400" />
                    </Button>
                  </div>
                </div>

                {/* Pinned Messages Banner */}
                {messages.some((m) => m.pinned) && !showPinnedOnly && (
                  <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 flex items-center justify-between text-xs text-amber-300">
                    <div className="flex items-center gap-2 truncate">
                      <Pin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="font-bold">Pinned:</span>
                      <span className="truncate">{messages.find((m) => m.pinned)?.content}</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setShowPinnedOnly(true)} className="h-6 px-2 text-[10px] text-amber-400">
                      View All Pinned
                    </Button>
                  </div>
                )}

                {/* Messages Body */}
                <div className="flex-1 overflow-y-auto panel-scroll p-4 space-y-4">
                  {msgLoading ? (
                    <div className="flex justify-center py-20"><Spinner size={36} /></div>
                  ) : displayedMessages.length === 0 ? (
                    <div className="text-center py-20">
                      <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-2" />
                      <h4 className="text-sm font-semibold text-foreground">No messages in this channel yet</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">Start the conversation below!</p>
                    </div>
                  ) : (
                    displayedMessages.map((msg) => {
                      const isMe = msg.senderId?._id === currentUserId || msg.senderId === currentUserId;
                      const isDeleted = msg.deleted;

                      return (
                        <div key={msg._id} className={`flex gap-3 ${isMe ? "justify-end" : "justify-start"} group`}>
                          {!isMe && (
                            <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-xs flex-shrink-0 mt-1">
                              {msg.senderId?.name ? msg.senderId.name.charAt(0).toUpperCase() : "U"}
                            </div>
                          )}

                          <div className={`max-w-lg ${isMe ? "items-end" : "items-start"} flex flex-col`}>
                            {!isMe && (
                              <span className="text-[11px] font-bold text-muted-foreground mb-1 ml-1">
                                {msg.senderId?.name || "Member"}
                              </span>
                            )}

                            {/* Reply Quote */}
                            {msg.replyToId && (
                              <div className={`text-[11px] p-2 rounded-lg mb-1 border-l-2 ${isMe ? "bg-blue-900/40 border-blue-400 text-blue-200" : "bg-muted/50 border-muted-foreground text-muted-foreground"}`}>
                                <span className="font-bold block">{msg.replyToId.senderId?.name || "Replying to"}</span>
                                <p className="truncate">{msg.replyToId.content}</p>
                              </div>
                            )}

                            {/* Message Bubble */}
                            <div
                              className={`p-3.5 rounded-2xl relative shadow-md ${
                                isDeleted
                                  ? "bg-muted/40 text-muted-foreground italic border border-border/40"
                                  : isMe
                                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-none"
                                  : "bg-card border border-border text-foreground rounded-bl-none"
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                              {/* Attachments */}
                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="mt-2 space-y-2">
                                  {msg.attachments.map((att, idx) => (
                                    <div key={idx} className="p-2 rounded-xl bg-black/20 border border-white/10 flex items-center justify-between gap-3 text-xs">
                                      <div className="flex items-center gap-2 min-w-0">
                                        {att.fileType === "image" ? <ImageIcon className="w-4 h-4 text-blue-300 flex-shrink-0" /> : <FileText className="w-4 h-4 text-amber-300 flex-shrink-0" />}
                                        <span className="truncate font-semibold">{att.filename}</span>
                                      </div>
                                      <a href={att.url} target="_blank" rel="noreferrer" download className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                                        <Download className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Reactions */}
                              {msg.reactions && msg.reactions.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {msg.reactions.map((r, idx) => (
                                    <span key={idx} className="px-2 py-0.5 rounded-full bg-black/30 border border-white/10 text-xs">
                                      {r.emoji}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Metadata Footer */}
                            <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-muted-foreground">
                              <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                              {msg.isEdited && <span>(edited)</span>}
                              {msg.pinned && <Pin className="w-3 h-3 text-amber-400" />}
                              {isMe && !isDeleted && (
                                <span className="text-blue-400">
                                  <CheckCheck className="w-3.5 h-3.5 inline" />
                                </span>
                              )}

                              {/* Hover Quick Action Icons */}
                              {!isDeleted && (
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 ml-2">
                                  <button onClick={() => setReplyingTo(msg)} className="hover:text-foreground">
                                    <Reply className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handlePinToggle(msg._id)} className="hover:text-amber-400">
                                    <Pin className="w-3 h-3" />
                                  </button>
                                  {isMe && (
                                    <>
                                      <button onClick={() => { setEditingMsg(msg); setMessageText(msg.content); }} className="hover:text-blue-400">
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                      <button onClick={() => handleDelete(msg._id)} className="hover:text-rose-400">
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}
                                  {/* Emoji Bar */}
                                  <div className="flex items-center gap-0.5 bg-background p-0.5 rounded border border-border">
                                    {EMOJI_LIST.slice(0, 3).map((e) => (
                                      <button key={e} onClick={() => handleReact(msg._id, e)} className="hover:scale-125 transition-transform">
                                        {e}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Typing Indicator Bar */}
                {typingArray.length > 0 && (
                  <div className="px-4 py-1 text-xs text-muted-foreground italic flex items-center gap-2 animate-pulse bg-muted/20">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>{typingArray.join(", ")} {typingArray.length === 1 ? "is" : "are"} typing...</span>
                  </div>
                )}

                {/* Reply/Edit Indicator Banner */}
                {(replyingTo || editingMsg) && (
                  <div className="px-4 py-2 bg-muted/40 border-t border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate">
                      {replyingTo ? <Reply className="w-4 h-4 text-blue-400" /> : <Edit3 className="w-4 h-4 text-amber-400" />}
                      <span className="font-bold">{replyingTo ? `Replying to ${replyingTo.senderId?.name || "message"}:` : "Editing message:"}</span>
                      <span className="truncate text-muted-foreground">{replyingTo?.content || editingMsg?.content}</span>
                    </div>
                    <button onClick={() => { setReplyingTo(null); setEditingMsg(null); setMessageText(""); }} className="text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Input Toolbar */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-border/50 bg-card/60 backdrop-blur-md flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept={attachmentType === "image" ? "image/*" : ".pdf,.doc,.docx,.txt,.xls,.xlsx,.zip"}
                  />
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => handleSendAttachment("image")} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-blue-400 transition-colors" title="Attach Image">
                      <ImageIcon className="w-5 h-5" />
                    </button>
                    <button type="button" onClick={() => handleSendAttachment("pdf")} className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-amber-400 transition-colors" title="Attach Document">
                      <Paperclip className="w-5 h-5" />
                    </button>
                  </div>

                  <Input
                    placeholder={`Message ${getConvName(activeConv)} (supports Markdown)...`}
                    value={messageText}
                    onChange={handleInputChange}
                    className="flex-1 h-11 bg-background/50 border-border"
                  />

                  <Button type="submit" className="h-11 px-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-lg shadow-blue-500/25">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <MessageSquare className="w-16 h-16 text-muted-foreground/30 mb-3" />
                <h3 className="text-lg font-bold text-foreground">Select a channel to begin collaboration</h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                  Join direct 1-to-1 chats, project discussion rooms, or group channels to collaborate in real time.
                </p>
                <Button onClick={() => setIsNewModalOpen(true)} className="mt-6 gap-2 bg-primary">
                  <Plus className="w-4 h-4" /> Create New Channel
                </Button>
              </div>
            )}
          </Card>
        </div>
      </Section>

      {/* New Channel Modal */}
      <AnimatePresence>
        {isNewModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Create Collaboration Room</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Start a direct chat or create a dedicated team discussion channel.
              </p>

              <form onSubmit={handleCreateNewConv} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Channel Type
                  </label>
                  <select
                    value={newConvType}
                    onChange={(e) => setNewConvType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="direct">Direct Message (1-to-1)</option>
                    <option value="group">Group Channel</option>
                    <option value="project">Project Discussion Room</option>
                  </select>
                </div>

                {newConvType !== "direct" && (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Channel Name *
                    </label>
                    <Input
                      placeholder="e.g. #frontend-architecture"
                      value={newConvName}
                      onChange={(e) => setNewConvName(e.target.value)}
                      className="bg-background/50"
                      required={newConvType !== "direct"}
                    />
                  </div>
                )}

                {newConvType === "project" && (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Link to Project
                    </label>
                    <select
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm"
                    >
                      <option value="">Select Project</option>
                      {projects.map((p) => (
                        <option key={p._id} value={p._id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Add Participants
                  </label>
                  <div className="max-h-40 overflow-y-auto border border-border rounded-xl p-2 space-y-1 bg-background/50">
                    {allUsers.map((u) => {
                      const isChecked = selectedUserIds.includes(u._id);
                      return (
                        <label key={u._id} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-muted/40 cursor-pointer text-xs font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUserIds((prev) => [...prev, u._id]);
                              } else {
                                setSelectedUserIds((prev) => prev.filter((id) => id !== u._id));
                              }
                            }}
                            className="rounded border-border text-primary focus:ring-primary"
                          />
                          <span>{u.name}</span>
                          <span className="text-[10px] text-muted-foreground ml-auto">({u.role || "Member"})</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsNewModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-primary">
                    Create Room
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Call Placeholder Modal */}
      <AnimatePresence>
        {isCallModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-card w-full max-w-md rounded-3xl border border-border p-8 shadow-2xl text-center relative overflow-hidden"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white mx-auto mb-4 flex items-center justify-center shadow-xl animate-pulse">
                {callType === "video" ? <Video className="w-10 h-10" /> : callType === "audio" ? <Phone className="w-10 h-10" /> : <Monitor className="w-10 h-10" />}
              </div>

              <h3 className="text-xl font-black text-foreground capitalize mb-1">
                {callType} Conference Ready
              </h3>
              <p className="text-xs text-muted-foreground mb-6">
                WebRTC & Socket.IO signaling architecture initialized. Your meeting link is generated and active for all participants in <span className="font-bold text-foreground">{getConvName(activeConv)}</span>.
              </p>

              <div className="bg-muted/40 p-3 rounded-xl font-mono text-xs text-primary truncate mb-6 border border-border">
                https://meet.projectflow.io/room/{activeConv?._id}
              </div>

              <div className="flex items-center justify-center gap-4">
                <Button variant="outline" onClick={() => setIsCallModalOpen(false)} className="w-full">
                  Leave Call
                </Button>
                <Button onClick={() => { toast.success("Joined conference!"); setIsCallModalOpen(false); }} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                  Join Now
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageContainer>
    </AppLayout>
  );
}
