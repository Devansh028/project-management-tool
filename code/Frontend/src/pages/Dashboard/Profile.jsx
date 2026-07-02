import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Mail, Phone, Briefcase, MapPin, Globe, 
  Camera, Trash2, Key, Shield, Bell, Settings, Activity, Clock, 
  Monitor, LogOut, CheckCircle2, AlertCircle, Smartphone, Eye, EyeOff, Building
} from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';

import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section, CardGrid } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Input } from 'components/ui/Input';
import { Textarea } from 'components/ui/Textarea';
import { Switch } from 'components/ui/Switch';
import { Badge } from 'components/ui/Badge';
import { Avatar } from 'components/ui/Avatar';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import api from '../../api/axios';

// Schemas
const profileSchema = z.object({
  name: z.string().min(2, "Name is too short"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  bio: z.string().max(500, "Bio cannot exceed 500 characters").optional(),
  jobTitle: z.string().optional(),
  department: z.string().optional(),
  location: z.string().optional(),
  timezone: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal('')),
  github: z.string().url("Must be a valid URL").optional().or(z.literal('')),
  linkedin: z.string().url("Must be a valid URL").optional().or(z.literal(''))
});

const securitySchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(1, "Please confirm password")
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// Components
const TabButton = ({ active, icon: Icon, label, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
      active 
        ? 'bg-primary/10 text-primary' 
        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
    }`}
  >
    <Icon className="h-4 w-4" />
    {label}
  </button>
);

const Profile = () => {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addNotification } = useNotification();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [preferences, setPreferences] = useState(null);

  const { register: profileReg, handleSubmit: handleProfileSubmit, reset: resetProfileForm, formState: { errors: profileErr, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      username: user?.username || user?.name?.toLowerCase().replace(/\s/g, '') || '',
      bio: user?.bio || 'Full Stack Developer passionate about building great products.',
      jobTitle: user?.jobTitle || 'Senior Engineer',
      department: user?.department || 'Engineering',
      location: user?.location || 'San Francisco, CA',
      timezone: user?.timezone || 'America/Los_Angeles',
      phone: user?.phone || '+1 (555) 0123-4567',
      website: user?.website || 'https://example.com',
      github: user?.github || 'https://github.com/example',
      linkedin: user?.linkedin || 'https://linkedin.com/in/example'
    }
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userId = user?._id || user?.id;
        if (userId) {
          const [prefRes, meRes] = await Promise.all([
            api.get(`/preferences?userId=${userId}`).catch(() => null),
            api.get('/auth/me').catch(() => null)
          ]);
          if (prefRes?.data?.preferences) {
            setPreferences(prefRes.data.preferences);
          }
          if (meRes?.data?.user || meRes?.data?.data) {
            const u = meRes.data.user || meRes.data.data;
            resetProfileForm({
              name: u.name || '',
              email: u.email || '',
              username: u.username || u.name?.toLowerCase().replace(/\s/g, '') || '',
              bio: u.bio || 'Full Stack Developer passionate about building great products.',
              jobTitle: u.jobTitle || 'Senior Engineer',
              department: u.department || 'Engineering',
              location: u.location || 'San Francisco, CA',
              timezone: u.timezone || 'America/Los_Angeles',
              phone: u.phone || '+1 (555) 0123-4567',
              website: u.website || 'https://example.com',
              github: u.github || 'https://github.com/example',
              linkedin: u.linkedin || 'https://linkedin.com/in/example'
            });
            if (u.avatar) setAvatarPreview(u.avatar);
          }
        }
      } catch (err) {
        console.warn("Could not fetch user profile details:", err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchUserData();
  }, [user, resetProfileForm]);

  const { register: securityReg, handleSubmit: handleSecuritySubmit, formState: { errors: securityErr } } = useForm({
    resolver: zodResolver(securitySchema)
  });

  const handleTabChange = (tab) => {
    if (isDirty && tab !== activeTab) {
      if (!window.confirm("You have unsaved changes. Are you sure you want to switch tabs?")) return;
    }
    setActiveTab(tab);
  };

  const savePreferenceSetting = async (updateData) => {
    try {
      const userId = user?._id || user?.id;
      if (!userId) return;
      const res = await api.put('/preferences', { userId, ...updateData });
      if (res.data?.preferences) {
        setPreferences(res.data.preferences);
        toast.success("Preferences updated and saved to DB!");
      }
    } catch (e) {
      toast.error("Failed to save preference");
    }
  };

  const onProfileSave = async (data) => {
    setSaving(true);
    try {
      const userId = user?._id || user?.id;
      if (userId) {
        const res = await api.put(`/users/${userId}/profile`, data).catch(async () => {
          // fallback if endpoint differs
          return await api.put('/auth/updatedetails', data);
        });
        
        if (avatarPreview && avatarPreview.startsWith('data:')) {
          await api.put(`/users/${userId}/avatar`, { avatar: avatarPreview }).catch(() => {});
        }

        const updatedUser = res.data?.data || res.data?.user || { ...user, ...data, avatar: avatarPreview || user?.avatar };
        updateUser(updatedUser);
        toast.success("Profile updated in database successfully!");
        addNotification({
          type: 'system',
          title: 'Profile Updated',
          description: 'Your profile information has been saved.',
          avatar: '👤'
        });
      } else {
        toast.success("Profile updated locally!");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const onSecuritySave = async (data) => {
    setSaving(true);
    try {
      const userId = user?._id || user?.id;
      if (userId) {
        await api.put(`/users/${userId}/password`, {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword
        }).catch(async () => {
          await api.put('/auth/updatepassword', {
            currentPassword: data.currentPassword,
            newPassword: data.newPassword
          });
        });
      }
      toast.success("Password changed in database successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
        toast.success("Avatar ready to upload");
      };
      reader.readAsDataURL(file);
    }
  };

  // Content renderers
  const renderProfileTab = () => (
    <Card className="border-border/50 shadow-sm">
      <CardHeader>
        <CardTitle>Profile Details</CardTitle>
        <CardDescription>Update your personal information and public profile.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleProfileSubmit(onProfileSave)} className="space-y-8">
          {/* Avatar Upload */}
          <div className="flex items-start gap-6 pb-6 border-b border-border/50">
            <Avatar 
              src={avatarPreview} 
              fallback={user?.name?.[0]?.toUpperCase()} 
              className="h-24 w-24 border-4 border-background shadow-sm bg-gradient-to-br from-primary to-secondary text-white text-3xl"
            />
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Profile Image</h4>
              <p className="text-sm text-muted-foreground">Upload a new avatar. Recommended size is 256x256px.</p>
              <div className="flex gap-3">
                <Button type="button" variant="outline" className="relative overflow-hidden gap-2">
                  <Camera className="h-4 w-4" />
                  Upload Image
                  <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={handleAvatarChange} />
                </Button>
                {avatarPreview && (
                  <Button type="button" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive gap-2" onClick={() => setAvatarPreview(null)}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Full Name</label>
              <Input {...profileReg('name')} className={profileErr.name ? "border-destructive" : ""} />
              {profileErr.name && <p className="text-xs text-destructive">{profileErr.name.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Username</label>
              <Input {...profileReg('username')} className={profileErr.username ? "border-destructive" : ""} />
              {profileErr.username && <p className="text-xs text-destructive">{profileErr.username.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              <Input {...profileReg('email')} type="email" className={profileErr.email ? "border-destructive" : ""} />
              {profileErr.email && <p className="text-xs text-destructive">{profileErr.email.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              <Input {...profileReg('phone')} />
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Bio</label>
              <Textarea {...profileReg('bio')} className={`resize-none h-24 ${profileErr.bio ? "border-destructive" : ""}`} />
              {profileErr.bio && <p className="text-xs text-destructive">{profileErr.bio.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Job Title</label>
              <Input {...profileReg('jobTitle')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Department</label>
              <Input {...profileReg('department')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Location</label>
              <Input {...profileReg('location')} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Timezone</label>
              <Input {...profileReg('timezone')} />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-border/50">
            <h4 className="text-sm font-semibold">Social Links</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2"><Globe className="h-4 w-4"/> Website</label>
                <Input {...profileReg('website')} placeholder="https://" />
                {profileErr.website && <p className="text-xs text-destructive">{profileErr.website.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2"><Globe className="h-4 w-4"/> GitHub</label>
                <Input {...profileReg('github')} placeholder="https://github.com/..." />
                {profileErr.github && <p className="text-xs text-destructive">{profileErr.github.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2"><Globe className="h-4 w-4"/> LinkedIn</label>
                <Input {...profileReg('linkedin')} placeholder="https://linkedin.com/in/..." />
                {profileErr.linkedin && <p className="text-xs text-destructive">{profileErr.linkedin.message}</p>}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-6 border-t border-border/50">
            {isDirty && <div className="text-sm text-warning flex items-center gap-2 mr-auto"><AlertCircle className="h-4 w-4" /> Unsaved changes</div>}
            <Button type="button" variant="outline" disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );

  const renderSecurityTab = () => (
    <div className="space-y-8">
      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Ensure your account is using a long, random password to stay secure.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSecuritySubmit(onSecuritySave)} className="space-y-6 max-w-md">
            <div className="space-y-2">
              <label className="text-sm font-medium">Current Password</label>
              <Input type="password" {...securityReg('currentPassword')} className={securityErr.currentPassword ? "border-destructive" : ""} />
              {securityErr.currentPassword && <p className="text-xs text-destructive">{securityErr.currentPassword.message}</p>}
            </div>
            
            <div className="space-y-2 relative">
              <label className="text-sm font-medium">New Password</label>
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} {...securityReg('newPassword')} className={securityErr.newPassword ? "border-destructive" : ""} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {securityErr.newPassword && <p className="text-xs text-destructive">{securityErr.newPassword.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Confirm New Password</label>
              <Input type={showPassword ? "text" : "password"} {...securityReg('confirmPassword')} className={securityErr.confirmPassword ? "border-destructive" : ""} />
              {securityErr.confirmPassword && <p className="text-xs text-destructive">{securityErr.confirmPassword.message}</p>}
            </div>

            <Button type="submit" disabled={saving}>{saving ? "Updating..." : "Update Password"}</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>Add an extra layer of security to your account.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Authenticator App</h4>
            <p className="text-sm text-muted-foreground">Use an app like 1Password or Google Authenticator to generate one-time codes.</p>
          </div>
          <Button variant="outline">Enable 2FA</Button>
        </CardContent>
      </Card>

      <Card className="border-border/50 shadow-sm">
        <CardHeader>
          <CardTitle>Active Sessions</CardTitle>
          <CardDescription>Manage devices that are currently logged into your account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border/50">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Monitor className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium flex items-center gap-2">Windows 11 • Chrome <Badge variant="default" className="text-[10px] h-4 px-1.5 bg-success/20 text-success border-success/30 hover:bg-success/20">Current</Badge></p>
                <p className="text-xs text-muted-foreground">San Francisco, CA • Active now</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium">iPhone 14 Pro • Safari</p>
                <p className="text-xs text-muted-foreground">San Francisco, CA • Last active 2 hours ago</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">Revoke</Button>
          </div>
          <Button variant="outline" className="w-full mt-4 text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20 gap-2">
            <LogOut className="h-4 w-4" /> Log out of all other devices
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderPreferencesTab = () => (
    <Card className="border-border/50 shadow-sm">
      <CardHeader>
        <CardTitle>Preferences</CardTitle>
        <CardDescription>Customize your workspace appearance and behavior.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Theme Preference</h4>
            <p className="text-sm text-muted-foreground">Switch between light and dark themes.</p>
          </div>
          <div className="flex items-center p-1 bg-muted rounded-md">
            <button onClick={() => { toggleTheme(); savePreferenceSetting({ appearance: { theme: theme === 'light' ? 'dark' : 'light' } }); }} className={`px-3 py-1.5 text-sm font-medium rounded-sm transition-colors ${theme === 'light' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Light</button>
            <button onClick={() => { toggleTheme(); savePreferenceSetting({ appearance: { theme: theme === 'light' ? 'dark' : 'light' } }); }} className={`px-3 py-1.5 text-sm font-medium rounded-sm transition-colors ${theme === 'dark' ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Dark</button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-border/50">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Compact Mode</h4>
            <p className="text-sm text-muted-foreground">Reduce padding and margins to fit more content on screen.</p>
          </div>
          <Switch defaultChecked={preferences?.appearance?.compactMode || false} onCheckedChange={(val) => savePreferenceSetting({ appearance: { ...preferences?.appearance, compactMode: val } })} />
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-border/50">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">UI Animations</h4>
            <p className="text-sm text-muted-foreground">Enable smooth transitions and hover effects.</p>
          </div>
          <Switch defaultChecked={true} onCheckedChange={(val) => savePreferenceSetting({ appearance: { ...preferences?.appearance, animations: val } })} />
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-border/50">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Language</h4>
            <p className="text-sm text-muted-foreground">Select your preferred interface language.</p>
          </div>
          <select 
            value={preferences?.language || "English (US)"}
            onChange={(e) => savePreferenceSetting({ language: e.target.value })}
            className="flex h-9 w-[180px] rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option>English (US)</option>
            <option>Spanish</option>
            <option>French</option>
            <option>German</option>
          </select>
        </div>
      </CardContent>
    </Card>
  );

  const renderNotificationsTab = () => (
    <Card className="border-border/50 shadow-sm">
      <CardHeader>
        <CardTitle>Notification Settings</CardTitle>
        <CardDescription>Choose what updates you want to receive and where.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-primary uppercase tracking-wider">Email Notifications</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Project Updates</label>
                <p className="text-xs text-muted-foreground">Receive emails when a project status changes.</p>
              </div>
              <Switch defaultChecked={preferences?.notifications?.emailAlerts ?? true} onCheckedChange={(val) => savePreferenceSetting({ notifications: { ...preferences?.notifications, emailAlerts: val } })} />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Task Assignments</label>
                <p className="text-xs text-muted-foreground">Receive emails when a task is assigned to you.</p>
              </div>
              <Switch defaultChecked={preferences?.notifications?.taskReminders ?? true} onCheckedChange={(val) => savePreferenceSetting({ notifications: { ...preferences?.notifications, taskReminders: val } })} />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Mentions & Comments</label>
                <p className="text-xs text-muted-foreground">Receive emails when someone mentions you in a comment.</p>
              </div>
              <Switch defaultChecked={true} onCheckedChange={(val) => savePreferenceSetting({ notifications: { ...preferences?.notifications, mentions: val } })} />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-border/50">
          <h4 className="text-sm font-semibold text-primary uppercase tracking-wider">Push Notifications</h4>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Direct Messages</label>
                <p className="text-xs text-muted-foreground">Receive push notifications for direct messages.</p>
              </div>
              <Switch defaultChecked={preferences?.notifications?.pushAlerts ?? true} onCheckedChange={(val) => savePreferenceSetting({ notifications: { ...preferences?.notifications, pushAlerts: val } })} />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Deadline Reminders</label>
                <p className="text-xs text-muted-foreground">Receive push notifications 24h before a task is due.</p>
              </div>
              <Switch defaultChecked={true} onCheckedChange={(val) => savePreferenceSetting({ notifications: { ...preferences?.notifications, deadlineAlerts: val } })} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderAccountTab = () => (
    <Card className="border-border/50 shadow-sm border-destructive/20">
      <CardHeader>
        <CardTitle>Danger Zone</CardTitle>
        <CardDescription>Irreversible actions related to your account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Export Account Data</h4>
            <p className="text-sm text-muted-foreground">Download all your data, including projects, tasks, and settings.</p>
          </div>
          <Button variant="outline">Export Data</Button>
        </div>
        <div className="flex items-center justify-between pt-6 border-t border-border/50">
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Deactivate Account</h4>
            <p className="text-sm text-muted-foreground">Temporarily disable your account. You can reactivate it later.</p>
          </div>
          <Button variant="outline" className="text-warning border-warning/20 hover:bg-warning/10 hover:text-warning">Deactivate</Button>
        </div>
        <div className="flex items-center justify-between pt-6 border-t border-border/50">
          <div className="space-y-1">
            <h4 className="text-sm font-medium text-destructive">Delete Account</h4>
            <p className="text-sm text-muted-foreground">Permanently delete your account and all associated data. This action cannot be undone.</p>
          </div>
          <Button variant="destructive">Delete Account</Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderActivityTab = () => (
    <Card className="border-border/50 shadow-sm">
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Your actions across the workspace from the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
          
          {/* Timeline Item */}
          <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-background bg-success/20 text-success shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-border/50 bg-card shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-semibold text-sm">Completed Task</h4>
                <time className="text-xs text-muted-foreground">2 hours ago</time>
              </div>
              <p className="text-sm text-muted-foreground">You marked "Design System Review" as complete in Project Alpha.</p>
            </div>
          </div>

          <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-background bg-primary/20 text-primary shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
              <Monitor className="h-5 w-5" />
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-border/50 bg-card shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-semibold text-sm">New Login</h4>
                <time className="text-xs text-muted-foreground">Yesterday</time>
              </div>
              <p className="text-sm text-muted-foreground">Logged in from a new device (MacBook Pro) in San Francisco, CA.</p>
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  );

  return (
    <AppLayout>
      <PageContainer>
        <PageHeader 
          title="Account Settings" 
          description="Manage your profile, security, and application preferences." 
        />

        <Section>
          <CardGrid cols={4}>
            {/* Left Sidebar */}
            <div className="lg:col-span-1 space-y-8">
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <div className="h-24 bg-gradient-to-r from-primary/80 to-secondary/80"></div>
              <CardContent className="pt-0 relative px-6 pb-6">
                <div className="flex justify-center -mt-12 mb-4">
                  <Avatar 
                    src={avatarPreview} 
                    fallback={user?.name?.[0]?.toUpperCase()} 
                    className="h-24 w-24 border-4 border-card shadow-md bg-background text-2xl font-bold text-primary"
                  />
                </div>
                <div className="text-center space-y-1">
                  <h3 className="font-bold text-xl">{user?.name || 'User'}</h3>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 gap-1 font-medium">
                      <Briefcase className="h-3 w-3" /> Senior Engineer
                    </Badge>
                  </div>
                </div>

                <div className="mt-6 space-y-4 pt-6 border-t border-border/50">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Building className="h-4 w-4" />
                    <span>Acme Corp Workspace</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    <span>San Francisco, CA</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Joined March 2024</span>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-border/50">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Profile Completion</span>
                    <span className="text-sm font-medium text-primary">85%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: '85%' }}></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <nav className="flex flex-col space-y-1 p-2 bg-card border border-border/50 rounded-lg shadow-sm">
              <TabButton active={activeTab === 'profile'} icon={User} label="Public Profile" onClick={() => handleTabChange('profile')} />
              <TabButton active={activeTab === 'account'} icon={Settings} label="Account" onClick={() => handleTabChange('account')} />
              <TabButton active={activeTab === 'security'} icon={Shield} label="Security" onClick={() => handleTabChange('security')} />
              <TabButton active={activeTab === 'notifications'} icon={Bell} label="Notifications" onClick={() => handleTabChange('notifications')} />
              <TabButton active={activeTab === 'preferences'} icon={Monitor} label="Preferences" onClick={() => handleTabChange('preferences')} />
              <TabButton active={activeTab === 'activity'} icon={Activity} label="Activity Log" onClick={() => handleTabChange('activity')} />
            </nav>
          </div>

          {/* Right Content Area */}
          <div className="lg:col-span-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'profile' && renderProfileTab()}
                {activeTab === 'security' && renderSecurityTab()}
                {activeTab === 'preferences' && renderPreferencesTab()}
                {activeTab === 'notifications' && renderNotificationsTab()}
                {activeTab === 'account' && renderAccountTab()}
                {activeTab === 'activity' && renderActivityTab()}
              </motion.div>
            </AnimatePresence>
          </div>
          </CardGrid>
        </Section>
      </PageContainer>

      <ToastContainer position="top-right" theme={theme === 'dark' ? 'dark' : 'light'} />
    </AppLayout>
  );
};

export default Profile;
