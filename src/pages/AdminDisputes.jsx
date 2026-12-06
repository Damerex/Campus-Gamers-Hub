import { useCallback, useEffect, useState } from 'react'
import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Clock,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const ADMIN_ROLES = ['moderator', 'admin', 'super_admin']

export default function AdminDisputes() {
  const { user } = useAuth()

  const [disputes, setDisputes] = useState([])
  const [loading, setLoading] = useState(true)
  const [resolvingId, setResolvingId] = useState(null)
  const [role, setRole] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [notes, setNotes] = useState({})

  const loadDisputes = useCallback(async () => {
    if (!user) return

    setLoading(true)
    setError('')
    setSuccess('')

    // The role is read through a function, because the profiles table
    // no longer exposes the role column to the browser.
    const { data: currentRole, error: roleError } = await supabase.rpc(
      'get_my_role'
    )

    if (roleError) {
      console.error('Role lookup failed:', roleError)
      setError('Unable to verify your administrator permissions.')
      setLoading(false)
      return
    }

    setRole(currentRole || null)

    if (!ADMIN_ROLES.includes(currentRole)) {
      setError('You do not have permission to access this page.')
      setLoading(false)
      return
    }

    const { data, error: queueError } = await supabase.rpc(
      'get_admin_disputed_matches'
    )

    if (queueError) {
      setError(queueError.message || 'Unable to load disputed matches.')
      setLoading(false)
      return
    }

    setDisputes(data || [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    loadDisputes()
  }, [loadDisputes])

  async function resolveDispute(match, decision) {
    const decisionText =
      decision === 'confirm_result'
        ? 'confirm this submitted result'
        : 'reset this match and allow a new result submission'

    if (!window.confirm(`Are you sure you want to ${decisionText}?`)) {
      return
    }

    setResolvingId(match.match_id)
    setError('')
    setSuccess('')

    const { error: resolutionError } = await supabase.rpc(
      'resolve_match_dispute',
      {
        p_match_id: match.match_id,
        p_decision: decision,
        p_resolution_note: notes[match.match_id]?.trim() || null,
      }
    )

    if (resolutionError) {
      setError(resolutionError.message || 'Unable to resolve this dispute.')
      setResolvingId(null)
      return
    }

    setSuccess('Dispute successfully resolved.')
    setNotes((previous) => {
      const updated = { ...previous }
      delete updated[match.match_id]
      return updated
    })

    await loadDisputes()
    setResolvingId(null)
  }

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-text-secondary">
        <Loader2 className="animate-spin" size={22} />
        Loading dispute management...
      </div>
    )
  }

  if (!ADMIN_ROLES.includes(role)) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
        <ShieldCheck className="mx-auto mb-3 text-red-400" size={34} />
        <h2 className="text-lg font-semibold text-text-primary">
          Access restricted
        </h2>
        <p className="mt-2 text-sm text-text-secondary">
          {error || 'You are not authorised to access this page.'}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <ShieldCheck size={21} />
            <span className="text-xs font-semibold uppercase tracking-widest">
              Administration
            </span>
          </div>

          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">
            Match Disputes
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Review disputed match results and make a resolution.
          </p>
        </div>

        <button
          onClick={loadDisputes}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text-primary transition hover:bg-surface-elevated"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-400">
          <CheckCircle2 size={19} />
          {success}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-text-secondary">Pending disputes</p>
        <p className="mt-1 text-3xl font-bold text-text-primary">
          {disputes.length}
        </p>
      </div>

      {disputes.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-5 py-16 text-center">
          <CheckCircle2 className="mx-auto mb-3 text-emerald-400" size={36} />
          <h2 className="font-semibold text-text-primary">
            No pending disputes
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            All match disputes have been resolved.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {disputes.map((match) => (
            <article
              key={match.match_id}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="font-semibold text-text-primary">
                    {match.game_name || 'Unknown game'}
                  </h2>
                  <p className="mt-1 text-xs text-text-muted">
                    Match ID: {match.match_id}
                  </p>
                </div>

                <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400">
                  Disputed
                </span>
              </div>

              <div className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <div className="rounded-xl bg-surface-elevated p-4">
                    <p className="text-xs text-text-muted">Player One</p>
                    <p className="mt-1 font-semibold text-text-primary">
                      {match.player_one_name || match.player_one_username || 'Player One'}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-text-primary">
                      {match.player_one_score ?? '—'}
                    </p>
                  </div>

                  <span className="text-center text-sm font-bold text-text-muted">
                    VS
                  </span>

                  <div className="rounded-xl bg-surface-elevated p-4 sm:text-right">
                    <p className="text-xs text-text-muted">Player Two</p>
                    <p className="mt-1 font-semibold text-text-primary">
                      {match.player_two_name || match.player_two_username || 'Player Two'}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-text-primary">
                      {match.player_two_score ?? '—'}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-text-muted">Disputed by</p>
                    <p className="mt-1 text-text-primary">
                      {match.disputed_by === match.player_one_id
                        ? match.player_one_name || match.player_one_username
                        : match.disputed_by === match.player_two_id
                          ? match.player_two_name || match.player_two_username
                          : 'Unknown player'}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-2 text-xs text-text-muted">
                      <Clock size={14} />
                      Disputed on
                    </p>
                    <p className="mt-1 text-text-primary">
                      {formatDate(match.disputed_at)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-400">
                    Player's reason
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-text-primary">
                    {match.dispute_reason || 'No reason provided.'}
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-text-primary">
                    Resolution note (optional)
                  </label>
                  <textarea
                    value={notes[match.match_id] || ''}
                    onChange={(event) =>
                      setNotes((previous) => ({
                        ...previous,
                        [match.match_id]: event.target.value,
                      }))
                    }
                    maxLength={1000}
                    rows={3}
                    placeholder="Explain the decision for the match history..."
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none transition focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() => resolveDispute(match, 'confirm_result')}
                    disabled={resolvingId !== null}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resolvingId === match.match_id ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                    Confirm Result
                  </button>

                  <button
                    onClick={() => resolveDispute(match, 'reset_match')}
                    disabled={resolvingId !== null}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm font-semibold text-text-primary transition hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCcw size={17} />
                    Reset Match
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}