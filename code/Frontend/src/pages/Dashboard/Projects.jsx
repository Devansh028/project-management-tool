import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section, CardGrid, PageToolbar, EmptyState } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Avatar } from 'components/ui/Avatar';
import { Edit2, Trash2, FolderPlus, Calendar, LayoutGrid, List, Search, MessageSquare } from 'lucide-react';
import { DataTable } from 'components/ui/DataTable';
import { Input } from 'components/ui/Input';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { motion } from 'framer-motion';

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.projects)
          ? res.data.projects
          : [];
      setProjects(data);
    } catch (err) {
      console.error(err);
      setProjects([]);
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (id, e) => {
    if (e) e.preventDefault();
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects(projects.filter(p => p._id !== id));
      toast.success("Project deleted successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete project");
    }
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'completed': return 'bg-success/10 text-success border-success/20';
      case 'in progress': return 'bg-primary/10 text-primary border-primary/20';
      case 'review': return 'bg-warning/10 text-warning border-warning/20';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getPriorityColor = (priority) => {
    switch(priority?.toLowerCase()) {
      case 'high': return 'bg-destructive';
      case 'medium': return 'bg-warning';
      case 'low': return 'bg-success';
      default: return 'bg-primary';
    }
  };

  const filteredProjects = (Array.isArray(projects) ? projects : []).filter(p => 
    p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    {
      key: 'title',
      label: 'Project Name',
      sortable: true,
      render: (row) => (
        <div className="flex flex-col">
          <span className="font-semibold">{row.title}</span>
          <span className="text-xs text-muted-foreground truncate max-w-[200px]">{row.description}</span>
        </div>
      )
    },
    {
      key: 'assigneduser',
      label: 'Members',
      sortable: true,
      render: (row) => (
        <div className="flex -space-x-2">
          <Avatar className="w-8 h-8 border-2 border-background shadow-sm" fallback={row.assigneduser?.[0]?.toUpperCase() || 'U'} />
          <Avatar className="w-8 h-8 border-2 border-background shadow-sm" fallback={row.userName?.[0]?.toUpperCase() || 'O'} />
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className={getStatusColor(row.status)}>
          {row.status || 'Todo'}
        </Badge>
      )
    },
    {
      key: 'date',
      label: 'Deadline',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <Calendar className="h-4 w-4" />
          {row.date ? new Date(row.date).toLocaleDateString() : 'No deadline'}
        </div>
      )
    },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (row) => (
        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Link to={`/projectedit/${row._id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary">
              <Edit2 className="h-4 w-4" />
            </Button>
          </Link>
          <Button variant="ghost" size="icon" onClick={() => deleteProject(row._id)} className="h-8 w-8 hover:text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader 
          title="Projects" 
          description="Manage and track all organizational projects." 
          action={
            <Link to="/addproject">
              <Button className="gap-2 shadow-md">
                <FolderPlus className="h-4 w-4" />
                New Project
              </Button>
            </Link>
          }
        />
        <Section>
          <PageToolbar>
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search projects..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-muted/40 border-transparent focus-visible:ring-1"
            />
          </div>
          <div className="flex gap-1 bg-muted/40 p-1 rounded-lg shrink-0">
            <Button 
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'} 
              size="sm" 
              className="h-9 px-3"
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid className="h-4 w-4 mr-2" /> Grid
            </Button>
            <Button 
              variant={viewMode === 'list' ? 'secondary' : 'ghost'} 
              size="sm"
              className="h-9 px-3" 
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4 mr-2" /> List
            </Button>
          </div>
          </PageToolbar>
        </Section>

        <Section>
          {loading ? (
            <div className="flex justify-center p-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              icon={FolderPlus}
              title="No projects found"
              description={searchQuery ? "Try adjusting your search or create a new project." : "Get started by creating your first project."}
              action={
                searchQuery ? (
                  <Button variant="outline" onClick={() => setSearchQuery('')}>Clear Search</Button>
                ) : (
                  <Link to="/addproject">
                    <Button className="gap-2">
                      <FolderPlus className="h-4 w-4" />
                      Create Project
                    </Button>
                  </Link>
                )
              }
            />
          ) : viewMode === 'list' ? (
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <DataTable 
                data={filteredProjects} 
                columns={columns} 
                loading={false}
                searchable={false}
                pageSize={10}
              />
            </Card>
          ) : (
            <CardGrid cols={3} gap="xl">
              {filteredProjects.map((project, i) => (
                <motion.div key={project._id || i} className="h-full" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="h-full flex flex-col hover:shadow-lg transition-all duration-300 border-border/50 bg-card/50 backdrop-blur-sm group cursor-pointer relative overflow-hidden">
                    <div className={`absolute top-0 left-0 w-1 h-full ${getPriorityColor(project.priority)}`} />
                    <CardHeader className="relative">
                      <div className="flex justify-between items-start gap-4">
                        <Badge variant="outline" className={`text-[10px] uppercase tracking-wider ${getStatusColor(project.status)}`}>
                          {project.status || 'Todo'}
                        </Badge>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 bg-background/80 backdrop-blur-sm p-1 rounded-md shadow-sm border border-border/50">
                          <Link to={`/projectedit/${project._id}`} className="p-1.5 text-muted-foreground hover:text-primary rounded hover:bg-primary/10 transition-colors">
                            <Edit2 className="h-3.5 w-3.5" />
                          </Link>
                          <button onClick={(e) => deleteProject(project._id, e)} className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10 transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <CardTitle className="line-clamp-1 text-lg group-hover:text-primary transition-colors pt-3">{project.title}</CardTitle>
                      <CardDescription className="line-clamp-2 min-h-[2.5rem]">
                        {project.description || 'No description provided.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="flex flex-col gap-2">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Progress</span>
                            <span className="font-medium text-foreground">{Math.floor(Math.random() * 60 + 20)}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all duration-1000 ease-out" style={{ width: `${Math.floor(Math.random() * 60 + 20)}%` }} />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="justify-between bg-muted/20">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span className={project.date && new Date(project.date) < new Date() ? 'text-destructive font-medium' : ''}>
                            {project.date ? new Date(project.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>{project.commentCount || 0}</span>
                        </div>
                      </div>
                      <div className="flex -space-x-2">
                        <Avatar className="w-6 h-6 border-2 border-card text-[10px]" fallback={project.userName?.[0]?.toUpperCase() || 'U'} />
                        <Avatar className="w-6 h-6 border-2 border-card text-[10px] bg-secondary text-secondary-foreground" fallback={project.assigneduser?.[0]?.toUpperCase() || 'A'} />
                      </div>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </CardGrid>
          )}
        </Section>
      </PageContainer>
      <ToastContainer position="top-right" theme="colored" autoClose={3000} />
    </AppLayout>
  );
};

export default Projects;
