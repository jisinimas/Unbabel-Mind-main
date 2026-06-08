'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePageTitle } from '@/utils/usePageTitle';
import { ArrowUpRight, Sparkles } from 'lucide-react';

const signupCopy = {
  zh: {
    pageTitle: 'English Atlas · 注册',
    workspaceLabel: '构建学习画像',
    heroTitle: '创建账号，开启你的学习闭环。',
    heroDescription: '一个账号即可保存个性化画像、分考试学习路径，以及四六级、考研英语、雅思和托福的可复用资源包。',
    formTitle: '注册',
    formSubtitle: '为学习工作台创建个人画像。',
    firstName: '名',
    lastName: '姓',
    email: '邮箱',
    password: '密码',
    confirmPassword: '确认密码',
    submit: '创建账号',
    submitting: '创建中...',
    missingFields: '请填写所有信息',
    passwordMismatch: '两次输入的密码不一致',
    passwordTooShort: '密码至少需要 6 个字符',
    registerFailed: '注册失败',
    hasAccount: '已有账号？',
    signIn: '登录'
  },
  en: {
    pageTitle: 'English Atlas · Sign up',
    workspaceLabel: 'build your study profile',
    heroTitle: 'Create your account and start the study loop.',
    heroDescription:
      'One login gives you a personalized profile, mode-specific learning paths, and reusable resource packs for CET-4/6, postgraduate English, IELTS, and TOEFL.',
    formTitle: 'Sign up',
    formSubtitle: 'Create a profile for the learning studio.',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    submit: 'Create account',
    submitting: 'Creating account...',
    missingFields: 'Please fill in all fields',
    passwordMismatch: 'Passwords do not match',
    passwordTooShort: 'Password must be at least 6 characters',
    registerFailed: 'Registration failed',
    hasAccount: 'Already have an account?',
    signIn: 'Sign in'
  }
};

export default function SignUpPage() {
  const { language } = useLanguage();
  const copy = signupCopy[language];
  usePageTitle(copy.pageTitle);

  const router = useRouter();
  const { register } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      setError(copy.missingFields);
      return;
    }
    
    if (password !== confirmPassword) {
      setError(copy.passwordMismatch);
      return;
    }
    
    if (password.length < 6) {
      setError(copy.passwordTooShort);
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      await register({ firstName, lastName, email, password });
      router.push('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : copy.registerFailed;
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
              {['CET-4/6', '考研英语', 'IELTS', 'TOEFL'].map(item => (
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
                <label htmlFor="signup-first-name" className="mb-2 block text-sm font-medium text-slate-700">{copy.firstName}</label>
                <input
                  id="signup-first-name"
                  type="text"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="given-name"
                />
              </div>

              <div>
                <label htmlFor="signup-last-name" className="mb-2 block text-sm font-medium text-slate-700">{copy.lastName}</label>
                <input
                  id="signup-last-name"
                  type="text"
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="family-name"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="mb-2 block text-sm font-medium text-slate-700">{copy.email}</label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="mb-2 block text-sm font-medium text-slate-700">{copy.password}</label>
                <input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label htmlFor="signup-confirm-password" className="mb-2 block text-sm font-medium text-slate-700">{copy.confirmPassword}</label>
                <input
                  id="signup-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-300 focus:bg-white"
                  disabled={loading}
                  autoComplete="new-password"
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
              {copy.hasAccount}{' '}
              <Link href="/login" className="font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4">
                {copy.signIn}
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
