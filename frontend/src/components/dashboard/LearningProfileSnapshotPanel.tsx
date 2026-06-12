'use client';

import { ArrowUpRight } from 'lucide-react';
import { FastLink } from '@/components/ui/FastLink';
import type { LearningProfile } from '@/types/learning';
import type { getLearningDimensionsForMode } from '@/data/englishLearning';
import { localize } from '@/utils/localize';

type LearningDimensionDefinition = ReturnType<typeof getLearningDimensionsForMode>[number];

type LearningProfileSnapshotPanelProps = {
  language: 'zh' | 'en';
  profile: LearningProfile;
  modeLearningDimensions: LearningDimensionDefinition[];
};

/**
 * 六维学习画像完整展示面板。
 */
export function LearningProfileSnapshotPanel({
  language,
  profile,
  modeLearningDimensions
}: LearningProfileSnapshotPanelProps) {
  const copy =
    language === 'zh'
      ? {
          eyebrow: '画像快照',
          title: '六维学习画像',
          edit: '编辑画像',
          strengths: '优势',
          weakSpots: '薄弱项',
          preferences: '学习偏好'
        }
      : {
          eyebrow: 'Profile snapshot',
          title: 'Six-dimensional learning profile',
          edit: 'Edit profile',
          strengths: 'Strengths',
          weakSpots: 'Weak spots',
          preferences: 'Preferences'
        };

  return (
    <section className="mt-5 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
        </div>
        <FastLink
          href="/profile"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
        >
          {copy.edit}
          <ArrowUpRight className="h-4 w-4" />
        </FastLink>
      </div>

      <div className="mt-5 space-y-4">
        {modeLearningDimensions.map(dimension => {
          const value = profile.dimensions[dimension.key];
          return (
            <div key={dimension.key} className="space-y-2">
              <div className="flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{localize(dimension.label, language)}</p>
                  <p className="text-xs text-slate-500">{localize(dimension.hint, language)}</p>
                </div>
                <span className="text-sm font-semibold text-slate-950">{value}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    value >= 75 ? 'bg-emerald-500' : value >= 60 ? 'bg-sky-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-normal text-slate-500">{copy.strengths}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.strengths.map(item => (
            <span key={item} className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs text-emerald-700">
              {localize(item, language)}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-normal text-slate-500">{copy.weakSpots}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.weaknesses.map(item => (
            <span key={item} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs text-amber-700">
              {localize(item, language)}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs uppercase tracking-normal text-slate-500">{copy.preferences}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.learningPreferences.map(item => (
            <span key={item} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
              {localize(item, language)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
