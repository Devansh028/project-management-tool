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

const UserEdit = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/user/${id}`)
      .then((resp) => {
        setName(resp.data.name || '');
        setEmail(resp.data.email || '');
      })
      .catch(() => {
        toast.error('Failed to load user');
      });
  }, [id]);

  const formHandle = async (e) => {
    e.preventDefault();
    const payload = { name, email };
    try {
      await api.put(`/users/${id}/profile`, payload);
      toast.success('User updated successfully');
      navigate('/users');
    } catch {
      toast.error('Failed to update user');
    }
  };

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader title="Edit User" description="Modify user profile information." />
        <FormLayout>
          <Card>
            <CardHeader>
              <CardTitle>User Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={formHandle} className="form-stack">
                <div className="form-field">
                  <label className="text-sm font-medium">Name</label>
                  <Input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" required />
                </div>
                <div className="form-field">
                  <label className="text-sm font-medium">Email</label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
                </div>
                <div className="form-actions">
                  <Button variant="outline" type="button" onClick={() => navigate('/users')}>Cancel</Button>
                  <Button type="submit">Update User</Button>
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

export default UserEdit;
