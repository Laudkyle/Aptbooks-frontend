import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';

import { Button } from '../components/ui/Button.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { downloadCsv } from '../utils/csv.js';

/** Downloads every record that matches the list's search and filters, not only the page on screen. */
export function ListExportButton({ filename, columns, readAll, disabled }) {
  const toast = useToast();
  const exportList = useMutation({
    mutationFn: readAll,
    // Nothing is saved on the server, so no list needs to be read again.
    meta: { readsOnly: true },
    onSuccess: (rows) => downloadCsv(filename, columns, rows),
    onError: (error) => toast.error(error?.message ?? 'The list could not be exported.')
  });
  return (
    <Button leftIcon={Download} variant="outline" className="border-gray-300" onClick={() => exportList.mutate()} loading={exportList.isPending} disabled={disabled}>
      Export
    </Button>
  );
}
