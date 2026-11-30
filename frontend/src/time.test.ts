import { describe,it,expect } from 'vitest';
import { localInput,toISO,dayKey,hours } from './time';
describe('Vietnam display and input conversion',()=>{
  it('keeps a night shift on the correct local day',()=>{expect(dayKey('2030-01-06T18:00:00Z')).toBe('2030-01-07');expect(localInput('2030-01-06T18:00:00Z')).toBe('2030-01-07T01:00');});
  it('round trips a local minute without the host timezone',()=>{expect(toISO('2030-01-07T01:00')).toBe('2030-01-06T18:00:00.000Z');expect(localInput(toISO('2030-01-07T01:00'))).toBe('2030-01-07T01:00');});
  it('uses minutes as source of truth',()=>{expect(hours(90)).toBe('1,5');});
});
