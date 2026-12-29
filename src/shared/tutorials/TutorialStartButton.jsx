import React from 'react';
import { Play } from 'lucide-react';

import { Button } from '../components/ui/Button.jsx';
import { usePermissions } from '../hooks/usePermissions.js';
import { startTutorial } from './startTutorial.js';

/** Starts a tutorial. Hidden when the user cannot open the pages it shows. */
export function TutorialStartButton({ tutorial, children = 'Show me how', ...props }) {
  const { can } = usePermissions();
  if (!tutorial.permissions.every(can)) return null;
  return <Button leftIcon={Play} {...props} onClick={() => startTutorial(tutorial.id, can)}>{children}</Button>;
}
