import React from 'react';
import './MetricsDisplay.css';

function MetricsDisplay({ metrics }) {
  if (!metrics) {
    return (
      <div className="metrics-display panel">
        <h2>System Metrics</h2>
        <p>Waiting for metrics...</p>
      </div>
    );
  }

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '0';
    return num.toLocaleString();
  };

  return (
    <div className="metrics-display panel">
      <h2>System Metrics</h2>

      <div className="metrics-grid">
        <div className="metric-card">
          <h3>Requests</h3>
          <div className="metric-value">{formatNumber(metrics.requests)}</div>
          <div className="metric-label">Total Requests</div>
        </div>

        <div className="metric-card">
          <h3>Latency</h3>
          <div className="metric-value">{formatNumber(metrics.latency)}ms</div>
          <div className="metric-label">Avg Response Time</div>
        </div>

        <div className="metric-card">
          <h3>Transactions</h3>
          <div className="metric-value success">{formatNumber(metrics.transactions?.success)}</div>
          <div className="metric-value error">{formatNumber(metrics.transactions?.failure)}</div>
          <div className="metric-label">Success / Failed</div>
        </div>

        <div className="metric-card">
          <h3>Cache</h3>
          <div className="metric-value">{metrics.cache?.hitRatio}%</div>
          <div className="metric-label">Hit Ratio</div>
          <div className="metric-sublabel">
            {formatNumber(metrics.cache?.hits)} hits / {formatNumber(metrics.cache?.misses)} misses
          </div>
        </div>

        <div className="metric-card">
          <h3>Queue</h3>
          <div className="metric-value">{formatNumber(metrics.queue?.length)}</div>
          <div className="metric-label">Pending Jobs</div>
          <div className="metric-sublabel">
            {formatNumber(metrics.queue?.jobsProcessed)} processed
          </div>
        </div>

        <div className="metric-card">
          <h3>Database</h3>
          <div className="metric-value">{formatNumber(metrics.database?.connections)}</div>
          <div className="metric-label">Active Connections</div>
        </div>

        <div className="metric-card">
          <h3>Lock Conflicts</h3>
          <div className="metric-value">{formatNumber(metrics.locks?.conflicts)}</div>
          <div className="metric-label">Total Conflicts</div>
        </div>

        <div className="metric-card">
          <h3>Load Generator</h3>
          <div className="metric-value success">{formatNumber(metrics.loadGenerator?.success)}</div>
          <div className="metric-value error">{formatNumber(metrics.loadGenerator?.failure)}</div>
          <div className="metric-label">Success / Failed</div>
        </div>
      </div>
    </div>
  );
}

export default MetricsDisplay;
