'use client';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';


import { useState } from 'react';
import Link from 'next/link';
import { login } from '@/actions/auth';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface LoginFormProps {
  lang: Lang;
  error?: string;
  notice?: string;
  configured: boolean;
}

export function LoginForm({ lang,error, notice, configured }: LoginFormProps) {
  const l=copy(lang);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <div className="auth-shell">

      <div className="auth-card">
        <div className="auth-tabs"><span className="auth-tab active" aria-current="page">{l("Connexion","Sign in","الدخول")}</span><Link href="/signup" className="auth-tab">{l("Créer un compte","Sign up","التسجيل")}</Link></div>

        <div className="auth-card-inner">
          <div className="auth-card-head">

            <h1 className="auth-title">{l("Connexion à votre espace","Sign in to your account","الدخول إلى حسابك")}</h1>
            <p className="auth-subtitle">
              {l("Accédez à vos biens, inspections, devis et comptes rendus en toute sécurité.","Access your properties, inspections, quotes and reports.","تابع عقاراتك والمعاينات وعروض الأسعار والتقارير.")}
            </p>
          </div>

          {error && (
            <div className="auth-alert error" role="alert">
              <span className="auth-alert-icon">!</span>
              <div>
                <strong>{l("Erreur de connexion","Sign-in error","خطأ في الدخول")}</strong>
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
                <p>{l("Veuillez vérifier les variables d'environnement du serveur.","Check the server configuration.","راجع إعدادات الخادم.")}</p>
              </div>
            </div>
          )}

          <form
            action={async (formData: FormData) => {
              setIsSubmitting(true);
              try {
                await login(formData);
              } catch (e) {
                setIsSubmitting(false);
                throw e;
              }
            }}
            className="auth-form"
          >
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="auth-input"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="password" className="auth-label">
                  {l("Mot de passe","Password","كلمة المرور")}
                </label>
                <Link href="/forgot-password" className="auth-forgot-link">
                  {l("Mot de passe oublié ?","Forgot password?","نسيت كلمة المرور؟")}
                </Link>
              </div>
              <div className="auth-input-wrap">
                <Lock size={17} className="auth-input-icon" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input has-action"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-password-toggle"
                  aria-label={showPassword ? l('Masquer','Hide password','إخفاء كلمة المرور') : l('Afficher','Show password','إظهار كلمة المرور')}

                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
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
                  <span>{l("Connexion en cours...","Signing in…","جارٍ الدخول…")}</span>
                </>
              ) : (
                <>
                  <span>{l("Se connecter à mon espace","Sign in","تسجيل الدخول")}</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Footer inside card */}
          <div className="auth-card-footer">
            <p className="auth-switch-text">
              {l("Vous n'avez pas encore d'espace ?","New to DARIYA?","ليس لديك حساب؟")}{' '}
              <Link href="/signup" className="auth-switch-link">
                {l("Créer un compte propriétaire","Create an owner account","إنشاء حساب مالك")}
              </Link>
            </p>
          </div>
        </div>
      </div>


    </div>
  );
}
