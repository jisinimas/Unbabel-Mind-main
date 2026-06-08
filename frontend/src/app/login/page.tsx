'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';
import { ArrowUpRight, Sparkles } from 'lucide-react';

const loginCopy = {
  zh: {
    pageTitle: 'English Atlas · 登录',
    workspaceLabel: '个性化学习工作台',
    heroTitle: '登录并继续你的学习闭环。',
    heroDescription: '把考试模式、学习画像和生成资源放在同一处。四六级、考研英语、雅思和托福共用同一个学习工作台。',
    badges: ['画像同步', '模式切换', '资源包'],
    formTitle: '登录',
    formSubtitle: '使用账号进入学习工作台。',
    emailLabel: '邮箱',
    emailPlaceholder: '请输入邮箱',
    passwordLabel: '密码',
    passwordPlaceholder: '请输入密码',
    submit: '登录',
    submitting: '登录中...',
    missingFields: '请填写邮箱和密码',
    loginFailed: '登录失败',
    noAccount: '还没有账号？',
    createOne: '创建账号'
  },
  en: {
    pageTitle: 'English Atlas · Sign in',
    workspaceLabel: 'personalized study workspace',
    heroTitle: 'Sign in and continue your learning loop.',
    heroDescription:
      'Keep your exam mode, learning profile, and generated resources in one place. CET-4/6, postgraduate English, IELTS, and TOEFL all share the same studio.',
    badges: ['Profile sync', 'Mode switch', 'Resource pack'],
    formTitle: 'Sign in',
    formSubtitle: 'Use your account to open the learning studio.',
    emailLabel: 'Email',
    emailPlaceholder: 'name@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: '••••••••',
    submit: 'Sign in',
    submitting: 'Signing in...',
    missingFields: 'Please fill in all fields',
    loginFailed: 'Login failed',
    noAccount: "Don't have an account?",
    createOne: 'Create one'
  }
};

export default function LoginPage() {
  const { language } = useLanguage();
  const copy = loginCopy[language];
  usePageTitle(copy.pageTitle);

  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    if (!email || !password) {
      setError(copy.missingFields);
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : copy.loginFailed;
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-6 py-12">
        <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-lg border border-slate-200 bg-white p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-950 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-semibold text-slate-950">English Atlas</p>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.workspaceLabel}</p>
              </div>
            </div>
            <h1 className="mt-8 text-4xl font-semibold leading-tight text-slate-950">{copy.heroTitle}</h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">{copy.heroDescription}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {copy.badges.map(item => (
                <span key={item} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600">
                  {item}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-8">
            <h2 className="text-3xl font-semibold text-slate-950">{copy.formTitle}</h2>
            <p className="mt-2 text-sm text-slate-600">{copy.formSubtitle}</p>
        
            {error && (
              <div className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="login-email" className="mb-2 block text-sm font-medium text-slate-700">{copy.emailLabel}</label>
                <input
                  id="login-email"
                  type="email"
                  placeholder={copy.emailPlaceholder}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="mb-2 block text-sm font-medium text-slate-700">{copy.passwordLabel}</label>
                <input
                  id="login-password"
                  type="password"
                  placeholder={copy.passwordPlaceholder}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? copy.submitting : copy.submit}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-600">
              {copy.noAccount}{' '}
              <Link href="/signup" className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
                {copy.createOne}
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
