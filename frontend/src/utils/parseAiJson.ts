import { parseAiJson as parseAiJsonValue, stripCodeFences as stripCodeFencesValue } from './parseAiJson.mjs';

export const stripCodeFences = (value: string) => stripCodeFencesValue(value);

export const parseAiJson = <T = unknown>(value: string): T => parseAiJsonValue(value) as T;
