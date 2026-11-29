import { phoneKey, temporaryPassword } from './student-access';

describe('acesso do aluno', () => {
  it('normaliza telefones brasileiros com ou sem máscara e código do país', () => {
    expect(phoneKey('(11) 99000-0001')).toBe('11990000001');
    expect(phoneKey('+55 11 99000-0001')).toBe('11990000001');
    expect(phoneKey('5511990000001')).toBe('11990000001');
    expect(phoneKey('011 99000-0001')).toBe('11990000001');
    expect(phoneKey('(21) 3333-4444')).toBe('2133334444');
  });
  it('recusa telefones sem DDD ou inválidos', () => {
    expect(phoneKey('99000-0001')).toBeNull();
    expect(phoneKey('')).toBeNull();
    expect(phoneKey(null)).toBeNull();
    expect(phoneKey('123456789012345')).toBeNull();
  });
  it('gera senha provisória legível e diferente a cada vez', () => {
    const generated = new Set(Array.from({ length: 50 }, temporaryPassword));
    expect(generated.size).toBe(50);
    for (const value of generated) expect(value).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
  });
});
