import React from 'react';

import ScreenShell from '@/components/dashboard/ScreenShell';
import CardManagement from '@/components/dashboard/CardManagement';

export default function CardsScreen() {
  return (
    <ScreenShell>
      <CardManagement />
    </ScreenShell>
  );
}