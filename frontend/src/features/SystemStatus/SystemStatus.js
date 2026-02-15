import React from 'react';
import './SystemStatus.css';

function SystemStatus({ config }) {
  if (!config) {
    return (
      <div className="system-status panel">
        <h2>System Configuration</h2>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="system-status panel">
      <h2>System Configuration</h2>

      <div className="config-list">
        <div className="config-item">
          <span className="config-label">Cache</span>
          <span className={`config-badge ${config.cacheEnabled ? 'enabled' : 'disabled'}`}>
            {config.cacheEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div className="config-item">
          <span className="config-label">Queue</span>
          <span className={`config-badge ${config.queueEnabled ? 'enabled' : 'disabled'}`}>
            {config.queueEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div className="config-item">
          <span className="config-label">Sharding</span>
          <span className={`config-badge ${config.shardingEnabled ? 'enabled' : 'disabled'}`}>
            {config.shardingEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div className="config-item">
          <span className="config-label">Replication</span>
          <span className={`config-badge ${config.replicationEnabled ? 'enabled' : 'disabled'}`}>
            {config.replicationEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default SystemStatus;
