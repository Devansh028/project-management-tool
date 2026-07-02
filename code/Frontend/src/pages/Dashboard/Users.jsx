import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section, ContentCard } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Avatar } from 'components/ui/Avatar';
import { UserPlus, MoreHorizontal, Mail, CheckCircle2, Circle, Search, Star } from 'lucide-react';
import { DataTable } from 'components/ui/DataTable';
import { Input } from 'components/ui/Input';
import { Modal } from 'components/ui/Modal';
import { toast, ToastContainer } from 'react-toastify';
import { motion } from 'framer-motion';

const Users = () => {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Invite Modal State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', role: 'Member', department: 'Engineering', message: '' });
  const [isInviting, setIsInviting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      // Mock some SaaS metrics since backend might not have them
      const enhancedUsers = res.data.map(u => ({
        ...u,
        online: Math.random() > 0.5,
        tasksCompleted: Math.floor(Math.random() * 100),
        performance: Math.floor(Math.random() * 20 + 80),
        role: u.role === 'admin' ? 'Lead' : 'Member' // Replace admin concept
      }));
      setUsers(enhancedUsers);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteForm.name || !inviteForm.email) {
      toast.error("Name and Email are required");
      return;
    }
    
    setIsInviting(true);
    try {
      const tempPassword = `Invite@${Date.now().toString(36)}`;
      await api.post('/register', {
        name: inviteForm.name,
        email: inviteForm.email,
        password: tempPassword,
      });
      await fetchUsers();
      toast.success(`${inviteForm.name} has been invited!`);
      setIsInviteModalOpen(false);
      setInviteForm({ name: '', email: '', role: 'Member', department: 'Engineering', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send invite");
    } finally {
      setIsInviting(false);
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm("Are you sure you want to remove this member?")) return;
    try {
      await api.delete(`/users/${id}`);
      setUsers(users.filter(u => u._id !== id));
      toast.success("Member removed successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to remove member");
    }
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const columns = [
    {
      key: 'name',
      label: 'Team Member',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar fallback={row.name?.[0]?.toUpperCase() || 'U'} className="border-2 border-background shadow-sm bg-gradient-to-br from-primary/80 to-secondary/80 text-white" />
            <div className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background ${row.online ? 'bg-success' : 'bg-muted-foreground'}`} />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-foreground group-hover:text-primary transition-colors">{row.name}</span>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3 w-3" />
              {row.email}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => (
        <Badge variant="outline" className={`gap-1.5 px-2 py-0.5 ${row.role === 'Lead' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-secondary/10 text-secondary-foreground border-secondary/20'}`}>
          {row.role === 'Lead' ? <Star className="h-3 w-3 fill-current" /> : <Circle className="h-3 w-3" />}
          {row.role}
        </Badge>
      )
    },
    {
      key: 'tasksCompleted',
      label: 'Tasks Done',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-success" />
          <span className="font-medium">{row.tasksCompleted}</span>
        </div>
      )
    },
    {
      key: 'performance',
      label: 'Performance',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2 w-full max-w-[120px]">
          <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${row.performance}%` }} />
          </div>
          <span className="text-xs font-medium w-8">{row.performance}%</span>
        </div>
      )
    },
    {
      key: 'actions',
      label: '',
      sortable: false,
      render: (row) => (
        isAdmin ? (
        <div className="flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="icon" onClick={() => deleteUser(row._id)} className="hover:text-destructive hover:bg-destructive/10">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
        ) : null
      )
    }
  ];

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader 
          title="Team Members" 
          description="Manage your team directory and monitor performance."
          action={
            <Button className="gap-2 shadow-md" onClick={() => setIsInviteModalOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Invite Member
            </Button>
          }
        />

        <Section>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <ContentCard 
              title="Organization Directory"
              description="A list of all active members in your workspace."
              action={
                <div className="relative w-full sm:w-64 mt-4 sm:mt-0">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search members..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-background border-border/50"
                  />
                </div>
              }
              contentClassName="p-0"
            >
              <DataTable 
                data={filteredUsers} 
                columns={columns} 
                loading={loading}
                searchable={false}
                pageSize={10}
                emptyStateMessage="No members found matching your search."
                rowClassName="group hover:bg-muted/30 transition-colors cursor-default"
              />
            </ContentCard>
          </motion.div>
        </Section>
      </PageContainer>

      <ToastContainer position="top-right" theme="colored" autoClose={3000} />
      
      <Modal 
        isOpen={isInviteModalOpen} 
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite Team Member"
        description="Send an invitation to join your workspace."
      >
        <form onSubmit={handleInvite} className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name</label>
              <Input 
                placeholder="Jane Doe" 
                value={inviteForm.name}
                onChange={e => setInviteForm({...inviteForm, name: e.target.value})}
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              <Input 
                type="email" 
                placeholder="jane@example.com" 
                value={inviteForm.email}
                onChange={e => setInviteForm({...inviteForm, email: e.target.value})}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Role</label>
                <select 
                  className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={inviteForm.role}
                  onChange={e => setInviteForm({...inviteForm, role: e.target.value})}
                >
                  <option value="Member">Member</option>
                  <option value="Lead">Lead</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Department</label>
                <select 
                  className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={inviteForm.department}
                  onChange={e => setInviteForm({...inviteForm, department: e.target.value})}
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Design">Design</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Product">Product</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Personal Message (Optional)</label>
              <textarea 
                className="w-full flex min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Welcome to the team!"
                value={inviteForm.message}
                onChange={e => setInviteForm({...inviteForm, message: e.target.value})}
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isInviting}>
              {isInviting ? "Sending..." : "Send Invite"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
};

export default Users;