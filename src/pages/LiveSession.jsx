import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { Camera, StopCircle, Mail, Activity, User, Wifi, Calendar, Upload, Video, FileVideo, Terminal } from 'lucide-react';
import api from '../api';
import Layout from '../components/Layout';

const socket = io('http://127.0.0.1:5001', {
  transports: ['websocket'],
  withCredentials: true
});

export default function LiveSession() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Initializing...');
  const [detections, setDetections] = useState([]);
  
  const [mode, setMode] = useState('camera');
  const [videoFile, setVideoFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  
  const [showDateModal, setShowDateModal] = useState(true);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  
  const navigate = useNavigate();
  const streamIntervalRef = useRef(null);

  useEffect(() => {
    socket.on('connect', () => setStatus('System Ready'));
    socket.on('disconnect', () => setStatus('Disconnected'));

    socket.on('attendance_result', (data) => {
      if (data.results) {
        setDetections(data.results);
        data.results.forEach(result => {
          if (result.name !== 'Unknown') {
            setLogs(prev => {
              if (prev.length > 0 && prev[0].name === result.name && prev[0].timestamp > Date.now() - 5000) {
                return prev;
              }
              const newLog = { ...result, timestamp: Date.now() };
              return [newLog, ...prev].slice(0, 50);
            });
          }
        });
      } else {
        setDetections([]);
      }
    });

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
      setStatus('Streaming Active');

      streamIntervalRef.current = setInterval(() => {
        if (videoRef.current && canvasRef.current && socket.connected) {
          const context = canvasRef.current.getContext('2d');
          context.drawImage(videoRef.current, 0, 0, 640, 480);
          const dataURL = canvasRef.current.toDataURL('image/jpeg', 0.6);
          socket.emit('process_frame', { image: dataURL, date: sessionDate });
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
    setStatus('System Ready');
  };

  const handleEndSession = async () => {
    stopStream();
    const storedEmail = localStorage.getItem('sessionAdminEmail');
    
    if (storedEmail) {
      setSendingReport(true);
      setStatus(`Generating Report...`);
      
      try {
        await api.post('/api/demo/end_session', { email: storedEmail, date: sessionDate });
        alert(`Session ended. Report sent to ${storedEmail}`);
        navigate('/dashboard');
      } catch (error) {
        console.error("Failed to send report", error);
        setEmail(storedEmail);
        setShowEmailModal(true);
      } finally {
        setSendingReport(false);
        setStatus('System Ready');
      }
    } else {
      setShowEmailModal(true);
    }
  };

  const sendReport = async () => {
    if (!email) return alert("Please enter an email address");
    setSendingReport(true);
    try {
      await api.post('/api/demo/end_session', { email, date: sessionDate });
      alert("Report sent successfully!");
      navigate('/dashboard');
    } catch (error) {
      alert("Failed to send report.");
    } finally {
      setSendingReport(false);
    }
  };

  const handleVideoUpload = async () => {
    if (!videoFile) return alert("Please select a video file");
    
    const storedEmail = localStorage.getItem('sessionAdminEmail') || email;
    if (!storedEmail) {
      setShowEmailModal(true);
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('email', storedEmail);
    formData.append('date', sessionDate);

    try {
      const response = await api.post('/api/demo/process_video', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert(`Video processed successfully!\nPresent: ${response.data.present}\nAbsent: ${response.data.absent}`);
      navigate('/dashboard');
    } catch (error) {
      console.error("Video processing failed", error);
      alert("Failed to process video. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDateConfirm = () => {
    if (!sessionDate) return alert("Please select a date");
    setShowDateModal(false);
  };

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-100px)] gap-4">
        {/* Toolbar */}
        <div className="flex items-center justify-between bg-card border border-border p-2 rounded-lg shadow-sm">
          <div className="flex gap-2">
            <button 
              onClick={() => setMode('camera')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'camera' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-muted-foreground'}`}
            >
              <div className="flex items-center gap-2">
                <Camera size={16} /> Live Feed
              </div>
            </button>
            <button 
              onClick={() => setMode('upload')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'upload' ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-muted-foreground'}`}
            >
              <div className="flex items-center gap-2">
                <Upload size={16} /> Batch Upload
              </div>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-md border border-border">
              <Calendar size={14} className="text-muted-foreground" />
              <span className="text-xs font-mono">{sessionDate}</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-md border border-border">
              <div className={`w-2 h-2 rounded-full ${status.includes('Active') ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <span className="text-xs font-mono uppercase">{status}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
          {/* Main Viewport */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="flex-1 bg-black rounded-lg border border-border relative overflow-hidden flex items-center justify-center group">
              {mode === 'camera' ? (
                <>
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline
                    muted
                    className="w-full h-full object-contain"
                  />
                  <canvas ref={canvasRef} width="640" height="480" className="hidden" />
                  
                  {/* Bounding Boxes */}
                  <div className="absolute inset-0 pointer-events-none">
                    {detections.map((det, idx) => {
                      if (!det.location) return null;
                      const [top, right, bottom, left] = det.location;
                      const style = {
                        top: `${(top / 480) * 100}%`,
                        left: `${(left / 640) * 100}%`,
                        width: `${((right - left) / 640) * 100}%`,
                        height: `${((bottom - top) / 480) * 100}%`,
                      };
                      const isKnown = det.name !== 'Unknown';
                      return (
                        <div key={idx} style={style} className={`absolute border-2 transition-all duration-100 ${isKnown ? 'border-emerald-500' : 'border-rose-500'}`}>
                          <div className={`absolute -top-6 left-0 px-2 py-0.5 text-[10px] font-mono font-bold ${isKnown ? 'bg-emerald-500' : 'bg-rose-500'} text-black`}>
                            {det.name} {isKnown && `[${det.confidence}%]`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Grid Lines */}
                  <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[size:50px_50px]" />
                </>
              ) : (
                <div className="text-center p-12">
                  <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
                    <Video size={32} className="text-muted-foreground" />
                  </div>
                  {videoFile ? (
                    <div className="mb-6">
                      <p className="text-lg font-medium text-white mb-1">{videoFile.name}</p>
                      <p className="text-xs font-mono text-muted-foreground">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                  ) : (
                    <p className="text-muted-foreground mb-6 text-sm">Drag and drop or select a video file</p>
                  )}
                  
                  <label className="cursor-pointer btn-secondary">
                    <FileVideo size={16} className="mr-2" />
                    Select File
                    <input 
                      type="file" 
                      accept="video/*" 
                      className="hidden" 
                      onChange={(e) => setVideoFile(e.target.files[0])}
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex gap-3">
              {mode === 'camera' ? (
                <>
                  {!isStreaming ? (
                    <button onClick={startStream} className="flex-1 btn-primary bg-emerald-600 hover:bg-emerald-700 text-white border-0">
                      <Camera size={16} className="mr-2" /> Activate Camera
                    </button>
                  ) : (
                    <button onClick={stopStream} className="flex-1 btn-secondary hover:bg-destructive hover:text-destructive-foreground">
                      <StopCircle size={16} className="mr-2" /> Terminate Stream
                    </button>
                  )}
                  <button onClick={handleEndSession} className="flex-1 btn-secondary">
                    <Mail size={16} className="mr-2" /> End & Report
                  </button>
                </>
              ) : (
                <button 
                  onClick={handleVideoUpload} 
                  disabled={!videoFile || uploading}
                  className="flex-1 btn-primary"
                >
                  {uploading ? 'Processing...' : 'Start Processing'}
                </button>
              )}
            </div>
          </div>

          {/* Terminal / Logs */}
          <div className="bg-black border border-border rounded-lg flex flex-col font-mono text-xs overflow-hidden">
            <div className="p-3 border-b border-border bg-secondary/10 flex items-center justify-between">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Terminal size={14} />
                SYSTEM_LOGS
              </span>
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar bg-black text-green-500/80">
              {mode === 'camera' ? (
                logs.length === 0 ? (
                  <div className="opacity-50 italic">
                    {'>'} Waiting for input stream...
                  </div>
                ) : (
                  logs.map((log, idx) => (
                    <div key={idx} className="flex gap-2">
                      <span className="opacity-50">[{new Date(log.timestamp).toLocaleTimeString([], {hour12: false})}]</span>
                      <span>DETECTED: {log.name} (CONF: {log.confidence}%)</span>
                    </div>
                  ))
                )
              ) : (
                <div className="opacity-50 italic">
                  {uploading ? '> Analyzing frames...' : '> Ready for upload...'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Date Modal */}
      {showDateModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-sm w-full shadow-lg">
            <h3 className="text-lg font-bold mb-2">Session Configuration</h3>
            <p className="text-muted-foreground text-sm mb-6">Confirm the date for this attendance record.</p>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="input-field mb-6"
            />
            <button onClick={handleDateConfirm} className="w-full btn-primary">
              Initialize Session
            </button>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-lg p-6 max-w-sm w-full shadow-lg">
            <h3 className="text-lg font-bold mb-2">Report Delivery</h3>
            <p className="text-muted-foreground text-sm mb-6">Enter recipient email address.</p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="input-field mb-6"
              autoFocus
            />
            <div className="flex gap-3">
              <button onClick={() => setShowEmailModal(false)} className="flex-1 btn-secondary">
                Cancel
              </button>
              <button onClick={mode === 'camera' ? sendReport : handleVideoUpload} disabled={sendingReport || uploading} className="flex-1 btn-primary">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
