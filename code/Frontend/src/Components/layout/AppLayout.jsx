import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../../lib/utils";
import { useTheme } from "../../context/ThemeContext";
import { useNotification } from "../../context/NotificationContext";
import { 
  Sun, Moon, Menu, Search, Bell, LogOut, LayoutDashboard, 
  Briefcase, Users, Settings, KanbanSquare, ChevronLeft, 
  ChevronRight, Command, X, Check, Trash2, User, Calendar, GitCommit,
  Clock, CalendarRange, Activity, Award, MessageSquare
} from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Avatar } from "../ui/Avatar";
import { useAuth } from "../../context/AuthContext";
import { UserMenu } from "./UserMenu";
import { GlobalSearchModal } from "../common/GlobalSearchModal";

export const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  
  const { theme, toggleTheme } = useTheme();
  const { notifications, markAsRead, markAllAsRead, deleteNotification, unreadCount } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  
  const [user, setUser] = useState(null);
  const searchInputRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const notificationDropdownRef = useRef(null);

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch(e) {}
    }
    
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowGlobalSearch(true);
      }
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowProfile(false);
        setShowGlobalSearch(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const handleOutsideClick = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setShowProfile(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { name: "Projects", icon: Briefcase, path: "/projects" },
    { name: "Board", icon: KanbanSquare, path: "/board" },
    { name: "Collaboration", icon: MessageSquare, path: "/chat" },
    { name: "Calendar", icon: Calendar, path: "/calendar" },
    { name: "Gantt Chart", icon: GitCommit, path: "/gantt" },
    { name: "Time Tracking", icon: Clock, path: "/time-tracking" },
    { name: "Timesheets", icon: CalendarRange, path: "/timesheets" },
    { name: "Workload", icon: Activity, path: "/workload" },
    { name: "Performance", icon: Award, path: "/performance" },
    { name: "Team", icon: Users, path: "/users" },
    { name: "Settings", icon: Settings, path: "/profile" },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <>
      <div className="flex h-16 items-center justify-between px-4 shrink-0 border-b border-white/5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="bg-gradient-to-br from-white/20 to-white/5 p-2 rounded-xl flex-shrink-0 shadow-inner-soft border border-white/15">
            <Command className="h-5 w-5 text-[hsl(var(--sidebar-text))]" />
          </div>
          <AnimatePresence>
            {(sidebarOpen || isMobile) && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="text-lg font-bold tracking-tight whitespace-nowrap text-[hsl(var(--sidebar-text))]"
              >
                ProjectFlow
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {!isMobile && (
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="hidden lg:flex h-7 w-7 text-white/40 hover:text-white hover:bg-white/10 rounded-lg shrink-0">
            {sidebarOpen ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </Button>
        )}
      </div>
      
      <div className="relative flex-1 min-h-0 flex flex-col">
        <nav className="flex-1 flex flex-col gap-1.5 px-3 py-4 overflow-y-auto overflow-x-hidden sidebar-scroll min-h-0" aria-label="Main Navigation">
        {navItems.map((item) => {
          const isActive = 
            (item.name === "Dashboard" && (location.pathname === "/home" || location.pathname === "/dashboard" || location.pathname === "/")) ||
            (item.name !== "Dashboard" && location.pathname.startsWith(item.path)) || 
            (item.name === "Projects" && (location.pathname.startsWith("/addproject") || location.pathname.startsWith("/projectedit"))) ||
            (item.name === "Board" && (location.pathname.startsWith("/boardadd") || location.pathname.startsWith("/list"))) ||
            (item.name === "Team" && location.pathname.startsWith("/useredit"));
          return (
            <div key={item.name} className="relative group">
              <button
                type="button"
                className={cn(
                  'sidebar-nav-item',
                  isActive && 'sidebar-nav-item--active',
                  (!sidebarOpen && !isMobile) ? 'justify-center px-0' : 'justify-start px-3'
                )}
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileMenuOpen(false);
                }}
              >
                <item.icon className={cn('h-5 w-5 shrink-0', (sidebarOpen || isMobile) && 'mr-3')} />
                {(sidebarOpen || isMobile) && <span className="truncate">{item.name}</span>}
              </button>
              
              {!sidebarOpen && !isMobile && (
                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 bg-black text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none z-50 whitespace-nowrap transition-opacity border border-white/10">
                  {item.name}
                </div>
              )}
            </div>
          );
        })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className={cn("flex items-center gap-3", (!sidebarOpen && !isMobile) ? "justify-center flex-col" : "justify-between")}>
          <div className={cn("flex items-center gap-3", (!sidebarOpen && !isMobile) && "justify-center")}>
            <Avatar fallback={getInitials(user?.name)} src={user?.avatar || user?.profileImage || null} className="ring-2 ring-white/20 h-9 w-9 shadow-sm bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-white font-bold" />
            {(sidebarOpen || isMobile) && (
              <div className="flex flex-col truncate text-[hsl(var(--sidebar-text))]">
                <span className="text-sm font-medium leading-none truncate">{user?.name || "User"}</span>
                <span className="text-xs opacity-60 mt-1 truncate">{user?.email || "user@example.com"}</span>
              </div>
            )}
          </div>
          <Button variant="ghost" size="icon" className={cn("text-white/50 hover:text-white hover:bg-white/10", (!sidebarOpen && !isMobile) && "w-full")} onClick={handleLogout} title="Logout">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar Desktop */}
      <motion.aside
        initial={{ width: 260 }}
        animate={{ width: sidebarOpen ? 260 : 80 }}
        transition={{ type: "spring", bounce: 0, duration: 0.3 }}
        className="hidden lg:flex flex-col sidebar-shell shadow-xl z-20 relative border-r border-white/5 overflow-hidden"
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobile && mobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className="fixed inset-y-0 left-0 w-72 sidebar-shell shadow-2xl z-50 flex flex-col lg:hidden border-r border-white/5 overflow-hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col overflow-hidden relative">
        {/* Top Navbar */}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-border/40 bg-[hsl(var(--navbar-bg))]/90 backdrop-blur-xl px-6 lg:px-8 z-30 sticky top-0 shadow-soft shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <Button variant="ghost" size="icon" className="lg:hidden shrink-0 text-foreground" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="relative w-full max-w-md hidden md:flex items-center group">
              <button
                onClick={() => setShowGlobalSearch(true)}
                className="w-full pl-9 pr-12 bg-card/80 hover:bg-card border border-border/40 hover:border-primary/30 focus-visible:ring-2 focus-visible:ring-primary/30 transition-all rounded-full h-10 shadow-soft flex items-center justify-between text-muted-foreground text-sm cursor-pointer"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <Search className="absolute left-3 h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors z-10 shrink-0" />
                  <span className="truncate">Search projects, tasks, or members...</span>
                </div>
                <div className="absolute right-3 px-1.5 py-0.5 rounded border border-border/50 text-[10px] text-muted-foreground font-mono bg-muted pointer-events-none">
                  Ctrl K
                </div>
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 relative">
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-muted-foreground hover:text-foreground rounded-full h-9 w-9 hover:bg-muted">
              <AnimatePresence mode="wait" initial={false}>
                {theme === "light" ? (
                  <motion.div key="moon" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <Moon className="h-4 w-4" />
                  </motion.div>
                ) : (
                  <motion.div key="sun" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <Sun className="h-4 w-4" />
                  </motion.div>
                )}
              </AnimatePresence>
            </Button>
            
            {/* Notification Bell & Dropdown */}
            <div className="relative" ref={notificationDropdownRef}>
              <Button 
                variant="ghost" 
                size="icon" 
                className={`rounded-full h-9 w-9 transition-colors ${showNotifications ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfile(false);
                }}
              >
                <Bell className="h-4 w-4" />
              </Button>
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-[hsl(var(--navbar-bg))] animate-pulse" />
              )}
              
              <AnimatePresence>
                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                      className="absolute right-0 top-12 w-80 sm:w-96 bg-card border border-border/50 rounded-xl shadow-2xl z-50 overflow-hidden"
                    >
                      <div className="flex items-center justify-between p-4 border-b border-border/50 bg-muted/30">
                        <h3 className="font-semibold">Notifications {unreadCount > 0 && <span className="ml-2 px-2 py-0.5 bg-primary text-primary-foreground text-xs rounded-full">{unreadCount}</span>}</h3>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={markAllAsRead} title="Mark all as read">
                            <Check className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="max-h-[400px] overflow-y-auto panel-scroll">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
                            <Bell className="h-8 w-8 mb-2 opacity-20" />
                            <p className="text-sm">You're all caught up!</p>
                          </div>
                        ) : (
                          <div className="flex flex-col">
                            {notifications.map((notif) => (
                              <div key={notif.id} className={`group relative p-4 flex gap-3 border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors ${!notif.read ? 'bg-primary/5' : ''}`}>
                                {!notif.read && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full" />}
                                <div className="h-10 w-10 rounded-full bg-background border border-border flex items-center justify-center shrink-0 shadow-sm text-lg">
                                  {notif.avatar}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-start mb-1">
                                    <p className={`text-sm font-medium truncate pr-4 ${!notif.read ? 'text-foreground' : 'text-muted-foreground'}`}>{notif.title}</p>
                                    <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">{new Date(notif.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                  </div>
                                  <p className="text-xs text-muted-foreground line-clamp-2">{notif.description}</p>
                                </div>
                                <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 flex flex-col gap-1 transition-opacity">
                                  {!notif.read && (
                                    <button onClick={() => markAsRead(notif.id)} className="p-1 rounded-md bg-card border border-border shadow-sm text-primary hover:bg-primary hover:text-primary-foreground transition-colors">
                                      <Check className="h-3 w-3" />
                                    </button>
                                  )}
                                  <button onClick={() => deleteNotification(notif.id)} className="p-1 rounded-md bg-card border border-border shadow-sm text-destructive hover:bg-destructive hover:text-destructive-foreground transition-colors">
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="p-2 border-t border-border/50 bg-muted/30">
                        <Button variant="ghost" className="w-full text-xs h-8 text-primary">View All Notifications</Button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown replaced with reusable UserMenu */}
            <UserMenu 
              user={user} 
              onOpenNotifications={() => {
                setShowNotifications(true);
                setShowProfile(false);
              }} 
              onLogout={handleLogout} 
            />
            
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden page-mesh scroll-smooth transition-colors duration-300 content-scroll relative">
          <div className="w-full min-h-full">
            {children}
          </div>
        </main>
      </div>

      <GlobalSearchModal isOpen={showGlobalSearch} onClose={() => setShowGlobalSearch(false)} />
    </div>
  );
};
