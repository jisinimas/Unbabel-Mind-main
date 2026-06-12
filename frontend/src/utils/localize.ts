import type { GeneratedResourceArtifact } from '@/types/agentPipeline';
import { translateInterfaceText, type AppLanguage } from '@/utils/interfaceTranslations';

export type LocalizedResourceCard = {
  id: string;
  title: string;
  description: string;
  tags: string[];
};

/**
 * 将界面文案按当前语言本地化。
 */
export const localize = (text: string, language: AppLanguage) => translateInterfaceText(text, language);

/**
 * 批量本地化字符串数组。
 */
export const localizeMany = (texts: string[], language: AppLanguage) =>
  texts.map(text => localize(text, language));

/**
 * 本地化资源卡片（英文模式下翻译中文生成内容）。
 */
export const localizeResourceCard = (card: LocalizedResourceCard, language: AppLanguage): LocalizedResourceCard => {
  if (language === 'zh') return card;

  return {
    ...card,
    title: localize(card.title, language),
    description: localize(card.description, language),
    tags: card.tags.map(tag => localize(tag, language))
  };
};

/**
 * 本地化资源详情 artifact。
 */
export const localizeResourceArtifact = (
  artifact: GeneratedResourceArtifact,
  language: AppLanguage
): GeneratedResourceArtifact => {
  if (language === 'zh') return artifact;

  return {
    ...artifact,
    title: localize(artifact.title, language),
    modality: localize(artifact.modality, language),
    safetyNote: localize(artifact.safetyNote, language),
    markdown: artifact.markdown ? localize(artifact.markdown, language) : artifact.markdown,
    sections: artifact.sections.map(section => ({
      title: localize(section.title, language),
      items: section.items.map(item => localize(item, language))
    }))
  };
};
