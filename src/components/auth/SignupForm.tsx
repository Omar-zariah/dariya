'use client';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';
import { Locales } from '@/components/identity';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, Lock, Eye, EyeOff, User, Phone, Globe, Languages, UserPlus, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { signup } from '@/actions/auth';

interface SignupFormProps {
  lang: Lang;
  error?: string;
  notice?: string;
  configured: boolean;
}

const COUNTRIES = [
  { code: 'FR', label: 'France 🇫🇷' },
  { code: 'MA', label: 'Maroc 🇲🇦' },
  { code: 'ES', label: 'Espagne 🇪🇸' },
  { code: 'BE', label: 'Belgique 🇧🇪' },
  { code: 'GB', label: 'Royaume-Uni 🇬🇧' },
  { code: 'NL', label: 'Pays-Bas 🇳🇱' },
  { code: 'CA', label: 'Canada 🇨🇦' },
  { code: 'AE', label: 'Émirats Arabes Unis 🇦🇪' },
  { code: 'US', label: 'États-Unis 🇺🇸' },
  { code: 'DE', label: 'Allemagne 🇩🇪' },
  { code: 'IT', label: 'Italie 🇮🇹' },
  { code: 'OTHER', label: 'Autre pays 🌍' },
];

export function SignupForm({ lang,error, notice, configured }: SignupFormProps) {
  const l=copy(lang);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPasswordLongEnough = password.length >= 8;

  return (
    <div className="auth-container">
      {/* Brand Header */}
      <div className="auth-brand-wrap">
        <Locales lang={lang} path="/signup"/>
        <Link href="/" className="brand">
          <span style={{ color: 'var(--gold)', fontSize: 24, marginRight: 6 }}>✦</span>
          <span>DARI<span className="brand-mark">Y</span>A</span>
        </Link>
        <span className="auth-brand-badge">{l("Espace Propriétaire • Tanger","Owner portal • Tangier","فضاء المالك • طنجة")}</span>
      </div>

      {/* Main Glass Card */}
      <div className="auth-glass-card" style={{ maxWidth: 520 }}>
        {/* Auth Mode Tabs */}
        <div className="auth-tabs">
          <Link href="/login" className="auth-tab">
            <span>{l("Connexion","Sign in","الدخول")}</span>
          </Link>
          <div className="auth-tab active">
            <span>{l("Créer un compte","Sign up","التسجيل")}</span>
          </div>
        </div>

        <div className="auth-card-body">
          <div className="auth-header">
            <h1 className="auth-title">{l("Créer votre espace","Create your account","إنشاء حسابك")}</h1>
            <p className="auth-subtitle">
              {l("Rejoignez DARIYA pour faire inspecter, entretenir et valoriser vos biens immobiliers à Tanger.","Join DARIYA to arrange inspections and care for your home in Tangier.","انضم إلى داريا لمتابعة المعاينات والعناية بمنزلك في طنجة.")}
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="auth-alert error" role="alert">
              <span className="auth-alert-icon">!</span>
              <div>
                <strong>{l("Erreur d'inscription","Registration error","خطأ في التسجيل")}</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          {notice && (
            <div className="auth-alert notice" role="status">
              <CheckCircle2 size={16} className="auth-alert-icon-check" />
              <div>
                <strong>{l("Information","Information","معلومة")}</strong>
                <p>{notice}</p>
              </div>
            </div>
          )}

          {!configured && (
            <div className="auth-alert error">
              <span className="auth-alert-icon">!</span>
              <div>
                <strong>{l("Supabase non configuré","Supabase is unavailable","الخدمة غير متوفرة")}</strong>
                <p>{l("Veuillez vérifier les variables d'environnement dans .env.local.","Check the server configuration.","راجع إعدادات الخادم.")}</p>
              </div>
            </div>
          )}

          <form
            action={async (formData: FormData) => {
              setIsSubmitting(true);
              try {
                await signup(formData);
              } catch (e) {
                setIsSubmitting(false);
                throw e;
              }
            }}
            className="auth-form"
          >
            {/* Full Name */}
            <div className="auth-field">
              <label htmlFor="full_name" className="auth-label">
                {l("Nom complet","Full name","الاسم الكامل")}
              </label>
              <div className="auth-input-wrap">
                <User size={17} className="auth-input-icon" />
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  required

                  autoComplete="name"
                  className="auth-input"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="auth-field">
              <label htmlFor="email" className="auth-label">
                {l("Adresse e-mail","Email","البريد الإلكتروني")}
              </label>
              <div className="auth-input-wrap">
                <Mail size={17} className="auth-input-icon" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  dir="ltr" placeholder="name@example.com"
                  className="auth-input"
                />
              </div>
            </div>

            {/* Phone (WhatsApp) */}
            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="phone" className="auth-label">
                  {l("Numéro de téléphone (WhatsApp)","Phone number (WhatsApp)","رقم الهاتف (واتساب)")}
                </label>
                <span className="auth-hint-badge">{l("Rapports & Alertes","Reports & alerts","التقارير والتنبيهات")}</span>
              </div>
              <div className="auth-input-wrap">
                <Phone size={17} className="auth-input-icon" />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  dir="ltr" placeholder="+212 6 …"
                  className="auth-input"
                />
              </div>
            </div>

            {/* Two columns: Country & Language */}
            <div className="auth-fields-row">
              <div className="auth-field">
                <label htmlFor="country" className="auth-label">
                  {l("Pays de résidence","Country of residence","بلد الإقامة")}
                </label>
                <div className="auth-input-wrap">
                  <Globe size={17} className="auth-input-icon" />
                  <select id="country" name="country" required className="auth-select" defaultValue="">
                    <option value="" disabled>{l("Sélectionnez un pays","Select a country","اختر بلداً")}</option>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.label}>
                        {c.code==='OTHER'?l('Autre pays','Other country','بلد آخر'):new Intl.DisplayNames([lang],{type:'region'}).of(c.code)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="language" className="auth-label">
                  {l("Langue préférée","Preferred language","اللغة المفضلة")}
                </label>
                <div className="auth-input-wrap">
                  <Languages size={17} className="auth-input-icon" />
                  <select id="language" name="language" defaultValue={lang} className="auth-select">
                    <option value="fr">Français 🇫🇷</option>
                    <option value="en">English 🇬🇧</option>
                    <option value="ar">العربية 🇲🇦</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Password Field */}
            <div className="auth-field">
              <label htmlFor="password" className="auth-label">
                {l("Mot de passe","Password","كلمة المرور")}
              </label>
              <div className="auth-input-wrap">
                <Lock size={17} className="auth-input-icon" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  placeholder={l('Minimum 8 caractères','At least 8 characters','ثمانية أحرف على الأقل')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input has-action"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-password-toggle"
                  aria-label={showPassword ? l('Masquer','Hide password','إخفاء كلمة المرور') : l('Afficher','Show password','إظهار كلمة المرور')}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password checklist */}
              <div className="auth-password-checklist">
                <span className={`checklist-item ${isPasswordLongEnough ? 'valid' : ''}`}>
                  <span className="checklist-bullet">{isPasswordLongEnough ? '✓' : '○'}</span>
                  <span>{l("Au moins 8 caractères","At least 8 characters","ثمانية أحرف على الأقل")}</span>
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              className="auth-submit-btn"
              type="submit"
              disabled={!configured || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <div className="auth-spinner" />
                  <span>{l("Création du compte...","Creating account…","جارٍ إنشاء الحساب…")}</span>
                </>
              ) : (
                <>
                  <UserPlus size={17} />
                  <span>{l("Créer mon compte propriétaire","Create my owner account","إنشاء حساب المالك")}</span>
                  <ArrowRight size={15} style={{ marginInlineStart: 'auto' }} />
                </>
              )}
            </button>
          </form>

          {/* Footer inside card */}
          <div className="auth-card-footer">
            <p className="auth-switch-text">
              {l("Vous avez déjà un compte ?","Already have an account?","لديك حساب؟")}{' '}
              <Link href="/login" className="auth-switch-link">
                {l("Se connecter","Sign in","تسجيل الدخول")}
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Trust & Privacy */}
      <div className="auth-trust-strip">
        <div className="auth-trust-item">
          <ShieldCheck size={14} className="auth-trust-icon" />
          <span>{l("Données isolées par propriétaire","Separate data for each owner","بيانات منفصلة لكل مالك")}</span>
        </div>
        <div className="auth-trust-item">
          <span className="auth-trust-dot" />
          <span>{l("Vérification d'identité sécurisée","Identity verification","التحقق من الهوية")}</span>
        </div>
      </div>

      {/* Return home */}
      <div className="auth-back-link-wrap">
        <Link href="/" className="auth-back-link">
          {l("← Retour à l'accueil DARIYA","← Back to DARIYA","العودة إلى داريا →")}
        </Link>
      </div>
    </div>
  );
}
