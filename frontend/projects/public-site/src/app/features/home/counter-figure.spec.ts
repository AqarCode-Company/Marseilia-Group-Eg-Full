import { describe, expect, it } from 'vitest';
import { figureInPhrase } from './home.page';

/**
 * The counter above the label has to be the figure the sentence is about. The group's own homepage
 * serves its counters as zeros, so the numbers here are read out of the sentences the office edits:
 * one sentence, one figure, and nothing rendered when the sentence does not say exactly one.
 */
describe('the figure a counter sentence states', () => {
  it('reads an Arabic-Indic figure', () => {
    expect(figureInPhrase('أكثر من ٢٠ عاماً في الاستثمار والتطوير العقاري')).toBe(20);
  });

  it('reads a Latin figure', () => {
    expect(figureInPhrase('More than 20 years in real estate investment')).toBe(20);
  });

  it('returns nothing when the sentence states no figure', () => {
    expect(figureInPhrase('خبرة طويلة في التطوير العقاري')).toBe(0);
    expect(figureInPhrase(null)).toBe(0);
  });

  it('refuses to choose between two figures', () => {
    // "since 2008, more than 20 years": picking the first would put 2008 over a label about years.
    expect(figureInPhrase('منذ 2008، أكثر من 20 عاماً في التطوير')).toBe(0);
    expect(figureInPhrase('أكثر من ٢٠ عاماً و٣ مدن')).toBe(0);
  });
});
