'use client';

import { useState } from 'react';
import Link from 'next/link';
import { login } from '@/actions/auth';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface LoginFormProps {
  error?: string;
  notice?: string;
  configured: boolean;
}

export function LoginForm({ error, notice, configured }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <div className="auth-shell">
      {/* Brand Header */}
      <div className="auth-brand-header">
        <Link href="/" className="auth-logo-link">
          <span className="auth-logo-star">✦</span>
          <span className="auth-logo-word">
            DARI<span className="auth-logo-mark">Y</span>A
          </span>
        </Link>
        <p className="auth-brand-sub">Votre patrimoine à Tanger, géré en toute confiance</p>
      </div>

      {/* Main Card */}
      <div className="auth-card">
        <div className="auth-card-accent" />

        <div className="auth-card-inner">
          <div className="auth-card-head">
            <span className="auth-eyebrow">ACCÈS SÉCURISÉ</span>
            <h1 className="auth-title">Connexion à votre espace</h1>
            <p className="auth-subtitle">
              Accédez à vos biens, inspections, devis et comptes rendus en toute sécurité.
            </p>
          </div>

          {error && (
            <div className="auth-alert error" role="alert">
              <span className="auth-alert-icon">!</span>
              <div>
                <strong>Erreur de connexion</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          {notice && (
            <div className="auth-alert notice" role="status">
              <CheckCircle2 size={16} className="auth-alert-icon-check" />
              <div>
                <strong>Information</strong>
                <p>{notice}</p>
              </div>
            </div>
          )}

          {!configured && (
            <div className="auth-alert error">
              <span className="auth-alert-icon">!</span>
              <div>
                <strong>Supabase non configuré</strong>
                <p>Veuillez vérifier les variables d&apos;environnement du serveur.</p>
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
                Adresse e-mail
              </label>
              <div className="auth-input-wrap">
                <Mail size={17} className="auth-input-icon" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="nom@exemple.com"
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
                  Mot de passe
                </label>
                <Link href="/forgot-password" className="auth-forgot-link">
                  Mot de passe oublié ?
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
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  tabIndex={-1}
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
                  <span>Connexion en cours...</span>
                </>
              ) : (
                <>
                  <LogIn size={17} />
                  <span>Se connecter à mon espace</span>
                  <ArrowRight size={15} style={{ marginInlineStart: 'auto' }} />
                </>
              )}
            </button>
          </form>

          {/* Footer inside card */}
          <div className="auth-card-footer">
            <p className="auth-switch-text">
              Vous n&apos;avez pas encore d&apos;espace ?{' '}
              <Link href="/signup" className="auth-switch-link">
                Créer un compte propriétaire
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Trust & Security Guarantee */}
      <div className="auth-trust-strip">
        <div className="auth-trust-item">
          <ShieldCheck size={14} className="auth-trust-icon" />
          <span>PostgreSQL Row-Level Security</span>
        </div>
        <div className="auth-trust-item">
          <span className="auth-trust-dot" />
          <span>Authentification Supabase Auth</span>
        </div>
        <div className="auth-trust-item">
          <span className="auth-trust-dot" />
          <span>Tanger, Maroc</span>
        </div>
      </div>

      {/* Return home */}
      <div className="auth-back-link-wrap">
        <Link href="/" className="auth-back-link">
          ← Retour à l&apos;accueil DARIYA
        </Link>
      </div>
    </div>
  );
}
