import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  User, Settings, Briefcase, Bell, Sun, Moon, LogOut 
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../ui/Avatar';

export const UserMenu = ({ user, onOpenNotifications, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [buttonRect, setButtonRect] = useState({ bottom: 60, right: 20 });
  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);
  
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotification();
  const { logout } = useAuth();

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const toggleDropdown = (e) => {
    e.stopPropagation();
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setButtonRect({
        bottom: rect.bottom,
        right: rect.right
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAction = (actionFn) => {
    setIsOpen(false);
    actionFn();
  };

  const dropdownContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Transparent backdrop for outside click */}
          <div 
            className="fixed inset-0 z-[99998] bg-transparent" 
            onClick={() => setIsOpen(false)} 
          />
          
          {/* Dropdown Menu Portal */}
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", bounce: 0, duration: 0.2 }}
            style={{
              position: 'fixed',
              top: (buttonRect.bottom || 60) + 8,
              right: window.innerWidth - (buttonRect.right || window.innerWidth - 16),
              zIndex: 99999,
            }}
            className="w-64 bg-card border border-border/80 rounded-xl shadow-2xl overflow-hidden text-foreground font-sans"
          >
            {/* Header info */}
            <div className="p-4 border-b border-border/50 bg-muted/40 flex items-center gap-3">
              <div className="relative shrink-0">
                <Avatar 
                  fallback={getInitials(user?.name)} 
                  src={user?.avatar || user?.profileImage || null} 
                  className="h-10 w-10 border-2 border-primary/30 shadow-sm bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white font-bold" 
                />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-sm truncate text-foreground">{user?.name || "User"}</span>
                <span className="text-xs text-muted-foreground truncate">{user?.email || "user@example.com"}</span>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-medium mt-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
                </span>
              </div>
            </div>

            {/* Menu options */}
            <div className="p-2 space-y-1">
              <button 
                onClick={() => handleAction(() => navigate("/profile"))} 
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <User className="h-4 w-4 text-muted-foreground" />
                <span>My Profile</span>
              </button>

              <button 
                onClick={() => handleAction(() => navigate("/profile"))} 
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                <span>Settings</span>
              </button>

              <button 
                onClick={() => handleAction(() => navigate("/addproject"))} 
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <Briefcase className="h-4 w-4 text-primary" />
                <span>New Project</span>
              </button>

              <button 
                onClick={() => handleAction(() => { if (onOpenNotifications) onOpenNotifications(); })} 
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bell className="h-4 w-4 text-muted-foreground" />
                  <span>Notifications</span>
                </div>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button 
                onClick={() => handleAction(() => toggleTheme())} 
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {theme === "light" ? (
                    <Moon className="h-4 w-4 text-indigo-500" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-400" />
                  )}
                  <span>{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground uppercase font-mono">
                  {theme === "light" ? "Dark" : "Light"}
                </span>
              </button>
            </div>

            {/* Logout */}
            <div className="p-2 border-t border-border/50 bg-muted/20">
              <button 
                onClick={() => handleAction(() => {
                  if (onLogout) onLogout();
                  else {
                    logout();
                    navigate('/login');
                  }
                })} 
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative inline-block">
      <button 
        ref={buttonRef}
        onClick={toggleDropdown}
        className="relative flex items-center justify-center rounded-full transition-transform duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background group hover:scale-105 cursor-pointer"
        aria-label="User Profile Menu"
        aria-expanded={isOpen}
      >
        <Avatar 
          fallback={getInitials(user?.name)} 
          src={user?.avatar || user?.profileImage || null} 
          className="h-10 w-10 shadow-md bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white font-bold border-2 border-background" 
        />
        {/* Online indicator dot */}
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background animate-pulse" title="Online" />
      </button>

      {typeof document !== 'undefined' ? createPortal(dropdownContent, document.body) : null}
    </div>
  );
};

export default UserMenu;
