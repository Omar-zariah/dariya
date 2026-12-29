import { currentUser } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { dateText } from '@/lib/i18n';
import { Card, Alert, Empty, Status } from '@/components/ui';
import { updateTicketStatus } from '@/actions/data';
import { updateInquiryStatus } from '@/actions/admin-users';
import { MessageSquare, Mail } from 'lucide-react';

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { db } = await currentUser();
  const lang = await language();

  const [{ data: tickets }, { data: inquiries }] = await Promise.all([
    db.from('support_tickets')
      .select('id, subject, body, status, created_at, user_id, profiles(full_name, role)')
      .order('created_at', { ascending: false }),
    db.from('contact_inquiries')
      .select('id, full_name, email, phone, city, service_interest, message, status, admin_notes, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const openTickets = tickets?.filter(t => t.status === 'open') ?? [];
  const inProgressTickets = tickets?.filter(t => t.status === 'in_progress') ?? [];
  const resolvedTickets = tickets?.filter(t => t.status === 'resolved') ?? [];

  return (
    <>
      <div className="topbar">
        <div>
          <div className="eyebrow" style={{ color: '#2563EB' }}>SUPPORT & PROSPECTION</div>
          <h1 className="heading" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MessageSquare size={22} style={{ color: '#2563EB' }} /> Support Client & Demandes de Contact
          </h1>
          <p className="muted">Gérez les tickets des utilisateurs et les demandes entrantes du formulaire public.</p>
        </div>
      </div>

      <Alert searchParams={await searchParams} />

      {/* Stats summary */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <Card className="panel" style={{ padding: 18, borderLeft: '4px solid #EF4444' }}>
          <div className="small muted">Tickets Ouverts</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#EF4444' }}>{openTickets.length}</div>
        </Card>
        <Card className="panel" style={{ padding: 18, borderLeft: '4px solid #F59E0B' }}>
          <div className="small muted">Tickets En Cours</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#F59E0B' }}>{inProgressTickets.length}</div>
        </Card>
        <Card className="panel" style={{ padding: 18, borderLeft: '4px solid #3B82F6' }}>
          <div className="small muted">Demandes de contact (Accueil)</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#3B82F6' }}>{inquiries?.length ?? 0}</div>
        </Card>
      </div>

      {/* Public Contact Inquiries */}
      <Card className="panel">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Mail size={18} color="#3B82F6" /> Demandes de contact publiques ({inquiries?.length ?? 0})
        </h2>
        {inquiries && inquiries.length > 0 ? (
          <div className="stack" style={{ gap: 14 }}>
            {inquiries.map(inq => (
              <div key={inq.id} className="list-item" style={{ padding: '14px 18px', borderRadius: 8 }}>
                <div className="row" style={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <b>{inq.full_name}</b>
                      <Status value={inq.status === 'new' ? 'submitted' : inq.status === 'closed' ? 'completed' : 'in_progress'} />
                      <span className="small muted">({inq.status})</span>
                    </div>
                    <div className="small muted" style={{ marginBottom: 6 }}>
                      {inq.email} {inq.phone ? `· ${inq.phone}` : ''} · {inq.city} · <b>{inq.service_interest}</b> · {dateText(inq.created_at, lang)}
                    </div>
                    <div style={{ fontSize: 13.5, background: 'var(--surface-2)', padding: '8px 12px', borderRadius: 6 }}>
                      {inq.message}
                    </div>
                  </div>
                  <form action={updateInquiryStatus} style={{ minWidth: 220, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <input type="hidden" name="inquiry_id" value={inq.id} />
                    <select name="status" defaultValue={inq.status} style={{ padding: '6px 10px', fontSize: 13, borderRadius: 6, border: '1px solid var(--line)', background: 'var(--surface)' }}>
                      <option value="new">Nouvelle (new)</option>
                      <option value="contacted">Contactée (contacted)</option>
                      <option value="qualified">Qualifiée (qualified)</option>
                      <option value="closed">Clôturée (closed)</option>
                    </select>
                    <input
                      type="text"
                      name="admin_notes"
                      defaultValue={inq.admin_notes || ''}
                      placeholder="Notes internes..."
                      style={{ padding: '6px 10px', fontSize: 12.5, borderRadius: 6, border: '1px solid var(--line)', background: 'var(--surface)' }}
                    />
                    <button className="btn light" style={{ padding: '5px 10px', fontSize: 12, alignSelf: 'flex-start' }}>Enregistrer</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty message="Aucune demande de contact enregistrée." />
        )}
      </Card>

      {/* Tickets queue */}
      <Card className="panel">
        <h2 className="section-title">File des tickets clients ({tickets?.length ?? 0})</h2>
        {tickets && tickets.length > 0 ? (
          <div className="stack" style={{ gap: 16 }}>
            {tickets.map(t => {
              const prof = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles;
              return (
                <div key={t.id} className="list-item" style={{ borderLeft: `4px solid ${t.status === 'open' ? '#EF4444' : t.status === 'in_progress' ? '#F59E0B' : '#10B981'}`, padding: '16px 20px', borderRadius: 8 }}>
                  <div className="row" style={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 16 }}>{t.subject}</span>
                        <Status value={t.status} />
                      </div>
                      <div className="small muted" style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                        <span>Demandeur : <strong>{prof?.full_name ?? 'Utilisateur'}</strong> ({prof?.role ?? 'client'})</span>
                        <span>•</span>
                        <span>Date : {dateText(t.created_at, lang)}</span>
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--text)', background: 'var(--surface-2)', padding: '10px 14px', borderRadius: 6, lineHeight: 1.5 }}>
                        {t.body}
                      </div>
                    </div>

                    <div style={{ minWidth: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <form action={updateTicketStatus} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <input type="hidden" name="ticket_id" value={t.id} />
                        <label className="small muted">Mettre à jour le statut</label>
                        <select name="status" defaultValue={t.status}
                          style={{ padding: '6px 10px', fontSize: 13, borderRadius: 6, border: '1px solid var(--line)', background: 'var(--surface)' }}>
                          <option value="open">Ouvert</option>
                          <option value="in_progress">En cours</option>
                          <option value="resolved">Résolu</option>
                        </select>
                        <button className="btn" style={{ padding: '6px 12px', fontSize: 12, alignSelf: 'flex-start' }}>Enregistrer</button>
                      </form>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty message="Aucun ticket d'assistance enregistré." />
        )}
      </Card>
    </>
  );
}
