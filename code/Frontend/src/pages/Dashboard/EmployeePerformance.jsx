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
  Award, CheckCircle2, Clock, Briefcase, TrendingUp,
  User, Star, Activity, ArrowUpRight, CheckSquare, Zap, RefreshCw
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

export default function EmployeePerformance() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(() => user?._id || user?.id || "");

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchProfile(selectedUserId);
    }
  }, [selectedUserId]);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users");
      const list = res.data || [];
      setUsers(list);
      if (!selectedUserId && list.length > 0) {
        setSelectedUserId(list[0]._id);
      }
    } catch (err) {
      toast.error("Failed to load team members");
    }
  };

  const fetchProfile = async (uid) => {
    try {
      setLoading(true);
      const res = await api.get(`/workload/profile/${uid}`);
      setProfile(res.data || null);
    } catch (err) {
      toast.error("Failed to load employee profile analytics");
    } finally {
      setLoading(false);
    }
  };

  const getScoreClassification = (score) => {
    if (score >= 90) return { label: "Elite Performer", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30" };
    if (score >= 80) return { label: "Top Performer", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30" };
    if (score >= 65) return { label: "On Track", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/30" };
    return { label: "Needs Attention", color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/30" };
  };

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader
        title="360° Employee Performance Analytics"
        breadcrumb="Performance"
        description="Evaluate individual task efficiency, completion velocity, and overall productivity metrics."
        actions={
          <div className="flex items-center gap-3">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="h-10 px-4 rounded-xl bg-card border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
            >
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role || "Member"})
                </option>
              ))}
            </select>
            <Button variant="outline" size="sm" onClick={() => fetchProfile(selectedUserId)} className="h-10 px-3">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="flex h-[60vh] items-center justify-center">
          <Spinner size={48} className="text-primary" />
        </div>
      ) : !profile ? (
        <Section>
          <div className="text-center py-20">
            <User className="w-16 h-16 text-muted-foreground/30 mx-auto mb-3" />
            <h4 className="text-lg font-semibold text-foreground">Employee Profile Not Found</h4>
            <p className="text-sm text-muted-foreground mt-1">Select a valid team member from the dropdown above.</p>
          </div>
        </Section>
      ) : (
        <>
          {/* Top Performance Score Card */}
          <Section className="mb-8">
            <div className="p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
              
              <div className="flex items-center gap-6 z-10">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-3xl font-black flex items-center justify-center shadow-xl border border-white/20">
                  {profile.user?.name ? profile.user.name.charAt(0).toUpperCase() : "E"}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl font-black text-white">{profile.user?.name}</h2>
                    <Badge variant="outline" className="text-xs bg-white/10 text-white border-white/20">
                      {profile.user?.role || "Team Member"}
                    </Badge>
                  </div>
                  <p className="text-sm text-indigo-200 mt-1 flex items-center gap-4">
                    <span>📧 {profile.user?.email}</span>
                    <span>•</span>
                    <span className="capitalize">Status: {profile.workload?.status || "Balanced"}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-8 z-10 bg-black/40 p-6 rounded-2xl border border-white/10 backdrop-blur-md">
                <div className="text-right">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                    Performance Score
                  </span>
                  <div className="flex items-baseline gap-2 justify-end mt-1">
                    <span className="text-4xl font-black text-white font-mono">{profile.metrics?.performanceScore || 85}</span>
                    <span className="text-sm text-muted-foreground font-semibold">/ 100</span>
                  </div>
                  <div className="mt-2">
                    <span className={`text-xs px-3 py-1 rounded-full font-bold border ${getScoreClassification(profile.metrics?.performanceScore || 85).bg} ${getScoreClassification(profile.metrics?.performanceScore || 85).color}`}>
                      ★ {getScoreClassification(profile.metrics?.performanceScore || 85).label}
                    </span>
                  </div>
                </div>
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 border border-indigo-500/30">
                  <Award className="w-8 h-8" />
                </div>
              </div>
            </div>
          </Section>

          {/* Metrics Grid */}
          <Section className="mb-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Assigned Projects</p>
                    <h3 className="text-3xl font-black text-foreground mt-1">{profile.metrics?.assignedProjectsCount || 0}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Briefcase className="w-6 h-6" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Task Completion Ratio</p>
                    <h3 className="text-3xl font-black text-emerald-500 mt-1">
                      {profile.metrics?.completedTasksCount || 0} / {(profile.metrics?.completedTasksCount || 0) + (profile.metrics?.pendingTasksCount || 0)}
                    </h3>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <CheckSquare className="w-6 h-6" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Working Hours</p>
                    <h3 className="text-3xl font-black text-indigo-500 mt-1 font-mono">{profile.metrics?.totalWorkingHours || 0}h</h3>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                    <Clock className="w-6 h-6" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Task Efficiency</p>
                    <h3 className="text-3xl font-black text-purple-500 mt-1 font-mono">{profile.metrics?.efficiencyPercentage || 100}%</h3>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Zap className="w-6 h-6" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </Section>

          {/* Detailed Lists: Assigned Projects & Recent Completed Tasks */}
          <Section>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Assigned Projects */}
              <Card className="border-border/50 shadow-xl overflow-hidden backdrop-blur-sm bg-card/80">
                <CardContent className="p-0">
                  <div className="p-6 border-b border-border/50">
                    <h3 className="text-lg font-bold text-foreground">Assigned Projects</h3>
                    <p className="text-xs text-muted-foreground">Active projects managed or contributed to by this employee.</p>
                  </div>
                  <div className="divide-y divide-border/30 p-4 space-y-3">
                    {(profile.assignedProjects || []).length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center italic">No active assigned projects.</p>
                    ) : (
                      profile.assignedProjects.map((p) => (
                        <div key={p._id} className="p-4 rounded-xl bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-foreground">{p.title}</h4>
                            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{p.description || "No description provided."}</p>
                          </div>
                          <Badge variant="outline" className="capitalize text-xs">
                            {p.status || "In Progress"}
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Recently Completed Tasks */}
              <Card className="border-border/50 shadow-xl overflow-hidden backdrop-blur-sm bg-card/80">
                <CardContent className="p-0">
                  <div className="p-6 border-b border-border/50">
                    <h3 className="text-lg font-bold text-foreground">Recent Completed Tasks</h3>
                    <p className="text-xs text-muted-foreground">Latest milestones and tasks completed by this employee.</p>
                  </div>
                  <div className="divide-y divide-border/30 p-4 space-y-3">
                    {(profile.completedTasks || []).length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center italic">No completed tasks recorded yet.</p>
                    ) : (
                      profile.completedTasks.map((t) => (
                        <div key={t._id} className="p-4 rounded-xl bg-muted/20 hover:bg-muted/40 transition-all flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-foreground flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                              {t.title}
                            </h4>
                            <span className="text-xs text-muted-foreground block mt-0.5">
                              Project: {t.projectId?.title || "General"} | Actual: {t.actualHours || 0} hrs
                            </span>
                          </div>
                          <Badge variant="success" className="text-xs">
                            Done
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </Section>
        </>
      )}
    </PageContainer>
    </AppLayout>
  );
}
