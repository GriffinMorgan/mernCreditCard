import React from 'react';
import { ScrollView } from 'react-native';

import { Chip } from './Ui';

export type Dir = 'asc' | 'desc';

export function SortBar({
  options,
  field,
  dir,
  onPress,
}: {
  options: { field: string; label: string }[];
  field: string;
  dir: Dir;
  onPress: (f: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => (
        <Chip
          key={o.field}
          label={o.label + (field === o.field ? (dir === 'asc' ? ' ↑' : ' ↓') : '')}
          selected={field === o.field}
          onPress={() => onPress(o.field)}
        />
      ))}
    </ScrollView>
  );
}