import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
  Clock, Play, Pause, Square, Plus, Search, Filter,
  Download, Trash2, Edit3, CheckCircle2, AlertCircle,
  Calendar, Briefcase, Tag, DollarSign, FileSpreadsheet, RefreshCw
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

const manualEntrySchema = z.object({
  description: z.string().min(3, "Description must be at least 3 characters"),
  projectId: z.string().optional(),
  taskId: z.string().optional(),
  workCategory: z.enum([
    "Development", "Design", "Meeting", "Research",
    "Testing", "DevOps", "Management", "Other"
  ]),
  duration: z.coerce.number().min(1, "Duration must be at least 1 minute"),
  breakTime: z.coerce.number().min(0).default(0),
  billable: z.boolean().default(true),
  startTime: z.string().optional(),
});

export default function TimeTracking() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTimer, setActiveTimer] = useState(null);
  const [tickingSeconds, setTickingSeconds] = useState(0);

  // Dropdown lists
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBillable, setSelectedBillable] = useState("all");

  // Modals
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isQuickStartOpen, setIsQuickStartOpen] = useState(false);
  const [quickTask, setQuickTask] = useState("");
  const [quickProject, setQuickProject] = useState("");
  const [quickDesc, setQuickDesc] = useState("");
  const [quickCat, setQuickCat] = useState("Development");

  const timerRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(manualEntrySchema),
    defaultValues: {
      description: "",
      workCategory: "Development",
      duration: 60,
      breakTime: 0,
      billable: true,
    },
  });

  useEffect(() => {
    fetchInitialData();
  }, [selectedCategory, selectedBillable]);

  useEffect(() => {
    if (activeTimer && activeTimer.status === "running") {
      const start = new Date(activeTimer.startTime).getTime();
      const baseMin = activeTimer.duration || 0;
      
      const updateTicker = () => {
        const now = Date.now();
        const diffSec = Math.floor((now - start) / 1000) + (baseMin * 60);
        setTickingSeconds(Math.max(0, diffSec));
      };
      
      updateTicker();
      timerRef.current = setInterval(updateTicker, 1000);
    } else if (activeTimer && activeTimer.status === "paused") {
      setTickingSeconds((activeTimer.duration || 0) * 60);
      clearInterval(timerRef.current);
    } else {
      setTickingSeconds(0);
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [activeTimer]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [resEntries, resProjects, resTasks] = await Promise.all([
        api.get("/time", {
          params: {
            workCategory: selectedCategory !== "All" ? selectedCategory : undefined,
            billable: selectedBillable !== "all" ? selectedBillable : undefined,
            search: searchQuery || undefined,
          },
        }),
        api.get("/projects").catch(() => ({ data: [] })),
        api.get("/tasks").catch(() => ({ data: [] })),
      ]);

      const list = resEntries.data || [];
      setEntries(list);
      setProjects(resProjects.data || []);
      setTasks(resTasks.data || []);

      // Find any running timer for user
      const running = list.find(e => e.isRunning || e.status === "running" || e.status === "paused");
      if (running) {
        setActiveTimer(running);
      } else {
        setActiveTimer(null);
      }
    } catch (err) {
      toast.error("Failed to fetch time entries");
    } finally {
      setLoading(false);
    }
  };

  const handleStartTimer = async (e) => {
    e?.preventDefault();
    try {
      const res = await api.post("/time/start", {
        userId: user?._id || user?.id,
        taskId: quickTask || undefined,
        projectId: quickProject || undefined,
        description: quickDesc || "Working on task...",
        workCategory: quickCat,
        billable: true,
      });
      setActiveTimer(res.data);
      setIsQuickStartOpen(false);
      setQuickDesc("");
      toast.success("Timer started!");
      fetchInitialData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to start timer");
    }
  };

  const handlePauseResume = async () => {
    if (!activeTimer) return;
    try {
      if (activeTimer.status === "running") {
        const res = await api.put(`/time/pause/${activeTimer._id}`);
        setActiveTimer(res.data);
        toast.info("Timer paused");
      } else {
        const res = await api.put(`/time/resume/${activeTimer._id}`);
        setActiveTimer(res.data);
        toast.success("Timer resumed");
      }
      fetchInitialData();
    } catch (err) {
      toast.error("Failed to toggle timer state");
    }
  };

  const handleStopTimer = async () => {
    if (!activeTimer) return;
    try {
      await api.put(`/time/stop/${activeTimer._id}`);
      setActiveTimer(null);
      setTickingSeconds(0);
      toast.success("Timer stopped & hours logged!");
      fetchInitialData();
    } catch (err) {
      toast.error("Failed to stop timer");
    }
  };

  const onManualSubmit = async (data) => {
    try {
      await api.post("/time/manual", {
        ...data,
        userId: user?._id || user?.id,
      });
      toast.success("Manual time entry logged!");
      setIsManualModalOpen(false);
      reset();
      fetchInitialData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to log manual entry");
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!window.confirm("Are you sure you want to delete this time entry?")) return;
    try {
      await api.delete(`/time/${id}`);
      toast.success("Entry deleted");
      if (activeTimer?._id === id) setActiveTimer(null);
      fetchInitialData();
    } catch (err) {
      toast.error("Failed to delete entry");
    }
  };

  const formatTicker = (totalSec) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const exportCSV = () => {
    if (!entries || entries.length === 0) {
      toast.warn("No entries to export");
      return;
    }
    const headers = ["Description", "Category", "Project", "Task", "Duration (Min)", "Billable", "Date"];
    const rows = entries.map(e => [
      `"${(e.description || "").replace(/"/g, '""')}"`,
      e.workCategory || "Other",
      `"${e.projectId?.title || "None"}"`,
      `"${e.taskId?.title || "None"}"`,
      e.duration || 0,
      e.billable ? "Yes" : "No",
      new Date(e.startTime).toLocaleDateString()
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `time_entries_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Exported to CSV!");
  };

  const filteredEntries = entries.filter(e => {
    if (searchQuery && !e.description?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader
        title="Enterprise Time Tracking"
        description="Monitor active timers, log manual hours, and track billable work across projects."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={exportCSV} className="gap-2">
              <FileSpreadsheet className="w-4 h-4" /> Export CSV
            </Button>
            <Button onClick={() => setIsManualModalOpen(true)} className="gap-2 bg-primary">
              <Plus className="w-4 h-4" /> Log Manual Time
            </Button>
          </div>
        }
      />

      {/* Active Timer Banner */}
      <Section className="mb-8">
        <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/40 via-purple-900/40 to-slate-900/60 border border-blue-500/30 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${activeTimer?.status === "running" ? "bg-emerald-500/20 text-emerald-400 animate-pulse border border-emerald-500/50" : "bg-blue-500/20 text-blue-400 border border-blue-500/30"}`}>
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Current Active Timer</span>
                {activeTimer && (
                  <Badge variant={activeTimer.status === "running" ? "success" : "warning"} className="text-[10px] py-0">
                    {activeTimer.status === "running" ? "RUNNING" : "PAUSED"}
                  </Badge>
                )}
              </div>
              <h3 className="text-lg font-bold text-white mt-1">
                {activeTimer ? activeTimer.description || activeTimer.taskId?.title || "Active Task" : "No active timer running"}
              </h3>
              {activeTimer && (
                <p className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                  <Briefcase className="w-3.5 h-3.5" /> {activeTimer.projectId?.title || "No Project Attached"}
                  <span className="text-slate-600">•</span>
                  <Tag className="w-3.5 h-3.5" /> {activeTimer.workCategory}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="font-mono text-3xl font-black tracking-wider text-white bg-black/40 px-6 py-3 rounded-xl border border-white/10 shadow-inner">
              {formatTicker(tickingSeconds)}
            </div>

            {activeTimer ? (
              <div className="flex items-center gap-3">
                <Button
                  onClick={handlePauseResume}
                  variant={activeTimer.status === "running" ? "secondary" : "default"}
                  className="gap-2 h-12 px-6 rounded-xl font-semibold shadow-lg"
                >
                  {activeTimer.status === "running" ? (
                    <>
                      <Pause className="w-5 h-5 text-amber-400" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 text-emerald-400" /> Resume
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleStopTimer}
                  variant="destructive"
                  className="gap-2 h-12 px-6 rounded-xl font-semibold bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-600/30"
                >
                  <Square className="w-5 h-5 fill-current" /> Stop
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => setIsQuickStartOpen(true)}
                className="gap-2 h-12 px-6 rounded-xl font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/25"
              >
                <Play className="w-5 h-5 fill-current" /> Start Quick Timer
              </Button>
            )}
          </div>
        </div>
      </Section>

      {/* Filter and Search Toolbar */}
      <Section className="mb-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/50 backdrop-blur-md">
          <div className="relative flex-1 w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search time entries by description or task..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10 bg-background/50 border-border"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="All">All Categories</option>
              <option value="Development">Development</option>
              <option value="Design">Design</option>
              <option value="Meeting">Meeting</option>
              <option value="Research">Research</option>
              <option value="Testing">Testing</option>
              <option value="DevOps">DevOps</option>
              <option value="Management">Management</option>
            </select>

            <select
              value={selectedBillable}
              onChange={(e) => setSelectedBillable(e.target.value)}
              className="h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="all">All Billable</option>
              <option value="true">Billable Only</option>
              <option value="false">Non-Billable</option>
            </select>

            <Button variant="ghost" size="sm" onClick={fetchInitialData} className="h-10 px-3">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Section>

      {/* Time Log Table */}
      <Section>
        <Card className="border-border/50 shadow-xl overflow-hidden backdrop-blur-sm bg-card/80">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size={40} className="text-primary" />
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="text-center py-16 px-4">
                <Clock className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                <h4 className="text-base font-semibold text-foreground">No time logs recorded yet</h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                  Start an active timer above or log manual hours to begin tracking your team's productivity.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="py-4 px-6">Description</th>
                      <th className="py-4 px-6">Project & Task</th>
                      <th className="py-4 px-6">Category</th>
                      <th className="py-4 px-6">Duration</th>
                      <th className="py-4 px-6">Billable</th>
                      <th className="py-4 px-6">Date</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30 text-sm">
                    {filteredEntries.map((e) => {
                      const hrs = Math.floor((e.duration || 0) / 60);
                      const mins = (e.duration || 0) % 60;
                      return (
                        <tr key={e._id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-4 px-6 font-medium text-foreground">
                            {e.description || "Unnamed task session"}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium text-foreground flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                                {e.projectId?.title || "No Project"}
                              </span>
                              {e.taskId && (
                                <span className="text-xs text-muted-foreground pl-5">
                                  ↳ {e.taskId.title}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <Badge variant="outline" className="text-xs bg-background/50 font-normal">
                              {e.workCategory}
                            </Badge>
                          </td>
                          <td className="py-4 px-6 font-mono font-semibold text-foreground">
                            {hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`}
                          </td>
                          <td className="py-4 px-6">
                            <Badge
                              variant={e.billable ? "success" : "secondary"}
                              className="text-[11px] px-2 py-0.5 font-medium"
                            >
                              {e.billable ? "$ Billable" : "Non-Billable"}
                            </Badge>
                          </td>
                          <td className="py-4 px-6 text-muted-foreground text-xs">
                            {new Date(e.startTime).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteEntry(e._id)}
                                className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </Section>

      {/* Manual Time Entry Modal */}
      <AnimatePresence>
        {isManualModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Log Manual Time</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Record hours worked offline or adjust past task sessions.
              </p>

              <form onSubmit={handleSubmit(onManualSubmit)} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Description *
                  </label>
                  <Input
                    {...register("description")}
                    placeholder="What did you work on?"
                    className="bg-background/50"
                  />
                  {errors.description && (
                    <p className="text-xs text-rose-500 mt-1">{errors.description.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Category *
                    </label>
                    <select
                      {...register("workCategory")}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="Development">Development</option>
                      <option value="Design">Design</option>
                      <option value="Meeting">Meeting</option>
                      <option value="Research">Research</option>
                      <option value="Testing">Testing</option>
                      <option value="DevOps">DevOps</option>
                      <option value="Management">Management</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Duration (Minutes) *
                    </label>
                    <Input
                      type="number"
                      {...register("duration")}
                      placeholder="e.g. 120 for 2 hours"
                      className="bg-background/50"
                    />
                    {errors.duration && (
                      <p className="text-xs text-rose-500 mt-1">{errors.duration.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Project
                    </label>
                    <select
                      {...register("projectId")}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">Select Project</option>
                      {projects.map(p => (
                        <option key={p._id} value={p._id}>{p.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Task
                    </label>
                    <select
                      {...register("taskId")}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">Select Task</option>
                      {tasks.map(t => (
                        <option key={t._id} value={t._id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-foreground">
                    <input
                      type="checkbox"
                      {...register("billable")}
                      className="w-4 h-4 rounded text-primary border-border focus:ring-primary"
                    />
                    Billable Work Session
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsManualModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="bg-primary">
                    {isSubmitting ? <Spinner size={16} /> : "Save Entry"}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Start Modal */}
      <AnimatePresence>
        {isQuickStartOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Start Active Timer</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Attach timer to a specific project or task.
              </p>

              <form onSubmit={handleStartTimer} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    What are you working on?
                  </label>
                  <Input
                    value={quickDesc}
                    onChange={(e) => setQuickDesc(e.target.value)}
                    placeholder="e.g. Implementing auth middleware"
                    className="bg-background/50"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Project
                    </label>
                    <select
                      value={quickProject}
                      onChange={(e) => setQuickProject(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">Select Project</option>
                      {projects.map(p => (
                        <option key={p._id} value={p._id}>{p.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Category
                    </label>
                    <select
                      value={quickCat}
                      onChange={(e) => setQuickCat(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="Development">Development</option>
                      <option value="Design">Design</option>
                      <option value="Meeting">Meeting</option>
                      <option value="Research">Research</option>
                      <option value="Testing">Testing</option>
                      <option value="DevOps">DevOps</option>
                      <option value="Management">Management</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Task (Optional)
                  </label>
                  <select
                    value={quickTask}
                    onChange={(e) => setQuickTask(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">Select Task</option>
                    {tasks.map(t => (
                      <option key={t._id} value={t._id}>{t.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsQuickStartOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold">
                    <Play className="w-4 h-4 fill-current mr-2" /> Start Now
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageContainer>
    </AppLayout>
  );
}
