import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Avatar } from 'components/ui/Avatar';
import { Badge } from 'components/ui/Badge';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section, CardGrid, DashboardCard, ChartCard, ContentCard } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Activity, Briefcase, CheckCircle2, Clock, Plus, TrendingUp, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, PieChart, Pie, Cell
} from 'recharts';

const data = [
  { name: 'Mon', completed: 4, new: 2 },
  { name: 'Tue', completed: 7, new: 3 },
  { name: 'Wed', completed: 5, new: 8 },
  { name: 'Thu', completed: 9, new: 4 },
  { name: 'Fri', completed: 12, new: 5 },
  { name: 'Sat', completed: 3, new: 1 },
  { name: 'Sun', completed: 2, new: 0 },
];

const pieData = [
  { name: 'To Do', value: 400, color: '#6D8196' },
  { name: 'In Progress', value: 300, color: '#C05800' },
  { name: 'Review', value: 300, color: '#F59E0B' },
  { name: 'Done', value: 200, color: '#22C55E' },
];

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [stats] = useState({
    activeProjects: 12,
    tasksCompleted: 48,
    upcomingDeadlines: 5,
    teamMembers: 8,
    productivityScore: 92
  });

  const recentActivity = [
    { id: 1, action: 'completed task', target: 'Design System Update', time: '2h ago', user: 'Sarah M.', avatar: 'S' },
    { id: 2, action: 'created project', target: 'Q3 Marketing Site', time: '4h ago', user: 'Alex D.', avatar: 'A' },
    { id: 3, action: 'commented on', target: 'API Integration', time: '5h ago', user: 'John S.', avatar: 'J' },
    { id: 4, action: 'moved task to', target: 'Review', time: '1d ago', user: 'Emily R.', avatar: 'E' },
  ];

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader 
          title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
          description="Here's what's happening with your projects today." 
          action={
            <Button size="lg" className="gap-2 rounded-xl" onClick={() => navigate('/addproject')}>
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          }
        />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-card p-6 md:p-8 premium-shadow"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-primary/15 ring-1 ring-primary/20 shrink-0">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-bold text-foreground leading-tight">Your workspace is on track</h2>
                <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                  {stats.upcomingDeadlines} deadlines approaching · {stats.tasksCompleted} tasks completed this month
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              {[
                { label: 'Board', path: '/board' },
                { label: 'Calendar', path: '/calendar' },
                { label: 'Time Track', path: '/time-tracking' },
              ].map((link) => (
                <Button key={link.path} variant="outline" size="sm" className="rounded-lg bg-card border-primary/30 shadow-soft hover:bg-primary/10 hover:border-primary/50 gap-1.5" onClick={() => navigate(link.path)}>
                  {link.label}
                  <ArrowRight className="h-3 w-3" />
                </Button>
              ))}
            </div>
          </div>
        </motion.div>

        <Section>
          <CardGrid cols={4} gap="xl">
          {[
            { title: "Active Projects", value: stats.activeProjects, icon: Briefcase, color: "text-primary", bg: "bg-primary/10", trend: "+2 this week" },
            { title: "Tasks Completed", value: stats.tasksCompleted, icon: CheckCircle2, color: "text-success", bg: "bg-success/10", trend: "+14% from last month" },
            { title: "Upcoming Deadlines", value: stats.upcomingDeadlines, icon: Clock, color: "text-warning", bg: "bg-warning/10", trend: "Next in 2 days" },
            { title: "Productivity Score", value: `${stats.productivityScore}%`, icon: TrendingUp, color: "text-secondary", bg: "bg-secondary/10", trend: "Top 10% of teams" },
          ].map((stat, i) => (
            <motion.div
              key={i}
              className="h-full"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <DashboardCard
                title={stat.title}
                value={stat.value}
                icon={stat.icon}
                trend={stat.trend}
                color={stat.color}
                bg={stat.bg}
              />
            </motion.div>
          ))}
          </CardGrid>
        </Section>

        {/* Charts Section */}
        <Section>
          <CardGrid cols={12} gap="xl">
            <ChartCard 
              className="lg:col-span-7" 
              title="Weekly Productivity"
              description="Task completion velocity over the last 7 days"
            >
              <div className="h-[280px] lg:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C05800" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#C05800" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'currentColor', opacity: 0.5, fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: 'currentColor', opacity: 0.5, fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--foreground)' }}
                  />
                  <Area type="monotone" dataKey="completed" stroke="#C05800" strokeWidth={3} fillOpacity={1} fill="url(#colorCompleted)" />
                </AreaChart>
              </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard 
              className="lg:col-span-5"
              title="Task Distribution"
              description="Current status of all active tasks"
            >
              <div className="h-[280px] lg:h-[300px] flex flex-col justify-center items-center gap-4">
              <ResponsiveContainer width="100%" height="80%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--foreground)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                {pieData.map((entry, index) => (
                  <div key={index} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name}
                  </div>
                ))}
              </div>
              </div>
            </ChartCard>
          </CardGrid>
        </Section>

        {/* Bottom Section */}
        <Section>
          <CardGrid cols={12} gap="xl">
            <ContentCard 
              className="lg:col-span-8"
              title="Recent Activity"
              description="Latest updates across all projects"
            >
              <div className="flex flex-col gap-4">
                {recentActivity.map((activity, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={activity.id} 
                    className="flex items-center gap-4 p-4 rounded-xl border border-border/40 bg-card/80 backdrop-blur-sm shadow-soft hover:shadow-soft-lg hover:border-primary/20 transition-all duration-300"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-background bg-primary/15 text-primary shrink-0 font-semibold text-sm shadow-sm">
                      {activity.avatar}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-semibold text-sm text-foreground truncate">{activity.user}</span>
                        <span className="text-xs text-muted-foreground shrink-0">{activity.time}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {activity.action} <span className="font-medium text-foreground">{activity.target}</span>
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </ContentCard>

            <ContentCard 
              className="lg:col-span-4"
              title="My Tasks"
              description="Requires your attention"
              action={
                <Button variant="ghost" size="sm" onClick={() => navigate('/board')}>View All</Button>
              }
            >
              <div className="flex flex-col gap-3">
                {[
                  { title: "Fix Navigation Bug", due: "Due Today", priority: "High", color: "bg-destructive/10 text-destructive border-destructive/20" },
                  { title: "Update Marketing Copy", due: "Due Tomorrow", priority: "Medium", color: "bg-warning/10 text-warning border-warning/20" },
                  { title: "Review PR #42", due: "In 2 Days", priority: "Medium", color: "bg-warning/10 text-warning border-warning/20" },
                  { title: "Design System Specs", due: "Next Week", priority: "Low", color: "bg-success/10 text-success border-success/20" }
                ].map((task, i) => (
                  <div key={i} className="group flex flex-col gap-3 p-4 rounded-xl border border-border/40 bg-card/80 hover:bg-primary/5 hover:border-primary/25 hover:shadow-soft transition-all duration-300 cursor-pointer">
                    <div className="flex items-start justify-between">
                      <span className="text-base font-semibold group-hover:text-primary transition-colors">{task.title}</span>
                      <Badge variant="outline" className={`text-[10px] px-2 py-0.5 border ${task.color}`}>
                        {task.priority}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {task.due}
                    </div>
                  </div>
                ))}
              </div>
            </ContentCard>
          </CardGrid>
        </Section>
      </PageContainer>
    </AppLayout>
  );
};

export default Home;