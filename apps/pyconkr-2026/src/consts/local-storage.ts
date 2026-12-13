export const SCHEDULE_LS_PREFIX = 'pyconkr-2026:my-schedule'
export const scheduleStorageKey = (username: string | null): string =>
  username ? `${SCHEDULE_LS_PREFIX}:${username}` : `${SCHEDULE_LS_PREFIX}:__anon__`
