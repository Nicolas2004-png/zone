import { activeMention, applyMention, splitMentions } from '@/utils/mentions';

describe('menciones', () => {
  it('detecta @usuarios y quita el punto final', () => {
    const p = splitMentions('hola @Ana_01. mira a @bob.x y a@no');
    expect(p.filter((x) => x.mention).map((x) => x.mention)).toEqual(['ana_01', 'bob.x']);
    expect(p.map((x) => x.text).join('')).toBe('hola @Ana_01. mira a @bob.x y a@no');
  });
  it('ignora nombres cortos', () => {
    expect(splitMentions('@ab hola').some((x) => x.mention)).toBe(false);
  });
  it('autocompletado', () => {
    expect(activeMention('hola @ma')).toBe('ma');
    expect(activeMention('hola @')).toBe('');
    expect(activeMention('hola @ma ya')).toBeNull();
    expect(applyMention('hola @ma', 'maria')).toBe('hola @maria ');
  });
});
