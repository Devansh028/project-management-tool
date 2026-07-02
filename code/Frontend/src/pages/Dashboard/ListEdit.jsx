import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, FormLayout } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Input } from 'components/ui/Input';
import { toast, ToastContainer } from 'react-toastify';

const ListEdit = () => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/tasks/detail/${id}`)
      .then((resp) => {
        setTitle(resp.data.title || '');
        setDate(resp.data.date || resp.data.dueDate?.slice?.(0, 10) || '');
        setStatus(resp.data.status || '');
      })
      .catch(() => {
        toast.error('Failed to load task');
      });
  }, [id]);

  const formHandle = async (e) => {
    e.preventDefault();
    const payload = { title, date, status };
    try {
      await api.put(`/tasks/edit/${id}`, payload);
      toast.success('Task updated successfully');
      navigate('/list');
    } catch {
      toast.error('Failed to update task');
    }
  };

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader title="Edit Task" description="Modify the details of your assigned task." />
        <FormLayout>
          <Card>
            <CardHeader>
              <CardTitle>Task Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={formHandle} className="form-stack">
                <div className="form-field">
                  <label className="text-sm font-medium">Task Title</label>
                  <Input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task Title" required />
                </div>
                <div className="form-field">
                  <label className="text-sm font-medium">Deadline</label>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div className="form-field">
                  <label className="text-sm font-medium">Status</label>
                  <Input type="text" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="Status (e.g. todo, inProgress, completed)" required />
                </div>
                <div className="form-actions">
                  <Button variant="outline" type="button" onClick={() => navigate('/list')}>Cancel</Button>
                  <Button type="submit">Update Task</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </FormLayout>
      </PageContainer>
      <ToastContainer position="top-right" />
    </AppLayout>
  );
};

export default ListEdit;
