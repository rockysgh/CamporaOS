'use client';

import { useMemo } from 'react';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { DEFAULT_UNIVERSITY_ID } from '@/lib/constants/campus';
import type { University, User as UserProfile } from '@/types/campus';

export const DEFAULT_UNIVERSITY_META: University = {
  id: DEFAULT_UNIVERSITY_ID,
  name: 'Campora OS',
  shortName: 'Campora OS',
  establishmentYear: '',
  domain: 'camporaos.edu',
  address: '',
  phone: '',
  email: '',
  status: 'Active',
};

export function useActiveCampus() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const profileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: profile, isLoading: isProfileLoading } = useDoc<UserProfile>(profileRef);

  const isSuperAdmin = profile?.role === 'SuperAdmin';
  const isAdmin = profile?.role === 'Admin' || isSuperAdmin;
  const universityId = DEFAULT_UNIVERSITY_ID;

  const universityRef = useMemoFirebase(
    () => doc(firestore, 'universities', universityId),
    [firestore, universityId]
  );
  const { data: universityDoc } = useDoc<University>(universityRef);

  const university = useMemo<University>(() => {
    if (universityDoc) {
      return { ...DEFAULT_UNIVERSITY_META, ...universityDoc, id: universityId };
    }
    return DEFAULT_UNIVERSITY_META;
  }, [universityDoc, universityId]);

  return {
    user,
    profile,
    universityId,
    university,
    isSuperAdmin,
    isAdmin,
    isLoading: isUserLoading || isProfileLoading,
  };
}
