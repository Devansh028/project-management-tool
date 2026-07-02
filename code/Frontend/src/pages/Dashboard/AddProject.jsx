import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, FormLayout } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from 'components/ui/Card';
import { Input } from 'components/ui/Input';
import { Textarea } from 'components/ui/Textarea';
import { Button } from 'components/ui/Button';
import { toast, ToastContainer } from 'react-toastify';

const projectSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100, 'Title is too long'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(500, 'Description is too long'),
});

const AddProject = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: { title: '', description: '' }
  });

  const descriptionValue = watch('description', '');

  const onSubmit = async (data) => {
    try {
      const payload = {
        title: data.title,
        description: data.description,
        userId: user.id || user._id,
        userName: user.name
      };
      await api.post("/add-project", payload);
      toast.success("Project created successfully");
      addNotification({
        type: 'project',
        title: 'Project Created',
        description: `Successfully created "${payload.title}"`,
        avatar: '🚀'
      });
      navigate('/projects');
    } catch (err) {
      console.error(err);
      toast.error("Failed to create project");
    }
  };

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader
          title="Create New Project"
          description="Start a new initiative and organize your team's work."
        />
        <FormLayout>
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
              <CardDescription>Enter the basic information about your new project.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="form-stack">
                <div className="form-field">
                  <label className="text-sm font-medium" htmlFor="title">Project Title</label>
                  <Input
                    id="title"
                    placeholder="e.g., Q3 Marketing Campaign"
                    {...register('title')}
                    className={errors.title ? "border-destructive focus-visible:ring-destructive/30" : ""}
                  />
                  {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
                </div>

                <div className="form-field">
                  <label className="text-sm font-medium" htmlFor="description">Description</label>
                  <div className="relative">
                    <Textarea
                      id="description"
                      placeholder="Briefly describe the goals and scope of this project..."
                      className={`min-h-[120px] resize-none ${errors.description ? "border-destructive focus-visible:ring-destructive/30" : ""}`}
                      {...register('description')}
                    />
                    <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
                      {descriptionValue.length}/500
                    </div>
                  </div>
                  {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                </div>

                <div className="form-actions">
                  <Button variant="outline" type="button" onClick={() => navigate(-1)}>Cancel</Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating..." : "Create Project"}
                  </Button>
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

export default AddProject;
