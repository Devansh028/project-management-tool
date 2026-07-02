import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { AppLayout } from 'components/layout/AppLayout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Input } from 'components/ui/Input';

const BoardAdd = () => {
  const { user } = useAuth();
  const [newTask, setNewTask] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [assignee, setAssignee] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/users`)
      .then((response) => {
        setUsers(response.data);
      })
      .catch(error => {
        console.error('Error fetching users: ', error);
      });
  }, []);

  const createTask = (e) => {
    e.preventDefault();
    const userId = user?._id || user?.id;
    if (!userId) return;
    setLoading(true);
    
    api.post('/tasks', { 
      title: newTask, 
      description, 
      date, 
      status: 'todo', 
      subtasks: [], 
      userId,
      userName: user.name, 
      assigneduser: assignee 
    })
      .then(() => {
        setLoading(false);
        navigate('/board');
      })
      .catch(error => {
        console.error('Error creating task: ', error);
        setLoading(false);
      });
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Add Task" 
        description="Create a new task for your project board." 
      />
      <div className="max-w-2xl mx-auto w-full">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Task Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createTask} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <Input 
                  type="text" 
                  value={newTask} 
                  onChange={e => setNewTask(e.target.value)} 
                  placeholder="Title" 
                  required 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea 
                  className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 min-h-[100px]"
                  placeholder="Description" 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  required 
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Deadline</label>
                <Input 
                  type="date" 
                  value={date} 
                  onChange={(e) => setDate(e.target.value)} 
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Assign To (User ID or Username)</label>
                <Input
                  type="text"
                  value={assignee}
                  onChange={e => setAssignee(e.target.value)}
                  placeholder="Type an assignee..."
                  className="mb-2"
                />
                
                <label className="block text-sm font-medium mb-1">Or select a user from the team:</label>
                <select
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select User</option>
                  {users.map((user) => (
                    <option key={user._id} value={user.name}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-2">
                <Button variant="outline" type="button" onClick={() => navigate('/board')}>Cancel</Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Project'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

export default BoardAdd;