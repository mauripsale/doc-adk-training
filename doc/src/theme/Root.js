import React from 'react';
import { ProgressProvider } from '@site/src/context/ProgressContext';
import { InstructorProvider } from '@site/src/context/InstructorContext';

export default function Root({ children }) {
  return (
    <ProgressProvider>
      <InstructorProvider>
        {children}
      </InstructorProvider>
    </ProgressProvider>
  );
}
