import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import api from './api';

// Connect to backend
const socket = io('http://127.0.0.1:5001', {
  transports: ['websocket'],
  withCredentials: true
});

function LiveRecognition() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Connecting...');
  const [detections, setDetections] = useState([]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  const navigate = useNavigate();
  const streamIntervalRef = useRef(null);

  useEffect(() => {
    // Check if user registered
    const user = localStorage.getItem('demoUser');
    if (!user) {
      // navigate('/'); 
    }

    socket.on('connect', () => setStatus('System Online'));
    socket.on('disconnect', () => setStatus('Disconnected'));

    socket.on('attendance_result', (data) => {
      if (data.results) {
        setDetections(data.results);
        
        data.results.forEach(result => {
          if (result.name !== 'Unknown') {
            setLogs(prev => {
              if (prev.length > 0 && prev[0].name === result.name && prev[0].timestamp > Date.now() - 2000) {
                return prev;
              }
              const newLog = { ...result, timestamp: Date.now() };
              return [newLog, ...prev].slice(0, 10);
            });
          }
        });
      } else {
        setDetections([]);
      }
    });

    startStream();

    return () => {
      stopStream();
      socket.off('connect');
      socket.off('disconnect');
      socket.off('attendance_result');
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
          const dataURL = canvasRef.current.toDataURL('image/jpeg', 0.6);
          socket.emit('process_frame', dataURL);
        }
      }, 200); 

    } catch (err) {
      console.error("Error accessing webcam", err);
      setStatus("Camera Error");
    }
  };

  const stopStream = () => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setIsStreaming(false);
  };

  const handleEndSession = async () => {
    stopStream();
    
    // Check if we have a stored email from registration
    const storedEmail = localStorage.getItem('sessionAdminEmail');
    
    if (storedEmail) {
      // Automatically send report
      setSendingReport(true);
      // Show a toast or temporary status instead of modal
      const originalStatus = status;
      setStatus(`Sending report to ${storedEmail}...`);
      
      try {
        await api.post('/api/demo/end_session', { email: storedEmail });
        alert(`Session ended. Report sent to ${storedEmail}`);
        navigate('/');
      } catch (error) {
        console.error("Failed to send report", error);
        alert("Failed to send report automatically. Please try manually.");
        setEmail(storedEmail); // Pre-fill for manual retry
        setShowEmailModal(true);
      } finally {
        setSendingReport(false);
        setStatus(originalStatus);
      }
    } else {
      // Fallback to manual entry if no email stored
      setShowEmailModal(true);
    }
  };

  const sendReport = async () => {
    if (!email) return alert("Please enter an email address");
    
    setSendingReport(true);
    try {
      await api.post('/api/demo/end_session', { email });
      alert("Report sent successfully! Check your inbox.");
      navigate('/');
    } catch (error) {
      console.error("Failed to send report", error);
      alert("Failed to send report. Please try again.");
    } finally {
      setSendingReport(false);
    }
  };

  return (
    <div className="min-h-screen p-6 flex flex-col items-center relative overflow-hidden">
       {/* Background Elements */}
       <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[120px]"></div>
      </div>

      <header className="w-full max-w-6xl flex justify-between items-center mb-8 glass-panel p-4">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${status === 'System Online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
          <h1 className="text-xl font-bold text-white">Live Intelligence Feed</h1>
        </div>
        <button 
          onClick={handleEndSession} 
          className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-lg shadow-red-500/20"
        >
          End Session & Report
        </button>
      </header>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Video Feed Section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="video-container relative group">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <canvas ref={canvasRef} width="640" height="480" className="hidden" />
            
            {/* Overlay Layer for Bounding Boxes */}
            <div className="absolute inset-0 pointer-events-none">
              {detections.map((det, idx) => {
                if (!det.location) return null;
                const [top, right, bottom, left] = det.location;
                // Calculate percentages for responsive overlay
                const style = {
                  top: `${(top / 480) * 100}%`,
                  left: `${(left / 640) * 100}%`,
                  width: `${((right - left) / 640) * 100}%`,
                  height: `${((bottom - top) / 480) * 100}%`,
                };
                
                const isKnown = det.name !== 'Unknown';
                
                return (
                  <div key={idx} style={style} className={`absolute border-2 transition-all duration-200 ${isKnown ? 'border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.5)]' : 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]'}`}>
                    <div className={`absolute -top-8 left-0 px-3 py-1 text-xs font-bold rounded-t-lg ${isKnown ? 'bg-green-500' : 'bg-red-500'} text-white whitespace-nowrap flex items-center gap-2`}>
                      {det.name}
                      {isKnown && <span className="bg-white/20 px-1.5 rounded text-[10px]">{det.confidence}%</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scanning Grid Effect */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_2px,3px_100%] pointer-events-none opacity-20"></div>
          </div>
        </div>

        {/* Sidebar / Logs */}
        <div className="lg:col-span-1 space-y-4">
          <div className="glass-panel h-full p-6 flex flex-col">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Recent Activity
            </h3>
            
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {logs.length === 0 ? (
                <div className="text-center text-gray-500 py-10">
                  Waiting for detections...
                </div>
              ) : (
                logs.map((log, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-3 flex items-center justify-between animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-sm font-bold">
                        {log.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{log.name}</p>
                        <p className="text-xs text-gray-400">{new Date(log.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${log.status === 'Checked In' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                      {log.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel max-w-md w-full p-6 animate-fadeIn">
            <h3 className="text-xl font-bold mb-4">Send Attendance Report</h3>
            <p className="text-gray-400 mb-6">Enter your email to receive the list of present members and photos of absent ones.</p>
            
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="input-field mb-6"
              autoFocus
            />
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowEmailModal(false)}
                className="flex-1 px-4 py-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={sendReport}
                disabled={sendingReport}
                className="flex-1 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-medium transition-colors disabled:opacity-50"
              >
                {sendingReport ? 'Sending...' : 'Send Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LiveRecognition;
