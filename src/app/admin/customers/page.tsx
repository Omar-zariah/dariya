import { currentUser } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { dateText } from '@/lib/i18n';
import { Card, Alert, Empty, Status, Field } from '@/components/ui';
import { toggleUserSuspension } from '@/actions/admin-users';
import { InvitationForm } from '@/components/invitation-form';
import { Users, UserPlus, Ban, CheckCircle } from 'lucide-react';

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { db, profile: me } = await currentUser();
  const lang = await language();

  const [{ data: profiles }, { data: subscriptions }, { data: invitations }] = await Promise.all([
    db.from('profiles').select('id,full_name,role,created_at,country,phone,is_suspended,suspension_reason').order('created_at', { ascending: false }),
    db.from('subscriptions').select('owner_id,status,plan_id'),
    db.from('user_invitations').select('id,email,role,expires_at,accepted_at,created_at').order('created_at', { ascending: false }).limit(20),
  ]);

  const subForOwner = (id: string) => (subscriptions || []).find(s => s.owner_id === id);

  const roleColor: Record<string, string> = {
    owner: '#C87955', admin: '#3B82F6', agent: '#10B981', provider: '#8B5CF6',
  };

  return (
    <>
      <div className="topbar">
        <div>
          <div className="eyebrow" style={{ color: '#3B82F6' }}>GESTION CLIENTS & ACCÈS</div>
          <h1 className="heading" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={22} style={{ color: '#3B82F6' }} /> Utilisateurs & Invitations
          </h1>
          <p className="muted">Invitez des agents ou prestataires par lien à usage unique et gérez la suspension des comptes.</p>
        </div>
      </div>
      <Alert searchParams={await searchParams} />

      {/* Admin-only Invitation Form */}
      <Card className="panel">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserPlus size={16} color="#3B82F6" /> Inviter un Agent, Prestataire ou Administrateur
        </h2>
        <InvitationForm lang={lang}>
          <Field name="email" label="E-mail du destinataire" type="email" required placeholder="agent@exemple.com" />
          <Field name="role" label="Rôle attribué">
            <option value="agent">Agent de terrain (Inspecteur)</option>
            <option value="provider">Prestataire / Artisan</option>
            <option value="admin">Administrateur</option>
          </Field>
          <Field name="business_name" label="Entreprise (si prestataire)" placeholder="Ex: Tanger Plomberie SARL" />
          <Field name="specialty" label="Spécialité (si prestataire)" placeholder="Ex: Plomberie, Électricité" />
          <Field name="contact_phone" label="Téléphone (facultatif)" placeholder="+212 6..." />
          <div><button className="btn" type="submit">Générer le lien d&apos;invitation (72h)</button></div>
        </InvitationForm>
      </Card>

      {/* Invitations History */}
      {invitations && invitations.length > 0 && (
        <Card className="panel">
          <h2 className="section-title">Invitations récentes ({invitations.length})</h2>
          <div className="stack" style={{ gap: 8 }}>
            {invitations.map(inv => (
              <div key={inv.id} className="list-item row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <b>{inv.email}</b> · <span className="small muted">{inv.role.toUpperCase()}</span>
                  <div className="footnote muted">
                    Créée le {dateText(inv.created_at, lang)} · Expire le {dateText(inv.expires_at, lang)}
                  </div>
                </div>
                <Status value={inv.accepted_at ? 'completed' : 'pending'} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Users List */}
      <Card className="panel">
        <h2 className="section-title">Utilisateurs ({profiles?.length ?? 0})</h2>
        {profiles?.length ? profiles.map(p => {
          const sub = subForOwner(p.id);
          return (
            <div key={p.id} className="list-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 15 }}>{p.full_name || '—'}</b>
                  <span style={{
                    fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 50,
                    background: (roleColor[p.role] || '#ccc') + '22', color: roleColor[p.role] || '#555',
                    letterSpacing: '0.06em',
                  }}>{p.role.toUpperCase()}</span>
                  {p.is_suspended && <Status value="cancelled" />}
                  {sub && <Status value={sub.status} />}
                </div>
                <p className="muted small" style={{ margin: '4px 0 0' }}>
                  {p.country || '—'} · {p.phone || '—'} · Inscrit le {dateText(p.created_at, lang)}
                </p>
                {sub && <p className="footnote">Plan : {sub.plan_id}</p>}
                {p.is_suspended && p.suspension_reason && (
                  <p className="footnote" style={{ color: '#DC2626' }}>Motif : {p.suspension_reason}</p>
                )}
              </div>

              {p.id !== me.id && (p.role !== 'admin' || me.role === 'superadmin') && (
                <form action={toggleUserSuspension}>
                  <input type="hidden" name="user_id" value={p.id} />
                  <input type="hidden" name="suspend" value={p.is_suspended ? 'false' : 'true'} />
                  <input type="hidden" name="reason" value="Décision administrative" />
                  <button
                    type="submit"
                    className="btn light"
                    style={{
                      fontSize: 12,
                      padding: '5px 10px',
                      color: p.is_suspended ? '#059669' : '#DC2626',
                      borderColor: p.is_suspended ? '#A7F3D0' : '#FCA5A5',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {p.is_suspended ? <><CheckCircle size={13} /> Réactiver</> : <><Ban size={13} /> Suspendre</>}
                  </button>
                </form>
              )}
            </div>
          );
        }) : <Empty message="Aucun utilisateur." />}
      </Card>
    </>
  );
}
