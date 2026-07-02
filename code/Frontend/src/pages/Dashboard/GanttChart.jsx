import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/axios';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Input } from 'components/ui/Input';
import { Spinner } from 'components/ui/Spinner';
import { 
  GitCommit, Calendar, ChevronDown, ChevronRight, Plus, 
  Search, Filter, ZoomIn, ZoomOut, Download, AlertTriangle, 
  CheckCircle, Clock, Flag, Link as LinkIcon, Sparkles, 
  Layers, ArrowRight, Share2, Trash2
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function GanttChart() {
  const [timelineData, setTimelineData] = useState({ projects: [], tasks: [], milestones: [], dependencies: [], metrics: {} });
  const [loading, setLoading] = useState(true);
  const [zoomLevel, setZoomLevel] = useState('Month'); // 'Day' | 'Week' | 'Month' | 'Quarter' | 'Year'
  const [showCriticalPath, setShowCriticalPath] = useState(false);
  const [expandedProjects, setExpandedProjects] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isDependencyModalOpen, setIsDependencyModalOpen] = useState(false);
  const [isMilestoneModalOpen, setIsMilestoneModalOpen] = useState(false);
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState(null);

  // Form states
  const [depForm, setDepForm] = useState({ predecessorId: '', successorId: '', type: 'FS', lagDays: 0, projectId: '' });
  const [milestoneForm, setMilestoneForm] = useState({ title: '', dueDate: new Date().toISOString().slice(0, 10), projectId: '', color: '#f59e0b' });

  const chartContainerRef = useRef(null);

  useEffect(() => {
    fetchTimeline();
  }, []);

  const fetchTimeline = async () => {
    setLoading(true);
    try {
      const res = await api.get('/gantt/timeline');
      const data = res.data || { projects: [], tasks: [], milestones: [], dependencies: [], metrics: {} };
      setTimelineData(data);

      // Expand all projects by default
      const exp = {};
      data.projects?.forEach(p => { exp[p._id] = true; });
      setExpandedProjects(exp);

      if (data.projects?.length > 0 && !depForm.projectId) {
        setDepForm(prev => ({ ...prev, projectId: data.projects[0]._id }));
        setMilestoneForm(prev => ({ ...prev, projectId: data.projects[0]._id }));
      }
    } catch (err) {
      console.error('Failed to fetch timeline:', err);
      toast.error('Failed to load enterprise Gantt chart');
    } finally {
      setLoading(false);
    }
  };

  const toggleProjectExpand = (id) => {
    setExpandedProjects(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateDependency = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/dependencies', depForm);
      setTimelineData(prev => ({ ...prev, dependencies: [res.data, ...prev.dependencies] }));
      toast.success('Dependency link created');
      setIsDependencyModalOpen(false);
      fetchTimeline(); // Recompute critical path
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to create dependency');
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...milestoneForm, dueDate: new Date(milestoneForm.dueDate) };
      const res = await api.post('/milestones', payload);
      setTimelineData(prev => ({ ...prev, milestones: [...prev.milestones, res.data] }));
      toast.success('Milestone created');
      setIsMilestoneModalOpen(false);
      fetchTimeline();
    } catch (err) {
      console.error(err);
      toast.error('Failed to create milestone');
    }
  };

  const handleUpdateTaskDates = async (taskId, newStart, newEnd) => {
    try {
      await api.put(`/gantt/task/${taskId}/schedule`, { startDate: newStart, dueDate: newEnd });
      toast.success('Schedule updated');
      fetchTimeline();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update schedule');
    }
  };

  // Export Helpers
  const exportToCSV = () => {
    let csv = 'Project,Task/Milestone,Start Date,Due Date,Duration (Days),Status,Progress (%),Is Critical\n';
    timelineData.projects.forEach(p => {
      csv += `"${p.title}","[Project Summary]","${p.startDate ? p.startDate.slice(0, 10) : ''}","${p.dueDate ? p.dueDate.slice(0, 10) : ''}",0,"${p.status || ''}",${p.progress || 0},No\n`;
      p.tasks?.forEach(t => {
        csv += `"${p.title}","${t.title}","${t.start ? t.start.slice(0, 10) : ''}","${t.end ? t.end.slice(0, 10) : ''}",${t.durationDays || 1},"${t.status || ''}",${t.progress || 0},"${t.isCritical ? 'Yes' : 'No'}"\n`;
      });
      p.milestones?.forEach(m => {
        csv += `"${p.title}","[Milestone] ${m.title}","${m.dueDate ? m.dueDate.slice(0, 10) : ''}","${m.dueDate ? m.dueDate.slice(0, 10) : ''}",0,"${m.status || ''}",${m.progress || 0},No\n`;
      });
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `projectflow_gantt_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Exported Gantt chart timeline to CSV');
  };

  const handlePrintExport = () => {
    window.print();
  };

  // Zoom scale calculations
  const getScaleDays = () => {
    if (zoomLevel === 'Day') return 14; // 2 weeks day-by-day
    if (zoomLevel === 'Week') return 30; // 1 month day-by-day
    if (zoomLevel === 'Month') return 60; // 2 months
    if (zoomLevel === 'Quarter') return 120; // 4 months
    return 365; // Year view
  };

  const totalDays = getScaleDays();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 5); // Start 5 days in the past for context

  const getDateColumns = () => {
    const cols = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      cols.push(d);
    }
    return cols;
  };

  const dateCols = getDateColumns();

  const getBarPositionAndWidth = (startStr, endStr) => {
    const s = startStr ? new Date(startStr) : new Date();
    const e = endStr ? new Date(endStr) : new Date(s.getTime() + 86400000 * 3);
    
    const diffStart = (s - startDate) / (1000 * 60 * 60 * 24);
    const duration = Math.max(1, (e - s) / (1000 * 60 * 60 * 24));
    
    const colWidth = zoomLevel === 'Day' ? 48 : zoomLevel === 'Week' ? 36 : zoomLevel === 'Month' ? 24 : 12;
    const left = Math.max(0, diffStart * colWidth);
    const width = Math.max(colWidth, duration * colWidth);
    
    return { left, width, colWidth };
  };

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader 
        title="Enterprise Gantt Chart" 
        description="Visualize project roadmaps, task dependencies, critical path bottlenecks, and milestones across all teams."
      />

      {/* Metrics Banner */}
      {!loading && timelineData.metrics && (
        <Section className="mb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-card p-4 rounded-xl border border-border/50 shadow-xs flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-500"><Layers className="h-5 w-5" /></div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Total Tasks</p>
                <h4 className="text-xl font-bold">{timelineData.metrics.totalTasks || 0}</h4>
              </div>
            </div>
            <div className={`p-4 rounded-xl border shadow-xs flex items-center gap-3 transition-colors ${showCriticalPath ? 'bg-red-500/10 border-red-500/40 text-red-500' : 'bg-card border-border/50'}`}>
              <div className="p-2.5 rounded-lg bg-red-500/10 text-red-500"><AlertTriangle className="h-5 w-5" /></div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Critical Path</p>
                <h4 className="text-xl font-bold">{timelineData.metrics.criticalTasks || 0} Tasks</h4>
              </div>
            </div>
            <div className="bg-card p-4 rounded-xl border border-border/50 shadow-xs flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-500"><Clock className="h-5 w-5" /></div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Delayed</p>
                <h4 className="text-xl font-bold">{timelineData.metrics.delayedTasks || 0} Tasks</h4>
              </div>
            </div>
            <div className="bg-card p-4 rounded-xl border border-border/50 shadow-xs flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-500"><Flag className="h-5 w-5" /></div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Milestones</p>
                <h4 className="text-xl font-bold">{timelineData.milestones?.length || 0}</h4>
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* Toolbar */}
      <Section className="mb-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between bg-card p-4 rounded-xl border border-border/50 shadow-sm">
          
          {/* Zoom Levels */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1">
              <ZoomIn className="h-3.5 w-3.5" /> Scale:
            </span>
            <div className="flex items-center bg-muted/40 p-1 rounded-lg border border-border/30">
              {['Day', 'Week', 'Month', 'Quarter', 'Year'].map((z) => (
                <button
                  key={z}
                  onClick={() => setZoomLevel(z)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    zoomLevel === z ? 'bg-primary text-primary-foreground shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>

          {/* Controls & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            <Button
              variant={showCriticalPath ? "default" : "outline"}
              size="sm"
              onClick={() => setShowCriticalPath(!showCriticalPath)}
              className={`h-8 gap-1.5 text-xs font-medium transition-all ${showCriticalPath ? 'bg-red-500 hover:bg-red-600 text-white shadow-sm ring-2 ring-red-500/30' : ''}`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {showCriticalPath ? 'Critical Path Highlighted' : 'Highlight Critical Path'}
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsMilestoneModalOpen(true)} className="h-8 gap-1.5 text-xs">
              <Flag className="h-3.5 w-3.5 text-amber-500" /> Add Milestone
            </Button>

            <Button variant="outline" size="sm" onClick={() => setIsDependencyModalOpen(true)} className="h-8 gap-1.5 text-xs">
              <LinkIcon className="h-3.5 w-3.5 text-blue-500" /> Link Dependency
            </Button>

            {/* Export Dropdown / Buttons */}
            <div className="flex items-center gap-1 border-l border-border/40 pl-2">
              <Button variant="ghost" size="icon" onClick={exportToCSV} title="Export CSV" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <Download className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handlePrintExport} title="Print / PDF" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Section>

      {/* Main Gantt Timeline Grid */}
      <Section>
        {loading ? (
          <div className="flex items-center justify-center h-96 bg-card rounded-xl border border-border/50">
            <Spinner size={36} className="text-primary" />
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border/50 shadow-md overflow-hidden flex flex-col sm:flex-row">
            
            {/* LEFT TABLE PANE */}
            <div className="w-full sm:w-80 shrink-0 border-b sm:border-b-0 sm:border-r border-border/50 bg-card flex flex-col">
              <div className="h-12 px-4 border-b border-border/50 flex items-center justify-between bg-muted/30 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <span>Project / Task Name</span>
                <span>Status</span>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-border/30 max-h-[600px] no-scrollbar">
                {timelineData.projects?.map((proj) => {
                  const isExp = expandedProjects[proj._id];
                  return (
                    <div key={proj._id}>
                      {/* Project Row */}
                      <div 
                        onClick={() => toggleProjectExpand(proj._id)}
                        className="p-3 bg-muted/20 hover:bg-muted/40 font-semibold text-sm flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate">
                          {isExp ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: proj.color || '#3b82f6' }} />
                          <span className="truncate">{proj.title}</span>
                        </div>
                        <Badge className="text-[10px] ml-2 shrink-0">{proj.progress || 0}%</Badge>
                      </div>

                      {/* Milestones */}
                      {isExp && proj.milestones?.map((m) => (
                        <div key={`m-${m._id}`} className="pl-8 pr-3 py-2 text-xs flex items-center justify-between bg-amber-500/5 hover:bg-amber-500/10 border-l-2 border-amber-500 transition-colors">
                          <div className="flex items-center gap-1.5 truncate text-amber-600 dark:text-amber-400 font-medium">
                            <Flag className="h-3 w-3 shrink-0" />
                            <span className="truncate">{m.title}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">{m.dueDate ? m.dueDate.slice(5, 10) : ''}</span>
                        </div>
                      ))}

                      {/* Tasks */}
                      {isExp && proj.tasks?.map((task) => (
                        <div 
                          key={task._id} 
                          onClick={() => setSelectedTaskForEdit(task)}
                          className={`pl-8 pr-3 py-2.5 text-xs flex items-center justify-between hover:bg-muted/30 cursor-pointer transition-colors border-l-2 ${
                            showCriticalPath && task.isCritical ? 'bg-red-500/10 border-red-500 font-semibold' : 'border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${task.status === 'completed' ? 'bg-emerald-500' : 'bg-primary'}`} />
                            <span className={`truncate ${task.status === 'completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                              {task.title}
                            </span>
                            {showCriticalPath && task.isCritical && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] bg-red-500 text-white font-bold uppercase tracking-wider shrink-0 animate-pulse">Critical</span>
                            )}
                          </div>
                          <Badge variant="outline" className="text-[9px] shrink-0 capitalize">{task.status}</Badge>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT TIMELINE CHART PANE */}
            <div className="flex-1 overflow-x-auto overflow-y-auto max-h-[600px] relative bg-background/50">
              {/* Date Scale Header */}
              <div className="h-12 border-b border-border/50 bg-muted/30 flex items-center sticky top-0 z-20 min-w-max">
                {dateCols.map((col, idx) => {
                  const isToday = col.toDateString() === new Date().toDateString();
                  const colW = zoomLevel === 'Day' ? 48 : zoomLevel === 'Week' ? 36 : zoomLevel === 'Month' ? 24 : 12;
                  return (
                    <div 
                      key={idx} 
                      style={{ width: `${colW}px` }} 
                      className={`h-full shrink-0 border-r border-border/30 flex flex-col items-center justify-center text-[10px] font-mono ${isToday ? 'bg-primary/10 text-primary font-bold' : 'text-muted-foreground'}`}
                    >
                      {(zoomLevel === 'Day' || zoomLevel === 'Week') && <span>{col.toLocaleDateString('en-US', { weekday: 'narrow' })}</span>}
                      <span>{col.getDate()}</span>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Rows Grid */}
              <div className="relative min-w-max">
                {timelineData.projects?.map((proj) => {
                  const isExp = expandedProjects[proj._id];
                  return (
                    <div key={proj._id} className="divide-y divide-border/20">
                      {/* Project Summary Bar */}
                      <div className="h-10 relative flex items-center bg-muted/10 border-b border-border/30">
                        {(() => {
                          const { left, width } = getBarPositionAndWidth(proj.startDate, proj.dueDate);
                          return (
                            <div 
                              style={{ left: `${left}px`, width: `${width}px`, backgroundColor: proj.color || '#3b82f6' }}
                              className="absolute h-5 rounded-md opacity-30 shadow-xs flex items-center px-2 border border-foreground/20 overflow-hidden"
                            >
                              <span className="text-[10px] font-bold text-foreground truncate">{proj.title} ({proj.progress || 0}%)</span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Milestones Markers */}
                      {isExp && proj.milestones?.map((m) => {
                        const { left } = getBarPositionAndWidth(m.dueDate, m.dueDate);
                        return (
                          <div key={`tm-${m._id}`} className="h-8 relative flex items-center border-b border-border/20">
                            <div 
                              style={{ left: `${left}px`, backgroundColor: m.color || '#f59e0b' }}
                              className="absolute w-4 h-4 rotate-45 -translate-x-1/2 rounded-xs shadow-md border border-white flex items-center justify-center group cursor-pointer"
                              title={`Milestone: ${m.title} (${m.dueDate ? m.dueDate.slice(0, 10) : ''})`}
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-black text-white text-[9px] rounded opacity-0 group-hover:opacity-100 whitespace-nowrap transition-opacity pointer-events-none z-30">
                                {m.title}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                      {/* Task Bars */}
                      {isExp && proj.tasks?.map((task) => {
                        const { left, width } = getBarPositionAndWidth(task.start, task.end);
                        const isCritical = showCriticalPath && task.isCritical;
                        const isCompleted = task.status === 'completed';

                        return (
                          <div key={`tt-${task._id}`} className="h-10 relative flex items-center border-b border-border/20 hover:bg-muted/10 transition-colors group">
                            <div
                              onClick={() => setSelectedTaskForEdit(task)}
                              style={{ 
                                left: `${left}px`, 
                                width: `${width}px`,
                                backgroundColor: isCritical ? '#ef4444' : isCompleted ? '#10b981' : proj.color || '#3b82f6' 
                              }}
                              className={`absolute h-6 rounded-lg shadow-sm flex items-center justify-between px-2 cursor-pointer transition-transform hover:scale-[1.01] overflow-hidden ${
                                isCritical ? 'ring-2 ring-red-500 ring-offset-1 ring-offset-background animate-pulse' : ''
                              }`}
                            >
                              {/* Inner Progress bar fill */}
                              <div 
                                style={{ width: `${task.progress || 0}%` }} 
                                className="absolute left-0 top-0 bottom-0 bg-white/20 pointer-events-none" 
                              />
                              <span className="text-[10px] font-semibold text-white truncate z-10">{task.title}</span>
                              {task.assignees?.length > 0 && (
                                <span className="text-[9px] text-white/80 bg-black/20 px-1 rounded z-10 hidden sm:inline">
                                  {task.assignees[0].name?.split(' ')[0]}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Section>

      {/* CREATE DEPENDENCY MODAL */}
      <AnimatePresence>
        {isDependencyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <h3 className="text-lg font-bold">Link Task Dependency</h3>
                <button onClick={() => setIsDependencyModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>

              <form onSubmit={handleCreateDependency} className="space-y-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Select Project *</label>
                  <select
                    required
                    value={depForm.projectId}
                    onChange={(e) => setDepForm({ ...depForm, projectId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  >
                    {timelineData.projects?.map((p) => (
                      <option key={p._id} value={p._id}>{p.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Predecessor Task (Must finish first) *</label>
                  <select
                    required
                    value={depForm.predecessorId}
                    onChange={(e) => setDepForm({ ...depForm, predecessorId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  >
                    <option value="">-- Select Predecessor --</option>
                    {timelineData.tasks?.filter(t => !depForm.projectId || t.projectId?._id === depForm.projectId || t.projectId === depForm.projectId).map((t) => (
                      <option key={t._id} value={t._id}>{t.title} ({t.status})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Successor Task (Depends on predecessor) *</label>
                  <select
                    required
                    value={depForm.successorId}
                    onChange={(e) => setDepForm({ ...depForm, successorId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  >
                    <option value="">-- Select Successor --</option>
                    {timelineData.tasks?.filter(t => !depForm.projectId || t.projectId?._id === depForm.projectId || t.projectId === depForm.projectId).map((t) => (
                      <option key={t._id} value={t._id}>{t.title} ({t.status})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Dependency Type</label>
                    <select
                      value={depForm.type}
                      onChange={(e) => setDepForm({ ...depForm, type: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                    >
                      <option value="FS">Finish to Start (FS)</option>
                      <option value="SS">Start to Start (SS)</option>
                      <option value="FF">Finish to Finish (FF)</option>
                      <option value="SF">Start to Finish (SF)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Lag Time (Days)</label>
                    <Input 
                      type="number"
                      value={depForm.lagDays}
                      onChange={(e) => setDepForm({ ...depForm, lagDays: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsDependencyModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-primary text-primary-foreground font-semibold">Create Link</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CREATE MILESTONE MODAL */}
      <AnimatePresence>
        {isMilestoneModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <h3 className="text-lg font-bold">Add Project Milestone</h3>
                <button onClick={() => setIsMilestoneModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>

              <form onSubmit={handleCreateMilestone} className="space-y-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Milestone Title *</label>
                  <Input 
                    required
                    placeholder="e.g., Alpha Release Candidate or Phase 1 Sign-off"
                    value={milestoneForm.title}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Target Date *</label>
                    <Input 
                      type="date"
                      required
                      value={milestoneForm.dueDate}
                      onChange={(e) => setMilestoneForm({ ...milestoneForm, dueDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Color Marker</label>
                    <div className="flex items-center gap-2 h-10 px-2 rounded-lg border border-border bg-background">
                      {['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#8b5cf6'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setMilestoneForm({ ...milestoneForm, color: col })}
                          className={`h-5 w-5 rounded-full transition-transform ${milestoneForm.color === col ? 'scale-125 ring-2 ring-primary' : 'hover:scale-110'}`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Project *</label>
                  <select
                    required
                    value={milestoneForm.projectId}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, projectId: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  >
                    {timelineData.projects?.map((p) => (
                      <option key={p._id} value={p._id}>{p.title}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsMilestoneModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-primary text-primary-foreground font-semibold">Save Milestone</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TASK EDIT SCHEDULING MODAL */}
      <AnimatePresence>
        {selectedTaskForEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <h3 className="text-lg font-bold truncate pr-4">{selectedTaskForEdit.title}</h3>
                <button onClick={() => setSelectedTaskForEdit(null)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>

              <div className="py-4 space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground">
                  <span>Status: <Badge className="ml-1 capitalize">{selectedTaskForEdit.status}</Badge></span>
                  <span>Duration: {selectedTaskForEdit.durationDays || 1} Days</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Start Date</label>
                    <Input 
                      type="date"
                      defaultValue={selectedTaskForEdit.start ? selectedTaskForEdit.start.slice(0, 10) : ''}
                      id="edit-start-date"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1">Due Date</label>
                    <Input 
                      type="date"
                      defaultValue={selectedTaskForEdit.end ? selectedTaskForEdit.end.slice(0, 10) : ''}
                      id="edit-due-date"
                    />
                  </div>
                </div>

                {selectedTaskForEdit.isCritical && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-xs flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>This task is on the **Critical Path**. Any delay will extend the overall project completion date.</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-4">
                <Button variant="outline" onClick={() => setSelectedTaskForEdit(null)}>Cancel</Button>
                <Button 
                  onClick={() => {
                    const s = document.getElementById('edit-start-date').value;
                    const e = document.getElementById('edit-due-date').value;
                    handleUpdateTaskDates(selectedTaskForEdit._id, s, e);
                    setSelectedTaskForEdit(null);
                  }}
                  className="bg-primary text-primary-foreground font-semibold"
                >
                  Update Timeline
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
