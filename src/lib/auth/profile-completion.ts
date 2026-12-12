import type { Profile } from '@/types';

export function hasRequiredProfilePhone(profile: Pick<Profile, 'phone_number'> | null | undefined) {
  return Boolean(profile?.phone_number?.trim());
}
