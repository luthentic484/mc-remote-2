import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatIstDateTime,
  formatIstFilenameStamp,
  formatIstFromEpoch,
  formatIstTimeFromUtcHm,
  formatIstTimeFromUtcHms,
  formatLogLineToIst,
} from './istTime';

test('formatIstTimeFromUtcHms and Hm shift UTC clocks by +05:30 including midnight rollover', () => {
  assert.equal(formatIstTimeFromUtcHms('[14:22:05]'), '[19:52:05]');
  assert.equal(formatIstTimeFromUtcHms('[21:15:00]'), '[02:45:00]');
  assert.equal(formatIstTimeFromUtcHms('23:40:10', true), '05:10:10 IST');
  assert.equal(formatIstTimeFromUtcHm('21:15', true), '02:45 IST');
  assert.equal(formatIstTimeFromUtcHm('None', true), 'None');
});

test('formatIstDateTime converts ISO, naive UTC, Ledger MM-DD, and offset strings to IST', () => {
  assert.equal(
    formatIstDateTime('2026-12-15 18:30:12', { includeSeconds: true }),
    '2026-12-16 00:00:12 IST',
  );
  assert.equal(
    formatIstDateTime('2026-12-14T18:00:00.000Z', { includeSeconds: false }),
    '2026-12-14 23:30 IST',
  );
  assert.equal(
    formatIstDateTime('2026-12-10 18:42:00 +0000', { includeSeconds: false }),
    '2026-12-11 00:12 IST',
  );
  assert.equal(formatIstDateTime('12-14 19:00'), '12-15 00:30 IST');
  assert.equal(formatIstDateTime('Not yet'), 'Not yet');
  assert.equal(formatIstDateTime('forever'), 'forever');
});

test('formatIstFromEpoch, formatLogLineToIst, and formatIstFilenameStamp render IST consistently', () => {
  const epochUtc = Date.UTC(2026, 11, 15, 20, 0, 0) / 1000;
  assert.equal(formatIstFromEpoch(epochUtc, { includeDate: true }), '12-16 01:30 IST');
  assert.equal(
    formatLogLineToIst('[21:15:00] [Server thread/INFO]: Saved the game'),
    '[02:45:00] [Server thread/INFO]: Saved the game',
  );
  assert.equal(
    formatIstFilenameStamp(new Date(Date.UTC(2026, 11, 15, 23, 45, 5))),
    '2026-12-16_05-15-05',
  );
});
