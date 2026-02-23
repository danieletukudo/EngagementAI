import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import api from './api';

const socket = io('http://127.0.0.1:5001', {
  transports: ['websocket'],
  withCredentials: true
});

function Attendance() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Disconnected');
  const streamIntervalRef = useRef(null);

  useEffect(() => {
    socket.on('connect', () => setStatus('Connected'));
    socket.on('disconnect', () => setStatus('Disconnected'));

    socket.on('attendance_result', (data) => {
      if (data.results) {
        data.results.forEach(result => {
          if (result.name !== 'Unknown') {
            setLogs(prev => {
              const newLogs = [result, ...prev];
              return newLogs.slice(0, 10);
            });
          }
        });
      }
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('attendance_result');
      stopStream();
    };
  }, []);

  const startStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsStreaming(true);

      streamIntervalRef.current = setInterval(() => {
        if (videoRef.current && canvasRef.current && socket.connected) {
          const context = canvasRef.current.getContext('2d');
          context.drawImage(videoRef.current, 0, 0, 640, 480);
          const dataURL = canvasRef.current.toDataURL('image/jpeg', 0.5);
          socket.emit('process_frame', dataURL);
        }
      }, 500); // 2 FPS

    } catch (err) {
      console.error("Error accessing webcam", err);
      alert("Could not access webcam");
    }
  };

  const stopStream = () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  return (
    <div className="container text-center mt-4">
      <h2>Live Attendance</h2>
      <div className={`badge bg-${status === 'Connected' ? 'success' : 'danger'} mb-3`}>
        {status}
      </div>
      
      <div className="d-flex justify-content-center mb-3">
        <div className="position-relative" style={{ width: '640px', height: '480px', backgroundColor: '#000', borderRadius: '8px', overflow: 'hidden' }}>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            width="640" 
            height="480" 
            style={{ objectFit: 'cover' }}
          ></video>
          <canvas ref={canvasRef} width="640" height="480" style={{ display: 'none' }}></canvas>
        </div>
      </div>

      <div className="mb-4">
        {!isStreaming ? (
          <button className="btn btn-success btn-lg px-5" onClick={startStream}>Start Camera</button>
        ) : (
          <button className="btn btn-danger btn-lg px-5" onClick={stopStream}>Stop Camera</button>
        )}
      </div>

      <div className="text-start">
        <h4>Recent Detections</h4>
        <div className="list-group">
          {logs.length === 0 && <div className="list-group-item text-muted">No detections yet...</div>}
          {logs.map((log, index) => (
            <div key={index} className="list-group-item d-flex justify-content-between align-items-center">
              <div>
                <strong>{log.name}</strong>
                <br/>
                <small className="text-muted">Confidence: {log.confidence}%</small>
              </div>
              <span className={`badge bg-${log.status === 'Checked In' ? 'success' : 'secondary'}`}>
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Attendance;
