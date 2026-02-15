import React, { useState } from 'react';
import axios from 'axios';
import './TrafficControl.css';

function TrafficControl() {
  const [rps, setRps] = useState(100);
  const [concurrentUsers, setConcurrentUsers] = useState(50);
  const [duration, setDuration] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState(null);

  const startLoad = async () => {
    try {
      const response = await axios.post('http://localhost:3002/load/start', {
        rps,
        concurrentUsers,
        duration,
      });
      setIsRunning(true);
      setStatus({ type: 'success', message: 'Load generation started' });
      console.log('Load started:', response.data);
    } catch (error) {
      setStatus({ type: 'error', message: error.response?.data?.error || 'Failed to start load' });
      console.error('Failed to start load:', error);
    }
  };

  const stopLoad = async () => {
    try {
      const response = await axios.post('http://localhost:3002/load/stop');
      setIsRunning(false);
      setStatus({ type: 'success', message: 'Load generation stopped' });
      console.log('Load stopped:', response.data);
    } catch (error) {
      setStatus({ type: 'error', message: 'Failed to stop load' });
      console.error('Failed to stop load:', error);
    }
  };

  return (
    <div className="traffic-control panel">
      <h2>Traffic Control</h2>

      <div className="control-group">
        <label>
          Requests per Second (RPS)
          <input
            type="number"
            value={rps}
            onChange={(e) => setRps(parseInt(e.target.value))}
            min="1"
            max="10000"
            disabled={isRunning}
          />
        </label>
      </div>

      <div className="control-group">
        <label>
          Concurrent Users
          <input
            type="number"
            value={concurrentUsers}
            onChange={(e) => setConcurrentUsers(parseInt(e.target.value))}
            min="1"
            max="1000"
            disabled={isRunning}
          />
        </label>
      </div>

      <div className="control-group">
        <label>
          Duration (seconds, 0 = infinite)
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            min="0"
            max="3600"
            disabled={isRunning}
          />
        </label>
      </div>

      <div className="button-group">
        <button className="btn btn-primary" onClick={startLoad} disabled={isRunning}>
          Start Load
        </button>
        <button className="btn btn-danger" onClick={stopLoad} disabled={!isRunning}>
          Stop Load
        </button>
      </div>

      {status && (
        <div className={`status-message ${status.type}`}>
          {status.message}
        </div>
      )}
    </div>
  );
}

export default TrafficControl;
