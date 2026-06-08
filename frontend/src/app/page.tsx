'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  GraduationCap,
  Headphones,
  Layers3,
  Route,
  ShieldCheck,
  Sparkles,
  Target
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { agentStages, examTracks, getResourceTypesForMode, getTrackByMode, trackBlueprints } from '@/data/englishLearning';
import type { ExamModeId } from '@/types/learning';

const modeIcons: Record<ExamModeId, typeof GraduationCap> = {
  cet4: BookOpen,
  cet6: FileText,
  postgrad: GraduationCap,
  ielts: Target,
  toefl: Headphones
};

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<ExamModeId>('cet4');
  const visibleResourceTypes = useMemo(() => getResourceTypesForMode(selectedMode), [selectedMode]);
  const heroFacts = useMemo(
    () => [
      { label: 'Exam modes', value: String(examTracks.length) },
      { label: 'Resource types', value: String(visibleResourceTypes.length) },
      { label: 'Profile dimensions', value: '6' },
      { label: 'Agent stages', value: '6' }
    ],
    [visibleResourceTypes.length]
  );

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [loading, router, user]);

  const activeTrack = useMemo(() => getTrackByMode(selectedMode), [selectedMode]);

  const blueprint = trackBlueprints[selectedMode];

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-950">English Atlas</p>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">
                CET-4/6, postgraduate English, IELTS, TOEFL learning workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Create account
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <section className="py-10 lg:py-12">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-7">
              <div className="space-y-4">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">Personalized English prep</p>
                <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-slate-950 md:text-5xl">
                  One workspace for CET-4/6, postgraduate English, IELTS, and TOEFL.
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-slate-600">
                  Build a six-dimensional learning profile, let multiple AI agents diagnose gaps, and generate tailored resources that match each exam structure.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Open learning studio
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
                >
                  Build profile
                  <Route className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {heroFacts.map(stat => (
                  <div key={stat.label} className="rounded-lg border border-slate-200 bg-white p-4">
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">{stat.label}</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-950">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Live preview</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-950">{blueprint.headline}</h2>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-normal text-slate-600">
                  {activeTrack.chip}
                </div>
              </div>

              <p className="mt-4 text-sm leading-7 text-slate-600">{blueprint.summary}</p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-normal text-slate-500">
                  <Layers3 className="h-4 w-4 text-emerald-600" />
                  Agent loop
                </div>
                <div className="grid gap-3">
                  {agentStages.slice(0, 4).map((agent, index) => (
                    <div
                      key={agent.id}
                      className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-semibold text-slate-700">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-950">{agent.title}</p>
                        <p className="text-sm text-slate-600">{agent.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{blueprint.previewTitle}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {blueprint.previewBullets.map(item => (
                    <div
                      key={item}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-normal text-slate-500">Mode switch</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">Pick the exam track you want to optimize.</h2>
            </div>
            <p className="max-w-2xl text-sm leading-7 text-slate-600">
              The same engine can adapt to university English exams, academic prep, and integrated tasks. Switching a mode reshapes the resources, path, and prompts without changing the product structure.
            </p>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-4">
            {examTracks.map(track => {
              const Icon = modeIcons[track.id];
              const selected = track.id === selectedMode;

              return (
                <button
                  key={track.id}
                  onClick={() => setSelectedMode(track.id)}
                  className={`rounded-lg border p-5 text-left transition ${
                    selected
                      ? 'border-emerald-300 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-lg ${
                          selected ? 'bg-emerald-600 text-white' : 'bg-slate-950 text-white'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-slate-950">{track.name}</p>
                        <p className="text-xs uppercase tracking-normal text-slate-500">{track.chip}</p>
                      </div>
                    </div>
                    <ArrowUpRight className={`h-4 w-4 ${selected ? 'text-emerald-700' : 'text-slate-400'}`} />
                  </div>

                  <p className="mt-4 text-sm leading-7 text-slate-600">{track.subtitle}</p>
                  <p className="mt-3 text-sm font-medium text-slate-800">{track.goal}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {track.focus.slice(0, 3).map(item => (
                      <span
                        key={item}
                        className={`rounded-full border px-3 py-1 text-xs ${
                          selected
                            ? 'border-emerald-200 bg-white text-emerald-700'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="py-12">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {agentStages.map((agent, index) => (
              <div key={agent.id} className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-normal text-slate-500">Agent {index + 1}</p>
                    <h3 className="mt-2 text-xl font-semibold text-slate-950">{agent.title}</h3>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-normal text-slate-600">
                    {agent.role}
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-slate-600">{agent.description}</p>
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">Output</p>
                  <p className="mt-2 text-sm leading-7 text-slate-700">{agent.output}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="pb-16">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">Generated resources</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-950">What the system produces for each student.</h2>
              </div>
              <p className="max-w-2xl text-sm leading-7 text-slate-600">
                Each resource type is tailored to the current track and the profile state. In practice, the system can regenerate these items whenever the learner updates goals or completes a new round of exercises.
              </p>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {visibleResourceTypes.map(resource => (
                <div
                  key={resource.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-5 transition hover:border-slate-300 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">{resource.badge}</p>
                      <h3 className="mt-2 text-xl font-semibold text-slate-950">{resource.title}</h3>
                    </div>
                    <FileText className="h-5 w-5 text-slate-500" />
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-600">{resource.description}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Enter the studio
                <Headphones className="h-4 w-4" />
              </Link>
              <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Profile updates ripple through the full resource pipeline.
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
