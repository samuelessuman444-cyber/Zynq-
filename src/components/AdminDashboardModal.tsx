import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import {
  Archive,
  BarChart3,
  Check,
  Crown,
  Download,
  Flag,
  Loader2,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { EXPANDED_LESSON_COURSES } from '../data/learnCatalog';
import { LESSON_COURSES, TOPIC_ORBITS } from '../data/mockData';
import {
  DbAnalyticsEvent,
  DbFeaturedItem,
  DbModerationReport,
  DbPremiumRequest,
  DbProfile,
  DbUserAccount,
  OWNER_EMAIL,
  approvePremiumRequest,
  downloadOwnerSourceZip,
  fetchOwnerZipLogs,
  formatRelativeTime,
  rejectPremiumRequest,
  setUserAccountStatus,
  toggleFeaturedItem,
  updateReportStatus,
} from '../services/zynqDb';
import { FeedPost, ZipAuditLogEntry } from '../types/zynq';

type AdminTab =
  | 'overview'
  | 'moderation'
  | 'users'
  | 'premium'
  | 'featured'
  | 'source';

interface AdminDashboardModalProps {
  open: boolean;
  isOwnerVerified: boolean;
  ownerEmail?: string | null;
  ownerProfile: DbProfile;
  profilesById: Record<string, DbProfile>;
  posts: FeedPost[];
  featuredItems: DbFeaturedItem[];
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  isOwnerVerified,
  ownerEmail,
  ownerProfile,
  profilesById,
  posts,
  featuredItems,
  onClose,
  onToast,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [reports, setReports] = useState<DbModerationReport[]>([]);
  const [userAccounts, setUserAccounts] = useState<DbUserAccount[]>([]);
  const [premiumRequests, setPremiumRequests] = useState<DbPremiumRequest[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<DbAnalyticsEvent[]>([]);
  const [zipLogs, setZipLogs] = useState<ZipAuditLogEntry[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [premiumFilter, setPremiumFilter] = useState<'pending' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipStatus, setZipStatus] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});

  const strictlyAuthorized =
    isOwnerVerified && ownerEmail?.toLowerCase() === OWNER_EMAIL;

  useEffect(() => {
    if (!open || !strictlyAuthorized) return;
    let isMounted = true;

    const loadAdminData = async () => {
      try {
        const [repRes, usersRes, premRes, eventsRes] = await Promise.all([
          supabase.from('reports').select('*').limit(80),
          supabase.from('profiles').select('uid, username, created_at').limit(120),
          supabase.from('premium_requests').select('*').limit(100),
          supabase.from('analytics_events').select('*').limit(200),
        ]);

        if (!isMounted) return;

        if (repRes.data) {
          const list: DbModerationReport[] = repRes.data
            .map((d: any) => ({
              id: d.id,
              reporterId: d.reporter_id,
              targetType: d.target_type,
              targetId: d.target_id,
              targetAuthorId: d.target_author_id,
              reason: d.reason,
              details: d.details,
              status: d.status,
              createdAt: d.created_at,
              updatedAt: d.updated_at,
            }))
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime()
            );
          setReports(list);
        }

        if (usersRes.data) {
          setUserAccounts(
            usersRes.data.map((d: any) => ({
              uid: d.uid,
              email: `${d.username}@zynq.orbit`,
              onboardingComplete: true,
              createdAt: d.created_at,
            }))
          );
        }

        if (premRes.data) {
          const list: DbPremiumRequest[] = premRes.data
            .map((d: any) => ({
              id: d.id,
              userId: d.user_id,
              username: d.username,
              userEmail: d.user_email,
              plan: d.plan,
              amountGhs: d.amount_ghs,
              paymentMethod: d.payment_method,
              telecelNumber: d.telecel_number,
              accountName: d.account_name,
              transactionRef: d.transaction_ref,
              status: d.status,
              adminNote: d.admin_note,
              premiumStartedAt: d.premium_started_at,
              premiumExpiresAt: d.premium_expires_at,
              createdAt: d.created_at,
              updatedAt: d.updated_at,
            }))
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0).getTime() -
                new Date(a.createdAt || 0).getTime()
            );
          setPremiumRequests(list);
        }

        if (eventsRes.data) {
          setAnalyticsEvents(
            eventsRes.data.map((d: any) => ({
              id: d.id,
              userId: d.user_id,
              eventName: d.event_name,
              meta: d.meta,
              createdAt: d.created_at,
            }))
          );
        }
      } catch (err) {
        console.error('Admin load error:', err);
      }
    };

    void loadAdminData();
    void fetchOwnerZipLogs().then(setZipLogs);

    const channel = supabase
      .channel('admin-dashboard-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        void loadAdminData();
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [open, strictlyAuthorized]);

  const metrics = useMemo(() => {
    const allProfiles = Object.values(profilesById);
    const totalUsers = Math.max(allProfiles.length, userAccounts.length);
    const totalPosts = posts.filter((p) => p.kind !== 'video').length;
    const totalReels = posts.filter((p) => p.kind === 'video').length;
    const openReports = reports.filter((r) => r.status === 'open').length;
    const activeOnline = allProfiles.filter((p) => p.isOnline).length;
    const weekAgo = Date.now() - 7 * 86_400_000;
    const recentSignups = allProfiles.filter(
      (p) => (p.createdAt ? new Date(p.createdAt).getTime() : 0) >= weekAgo
    ).length;
    const pendingPremium = premiumRequests.filter((r) => r.status === 'pending').length;
    const activePremium = allProfiles.filter((p) => p.premiumStatus === 'active').length;

    const eventCounts: Record<string, number> = {
      signup: 0,
      post_created: 0,
      reel_uploaded: 0,
      lesson_completed: 0,
      ai_used: 0,
      premium_payment_started: 0,
    };
    for (const ev of analyticsEvents) {
      if (ev.eventName in eventCounts) {
        eventCounts[ev.eventName] += 1;
      }
    }

    return {
      totalUsers,
      totalPosts,
      totalReels,
      openReports,
      activeOnline,
      recentSignups,
      pendingPremium,
      activePremium,
      eventCounts,
    };
  }, [profilesById, userAccounts, posts, reports, premiumRequests, analyticsEvents]);

  const emailByUid = useMemo(() => {
    const map: Record<string, string> = {};
    for (const u of userAccounts) {
      map[u.uid] = u.email;
    }
    return map;
  }, [userAccounts]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return Object.values(profilesById)
      .filter((p) => {
        if (!q) return true;
        const email = (emailByUid[p.uid] || '').toLowerCase();
        return (
          p.displayName.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q) ||
          email.includes(q)
        );
      })
      .sort(
        (a, b) =>
          (b.createdAt ? new Date(b.createdAt).getTime() : 0) -
          (a.createdAt ? new Date(a.createdAt).getTime() : 0)
      );
  }, [profilesById, emailByUid, userSearch]);

  const filteredPremium = useMemo(() => {
    return premiumFilter === 'pending'
      ? premiumRequests.filter((r) => r.status === 'pending')
      : premiumRequests;
  }, [premiumRequests, premiumFilter]);

  const allLessons = useMemo(
    () => [...LESSON_COURSES, ...EXPANDED_LESSON_COURSES],
    []
  );

  if (!open || !strictlyAuthorized) return null;

  const handleDownloadZip = async () => {
    if (downloadingZip) return;
    setDownloadingZip(true);
    setZipStatus(null);
    try {
      await downloadOwnerSourceZip();
      setZipStatus('Source archive downloaded successfully.');
      onToast('Source code ZIP downloaded');
      const freshLogs = await fetchOwnerZipLogs();
      setZipLogs(freshLogs);
    } catch (err) {
      setZipStatus(err instanceof Error ? err.message : 'Download denied.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const chartBars = [
    { label: 'Signups', value: metrics.eventCounts.signup + metrics.recentSignups },
    { label: 'Posts', value: metrics.totalPosts },
    { label: 'Reels', value: metrics.totalReels },
    { label: 'Lessons', value: metrics.eventCounts.lesson_completed },
    { label: 'AI Uses', value: metrics.eventCounts.ai_used },
    { label: 'Premium', value: metrics.pendingPremium + metrics.activePremium },
  ];
  const maxBar = Math.max(1, ...chartBars.map((b) => b.value));

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-4xl bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#262626] bg-[#101010] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className="w-4 h-4 text-[#FF6B35] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[15px] font-heading font-bold text-[#F5F2EA] truncate">
                ZYNQ Owner Control Center
              </h2>
              <p className="text-[11px] text-[#A8A29E] truncate">
                Verified Owner: {OWNER_EMAIL}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner dashboard"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center overflow-x-auto no-scrollbar border-b border-[#262626] bg-[#0E0E0E] px-2 shrink-0">
          {(
            [
              { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-3.5 h-3.5" /> },
              {
                id: 'moderation',
                label: `Moderation (${metrics.openReports})`,
                icon: <Flag className="w-3.5 h-3.5" />,
              },
              { id: 'users', label: `Users (${metrics.totalUsers})`, icon: <Users className="w-3.5 h-3.5" /> },
              {
                id: 'premium',
                label: `Premium (${metrics.pendingPremium})`,
                icon: <Crown className="w-3.5 h-3.5" />,
              },
              { id: 'featured', label: 'Featured', icon: <Star className="w-3.5 h-3.5" /> },
              { id: 'source', label: 'Source ZIP & Backup', icon: <Archive className="w-3.5 h-3.5" /> },
            ] as { id: AdminTab; label: string; icon: React.ReactNode }[]
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[44px] px-3.5 py-2.5 text-[12.5px] font-medium whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-[#FF6B35] text-[#F5F2EA] font-semibold'
                    : 'border-transparent text-[#A8A29E] hover:text-[#F5F2EA]'
                }`}
              >
                <span className={active ? 'text-[#FF6B35]' : ''}>{t.icon}</span>
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 space-y-4">
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  { label: 'Total Users', value: metrics.totalUsers },
                  { label: 'Active Online', value: metrics.activeOnline },
                  { label: 'New Signups (7d)', value: metrics.recentSignups },
                  { label: 'Open Reports', value: metrics.openReports },
                  { label: 'Posts Published', value: metrics.totalPosts },
                  { label: 'Video Reels', value: metrics.totalReels },
                  { label: 'Pending Telecel Cash', value: metrics.pendingPremium },
                  { label: 'Active Premium', value: metrics.activePremium },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="p-3 rounded-xl bg-[#0A0A0A] border border-[#262626]"
                  >
                    <div className="text-[11px] text-[#A8A29E]">{kpi.label}</div>
                    <div className="text-[20px] font-heading font-bold text-[#F5F2EA] tabular-nums mt-0.5">
                      {kpi.value.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              {/* Clean SVG Activity Chart */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-[13px] font-heading font-semibold text-[#F5F2EA]">
                    Live Platform Activity Breakdown
                  </h3>
                  <span className="text-[11px] text-[#A8A29E]">
                    Real Supabase + Telemetry Totals
                  </span>
                </div>
                <div className="w-full overflow-x-auto no-scrollbar">
                  <svg
                    viewBox="0 0 600 175"
                    className="w-full min-w-[300px] h-auto max-h-48"
                    role="img"
                    aria-label="ZYNQ analytics chart"
                  >
                    <line x1="20" y1="138" x2="580" y2="138" stroke="#262626" strokeWidth="1" />
                    {chartBars.map((bar, idx) => {
                      const barW = 54;
                      const gap = 36;
                      const x = 36 + idx * (barW + gap);
                      const barH = Math.max(8, Math.round((bar.value / maxBar) * 104));
                      const y = 138 - barH;
                      return (
                        <g key={bar.label}>
                          <rect
                            x={x}
                            y={y}
                            width={barW}
                            height={barH}
                            rx="6"
                            fill={idx % 2 === 0 ? '#FF6B35' : '#D6C7B2'}
                          />
                          <text
                            x={x + barW / 2}
                            y={y - 6}
                            textAnchor="middle"
                            fill="#F5F2EA"
                            fontSize="12"
                            fontWeight="600"
                          >
                            {bar.value}
                          </text>
                          <text
                            x={x + barW / 2}
                            y="156"
                            textAnchor="middle"
                            fill="#A8A29E"
                            fontSize="12"
                          >
                            {bar.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          )}

          {tab === 'moderation' && (
            <div className="space-y-2.5">
              {reports.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[#A8A29E]">
                  No reports submitted yet.
                </div>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[11.5px]">
                      <span className="font-semibold text-[#D6C7B2]">
                        {r.targetType.toUpperCase()} · {r.reason}
                      </span>
                      <span className="text-[#8A8580] capitalize">
                        {r.status} · {formatRelativeTime(r.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#F5F2EA] break-words">
                      {r.details || `Target ID: ${r.targetId}`}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      {(r.targetType === 'post' || r.targetType === 'reel') && (
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('posts').delete().eq('id', r.targetId);
                            await updateReportStatus(r.id, 'reviewed');
                            onToast('Content removed and report closed');
                          }}
                          className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#B45349] text-[#F5F2EA] text-[12px] sm:text-[11.5px] font-semibold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          Remove Content
                        </button>
                      )}
                      {r.targetType === 'comment' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('comments').delete().eq('id', r.targetId);
                            await updateReportStatus(r.id, 'reviewed');
                            onToast('Comment removed');
                          }}
                          className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#B45349] text-[#F5F2EA] text-[12px] sm:text-[11.5px] font-semibold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          Delete Comment
                        </button>
                      )}
                      {r.targetAuthorId && r.targetAuthorId !== ownerProfile.uid && (
                        <button
                          type="button"
                          onClick={async () => {
                            await setUserAccountStatus(
                              r.targetAuthorId!,
                              'suspended',
                              `Suspended following report (${r.reason})`
                            );
                            await updateReportStatus(r.id, 'reviewed');
                            onToast('User suspended');
                          }}
                          className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#211514] border border-[#B45349] text-[#F5F2EA] text-[12px] sm:text-[11.5px]"
                        >
                          Suspend Author
                        </button>
                      )}
                      {r.status === 'open' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void updateReportStatus(r.id, 'reviewed');
                              onToast('Report marked reviewed');
                            }}
                            className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] text-[12px] sm:text-[11.5px] text-[#F5F2EA]"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void updateReportStatus(r.id, 'dismissed');
                              onToast('Report dismissed');
                            }}
                            className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] text-[12px] sm:text-[11.5px] text-[#A8A29E]"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-3">
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name, @handle, or email…"
                className="w-full min-h-[44px] h-11 sm:h-10 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2]"
              />

              <div className="space-y-2">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === ownerProfile.uid;
                  const status = u.accountStatus ?? 'active';
                  return (
                    <div
                      key={u.uid}
                      className="p-3 rounded-xl bg-[#0A0A0A] border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13.5px] font-semibold text-[#F5F2EA] break-words">
                            {u.displayName}
                          </span>
                          <span className="text-[12px] text-[#A8A29E] break-all">
                            @{u.username}
                          </span>
                          {u.premiumStatus === 'active' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#1F1A17] border border-[#FF6B35]/60 text-[10px] text-[#FF6B35]">
                              Premium
                            </span>
                          )}
                          {status !== 'active' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#211514] border border-[#B45349] text-[10px] text-[#F5F2EA] uppercase">
                              {status}
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-[#8A8580] break-all mt-0.5">
                          {emailByUid[u.uid] || u.uid} · Lv.{u.level} ({u.xp} XP) · {u.followersCount} followers
                        </div>
                      </div>

                      {!isSelf && (
                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          {status !== 'active' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await setUserAccountStatus(u.uid, 'active', '');
                                onToast(`Reinstated @${u.username}`);
                              }}
                              className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#171D17] border border-[#4D7C52] text-[12px] sm:text-[11px] font-semibold text-[#F5F2EA]"
                            >
                              Reinstate
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await setUserAccountStatus(
                                    u.uid,
                                    'suspended',
                                    'Temporarily suspended by ZYNQ administration.'
                                  );
                                  onToast(`Suspended @${u.username}`);
                                }}
                                className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] hover:border-[#D6C7B2] text-[12px] sm:text-[11px] text-[#D6C7B2]"
                              >
                                Suspend
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await setUserAccountStatus(
                                    u.uid,
                                    'banned',
                                    'Account permanently banned for violating ZYNQ guidelines.'
                                  );
                                  onToast(`Banned @${u.username}`);
                                }}
                                className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#211514] border border-[#B45349] text-[12px] sm:text-[11px] font-semibold text-[#F5F2EA]"
                              >
                                Ban
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'premium' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-[12px] text-[#A8A29E] break-words">
                  Verify Telecel Cash receipts (`0500717586` · Isaac Nhyira Essuman) before approving.
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(['pending', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPremiumFilter(f)}
                      className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded text-[12px] sm:text-[11.5px] border capitalize ${
                        premiumFilter === f
                          ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                          : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPremium.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-[#A8A29E]">
                  No {premiumFilter === 'pending' ? 'pending ' : ''}Telecel Cash requests.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredPremium.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold text-[#F5F2EA] break-all">
                            @{req.username}{' '}
                            <span className="text-[12px] font-normal text-[#A8A29E]">
                              ({req.userEmail})
                            </span>
                          </div>
                          <div className="text-[12px] text-[#D6C7B2] mt-0.5 tabular-nums break-words">
                            Plan: <span className="capitalize font-semibold">{req.plan}</span> · GHS{' '}
                            {req.amountGhs} · TX Ref:{' '}
                            <span className="text-[#FF6B35] font-semibold break-all">
                              {req.transactionRef}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold capitalize border shrink-0 ${
                            req.status === 'active'
                              ? 'bg-[#171D17] border-[#4D7C52] text-[#7BB47F]'
                              : req.status === 'rejected'
                              ? 'bg-[#211514] border-[#B45349] text-[#F5F2EA]'
                              : 'bg-[#1F1A17] border-[#FF6B35] text-[#FF6B35]'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      {req.status === 'pending' && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={rejectNotes[req.id] || ''}
                            onChange={(e) =>
                              setRejectNotes((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            placeholder="Optional rejection reason…"
                            className="flex-1 min-w-0 min-h-[44px] h-11 sm:h-9 px-3 rounded-lg bg-[#141414] border border-[#262626] text-[16px] sm:text-[12px] text-[#F5F2EA] placeholder:text-[#6B6661]"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={async () => {
                                setBusyId(req.id);
                                try {
                                  await approvePremiumRequest({
                                    request: req,
                                    ownerProfile,
                                  });
                                  onToast(`Approved Premium for @${req.username}`);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[36px] h-11 sm:h-9 px-3.5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[12.5px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={async () => {
                                setBusyId(req.id);
                                try {
                                  await rejectPremiumRequest({
                                    request: req,
                                    ownerProfile,
                                    reason: rejectNotes[req.id],
                                  });
                                  onToast(`Rejected request from @${req.username}`);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[36px] h-11 sm:h-9 px-3 rounded-lg bg-[#211514] border border-[#B45349] text-[#F5F2EA] text-[12.5px] sm:text-[12px] font-semibold disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'featured' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[13px] font-heading font-semibold text-[#D6C7B2] mb-2">
                  Feature Topic Orbits
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TOPIC_ORBITS.map((orbit) => {
                    const existing = featuredItems.find(
                      (f) => f.itemType === 'topic' && f.itemKey === orbit.name
                    );
                    return (
                      <button
                        key={orbit.name}
                        type="button"
                        onClick={async () => {
                          await toggleFeaturedItem({
                            itemType: 'topic',
                            itemKey: orbit.name,
                            title: orbit.name,
                            subtitle: orbit.summary,
                            ownerUid: ownerProfile.uid,
                            existingDocId: existing?.id,
                          });
                          onToast(
                            existing
                              ? `Unfeatured ${orbit.name}`
                              : `Featured ${orbit.name}`
                          );
                        }}
                        className={`min-h-[48px] p-3 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          existing
                            ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                            : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#F5F2EA]">
                            {orbit.name}
                          </div>
                          <div className="text-[11px] truncate">{orbit.summary}</div>
                        </div>
                        <Star
                          className={`w-4 h-4 shrink-0 ${
                            existing ? 'text-[#FF6B35] fill-[#FF6B35]' : 'text-[#6B6661]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-[13px] font-heading font-semibold text-[#D6C7B2] mb-2">
                  Feature Learn Courses
                </h3>
                <div className="space-y-1.5">
                  {allLessons.slice(0, 14).map((lesson) => {
                    const existing = featuredItems.find(
                      (f) => f.itemType === 'lesson' && f.itemKey === lesson.id
                    );
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={async () => {
                          await toggleFeaturedItem({
                            itemType: 'lesson',
                            itemKey: lesson.id,
                            title: lesson.title,
                            subtitle: `${lesson.topic} · ${lesson.duration}`,
                            ownerUid: ownerProfile.uid,
                            existingDocId: existing?.id,
                          });
                          onToast(
                            existing
                              ? `Unfeatured ${lesson.title}`
                              : `Featured ${lesson.title}`
                          );
                        }}
                        className={`w-full min-h-[48px] p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          existing
                            ? 'bg-[#1F1A17] border-[#FF6B35]'
                            : 'bg-[#0A0A0A] border-[#262626]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#F5F2EA] truncate">
                            {lesson.title}
                          </div>
                          <div className="text-[11px] text-[#A8A29E]">
                            {lesson.topic} · {lesson.level}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#FF6B35] shrink-0">
                          {existing ? 'Featured' : 'Feature'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'source' && (
            <div className="space-y-4">
              {/* Protected Owner-only ZIP Access */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-heading font-bold text-[#F5F2EA]">
                      Owner-Only Project Source ZIP
                    </h3>
                    <p className="text-[12px] text-[#A8A29E] mt-0.5 break-words">
                      Server-verified exclusively for {OWNER_EMAIL}. Excludes secrets, `.env` files, `node_modules`, and logs.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={downloadingZip}
                    onClick={handleDownloadZip}
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13px] sm:text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#ff7c4d] disabled:opacity-50"
                  >
                    {downloadingZip ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    {downloadingZip ? 'Packaging ZIP…' : 'Download Source Code ZIP'}
                  </button>
                </div>

                {zipStatus && (
                  <p className="text-[12px] text-[#D6C7B2] break-words">{zipStatus}</p>
                )}

                <div className="pt-2 border-t border-[#1E1E1E] space-y-1.5">
                  <div className="text-[11.5px] font-semibold text-[#D6C7B2]">
                    ZIP Download Audit Log
                  </div>
                  {zipLogs.length === 0 ? (
                    <p className="text-[11.5px] text-[#8A8580]">
                      No download attempts logged yet.
                    </p>
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {zipLogs.slice(0, 12).map((log, i) => (
                        <div
                          key={`${log.timestamp}-${i}`}
                          className="px-2.5 py-1.5 rounded bg-[#141414] border border-[#222222] text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2"
                        >
                          <span className="text-[#F5F2EA] break-all">
                            {log.email} · {log.reason}
                          </span>
                          <span
                            className={`shrink-0 font-semibold uppercase ${
                              log.status === 'allowed'
                                ? 'text-[#7BB47F]'
                                : 'text-[#B45349]'
                            }`}
                          >
                            {log.status} · {new Date(log.timestamp).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Supabase Backup Instructions */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-2">
                <h3 className="text-[13.5px] font-heading font-bold text-[#F5F2EA]">
                  Database Backup &amp; Export Instructions
                </h3>
                <p className="text-[12px] text-[#A8A29E] leading-relaxed">
                  Create a full PostgreSQL database backup anytime using Supabase CLI:
                </p>
                <pre className="p-2.5 rounded-lg bg-[#141414] border border-[#222222] text-[11.5px] text-[#D6C7B2] overflow-x-auto max-w-full">
                  supabase db dump -f zynq_backup.sql
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
