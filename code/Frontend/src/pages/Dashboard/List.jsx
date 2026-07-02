import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section, ContentCard } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Edit2, Trash2, Calendar } from 'lucide-react';
import { DataTable } from 'components/ui/DataTable';
import { toast, ToastContainer } from 'react-toastify';

const List = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, [user]);

  const fetchTasks = async () => {
    try {
      const userId = user?._id || user?.id;
      if (!userId) return;
      const res = await api.get(`/tasks/${userId}`);
      setTasks(res.data);
    } catch (err) {
      console.error('Error fetching tasks: ', err);
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  const deleteData = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks(tasks.filter(t => t._id !== taskId));
      toast.success("Task deleted successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete task");
    }
  };

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'completed': return 'default';
      case 'in progress': return 'secondary';
      default: return 'outline';
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      render: (row) => <span className="font-semibold">{row.title}</span>
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <Badge variant={getStatusColor(row.status)}>
          {row.status || 'Todo'}
        </Badge>
      )
    },
    {
      key: 'date',
      label: 'Deadline',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="h-3 w-3" />
          {row.date || 'No deadline'}
        </div>
      )
    },
    {
      key: 'assigneduser',
      label: 'Assigned By',
      sortable: true,
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Link
            to={`/listedit/${row._id}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-accent/80 transition-colors"
          >
            <Edit2 className="h-4 w-4 text-blue-500" />
          </Link>
          <Button variant="ghost" size="icon" onClick={() => deleteData(row._id)}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader 
          title="My Tasks" 
          description="Manage and track your assigned tasks." 
        />
        <Section>
          <ContentCard
            title="Task List"
            description="A complete list of all your tasks and their current statuses."
          >
            <DataTable 
              data={tasks} 
              columns={columns} 
              loading={loading}
              searchable={true}
              searchKey="title"
              pageSize={10}
              emptyStateMessage="No tasks found."
            />
          </ContentCard>
        </Section>
      </PageContainer>
      <ToastContainer position="top-right" />
    </AppLayout>
  );
};

export default List;