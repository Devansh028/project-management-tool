import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../api/axios";
import { AppLayout } from 'components/layout/AppLayout';
import { PageContainer, Section } from 'components/layout/Layout';
import { PageHeader } from 'components/layout/PageHeader';
import { Card, CardContent } from 'components/ui/Card';
import { Button } from 'components/ui/Button';
import { Badge } from 'components/ui/Badge';
import { Input } from 'components/ui/Input';
import { Spinner } from 'components/ui/Spinner';
import {
  CalendarRange, CheckCircle2, XCircle, Clock,
  FileText, Send, User, Check, AlertCircle, RefreshCw,
  ChevronLeft, ChevronRight, DollarSign, TrendingUp
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";

export default function Timesheets() {
  const { user } = useAuth();
  const [timesheets, setTimesheets] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [periodType, setPeriodType] = useState("weekly"); // 'daily' | 'weekly' | 'monthly' | 'custom'
  const [statusFilter, setStatusFilter] = useState("all");

  // Custom date range
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Modals
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedTs, setSelectedTs] = useState(null);
  const [reviewNotes, setReviewNotes] = useState("");

  useEffect(() => {
    fetchData();
  }, [periodType, statusFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resTs, resRep] = await Promise.all([
        api.get("/time/timesheets", {
          params: {
            periodType: periodType !== "custom" ? periodType : undefined,
            status: statusFilter !== "all" ? statusFilter : undefined,
          },
        }),
        api.get("/time/reports"),
      ]);
      setTimesheets(resTs.data || []);
      setReport(resRep.data || null);
    } catch (err) {
      toast.error("Failed to load timesheets");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTimesheet = async (e) => {
    e.preventDefault();
    try {
      await api.post("/time/timesheets", {
        userId: user?._id || user?.id,
        periodType,
        startDate,
        endDate,
      });
      toast.success("Timesheet submitted for review!");
      setIsSubmitModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit timesheet");
    }
  };

  const handleReviewAction = async (status) => {
    if (!selectedTs) return;
    try {
      await api.put(`/time/timesheets/${selectedTs._id}/status`, {
        status,
        reviewNotes,
        reviewerId: user?._id || user?.id,
      });
      toast.success(`Timesheet ${status}!`);
      setIsReviewModalOpen(false);
      setSelectedTs(null);
      setReviewNotes("");
      fetchData();
    } catch (err) {
      toast.error("Failed to update timesheet status");
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return <Badge variant="success" className="gap-1"><CheckCircle2 className="w-3 h-3" /> Approved</Badge>;
      case "rejected":
        return <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" /> Rejected</Badge>;
      case "submitted":
        return <Badge variant="warning" className="gap-1"><Clock className="w-3 h-3" /> Pending Review</Badge>;
      default:
        return <Badge variant="outline">Draft</Badge>;
    }
  };

  return (
    <AppLayout>
    <PageContainer>
      <PageHeader
        title="Timesheet Management"
        description="Review logged hours, submit periodic timesheets, and manage approval workflows."
        actions={
          <Button onClick={() => setIsSubmitModalOpen(true)} className="gap-2 bg-primary">
            <Send className="w-4 h-4" /> Submit New Timesheet
          </Button>
        }
      />

      {/* Summary Metrics Cards */}
      {report && (
        <Section className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Hours Logged</p>
                  <h3 className="text-3xl font-black text-foreground mt-1">{report.totalHours || 0} hrs</h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <Clock className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Billable Hours</p>
                  <h3 className="text-3xl font-black text-emerald-500 mt-1">{report.billableHours || 0} hrs</h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                  <DollarSign className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Billable Ratio</p>
                  <h3 className="text-3xl font-black text-indigo-500 mt-1">{report.billablePercentage || 0}%</h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/80 backdrop-blur-sm shadow-xl">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Sessions</p>
                  <h3 className="text-3xl font-black text-purple-500 mt-1">{report.entriesCount || 0}</h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                  <FileText className="w-6 h-6" />
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>
      )}

      {/* Period Switcher Toolbar */}
      <Section className="mb-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card/60 p-4 rounded-xl border border-border/50 backdrop-blur-md">
          <div className="flex items-center gap-2 bg-muted/40 p-1 rounded-xl">
            {["daily", "weekly", "monthly", "custom"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriodType(p)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${
                  periodType === p
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <Button variant="ghost" size="sm" onClick={fetchData} className="h-10 px-3">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Section>

      {/* Timesheets List */}
      <Section>
        <Card className="border-border/50 shadow-xl overflow-hidden backdrop-blur-sm bg-card/80">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size={40} className="text-primary" />
              </div>
            ) : timesheets.length === 0 ? (
              <div className="text-center py-16 px-4">
                <CalendarRange className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                <h4 className="text-base font-semibold text-foreground">No timesheets found</h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                  Submit a new periodic timesheet using the button above to request manager approval.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="py-4 px-6">Period Range</th>
                      <th className="py-4 px-6">Member</th>
                      <th className="py-4 px-6">Total Hours</th>
                      <th className="py-4 px-6">Billable Hours</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6">Submitted Date</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30 text-sm">
                    {timesheets.map((ts) => (
                      <tr key={ts._id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-4 px-6 font-medium text-foreground">
                          {new Date(ts.startDate).toLocaleDateString()} – {new Date(ts.endDate).toLocaleDateString()}
                          <span className="block text-xs text-muted-foreground capitalize mt-0.5">{ts.periodType} Period</span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-xs">
                              {ts.userId?.name ? ts.userId.name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <span className="font-medium text-foreground block">{ts.userId?.name || "Member"}</span>
                              <span className="text-xs text-muted-foreground">{ts.userId?.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-foreground">
                          {ts.totalHours || 0} hrs
                        </td>
                        <td className="py-4 px-6 font-mono font-semibold text-emerald-500">
                          {ts.billableHours || 0} hrs
                        </td>
                        <td className="py-4 px-6">
                          {getStatusBadge(ts.status)}
                        </td>
                        <td className="py-4 px-6 text-muted-foreground text-xs">
                          {ts.submittedAt ? new Date(ts.submittedAt).toLocaleDateString() : "N/A"}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedTs(ts);
                              setReviewNotes(ts.reviewNotes || "");
                              setIsReviewModalOpen(true);
                            }}
                            className="font-semibold text-xs"
                          >
                            Review / Approve
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </Section>

      {/* Submit Timesheet Modal */}
      <AnimatePresence>
        {isSubmitModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Submit Timesheet</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Group all completed time sessions within the selected range for review.
              </p>

              <form onSubmit={handleCreateTimesheet} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Period Type
                  </label>
                  <select
                    value={periodType}
                    onChange={(e) => setPeriodType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-background border border-border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="custom">Custom Date Range</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-background/50"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-background/50"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsSubmitModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-primary">
                    Submit for Approval
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Review Modal */}
      <AnimatePresence>
        {isReviewModalOpen && selectedTs && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-2xl"
            >
              <h3 className="text-xl font-bold text-foreground mb-1">Timesheet Review</h3>
              <p className="text-xs text-muted-foreground mb-6">
                Submitted by {selectedTs.userId?.name || "Member"} for period {new Date(selectedTs.startDate).toLocaleDateString()} – {new Date(selectedTs.endDate).toLocaleDateString()}
              </p>

              <div className="bg-muted/30 p-4 rounded-xl mb-6 grid grid-cols-3 gap-4 text-center">
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase block">Total Hours</span>
                  <span className="text-lg font-bold text-foreground">{selectedTs.totalHours}h</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase block">Billable</span>
                  <span className="text-lg font-bold text-emerald-500">{selectedTs.billableHours}h</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase block">Current Status</span>
                  <div className="mt-1 flex justify-center">{getStatusBadge(selectedTs.status)}</div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                    Manager Review Notes / Feedback
                  </label>
                  <textarea
                    rows={3}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Add comments or instructions for the employee..."
                    className="w-full p-3 rounded-xl bg-background/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-6 border-t border-border mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsReviewModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => handleReviewAction("rejected")}
                  className="gap-1 bg-rose-600 hover:bg-rose-700"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </Button>
                <Button
                  type="button"
                  onClick={() => handleReviewAction("approved")}
                  className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageContainer>
    </AppLayout>
  );
}
