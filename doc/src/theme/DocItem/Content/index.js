import React, { Suspense, lazy } from 'react';
import ContentOriginal from '@theme-original/DocItem/Content';
import { useInstructor } from '@site/src/context/InstructorContext';

const InstructorSlideBar = lazy(() => import('@site/src/components/InstructorSlideBar'));

export default function DocItemContentWrapper(props) {
  const { isInstructor } = useInstructor();

  return (
    <>
      {isInstructor === true && (
        <Suspense fallback={null}>
          <InstructorSlideBar />
        </Suspense>
      )}
      <ContentOriginal {...props} />
    </>
  );
}
