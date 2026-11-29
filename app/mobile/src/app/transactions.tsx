import React from 'react';

import ScreenShell from '@/components/dashboard/ScreenShell';
import TransactionsSection from '@/components/dashboard/TransactionsSection';

export default function TransactionsScreen() {
  return (
    <ScreenShell>
      <TransactionsSection />
    </ScreenShell>
  );
}