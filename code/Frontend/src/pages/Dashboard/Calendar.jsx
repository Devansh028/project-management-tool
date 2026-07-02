import React, { useState, useEffect } from 'react';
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
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, 
  Search, Filter, Clock, MapPin, Link as LinkIcon, User, 
  Tag, AlertCircle, CheckCircle2, Copy, Trash2, Edit3, 
  CalendarDays, Users, Briefcase, Building, Sparkles
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState('month'); // 'month' | 'week' | 'day' | 'agenda'
  const [calendarType, setCalendarType] = useState('All'); // 'All' | 'My Calendar' | 'Team Calendar' | 'Company Calendar' | 'Project Calendar'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventType, setSelectedEventType] = useState('All');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // New Event Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start: new Date().toISOString().slice(0, 16),
    end: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
    eventType: 'Meeting',
    calendarType: 'My Calendar',
    priority: 'Medium',
    color: '#3b82f6',
    location: '',
    meetingLink: '',
    notes: ''
  });

  useEffect(() => {
    fetchEvents();
  }, [calendarType]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const query = calendarType !== 'All' ? `?calendarType=${encodeURIComponent(calendarType)}` : '';
      const res = await api.get(`/calendar${query}`);
      setEvents(res.data || []);
    } catch (err) {
      console.error('Failed to load events:', err);
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        start: new Date(formData.start),
        end: new Date(formData.end)
      };
      const res = await api.post('/calendar', payload);
      setEvents([...events, res.data]);
      toast.success('Event created successfully');
      setIsCreateModalOpen(false);
      setFormData({
        title: '',
        description: '',
        start: new Date().toISOString().slice(0, 16),
        end: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
        eventType: 'Meeting',
        calendarType: 'My Calendar',
        priority: 'Medium',
        color: '#3b82f6',
        location: '',
        meetingLink: '',
        notes: ''
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to create event');
    }
  };

  const handleDeleteEvent = async (id) => {
    try {
      await api.delete(`/calendar/${id}`);
      setEvents(events.filter(e => e._id !== id && e.taskId !== id));
      toast.success('Event deleted');
      setIsDetailModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete event');
    }
  };

  const handleDuplicateEvent = async (id) => {
    try {
      const res = await api.post(`/calendar/${id}/duplicate`);
      setEvents([...events, res.data.event]);
      toast.success('Event duplicated');
      setIsDetailModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to duplicate event');
    }
  };

  // Date Navigation
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (view === 'month') d.setMonth(d.getMonth() - 1);
    else if (view === 'week') d.setDate(d.getDate() - 7);
    else d.setDate(d.getDate() - 1);
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (view === 'month') d.setMonth(d.getMonth() + 1);
    else if (view === 'week') d.setDate(d.getDate() + 7);
    else d.setDate(d.getDate() + 1);
    setCurrentDate(d);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Filtered Events
  const filteredEvents = events.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = selectedEventType === 'All' || e.eventType === selectedEventType;
    return matchesSearch && matchesType;
  });

  // Month View Helpers
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(new Date(year, month, i));
    return days;
  };

  const getEventsForDate = (dateObj) => {
    if (!dateObj) return [];
    return filteredEvents.filter(e => {
      const start = new Date(e.start);
      return start.getDate() === dateObj.getDate() &&
             start.getMonth() === dateObj.getMonth() &&
             start.getFullYear() === dateObj.getFullYear();
    });
  };

  const eventTypeColors = {
    'Project Deadline': 'bg-red-500/15 text-red-500 border-red-500/30',
    'Task Deadline': 'bg-orange-500/15 text-orange-500 border-orange-500/30',
    'Meeting': 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    'Milestone': 'bg-purple-500/15 text-purple-500 border-purple-500/30',
    'Sprint': 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    'Company Event': 'bg-indigo-500/15 text-indigo-500 border-indigo-500/30'
  };

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader 
        title="Enterprise Calendar" 
        description="Schedule, track, and manage project milestones, task deadlines, sprint reviews, and team meetings."
      />

      {/* Toolbar Section */}
      <Section className="mb-6">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between bg-card p-4 rounded-xl border border-border/50 shadow-sm">
          
          {/* Calendar Types Switcher */}
          <div className="flex flex-wrap items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/30">
            {[
              { id: 'All', label: 'All Events', icon: Sparkles },
              { id: 'My Calendar', label: 'My Calendar', icon: User },
              { id: 'Team Calendar', label: 'Team', icon: Users },
              { id: 'Project Calendar', label: 'Projects', icon: Briefcase },
              { id: 'Company Calendar', label: 'Company', icon: Building }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = calendarType === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCalendarType(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                    isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Navigation Controls & View Mode */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleToday} className="h-8 px-3 text-xs font-medium">
                Today
              </Button>
              <div className="flex items-center rounded-lg border border-border/50 overflow-hidden">
                <button onClick={handlePrev} className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-3 text-sm font-semibold min-w-[140px] text-center">
                  {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button onClick={handleNext} className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* View Switcher */}
            <div className="flex items-center bg-muted/40 p-1 rounded-lg border border-border/30">
              {['month', 'week', 'day', 'agenda'].map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-all ${
                    view === v ? 'bg-background text-foreground shadow-sm border border-border/50 font-semibold' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <Button onClick={() => setIsCreateModalOpen(true)} className="h-8 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium shadow-sm">
              <Plus className="h-4 w-4" /> Add Event
            </Button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between mt-3 px-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search calendar events..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-8 text-xs bg-card border-border/50 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0"><Filter className="h-3 w-3" /> Type:</span>
            {['All', 'Project Deadline', 'Task Deadline', 'Meeting', 'Milestone', 'Sprint', 'Company Event'].map((type) => (
              <button
                key={type}
                onClick={() => setSelectedEventType(type)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all shrink-0 border ${
                  selectedEventType === type ? 'bg-primary/10 text-primary border-primary/30 font-semibold' : 'bg-card text-muted-foreground border-border/40 hover:border-border'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Main Calendar View Section */}
      <Section>
        {loading ? (
          <div className="flex items-center justify-center h-96 bg-card rounded-xl border border-border/50">
            <Spinner size={36} className="text-primary" />
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border/50 shadow-md overflow-hidden">
            
            {/* MONTH VIEW */}
            {view === 'month' && (
              <div>
                <div className="grid grid-cols-7 border-b border-border/50 bg-muted/30">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="py-3 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 auto-rows-[120px] divide-x divide-y divide-border/30">
                  {getDaysInMonth(currentDate).map((dayObj, idx) => {
                    const dayEvents = getEventsForDate(dayObj);
                    const isToday = dayObj && new Date().toDateString() === dayObj.toDateString();

                    return (
                      <div 
                        key={idx} 
                        className={`p-2 transition-colors relative flex flex-col group ${dayObj ? 'hover:bg-muted/10' : 'bg-muted/15'}`}
                        onClick={() => {
                          if (dayObj) {
                            setFormData(prev => ({
                              ...prev,
                              start: `${dayObj.toISOString().slice(0, 10)}T09:00`,
                              end: `${dayObj.toISOString().slice(0, 10)}T10:00`
                            }));
                            setIsCreateModalOpen(true);
                          }
                        }}
                      >
                        {dayObj && (
                          <>
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-xs font-medium h-6 w-6 flex items-center justify-center rounded-full ${
                                isToday ? 'bg-primary text-primary-foreground font-bold shadow-sm' : 'text-foreground'
                              }`}>
                                {dayObj.getDate()}
                              </span>
                              {dayEvents.length > 0 && (
                                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">
                                  {dayEvents.length}
                                </span>
                              )}
                            </div>
                            <div className="flex-1 overflow-y-auto space-y-1 no-scrollbar">
                              {dayEvents.slice(0, 3).map((ev) => (
                                <div
                                  key={ev._id || ev.taskId}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEvent(ev);
                                    setIsDetailModalOpen(true);
                                  }}
                                  className={`px-2 py-1 rounded text-[11px] font-medium truncate cursor-pointer border transition-transform hover:scale-[1.02] flex items-center gap-1 shadow-2xs ${
                                    eventTypeColors[ev.eventType] || 'bg-primary/15 text-primary border-primary/30'
                                  }`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: ev.color || '#3b82f6' }} />
                                  <span className="truncate">{ev.title}</span>
                                </div>
                              ))}
                              {dayEvents.length > 3 && (
                                <div className="text-[10px] text-muted-foreground pl-1 font-medium">
                                  + {dayEvents.length - 3} more
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* AGENDA VIEW */}
            {view === 'agenda' && (
              <div className="p-6 divide-y divide-border/40 max-h-[650px] overflow-y-auto">
                {filteredEvents.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p className="text-sm font-medium">No events scheduled for this period.</p>
                  </div>
                ) : (
                  filteredEvents.map((ev) => {
                    const start = new Date(ev.start);
                    const end = new Date(ev.end);
                    return (
                      <div 
                        key={ev._id || ev.taskId} 
                        onClick={() => {
                          setSelectedEvent(ev);
                          setIsDetailModalOpen(true);
                        }}
                        className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-muted/20 px-4 rounded-xl transition-colors cursor-pointer group"
                      >
                        <div className="flex items-start gap-4">
                          <div className="text-center min-w-[60px] p-2 bg-muted/40 rounded-lg border border-border/40">
                            <span className="block text-[10px] font-bold text-muted-foreground uppercase">{start.toLocaleDateString('en-US', { month: 'short' })}</span>
                            <span className="block text-lg font-extrabold text-foreground">{start.getDate()}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className={`text-[10px] px-2 py-0.5 border ${eventTypeColors[ev.eventType] || 'bg-primary/15 text-primary'}`}>
                                {ev.eventType}
                              </Badge>
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <h4 className="font-semibold text-sm group-hover:text-primary transition-colors">{ev.title}</h4>
                            {ev.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{ev.description}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 self-end sm:self-center">
                          {ev.location && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1 bg-muted/30 px-2 py-1 rounded border border-border/30">
                              <MapPin className="h-3 w-3" /> {ev.location}
                            </span>
                          )}
                          <Badge variant="outline" className="text-[10px] font-normal capitalize">
                            {ev.calendarType}
                          </Badge>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* WEEK & DAY VIEWS (Simplified Time Grid) */}
            {(view === 'week' || view === 'day') && (
              <div className="p-6 text-center text-muted-foreground">
                <p className="text-sm font-medium mb-4">Displaying chronological event list for the selected {view}:</p>
                <div className="space-y-3 max-w-2xl mx-auto text-left">
                  {filteredEvents.map((ev) => (
                    <div 
                      key={ev._id || ev.taskId}
                      onClick={() => { setSelectedEvent(ev); setIsDetailModalOpen(true); }}
                      className="p-4 rounded-xl border border-border/50 bg-card hover:border-primary/50 cursor-pointer shadow-xs transition-all flex items-center justify-between"
                    >
                      <div>
                        <Badge className={`mb-1 text-[10px] ${eventTypeColors[ev.eventType] || ''}`}>{ev.eventType}</Badge>
                        <h5 className="font-semibold text-sm">{ev.title}</h5>
                        <span className="text-xs text-muted-foreground">{new Date(ev.start).toLocaleString()}</span>
                      </div>
                      <Badge variant="outline">{ev.priority}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </Section>

      {/* CREATE EVENT MODAL */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <h3 className="text-lg font-bold">Schedule New Event</h3>
                <button onClick={() => setIsCreateModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>

              <form onSubmit={handleCreateEvent} className="space-y-4 mt-4 overflow-y-auto pr-1 flex-1">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Event Title *</label>
                  <Input 
                    required
                    placeholder="e.g., Q3 Sprint Review Meeting"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Start Time *</label>
                    <Input 
                      type="datetime-local"
                      required
                      value={formData.start}
                      onChange={(e) => setFormData({ ...formData, start: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">End Time *</label>
                    <Input 
                      type="datetime-local"
                      required
                      value={formData.end}
                      onChange={(e) => setFormData({ ...formData, end: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Event Type</label>
                    <select
                      value={formData.eventType}
                      onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                    >
                      <option value="Meeting">Meeting</option>
                      <option value="Project Deadline">Project Deadline</option>
                      <option value="Task Deadline">Task Deadline</option>
                      <option value="Milestone">Milestone</option>
                      <option value="Sprint">Sprint</option>
                      <option value="Company Event">Company Event</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Calendar</label>
                    <select
                      value={formData.calendarType}
                      onChange={(e) => setFormData({ ...formData, calendarType: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                    >
                      <option value="My Calendar">My Calendar</option>
                      <option value="Team Calendar">Team Calendar</option>
                      <option value="Project Calendar">Project Calendar</option>
                      <option value="Company Calendar">Company Calendar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Color Tag</label>
                    <div className="flex items-center gap-2 h-10 px-2 rounded-lg border border-border bg-background">
                      {['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#6366f1'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setFormData({ ...formData, color: col })}
                          className={`h-6 w-6 rounded-full transition-transform ${formData.color === col ? 'scale-125 ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:scale-110'}`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Location or Meeting Room</label>
                  <Input 
                    placeholder="e.g., Conference Room B or Zoom"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Virtual Meeting Link</label>
                  <Input 
                    placeholder="https://zoom.us/j/123456789"
                    value={formData.meetingLink}
                    onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Description / Notes</label>
                  <textarea 
                    rows={3}
                    placeholder="Add meeting agenda or notes here..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full p-3 rounded-lg border border-border bg-background text-sm focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="bg-primary text-primary-foreground font-semibold">Save Event</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EVENT DETAIL MODAL */}
      <AnimatePresence>
        {isDetailModalOpen && selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl p-6 overflow-hidden"
            >
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedEvent.color || '#3b82f6' }} />
                  <Badge className={`${eventTypeColors[selectedEvent.eventType] || 'bg-primary/15 text-primary'}`}>
                    {selectedEvent.eventType}
                  </Badge>
                </div>
                <button onClick={() => setIsDetailModalOpen(false)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>

              <div className="py-4 space-y-4">
                <h3 className="text-xl font-bold">{selectedEvent.title}</h3>
                
                <div className="space-y-2 text-sm text-muted-foreground bg-muted/30 p-3 rounded-xl border border-border/40">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary shrink-0" />
                    <span>{new Date(selectedEvent.start).toLocaleString()} – {new Date(selectedEvent.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  {selectedEvent.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary shrink-0" />
                      <span>{selectedEvent.location}</span>
                    </div>
                  )}
                  {selectedEvent.meetingLink && (
                    <div className="flex items-center gap-2">
                      <LinkIcon className="h-4 w-4 text-primary shrink-0" />
                      <a href={selectedEvent.meetingLink} target="_blank" rel="noreferrer" className="text-primary underline truncate">
                        {selectedEvent.meetingLink}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-primary shrink-0" />
                    <span className="capitalize">{selectedEvent.calendarType} • {selectedEvent.priority} Priority</span>
                  </div>
                </div>

                {selectedEvent.description && (
                  <div>
                    <h5 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Description / Notes</h5>
                    <p className="text-sm bg-background p-3 rounded-lg border border-border/40 whitespace-pre-wrap">{selectedEvent.description}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-border mt-4">
                <div className="flex items-center gap-2">
                  {!selectedEvent.isTaskReference && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => handleDuplicateEvent(selectedEvent._id)} title="Duplicate Event">
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDeleteEvent(selectedEvent._id || selectedEvent.taskId)} title="Delete Event">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
                <Button onClick={() => setIsDetailModalOpen(false)}>Close</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageContainer>
    </AppLayout>
  );
}
