import React, { useState } from 'react';
import { PlaygroundChat } from './PlaygroundChat';
import './Styles/PlaygroundChat.css';

export const PlaygroundView: React.FC = () => {
  const [groundedContext, setGroundedContext] = useState<string>(
    'In its latest monetary policy review, the Reserve Bank of India maintained the benchmark repo rate at 6.50%.'
  );
  const [showContextDrawer, setShowContextDrawer] = useState<boolean>(false);

  return (
    <div style={{ marginTop: '20px' }}>
      <PlaygroundChat
        groundedContext={groundedContext}
        setGroundedContext={setGroundedContext}
        showContextDrawer={showContextDrawer}
        setShowContextDrawer={setShowContextDrawer}
      />
    </div>
  );
};
