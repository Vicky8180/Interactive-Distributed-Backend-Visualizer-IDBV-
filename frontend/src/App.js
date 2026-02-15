import React from 'react';
import './App.css';
import TrafficControl from './features/TrafficControl/TrafficControl';
import MetricsDisplay from './features/MetricsDisplay/MetricsDisplay';
import ArchitectureDiagram from './features/ArchitectureDiagram/ArchitectureDiagram';
import SystemStatus from './features/SystemStatus/SystemStatus';
import useMetrics from './hooks/useMetrics';

function App() {
  const { metrics, isConnected, config } = useMetrics();

  return (
    <div className="app">
      <header className="app-header">
        <h1>Interactive Distributed Backend Visualizer</h1>
        <div className="connection-status">
          <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </header>

      <div className="app-container">
        <div className="sidebar">
          <TrafficControl />
          <SystemStatus config={config} />
        </div>

        <div className="main-content">
          <ArchitectureDiagram metrics={metrics} />
          <MetricsDisplay metrics={metrics} />
        </div>
      </div>
    </div>
  );
}

export default App;
