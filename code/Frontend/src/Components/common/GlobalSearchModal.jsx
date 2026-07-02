import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Briefcase, CheckSquare, Users, Calendar, MessageSquare, ArrowRight, Loader2 } from "lucide-react";
import api from "../../api/axios";

export const GlobalSearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ projects: [], tasks: [], users: [], events: [], messages: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setResults({ projects: [], tasks: [], users: [], events: [], messages: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults({ projects: [], tasks: [], users: [], events: [], messages: [] });
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(query.trim())}`);
        if (res.data && res.data.results) {
          setResults(res.data.results);
        }
      } catch (err) {
        console.error("Global search error:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const totalCount =
    (results.projects?.length || 0) +
    (results.tasks?.length || 0) +
    (results.users?.length || 0) +
    (results.events?.length || 0) +
    (results.messages?.length || 0);

  const handleSelect = (type, item) => {
    onClose();
    if (type === "project") {
      navigate(`/projectedit/${item._id}`);
    } else if (type === "task") {
      navigate(`/listedit/${item._id || item.id}`);
    } else if (type === "user") {
      navigate(`/useredit/${item._id}`);
    } else if (type === "event") {
      navigate(`/calendar`);
    } else if (type === "message") {
      navigate(`/chat`);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100000] flex items-start justify-center pt-16 px-4 bg-black/60 backdrop-blur-md">
        {/* Backdrop click to close */}
        <div className="fixed inset-0 -z-10" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ type: "spring", bounce: 0, duration: 0.25 }}
          className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        >
          {/* Search Header */}
          <div className="p-4 border-b border-border flex items-center gap-3 bg-muted/30">
            <Search className="h-5 w-5 text-primary shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search projects, tasks, members, calendar events, or messages... (Esc to close)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent border-none text-base font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {loading && <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />}
            {query && (
              <button
                onClick={() => setQuery("")}
                className="p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors"
                title="Clear query"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Search Results Body */}
          <div className="flex-1 overflow-y-auto panel-scroll p-4 space-y-6">
            {!query || query.trim().length < 2 ? (
              <div className="py-12 text-center text-muted-foreground">
                <p className="text-sm font-medium">Type at least 2 characters to search across the entire platform.</p>
                <div className="flex items-center justify-center gap-2 mt-3 text-xs opacity-75">
                  <span className="px-2 py-1 rounded bg-muted border border-border">Projects</span>
                  <span className="px-2 py-1 rounded bg-muted border border-border">Tasks</span>
                  <span className="px-2 py-1 rounded bg-muted border border-border">Teams</span>
                  <span className="px-2 py-1 rounded bg-muted border border-border">Calendar</span>
                  <span className="px-2 py-1 rounded bg-muted border border-border">Chat</span>
                </div>
              </div>
            ) : totalCount === 0 && !loading ? (
              <div className="py-12 text-center text-muted-foreground">
                <p className="text-sm font-medium">No results found for "{query}"</p>
                <p className="text-xs opacity-75 mt-1">Try searching with different keywords or check spelling.</p>
              </div>
            ) : (
              <>
                {/* Projects Section */}
                {results.projects && results.projects.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                      <Briefcase className="h-3.5 w-3.5 text-primary" /> Projects ({results.projects.length})
                    </div>
                    <div className="space-y-1">
                      {results.projects.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleSelect("project", item)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer group border border-transparent hover:border-border/50"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                              {item.name || item.title || "Unnamed Project"}
                            </span>
                            {item.description && (
                              <span className="text-xs text-muted-foreground truncate max-w-md">{item.description}</span>
                            )}
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                            {item.status || "Active"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tasks Section */}
                {results.tasks && results.tasks.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                      <CheckSquare className="h-3.5 w-3.5 text-emerald-500" /> Tasks ({results.tasks.length})
                    </div>
                    <div className="space-y-1">
                      {results.tasks.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleSelect("task", item)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer group border border-transparent hover:border-border/50"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-sm text-foreground group-hover:text-emerald-500 transition-colors truncate">
                              {item.title || "Untitled Task"}
                            </span>
                            {item.description && (
                              <span className="text-xs text-muted-foreground truncate max-w-md">{item.description}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {item.priority || "Medium"}
                            </span>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                              {item.status || "Todo"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Team Members Section */}
                {results.users && results.users.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                      <Users className="h-3.5 w-3.5 text-blue-500" /> Team Members ({results.users.length})
                    </div>
                    <div className="space-y-1">
                      {results.users.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleSelect("user", item)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer group border border-transparent hover:border-border/50"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
                              {(item.name || "U").slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-semibold text-sm text-foreground group-hover:text-blue-500 transition-colors truncate">
                                {item.name}
                              </span>
                              <span className="text-xs text-muted-foreground truncate">{item.email}</span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 shrink-0 capitalize">
                            {item.role || "Member"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Calendar Events Section */}
                {results.events && results.events.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                      <Calendar className="h-3.5 w-3.5 text-amber-500" /> Calendar Events ({results.events.length})
                    </div>
                    <div className="space-y-1">
                      {results.events.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleSelect("event", item)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer group border border-transparent hover:border-border/50"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-sm text-foreground group-hover:text-amber-500 transition-colors truncate">
                              {item.title}
                            </span>
                            {item.start && (
                              <span className="text-xs text-muted-foreground">
                                {new Date(item.start).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 shrink-0">
                            {item.category || "Meeting"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Chat Messages Section */}
                {results.messages && results.messages.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-2">
                      <MessageSquare className="h-3.5 w-3.5 text-purple-500" /> Chat Messages ({results.messages.length})
                    </div>
                    <div className="space-y-1">
                      {results.messages.map((item) => (
                        <div
                          key={item._id}
                          onClick={() => handleSelect("message", item)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer group border border-transparent hover:border-border/50"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-xs text-purple-500 truncate">
                              {item.sender?.name || "Team Member"}
                            </span>
                            <span className="text-sm text-foreground truncate max-w-md">{item.content}</span>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-purple-500 transition-transform group-hover:translate-x-0.5 shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-border bg-muted/40 flex items-center justify-between text-xs text-muted-foreground">
            <span>Press <kbd className="px-1.5 py-0.5 rounded bg-background border border-border font-mono font-bold text-foreground">Esc</kbd> to close</span>
            <span>Total {totalCount} platform results found</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default GlobalSearchModal;
