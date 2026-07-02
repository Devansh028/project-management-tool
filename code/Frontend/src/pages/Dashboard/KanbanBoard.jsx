import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { useNotification } from "../../context/NotificationContext";
import { Button } from 'components/ui/Button';
import { Input } from 'components/ui/Input';
import { Badge } from 'components/ui/Badge';
import { Avatar } from 'components/ui/Avatar';
import { Spinner } from 'components/ui/Spinner';
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import {
  MoreHorizontal, Plus, GripVertical, CheckSquare, Trash2, MessageSquare,
  Paperclip, Clock, Layers, AlertTriangle, ShieldAlert, Sliders, Check,
  Link2, History, FileText, Calendar, User, Sparkles, X, ChevronRight,
  ChevronDown, ArrowUpRight, Copy, Bookmark, Tag
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import { connectSocket, joinRoom, leaveRoom } from "../../services/socket";

const getPriorityColor = (priority) => {
  switch (priority) {
    case "Urgent": return "bg-rose-500/15 text-rose-500 border-rose-500/30";
    case "High": return "bg-amber-500/15 text-amber-500 border-amber-500/30";
    case "Low": return "bg-slate-500/15 text-slate-400 border-slate-500/30";
    default: return "bg-blue-500/15 text-blue-500 border-blue-500/30";
  }
};

const normalizeStatus = (status) => {
  if (!status) return "todo";
  if (status === "in progress" || status === "In Progress") return "inProgress";
  if (status === "completed" || status === "Completed") return "completed";
  return status;
};

const KanbanBoard = () => {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  // Advanced Kanban 2.0 Controls
  const [swimlaneGroup, setSwimlaneGroup] = useState("none"); // 'none', 'priority', 'assignee', 'swimlane'
  const [wipLimits, setWipLimits] = useState({ todo: 20, inProgress: 4, completed: 50 });
  const [isWipModalOpen, setIsWipModalOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Task Details Drawer State
  const [selectedTask, setSelectedTask] = useState(null);
  const [drawerTab, setDrawerTab] = useState("overview"); // 'overview', 'checklists', 'dependencies', 'history'
  const [taskChecklist, setTaskChecklist] = useState({ title: "Checklist", items: [], progressPercentage: 0 });
  const [taskDependencies, setTaskDependencies] = useState([]);
  const [taskHistory, setTaskHistory] = useState([]);
  const [newChecklistText, setNewChecklistText] = useState("");
  const [newDepId, setNewDepId] = useState("");
  const [newDepType, setNewDepType] = useState("blocking");
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldValue, setNewFieldValue] = useState("");

  useEffect(() => {
    fetchBoardData();
  }, []);

  const fetchBoardData = async () => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      const userId = user?._id || user?.id;
      if (!userId) return;

      const [resTasks, resUsers, resTmpl] = await Promise.all([
        api.get(`/tasks/${userId}`),
        api.get("/users").catch(() => ({ data: [] })),
        api.get("/kanban-advanced/templates").catch(() => ({ data: [] })),
      ]);

      const loadedTasks = (resTasks.data || []).map((t, i) => ({
        ...t,
        status: normalizeStatus(t.status),
        position: t.position !== undefined ? t.position : i,
        priority: t.priority || "Medium",
        labels: t.labels || [],
        commentCount: t.commentCount || 0,
        attachmentCount: t.attachmentCount || 0,
        swimlane: t.swimlane || "Default Feature",
        customFields: t.customFields || [],
      }));

      setTasks(loadedTasks);
      setUsers(resUsers.data || []);
      setTemplates(resTmpl.data || []);

      // Real-time Socket Join
      const socket = connectSocket(userId);
      if (socket) {
        joinRoom("global_board");
        socket.on("card_updated", (updatedCard) => {
          setTasks((prev) => prev.map((t) => (t._id === updatedCard._id ? { ...t, ...updatedCard } : t)));
        });
      }
    } catch (err) {
      console.error("Error fetching board data:", err);
      toast.error("Failed to load Kanban board");
    } finally {
      setLoading(false);
    }
  };

  // Open Task Drawer & Load Secondary Data
  const openTaskDrawer = async (task) => {
    setSelectedTask(task);
    setDrawerTab("overview");
    try {
      const [resChk, resDep, resHis] = await Promise.all([
        api.get(`/kanban-advanced/checklists/${task._id}`).catch(() => ({ data: { title: "Checklist", items: [] } })),
        api.get(`/kanban-advanced/dependencies/${task._id}`).catch(() => ({ data: [] })),
        api.get(`/kanban-advanced/history/${task._id}`).catch(() => ({ data: [] })),
      ]);
      setTaskChecklist(resChk.data || { title: "Checklist", items: [] });
      setTaskDependencies(resDep.data || []);
      setTaskHistory(resHis.data || []);
    } catch (err) {
      console.error("Error loading task details:", err);
    }
  };

  // Drag & Drop Handler with WIP Limit Bottleneck Detection
  const handleDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // Parse destination column from composite droppableId if swimlanes active
    const destColId = destination.droppableId.split(":::")[0];
    const sourceColId = source.droppableId.split(":::")[0];

    // Check WIP Limit for target column
    const currentDestCount = tasks.filter((t) => t.status === destColId).length;
    const limit = wipLimits[destColId] || 999;
    const draggedTask = tasks.find((t) => t._id === draggableId);

    if (sourceColId !== destColId && currentDestCount >= limit) {
      if (!draggedTask?.wipOverride) {
        toast.warning(`⚠️ WIP Limit (${limit}) reached for ${destColId.toUpperCase()}! Bottleneck alert logged.`);
      }
    }

    let newTasks = Array.from(tasks);
    const draggedIdx = newTasks.findIndex((t) => t._id === draggableId);
    if (draggedIdx !== -1) {
      newTasks[draggedIdx].status = destColId;
    }

    setTasks(newTasks);

    // Persist status change
    api.put(`/tasks/${draggableId}`, { status: destColId }).then(() => {
      if (sourceColId !== destColId) {
        const statuses = { todo: "To Do", inProgress: "In Progress", completed: "Completed" };
        addNotification({
          type: "kanban",
          title: "Card Moved",
          description: `Task "${draggedTask?.title || ""}" moved to ${statuses[destColId] || destColId}`,
          avatar: "📋",
        });
      }
    }).catch(console.error);
  };

  // Checklist Item Toggle
  const handleToggleChecklistItem = async (idx) => {
    if (!selectedTask) return;
    const updatedItems = [...(taskChecklist.items || [])];
    updatedItems[idx].completed = !updatedItems[idx].completed;

    try {
      const res = await api.post(`/kanban-advanced/checklists/${selectedTask._id}`, {
        title: taskChecklist.title,
        items: updatedItems,
      });
      setTaskChecklist(res.data);
      toast.success("Checklist progress updated");
    } catch (err) {
      toast.error("Failed to update checklist");
    }
  };

  // Add Checklist Item
  const handleAddChecklistItem = async (e) => {
    e.preventDefault();
    if (!newChecklistText.trim() || !selectedTask) return;
    const updatedItems = [...(taskChecklist.items || []), { text: newChecklistText, completed: false }];

    try {
      const res = await api.post(`/kanban-advanced/checklists/${selectedTask._id}`, {
        title: taskChecklist.title,
        items: updatedItems,
      });
      setTaskChecklist(res.data);
      setNewChecklistText("");
      toast.success("Checklist item added");
    } catch (err) {
      toast.error("Failed to add checklist item");
    }
  };

  // Add Task Dependency
  const handleAddDependency = async (e) => {
    e.preventDefault();
    if (!newDepId || !selectedTask) return;

    try {
      const res = await api.post("/kanban-advanced/dependencies", {
        sourceTaskId: newDepId,
        targetTaskId: selectedTask._id,
        type: newDepType,
      });
      setTaskDependencies((prev) => [...prev, res.data]);
      setNewDepId("");
      toast.success("Dependency linked!");
    } catch (err) {
      toast.error("Failed to link dependency");
    }
  };

  // Add Custom Field
  const handleAddCustomField = async (e) => {
    e.preventDefault();
    if (!newFieldName.trim() || !selectedTask) return;
    const updatedFields = [
      ...(selectedTask.customFields || []),
      { name: newFieldName, key: newFieldName.toLowerCase().replace(/\s+/g, "_"), value: newFieldValue },
    ];

    try {
      const res = await api.put(`/kanban-advanced/task/${selectedTask._id}/advanced`, {
        customFields: updatedFields,
      });
      setSelectedTask(res.data);
      setTasks((prev) => prev.map((t) => (t._id === selectedTask._id ? res.data : t)));
      setNewFieldName("");
      setNewFieldValue("");
      toast.success("Custom field added");
    } catch (err) {
      toast.error("Failed to add custom field");
    }
  };

  // Delete Card
  const deleteTask = (taskId) => {
    if (!window.confirm("Delete this card?")) return;
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
    if (selectedTask?._id === taskId) setSelectedTask(null);
    api.delete(`/tasks/${taskId}`).catch(console.error);
    toast.success("Task deleted");
  };

  const columns = [
    { id: "todo", title: "To Do", color: "border-secondary/50", bg: "bg-secondary/5" },
    { id: "inProgress", title: "In Progress", color: "border-primary/50", bg: "bg-primary/5" },
    { id: "completed", title: "Completed", color: "border-success/50", bg: "bg-success/5" },
  ];

  // Filter tasks
  const filteredTasks = tasks.filter((t) => {
    if (searchFilter && !t.title.toLowerCase().includes(searchFilter.toLowerCase())) return false;
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    return true;
  });

  // Calculate Swimlanes groups
  const getSwimlaneGroups = () => {
    if (swimlaneGroup === "none") return ["All Tasks"];
    if (swimlaneGroup === "priority") return ["Urgent", "High", "Medium", "Low"];
    if (swimlaneGroup === "assignee") {
      const assignees = new Set(filteredTasks.map((t) => t.assigneduser || t.userName || "Unassigned"));
      return Array.from(assignees);
    }
    if (swimlaneGroup === "swimlane") {
      const lanes = new Set(filteredTasks.map((t) => t.swimlane || "Default Feature"));
      return Array.from(lanes);
    }
    return ["All Tasks"];
  };

  const swimlaneList = getSwimlaneGroups();

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader
          title="Advanced Kanban 2.0"
          description="Enterprise workflow engine with Swimlanes, WIP limits, automated dependency unblocking, and audit logs."
          actions={
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => setIsWipModalOpen(true)} className="gap-1.5 text-xs font-semibold">
                <Sliders className="w-3.5 h-3.5 text-primary" /> WIP Limits
              </Button>
              <Button onClick={() => navigate("/boardadd")} className="gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md">
                <Plus className="w-4 h-4" /> New Card
              </Button>
            </div>
          }
        />

        <Section>
          {/* Advanced Toolbar */}
          <div className="bg-card/80 backdrop-blur-md p-4 rounded-2xl border border-border/60 shadow-lg mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-xl">
                <span className="text-xs font-bold px-2 text-muted-foreground flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" /> Group By:
                </span>
                {[
                  { id: "none", label: "Default" },
                  { id: "priority", label: "Priority" },
                  { id: "assignee", label: "Assignee" },
                  { id: "swimlane", label: "Swimlane" },
                ].map((grp) => (
                  <button
                    key={grp.id}
                    onClick={() => setSwimlaneGroup(grp.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      swimlaneGroup === grp.id ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-background border border-border text-xs font-semibold"
              >
                <option value="all">All Priorities</option>
                <option value="Urgent">Urgent Only</option>
                <option value="High">High Only</option>
                <option value="Medium">Medium Only</option>
                <option value="Low">Low Only</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <Input
                placeholder="Filter cards..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="h-9 w-60 bg-background/50 text-xs"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-24"><Spinner size={48} /></div>
          ) : (
            <DragDropContext onDragEnd={handleDragEnd}>
              <div className="space-y-8">
                {swimlaneList.map((laneName) => {
                  return (
                    <div key={laneName} className="bg-card/40 rounded-3xl p-4 border border-border/40">
                      {swimlaneGroup !== "none" && (
                        <div className="flex items-center justify-between mb-4 px-2 pb-2 border-b border-border/40">
                          <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-primary" />
                            <h3 className="font-extrabold text-sm uppercase tracking-wider text-foreground">{laneName}</h3>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {filteredTasks.filter((t) => {
                              if (swimlaneGroup === "priority") return t.priority === laneName;
                              if (swimlaneGroup === "assignee") return (t.assigneduser || t.userName || "Unassigned") === laneName;
                              if (swimlaneGroup === "swimlane") return (t.swimlane || "Default Feature") === laneName;
                              return true;
                            }).length} Cards
                          </Badge>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {columns.map((col) => {
                          const colTasks = filteredTasks.filter((t) => {
                            if (t.status !== col.id) return false;
                            if (swimlaneGroup === "priority" && t.priority !== laneName) return false;
                            if (swimlaneGroup === "assignee" && (t.assigneduser || t.userName || "Unassigned") !== laneName) return false;
                            if (swimlaneGroup === "swimlane" && (t.swimlane || "Default Feature") !== laneName) return false;
                            return true;
                          }).sort((a, b) => a.position - b.position);

                          const colLimit = wipLimits[col.id] || 999;
                          const isOverWip = colTasks.length > colLimit;

                          return (
                            <div key={`${col.id}:::${laneName}`} className="flex flex-col h-full min-w-0">
                              <div className="flex items-center justify-between mb-3 px-2">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-sm text-foreground">{col.title}</h4>
                                  <Badge
                                    variant="secondary"
                                    className={`text-[11px] font-mono ${
                                      isOverWip ? "bg-rose-500 text-white font-black animate-pulse" : ""
                                    }`}
                                  >
                                    {colTasks.length} / {colLimit === 999 ? "∞" : colLimit}
                                  </Badge>
                                </div>
                                {isOverWip && (
                                  <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1" title="Bottleneck! WIP Limit exceeded">
                                    <AlertTriangle className="w-3.5 h-3.5" /> Bottleneck
                                  </span>
                                )}
                              </div>

                              <Droppable droppableId={`${col.id}:::${laneName}`}>
                                {(provided, snapshot) => (
                                  <div
                                    {...provided.droppableProps}
                                    ref={provided.innerRef}
                                    className={`flex-1 rounded-2xl border ${col.color} ${
                                      snapshot.isDraggingOver ? "bg-primary/10 border-primary border-dashed" : col.bg
                                    } p-3 min-h-[380px] transition-all`}
                                  >
                                    {colTasks.map((task, idx) => (
                                      <Draggable key={task._id} draggableId={task._id} index={idx}>
                                        {(provided, snapshot) => (
                                          <div
                                            ref={provided.innerRef}
                                            {...provided.draggableProps}
                                            {...provided.dragHandleProps}
                                            style={{ ...provided.draggableProps.style }}
                                            onClick={() => openTaskDrawer(task)}
                                            className={`group mb-3 bg-card border border-border rounded-2xl p-4 shadow-sm transition-all relative cursor-pointer ${
                                              snapshot.isDragging ? "shadow-2xl scale-105 ring-2 ring-primary z-50" : "hover:shadow-md hover:border-primary/50"
                                            }`}
                                          >
                                            <div className="flex items-start justify-between gap-2 mb-2">
                                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border uppercase tracking-wider ${getPriorityColor(task.priority)}`}>
                                                {task.priority}
                                              </span>
                                              <button
                                                onClick={(e) => { e.stopPropagation(); deleteTask(task._id); }}
                                                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-rose-500 p-1"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            </div>

                                            <h5 className="font-bold text-sm text-foreground mb-1 line-clamp-2">{task.title}</h5>
                                            {task.description && (
                                              <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{task.description}</p>
                                            )}

                                            {/* Swimlane Tag & Labels */}
                                            <div className="flex flex-wrap gap-1 mb-3">
                                              {task.swimlane && (
                                                <Badge variant="outline" className="text-[9px] bg-muted/50 text-muted-foreground">
                                                  <Tag className="w-2.5 h-2.5 mr-1" /> {task.swimlane}
                                                </Badge>
                                              )}
                                              {task.labels?.map((lbl, idx) => (
                                                <Badge key={idx} className="text-[9px] bg-blue-500/10 text-blue-400 border-none">
                                                  {lbl}
                                                </Badge>
                                              ))}
                                            </div>

                                            {/* Checklist Progress Indicator */}
                                            {task.checklist && task.checklist.length > 0 && (
                                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-3 bg-muted/30 px-2 py-1 rounded-lg">
                                                <CheckSquare className="w-3.5 h-3.5 text-blue-400" />
                                                <span>
                                                  {task.checklist.filter((i) => i.isCompleted || i.completed).length}/{task.checklist.length} checklist items
                                                </span>
                                              </div>
                                            )}

                                            {/* Card Footer */}
                                            <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs text-muted-foreground">
                                              <div className="flex items-center gap-3">
                                                {task.dueDate && (
                                                  <span className="flex items-center gap-1 text-[11px]">
                                                    <Clock className="w-3 h-3" />
                                                    {new Date(task.dueDate).toLocaleDateString([], { month: "short", day: "numeric" })}
                                                  </span>
                                                )}
                                              </div>
                                              <Avatar
                                                className="w-6 h-6 ring-2 ring-background"
                                                fallback={task.assigneduser ? task.assigneduser[0].toUpperCase() : "U"}
                                              />
                                            </div>
                                          </div>
                                        )}
                                      </Draggable>
                                    ))}
                                    {provided.placeholder}
                                  </div>
                                )}
                              </Droppable>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </DragDropContext>
          )}
        </Section>

        {/* WIP Limits Configuration Modal */}
        <AnimatePresence>
          {isWipModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-2xl"
              >
                <h3 className="text-lg font-bold text-foreground mb-1 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-primary" /> WIP (Work In Progress) Limits
                </h3>
                <p className="text-xs text-muted-foreground mb-6">
                  Set capacity limits per column to detect workflow bottlenecks and enforce agile flow.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">To Do Max Cards</label>
                    <Input
                      type="number"
                      value={wipLimits.todo}
                      onChange={(e) => setWipLimits({ ...wipLimits, todo: Number(e.target.value) })}
                      className="bg-background/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">In Progress Max Cards</label>
                    <Input
                      type="number"
                      value={wipLimits.inProgress}
                      onChange={(e) => setWipLimits({ ...wipLimits, inProgress: Number(e.target.value) })}
                      className="bg-background/50"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground block mb-1">Completed Max Cards</label>
                    <Input
                      type="number"
                      value={wipLimits.completed}
                      onChange={(e) => setWipLimits({ ...wipLimits, completed: Number(e.target.value) })}
                      className="bg-background/50"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button variant="outline" onClick={() => setIsWipModalOpen(false)}>Close</Button>
                  <Button onClick={() => { setIsWipModalOpen(false); toast.success("WIP Limits active!"); }} className="bg-primary">Save Limits</Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Task Details Side Drawer */}
        <AnimatePresence>
          {selectedTask && (
            <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="bg-card w-full max-w-2xl h-full border-l border-border flex flex-col shadow-2xl overflow-hidden"
              >
                {/* Drawer Header */}
                <div className="p-6 border-b border-border/50 flex items-center justify-between bg-card/80">
                  <div>
                    <Badge className={`text-[10px] font-black uppercase mb-1 ${getPriorityColor(selectedTask.priority)}`}>
                      {selectedTask.priority}
                    </Badge>
                    <h3 className="text-lg font-black text-foreground">{selectedTask.title}</h3>
                  </div>
                  <button onClick={() => setSelectedTask(null)} className="p-2 rounded-full hover:bg-muted text-muted-foreground">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Drawer Tabs */}
                <div className="flex items-center gap-1 border-b border-border/50 px-6 bg-muted/20">
                  {[
                    { id: "overview", label: "Overview & Custom Fields", icon: FileText },
                    { id: "checklists", label: "Checklists", icon: CheckSquare },
                    { id: "dependencies", label: "Dependencies", icon: Link2 },
                    { id: "history", label: "Audit Timeline", icon: History },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDrawerTab(t.id)}
                      className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
                        drawerTab === t.id
                          ? "border-primary text-primary bg-background/50"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <t.icon className="w-4 h-4" />
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* Drawer Content Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {drawerTab === "overview" && (
                    <div className="space-y-6">
                      <div>
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">Description</label>
                        <p className="text-sm bg-muted/30 p-4 rounded-2xl leading-relaxed text-foreground whitespace-pre-wrap">
                          {selectedTask.description || "No description provided."}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-muted/30 p-3 rounded-2xl">
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Swimlane Group</span>
                          <span className="text-xs font-semibold text-foreground">{selectedTask.swimlane || "Default Feature"}</span>
                        </div>
                        <div className="bg-muted/30 p-3 rounded-2xl">
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Status</span>
                          <span className="text-xs font-semibold text-foreground capitalize">{selectedTask.status}</span>
                        </div>
                      </div>

                      {/* Custom Fields Editor */}
                      <div className="border-t border-border pt-6">
                        <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-primary" /> Custom Metadata Fields
                        </h4>

                        <div className="space-y-2 mb-4">
                          {(selectedTask.customFields || []).map((cf, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-border/40 text-xs">
                              <span className="font-bold text-muted-foreground">{cf.name || cf.key}:</span>
                              <span className="font-semibold text-foreground">{String(cf.value)}</span>
                            </div>
                          ))}
                        </div>

                        <form onSubmit={handleAddCustomField} className="flex gap-2">
                          <Input placeholder="Field Name (e.g. Budget)" value={newFieldName} onChange={(e) => setNewFieldName(e.target.value)} className="h-9 text-xs flex-1" />
                          <Input placeholder="Value (e.g. $5,000)" value={newFieldValue} onChange={(e) => setNewFieldValue(e.target.value)} className="h-9 text-xs flex-1" />
                          <Button type="submit" size="sm" className="h-9 px-4 bg-primary">Add</Button>
                        </form>
                      </div>
                    </div>
                  )}

                  {drawerTab === "checklists" && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-foreground">{taskChecklist.title}</h4>
                        <Badge className="bg-blue-500/10 text-blue-400 border-none font-mono text-xs">
                          {taskChecklist.progressPercentage}% Complete
                        </Badge>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                          style={{ width: `${taskChecklist.progressPercentage || 0}%` }}
                        />
                      </div>

                      <div className="space-y-2">
                        {(taskChecklist.items || []).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors">
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() => handleToggleChecklistItem(idx)}
                              className="w-4 h-4 rounded border-border text-primary cursor-pointer"
                            />
                            <span className={`text-sm font-medium ${item.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                              {item.text}
                            </span>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleAddChecklistItem} className="flex gap-2 pt-4 border-t border-border">
                        <Input placeholder="Add action checklist item..." value={newChecklistText} onChange={(e) => setNewChecklistText(e.target.value)} className="h-10 text-xs flex-1" />
                        <Button type="submit" className="h-10 px-5 bg-primary">Add Item</Button>
                      </form>
                    </div>
                  )}

                  {drawerTab === "dependencies" && (
                    <div className="space-y-6">
                      <p className="text-xs text-muted-foreground">
                        Link blocking or prerequisite tasks. When blocking tasks are completed, this card is automatically unblocked!
                      </p>

                      <div className="space-y-3">
                        {taskDependencies.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-8 italic">No dependency links established.</p>
                        ) : (
                          taskDependencies.map((dep) => {
                            const isSource = dep.sourceTaskId?._id === selectedTask._id;
                            const linkedTask = isSource ? dep.targetTaskId : dep.sourceTaskId;
                            return (
                              <div key={dep._id} className="p-3 rounded-xl bg-muted/30 border border-border/50 flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-[10px] uppercase font-bold text-amber-500 border-amber-500/30">
                                    {dep.type}
                                  </Badge>
                                  <span className="font-semibold text-foreground">{linkedTask?.title || "Linked Task"}</span>
                                </div>
                                <span className="text-[10px] text-muted-foreground capitalize">{linkedTask?.status}</span>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <form onSubmit={handleAddDependency} className="space-y-3 pt-6 border-t border-border">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-foreground">Add Dependency Link</h5>
                        <div className="flex gap-2">
                          <select value={newDepType} onChange={(e) => setNewDepType(e.target.value)} className="h-9 px-3 rounded-lg bg-background border border-border text-xs font-semibold">
                            <option value="blocking">Blocked By (Prerequisite)</option>
                            <option value="waiting">Waiting For</option>
                            <option value="related">Related To</option>
                          </select>
                          <select value={newDepId} onChange={(e) => setNewDepId(e.target.value)} className="h-9 px-3 rounded-lg bg-background border border-border text-xs flex-1">
                            <option value="">Select task...</option>
                            {tasks.filter((t) => t._id !== selectedTask._id).map((t) => (
                              <option key={t._id} value={t._id}>{t.title}</option>
                            ))}
                          </select>
                          <Button type="submit" size="sm" className="h-9 px-4 bg-primary">Link</Button>
                        </div>
                      </form>
                    </div>
                  )}

                  {drawerTab === "history" && (
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-foreground mb-4">Real-Time Audit Trail</h4>
                      {taskHistory.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-8 italic">No audit history recorded yet.</p>
                      ) : (
                        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                          {taskHistory.map((his) => (
                            <div key={his._id} className="relative">
                              <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center text-white text-[8px] font-bold">
                                ✓
                              </div>
                              <div className="bg-muted/20 p-3 rounded-xl border border-border/40">
                                <div className="flex items-center justify-between text-[11px] mb-1">
                                  <span className="font-bold text-foreground uppercase tracking-wider">{his.action.replace(/_/g, " ")}</span>
                                  <span className="text-muted-foreground">{new Date(his.timestamp).toLocaleString()}</span>
                                </div>
                                <p className="text-xs text-muted-foreground">{his.details || "Card modified."}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Drawer Footer */}
                <div className="p-4 border-t border-border/50 bg-card/80 flex items-center justify-between">
                  <Button variant="outline" size="sm" onClick={() => deleteTask(selectedTask._id)} className="text-rose-500 hover:text-rose-600 gap-1.5 text-xs">
                    <Trash2 className="w-3.5 h-3.5" /> Delete Card
                  </Button>
                  <Button size="sm" onClick={() => setSelectedTask(null)} className="bg-primary px-6 text-xs">
                    Done
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </PageContainer>
    </AppLayout>
  );
};

export default KanbanBoard;
