import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api/axios";
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Spinner } from 'components/ui/Spinner';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  PieChart, Pie, Cell
} from "recharts";
import {
  Activity, AlertTriangle, Users, CheckCircle2,
  RefreshCw, ArrowRightLeft, UserCheck, ShieldAlert, Award, TrendingUp
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

const STATUS_COLORS = {
  Overloaded: "#ef4444",
  Busy: "#f59e0b",
  Balanced: "#10b981",
  Underutilized: "#3b82f6",
  Idle: "#6b7280",
};

export default function WorkloadDashboard() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Reassignment modal
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userTasks, setUserTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedTask, setSelectedTask] = useState("");
  const [targetUser, setTargetUser] = useState("");
  const [reassigning, setReassigning] = useState(false);

  useEffect(() => {
    fetchWorkload();
  }, []);

  const fetchWorkload = async () => {
    try {
      setLoading(true);
      const res = await api.get("/workload/dashboard");
      setDashboardData(res.data || null);
    } catch (err) {
      toast.error("Failed to load workload dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReassign = async (memberWorkload) => {
    try {
      setSelectedUser(memberWorkload.userId);
      setIsReassignModalOpen(true);
      const [resTasks, resUsers] = await Promise.all([
        api.get("/tasks").catch(() => ({ data: [] })),
        api.get("/users").catch(() => ({ data: [] })),
      ]);
      const uid = memberWorkload.userId?._id || memberWorkload.userId;
      const filtered = (resTasks.data || []).filter(t => 
        (t.userId?._id === uid || t.userId === uid || (t.assignees && t.assignees.some(a => a?._id === uid || a === uid))) &&
        t.status !== "completed" && t.status !== "archived"
      );
      setUserTasks(filtered);
      setAllUsers((resUsers.data || []).filter(u => u._id !== uid));
    } catch (err) {
      toast.error("Failed to load tasks for reassignment");
    }
  };

  const handleConfirmReassign = async (e) => {
    e.preventDefault();
    if (!selectedTask || !targetUser) {
      toast.warn("Please select both a task and a target team member");
      return;
    }
    try {
      setReassigning(true);
      await api.post("/workload/reassign", {
        taskId: selectedTask,
        newAssigneeId: targetUser,
      });
      toast.success("Task reassigned successfully to balance workload!");
      setIsReassignModalOpen(false);
      setSelectedTask("");
      setTargetUser("");
      fetchWorkload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reassign task");
    } finally {
      setReassigning(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Overloaded":
        return <Badge variant="destructive" className="animate-pulse">🔥 Overloaded</Badge>;
      case "Busy":
        return <Badge variant="warning">⚡ Busy</Badge>;
      case "Balanced":
        return <Badge variant="success">⚖️ Balanced</Badge>;
      case "Underutilized":
        return <Badge variant="info">💧 Underutilized</Badge>;
      default:
        return <Badge variant="secondary">💤 Idle</Badge>;
    }
  };

  if (loading) {
    return (
      <AppLayout>
      <PageContainer>
        <div className="flex h-[80vh] items-center justify-center">
          <Spinner size={48} className="text-primary" />
        </div>
      </PageContainer>
      </AppLayout>
    );
  }

  const summary = dashboardData?.summary || {};
  const workloads = dashboardData?.workloads || [];
  const charts = dashboardData?.charts || {};
  const overloadedMembers = workloads.filter(w => w.status === "Overloaded");

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader
        title="Workload & Resource Management"
        breadcrumb="Workload"
        description="Monitor team capacity, prevent burnout, and dynamically reallocate tasks to balance workload."
        actions={
          <Button onClick={fetchWorkload} variant="outline" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" /> Refresh Stats
          </Button>
        }
      />

      {/* Workload Alerts Feed */}
      {overloadedMembers.length > 0 && (
        <Section className="mb-8">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 flex items-center justify-between gap-4 shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-400">
                <ShieldAlert className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">Overload Warning: {overloadedMembers.length} team member(s) over capacity!</h4>
                <p className="text-xs text-rose-300/80 mt-0.5">
                  {overloadedMembers.map(m => m.userId?.name).join(", ")} exceed 100% weekly capacity. Reallocate tasks immediately.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleOpenReassign(overloadedMembers[0])}
              className="bg-rose-600 hover:bg-rose-700 text-xs font-semibold whitespace-nowrap"
            >
              Rebalance Workload
            </Button>
          </div>
        </Section>
      )}

      {/* Capacity Overview Cards */}
      <Section className="mb-8">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-md col-span-2 md:col-span-1">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase">Total Staff</span>
              <h3 className="text-2xl font-black text-foreground mt-1">{summary.totalEmployees || 0}</h3>
            </CardContent>
          </Card>

          <Card className="border-rose-500/40 bg-rose-500/5 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-rose-400 uppercase">Overloaded</span>
              <h3 className="text-2xl font-black text-rose-500 mt-1">{summary.overloaded || 0}</h3>
            </CardContent>
          </Card>

          <Card className="border-amber-500/40 bg-amber-500/5 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-amber-400 uppercase">Busy (80-100%)</span>
              <h3 className="text-2xl font-black text-amber-500 mt-1">{summary.busy || 0}</h3>
            </CardContent>
          </Card>

          <Card className="border-emerald-500/40 bg-emerald-500/5 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-emerald-400 uppercase">Balanced (60-80%)</span>
              <h3 className="text-2xl font-black text-emerald-500 mt-1">{summary.balanced || 0}</h3>
            </CardContent>
          </Card>

          <Card className="border-blue-500/40 bg-blue-500/5 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-blue-400 uppercase">Underutilized</span>
              <h3 className="text-2xl font-black text-blue-500 mt-1">{summary.underutilized || 0}</h3>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 text-center">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase">Idle (&lt;20%)</span>
              <h3 className="text-2xl font-black text-muted-foreground mt-1">{summary.idle || 0}</h3>
            </CardContent>
          </Card>
        </div>
      </Section>

      {/* Interactive Recharts Suite */}
      <Section className="mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Employee Utilization Bar Chart */}
          <Card className="lg:col-span-2 border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
            <CardContent className="p-6">
              <h3 className="text-base font-bold text-foreground mb-1">Employee Capacity vs Assigned Hours</h3>
              <p className="text-xs text-muted-foreground mb-6">Comparison of available 40h weekly capacity against pending assigned tasks.</p>
              
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.utilizationChart || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} unit="h" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "12px", color: "#fff" }}
                    />
                    <Legend />
                    <Bar dataKey="capacity" name="Weekly Capacity" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.3} />
                    <Bar dataKey="assigned" name="Assigned Hours" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Workload Distribution Pie Chart */}
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
            <CardContent className="p-6 flex flex-col justify-between h-full">
              <div>
                <h3 className="text-base font-bold text-foreground mb-1">Status Breakdown</h3>
                <p className="text-xs text-muted-foreground mb-4">Overall team distribution.</p>
              </div>

              <div className="h-56 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.statusBreakdown || []}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={5}
                    >
                      {(charts.statusBreakdown || []).map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color || "#3b82f6"} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#1e293b", borderColor: "#334155", borderRadius: "12px", color: "#fff" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4">
                {(charts.statusBreakdown || []).map((s) => (
                  <div key={s.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="font-medium text-foreground">{s.name}:</span>
                    <span className="text-muted-foreground">{s.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </Section>

      {/* Manager Reassignment & Allocation Control Table */}
      <Section>
        <Card className="border-border/50 shadow-xl overflow-hidden backdrop-blur-sm bg-card/80">
          <CardContent className="p-0">
            <div className="p-6 border-b border-border/50 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-foreground">Resource Allocation Table</h3>
                <p className="text-xs text-muted-foreground">Review individual task counts and reallocate ownership to balance capacity.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-4 px-6">Team Member</th>
                    <th className="py-4 px-6">Assigned Projects</th>
                    <th className="py-4 px-6">Pending Tasks</th>
                    <th className="py-4 px-6">Assigned Hours</th>
                    <th className="py-4 px-6">Capacity Utilization</th>
                    <th className="py-4 px-6">Workload Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30 text-sm">
                  {workloads.map((wl) => {
                    const util = wl.utilizationPercentage || 0;
                    return (
                      <tr key={wl._id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-4 px-6 font-medium text-foreground">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-md">
                              {wl.userId?.name ? wl.userId.name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <span className="font-semibold text-foreground block">{wl.userId?.name || "Member"}</span>
                              <span className="text-xs text-muted-foreground">{wl.userId?.role || "Team Member"}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-mono font-semibold text-foreground">
                          {wl.assignedProjectsCount || 0} projects
                        </td>
                        <td className="py-4 px-6 font-mono font-semibold text-foreground">
                          {wl.pendingTasksCount || 0} tasks
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-foreground">
                          {wl.currentAssignedHours || 0} / {wl.weeklyCapacityHours || 40}h
                        </td>
                        <td className="py-4 px-6 w-48">
                          <div className="flex items-center justify-between text-xs font-mono font-semibold mb-1">
                            <span className={util > 100 ? "text-rose-500" : "text-foreground"}>{util}%</span>
                          </div>
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-500 ${
                                util > 100 ? "bg-rose-500" : util >= 80 ? "bg-amber-500" : util >= 60 ? "bg-emerald-500" : "bg-blue-500"
                              }`}
                              style={{ width: `${Math.min(100, util)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          {getStatusBadge(wl.status)}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenReassign(wl)}
                            className="gap-1.5 font-semibold text-xs hover:border-primary hover:text-primary"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Reallocate Task
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </Section>

      {/* Reallocate Task Modal */}
      <AnimatePresence>
        {isReassignModalOpen && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Reallocate Task Ownership</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Move a pending task from <span className="font-semibold text-foreground">{selectedUser.name}</span> to another team member to balance workload.
              </p>

              <form onSubmit={handleConfirmReassign} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Select Task to Move *
                  </label>
                  {userTasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2 italic">No active pending tasks assigned to this user.</p>
                  ) : (
                    <select
                      value={selectedTask}
                      onChange={(e) => setSelectedTask(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                      required
                    >
                      <option value="">-- Select Pending Task --</option>
                      {userTasks.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.title} ({t.estimatedHours || 5} hrs est.)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Reassign To Team Member *
                  </label>
                  <select
                    value={targetUser}
                    onChange={(e) => setTargetUser(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  >
                    <option value="">-- Select New Assignee --</option>
                    {allUsers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsReassignModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={reassigning || userTasks.length === 0}
                    className="bg-primary text-white font-semibold gap-2"
                  >
                    {reassigning ? <Spinner size={16} /> : <><ArrowRightLeft className="w-4 h-4" /> Confirm Reassignment</>}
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
