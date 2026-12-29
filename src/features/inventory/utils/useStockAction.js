import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useToast } from '../../../shared/components/ui/Toast.jsx';

/** Runs one save at a time, refreshes the lists named by `keys` and shows what happened. */
export function useStockAction(keys) {
  const qc = useQueryClient();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function run(action, message) {
    setSaving(true);
    try {
      const result = await action();
      await Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey })));
      toast.success(message);
      return result ?? true;
    } catch (error) {
      toast.error(error?.response?.data?.message ?? error?.message ?? 'The change could not be saved.');
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { run, saving };
}
