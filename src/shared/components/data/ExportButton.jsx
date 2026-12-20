import React from 'react';
import { Download } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

export function ExportButton({ children = 'Export', onClick, disabled }) {
  return (
    <Button variant="secondary" leftIcon={Download} onClick={onClick} disabled={disabled}>
      {children}
    </Button>
  );
}
