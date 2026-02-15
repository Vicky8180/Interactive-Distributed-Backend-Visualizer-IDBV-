import React from 'react';
import './ArchitectureDiagram.css';

function ArchitectureDiagram({ metrics }) {
  const getActivityLevel = (value) => {
    if (!value || value === 0) return 'inactive';
    if (value < 10) return 'low';
    if (value < 50) return 'medium';
    return 'high';
  };

  return (
    <div className="architecture-diagram panel">
      <h2>System Architecture</h2>

      <div className="diagram-container">
        <div className="component api-gateway">
          <div className={`node ${getActivityLevel(metrics?.requests)}`}>
            <span className="node-label">API Gateway</span>
            <span className="node-value">{metrics?.requests || 0} req/s</span>
          </div>
        </div>

        <div className="component app-service">
          <div className={`node ${getActivityLevel(metrics?.transactions?.success)}`}>
            <span className="node-label">App Service</span>
            <span className="node-value">{metrics?.transactions?.success || 0} txn</span>
          </div>
        </div>

        <div className="component cache">
          <div className={`node ${metrics?.cache?.hitRatio > 50 ? 'high' : 'low'}`}>
            <span className="node-label">Cache</span>
            <span className="node-value">{metrics?.cache?.hitRatio || 0}% hit</span>
          </div>
        </div>

        <div className="component queue">
          <div className={`node ${getActivityLevel(metrics?.queue?.length)}`}>
            <span className="node-label">Queue</span>
            <span className="node-value">{metrics?.queue?.length || 0} jobs</span>
          </div>
        </div>

        <div className="component database">
          <div className={`node ${getActivityLevel(metrics?.database?.connections)}`}>
            <span className="node-label">Database</span>
            <span className="node-value">{metrics?.database?.connections || 0} conn</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ArchitectureDiagram;
