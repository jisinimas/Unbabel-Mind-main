'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { loadStoredLearningProfile } from '@/utils/learningProfile';
import { useTestPageTitle } from '@/utils/usePageTitle';

const getSpeakingCoachHref = () => {
  const storedMode = loadStoredLearningProfile().mode;
  const coachMode = storedMode === 'toefl' ? 'toefl' : 'ielts';
  return `/speaking/coach?mode=${coachMode}`;
};

export default function SpeakingPage() {
  useTestPageTitle();

  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    router.replace(getSpeakingCoachHref());
  }, [loading, router, user]);

  return (
    <main className="app-page flex min-h-screen items-center justify-center px-4 text-slate-900">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-slate-950">正在打开 AI 口语陪练</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          旧口语题目入口已升级为陪聊式 AI 训练，系统会自动跳转到雅思或托福口语陪练页。
        </p>
      </section>
    </main>
  );
}
