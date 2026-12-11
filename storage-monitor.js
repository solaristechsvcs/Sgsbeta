const fs = require('node:fs/promises');
async function storageStatus(directory, options = {}) {
  const s = await fs.statfs(directory, { bigint: true });
  const total = Number(s.blocks * s.bsize);
  const available = Number(s.bavail * s.bsize);
  const used = Number((s.blocks - s.bfree) * s.bsize);
  const quota = Number(options.quotaBytes || 0);
  const accounted = Number(options.accountedBytes);
  const quotaKnown = quota > 0 && Number.isFinite(accounted) && accounted >= 0;
  const capacity = quotaKnown ? Math.min(total, quota) : total;
  const free = quotaKnown ? Math.min(available, Math.max(0, quota - accounted)) : available;
  const percent = capacity ? Math.max(0, Math.min(100, 100 * (1 - free / capacity))) : 100;
  const level = percent >= 95 ? 'urgent' : percent >= 90 ? 'critical' : percent >= 80 ? 'warning' : 'normal';
  return { capacity, available: free, filesystemUsed: used, percent, level, quotaKnown, quotaConfigured: quota > 0 };
}
async function checkUploadSpace(directory, remainingBytes, options = {}) {
  if (!Number.isSafeInteger(remainingBytes) || remainingBytes < 0) throw new Error('Invalid upload size');
  const status = await storageStatus(directory, options);
  const reserve = options.reserveBytes ?? 512 * 1024 * 1024;
  return { ...status, allowed: remainingBytes + reserve <= status.available };
}
module.exports = { storageStatus, checkUploadSpace };
