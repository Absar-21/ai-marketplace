import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import type { ToolCandidate, DiscoveryRun } from '../../types';

export default function AIDiscovery() {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<ToolCandidate[]>([]);
  const [runs, setRuns] = useState<DiscoveryRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<'pending' | 'approved' | 'rejected' | 'duplicate'>('pending');
  const [runningDiscovery, setRunningDiscovery] = useState(false);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    loadCandidates(selectedStatus);
    loadRuns();
    loadStatusCounts();
  }, [selectedStatus]);

  async function loadCandidates(status: typeof selectedStatus = selectedStatus) {
    try {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('ai_tool_candidates')
        .select('*')
        .eq('status', status)
        .order('discovered_at', { ascending: false });

      if (fetchError) throw fetchError;
      setCandidates(data || []);
    } catch (err: any) {
      setCandidates([]);
      setError(
        `Could not load ${status} candidates: ${err.message}. ` +
        'If this mentions permission or row-level security, run the latest Supabase migration ' +
        '(supabase/migrations/20261231_fix_admin_candidates.sql) in the Supabase SQL Editor, then sign out and sign in again.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadStatusCounts() {
    const statuses = ['pending', 'approved', 'rejected', 'duplicate'] as const;
    const counts: Record<string, number> = {};
    for (const status of statuses) {
      const { count, error: countError } = await supabase
        .from('ai_tool_candidates')
        .select('id', { count: 'exact', head: true })
        .eq('status', status);
      counts[status] = countError ? 0 : (count || 0);
    }
    setStatusCounts(counts);
  }

  async function loadRuns() {
    try {
      const { data, error: fetchError } = await supabase
        .from('ai_discovery_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(10);

      if (fetchError) throw fetchError;
      setRuns(data || []);
    } catch (err: any) {
      console.error('Error loading runs:', err);
      setError(
        `Could not load discovery runs: ${err.message}. ` +
        'Run supabase/migrations/20261231_fix_admin_candidates.sql in the Supabase SQL Editor if the discovery tables or policies are missing.'
      );
    }
  }

  async function runDiscovery() {
    try {
      setRunningDiscovery(true);
      setError(null);

      // Invoke Edge Function via Supabase client (automatically attaches apikey and auth token)
      const { data, error: fnError } = await supabase.functions.invoke('discover-ai-tools');

      if (fnError) {
        let errorMsg = fnError.message || 'Discovery failed';
        if (fnError.context && typeof fnError.context.json === 'function') {
          try {
            const errBody = await fnError.context.json();
            if (errBody?.error) {
              errorMsg = errBody.error;
            }
          } catch {
            // keep default errorMsg
          }
        }
        throw new Error(errorMsg);
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Discovery failed');
      }

      alert(`Discovery completed!\nFound: ${data.stats.items_found}\nNew: ${data.stats.items_new}\nDuplicates: ${data.stats.items_duplicate}\nPending: ${data.stats.items_pending}`);

      setSelectedStatus('pending');
      await loadCandidates('pending');
      await loadRuns();
      await loadStatusCounts();
    } catch (err: any) {
      setError(err.message);
      alert(`Discovery failed: ${err.message}`);
    } finally {
      setRunningDiscovery(false);
    }
  }

  async function approveCandidate(candidate: ToolCandidate) {
    try {
      // Insert into ai_tools table
      const { error: insertError } = await supabase
        .from('ai_tools')
        .insert({
          name: candidate.name,
          slug: candidate.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
          description: candidate.description,
          website_url: candidate.website_url,
          logo_url: candidate.logo_url,
          category: candidate.category,
          pricing: candidate.pricing,
          features: candidate.features,
          status: 'published'
        });

      if (insertError) throw insertError;

      // Update candidate status
      const { error: updateError } = await supabase
        .from('ai_tool_candidates')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user?.id
        })
        .eq('id', candidate.id);

      if (updateError) throw updateError;

      alert(`✓ ${candidate.name} has been approved and published!`);
      await loadCandidates();
      await loadStatusCounts();
    } catch (err: any) {
      alert(`Error approving tool: ${err.message}`);
    }
  }

  async function rejectCandidate(candidate: ToolCandidate) {
    const reason = prompt('Rejection reason (optional):');

    try {
      const { error } = await supabase
        .from('ai_tool_candidates')
        .update({
          status: 'rejected',
          rejection_reason: reason || 'Not suitable for AI-Hub'
        })
        .eq('id', candidate.id);

      if (error) throw error;

      alert(`✓ ${candidate.name} has been rejected`);
      await loadCandidates();
      await loadStatusCounts();
    } catch (err: any) {
      alert(`Error rejecting tool: ${err.message}`);
    }
  }

  async function markDuplicate(candidate: ToolCandidate) {
    try {
      const { error } = await supabase
        .from('ai_tool_candidates')
        .update({
          status: 'duplicate',
          rejection_reason: 'Duplicate of existing tool'
        })
        .eq('id', candidate.id);

      if (error) throw error;

      alert(`✓ ${candidate.name} marked as duplicate`);
      await loadCandidates();
      await loadStatusCounts();
    } catch (err: any) {
      alert(`Error marking duplicate: ${err.message}`);
    }
  }

  return (
    <div className="page-container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div className="section-header">
        <h1 className="section-title">AI Tool Discovery</h1>
        <p className="section-subtitle">
          Automatically discover famous AI tools and review them before publishing
        </p>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 1rem' }}>
        {/* Run Discovery Button */}
        <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={runDiscovery}
            disabled={runningDiscovery}
            style={{
              background: runningDiscovery ? 'var(--text-muted)' : 'var(--accent)',
              color: 'white',
              padding: '0.75rem 1.5rem',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontWeight: '600',
              cursor: runningDiscovery ? 'not-allowed' : 'pointer',
              fontSize: '0.9375rem',
              transition: 'all 0.2s'
            }}
          >
            {runningDiscovery ? '⏳ Running Discovery...' : '🔍 Run Discovery'}
          </button>
        </div>

        {error && (
          <div style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '2rem',
            borderLeft: '4px solid #dc2626'
          }}>
            {error}
          </div>
        )}

        {/* Discovery Runs History */}
        <section style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          padding: '1.5rem',
          marginBottom: '2rem',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--text-h)', fontWeight: '600' }}>
            Recent Discovery Runs
          </h2>
          {runs.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No discovery runs yet</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Started</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Source</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Found</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>New</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Duplicates</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Pending</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-h)', fontSize: '0.875rem' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map(run => (
                    <tr key={run.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>
                        {new Date(run.started_at).toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>{run.source}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>{run.items_found}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>{run.items_new}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>{run.items_duplicate}</td>
                      <td style={{ padding: '0.75rem', color: 'var(--text)', fontSize: '0.875rem' }}>{run.items_pending}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.25rem 0.75rem',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          background: run.status === 'completed' ? 'var(--success-bg)' : run.status === 'failed' ? '#fee2e2' : '#dbeafe',
                          color: run.status === 'completed' ? 'var(--success)' : run.status === 'failed' ? '#991b1b' : '#1e40af'
                        }}>
                          {run.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Status Filter */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          {(['pending', 'approved', 'rejected', 'duplicate'] as const).map(status => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              style={{
                padding: '0.625rem 1.25rem',
                border: selectedStatus === status ? '2px solid var(--accent)' : '2px solid var(--border)',
                background: selectedStatus === status ? 'var(--accent)' : 'var(--card-bg)',
                color: selectedStatus === status ? 'white' : 'var(--text)',
                borderRadius: 'var(--radius-md)',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.875rem',
                transition: 'all 0.2s'
              }}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)} ({statusCounts[status] ?? 0})
            </button>
          ))}
        </div>

        {/* Candidates Section */}
        <section>
          <h2 style={{
            fontSize: '1.25rem',
            marginBottom: '1.5rem',
            color: 'var(--text-h)',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            {selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)} Candidates
            <span style={{
              background: 'var(--accent-bg)',
              color: 'var(--accent)',
              padding: '0.25rem 0.75rem',
              borderRadius: 'var(--radius-full)',
              fontSize: '0.875rem',
              fontWeight: '600'
            }}>
              {candidates.length}
            </span>
          </h2>

          {loading ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4rem',
              gap: '1rem'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                border: '4px solid var(--border)',
                borderTopColor: 'var(--accent)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }} />
              <p style={{ color: 'var(--text-muted)' }}>Loading candidates...</p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          ) : candidates.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '4rem',
              background: 'var(--card-bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)'
            }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginBottom: '1rem' }}>
                No {selectedStatus} candidates
              </p>
              {selectedStatus === 'pending' && !error && (
                <>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>
                    Pending candidates only appear after discovery runs. Click Run Discovery to search for new AI tools.
                  </p>
                  <button
                    onClick={runDiscovery}
                    disabled={runningDiscovery}
                    style={{
                      background: runningDiscovery ? 'var(--text-muted)' : 'var(--accent)',
                      color: 'white',
                      padding: '0.75rem 1.5rem',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: '600',
                      cursor: runningDiscovery ? 'not-allowed' : 'pointer',
                      fontSize: '0.9375rem'
                    }}
                  >
                    {runningDiscovery ? '⏳ Running Discovery...' : '🔍 Run Discovery'}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
              gap: '1.5rem'
            }}>
              {candidates.map(candidate => (
                <div key={candidate.id} style={{
                  background: 'var(--card-bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'all 0.2s'
                }}>
                  {/* Card Header */}
                  <div style={{ display: 'flex', alignItems: 'start', gap: '1rem', marginBottom: '1rem' }}>
                    {candidate.logo_url && (
                      <img
                        src={candidate.logo_url}
                        alt={candidate.name}
                        style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: 'var(--radius-sm)',
                          objectFit: 'contain',
                          background: 'var(--bg-subtle)',
                          padding: '0.5rem'
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: '700', color: 'var(--text-h)', marginBottom: '0.25rem' }}>
                        {candidate.name}
                      </h3>
                      <span style={{
                        display: 'inline-block',
                        background: 'var(--accent-light)',
                        color: 'var(--accent)',
                        padding: '0.25rem 0.75rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        {candidate.category}
                      </span>
                    </div>
                  </div>

                  <p style={{ color: 'var(--text)', marginBottom: '1rem', lineHeight: '1.5', fontSize: '0.9375rem' }}>
                    {candidate.description}
                  </p>

                  {/* Meta Info */}
                  <div style={{
                    background: 'var(--bg-subtle)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                  }}>
                    <div style={{ marginBottom: '0.5rem', color: 'var(--text)' }}>
                      <strong style={{ color: 'var(--text-h)' }}>Pricing:</strong> {candidate.pricing}
                    </div>
                    <div style={{ marginBottom: '0.5rem', color: 'var(--text)' }}>
                      <strong style={{ color: 'var(--text-h)' }}>Source:</strong> {candidate.source}
                    </div>
                    <div style={{ color: 'var(--text)' }}>
                      <strong style={{ color: 'var(--text-h)' }}>Discovered:</strong> {new Date(candidate.discovered_at).toLocaleDateString()}
                    </div>
                  </div>

                  {/* Features */}
                  {candidate.features && candidate.features.length > 0 && (
                    <div style={{ marginBottom: '1rem' }}>
                      <strong style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-h)', fontSize: '0.875rem' }}>
                        Features:
                      </strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {candidate.features.slice(0, 5).map((feature, idx) => (
                          <span key={idx} style={{
                            background: 'var(--bg-subtle)',
                            color: 'var(--text)',
                            padding: '0.25rem 0.75rem',
                            borderRadius: 'var(--radius-full)',
                            fontSize: '0.75rem',
                            fontWeight: '500'
                          }}>
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Popularity Evidence */}
                  <div style={{
                    background: 'var(--warning-bg)',
                    borderLeft: '3px solid var(--warning)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '1rem'
                  }}>
                    <strong style={{
                      display: 'block',
                      marginBottom: '0.5rem',
                      color: 'var(--text-h)',
                      fontSize: '0.875rem'
                    }}>
                      Evidence:
                    </strong>
                    <p style={{ color: 'var(--text)', fontSize: '0.875rem', lineHeight: '1.5', margin: 0 }}>
                      {candidate.popularity_evidence}
                    </p>
                  </div>

                  {/* Rejection Reason */}
                  {candidate.rejection_reason && (
                    <div style={{
                      background: '#fee2e2',
                      borderLeft: '3px solid #dc2626',
                      padding: '1rem',
                      borderRadius: 'var(--radius-sm)',
                      marginBottom: '1rem'
                    }}>
                      <strong style={{ display: 'block', marginBottom: '0.5rem', color: '#991b1b', fontSize: '0.875rem' }}>
                        Rejection reason:
                      </strong>
                      <p style={{ color: '#991b1b', fontSize: '0.875rem', lineHeight: '1.5', margin: 0 }}>
                        {candidate.rejection_reason}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    marginTop: '1.5rem'
                  }}>
                    <a
                      href={candidate.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: '1',
                        minWidth: '100px',
                        padding: '0.625rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: '600',
                        fontSize: '0.875rem',
                        textAlign: 'center',
                        textDecoration: 'none',
                        background: 'var(--bg-subtle)',
                        color: 'var(--text-h)',
                        border: '1px solid var(--border)',
                        transition: 'all 0.2s'
                      }}
                    >
                      Open Website
                    </a>

                    {selectedStatus === 'pending' && (
                      <>
                        <button
                          onClick={() => approveCandidate(candidate)}
                          style={{
                            flex: '1',
                            minWidth: '100px',
                            padding: '0.625rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            fontWeight: '600',
                            fontSize: '0.875rem',
                            background: 'var(--success)',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => markDuplicate(candidate)}
                          style={{
                            flex: '1',
                            minWidth: '100px',
                            padding: '0.625rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            fontWeight: '600',
                            fontSize: '0.875rem',
                            background: 'var(--warning)',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          Mark Duplicate
                        </button>
                        <button
                          onClick={() => rejectCandidate(candidate)}
                          style={{
                            flex: '1',
                            minWidth: '100px',
                            padding: '0.625rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            fontWeight: '600',
                            fontSize: '0.875rem',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
