import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, UserPlus, Image as ImageIcon } from 'lucide-react';
import api from '../api';
import Layout from '../components/Layout';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !photo) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('name', name);
    formData.append('photo', photo);

    try {
      await api.post('/api/demo/register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      localStorage.setItem('demoUser', name);
      if (email) localStorage.setItem('sessionAdminEmail', email);
      navigate('/live');
    } catch (error) {
      console.error("Registration failed", error);
      alert("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Register Member</h1>
          <p className="text-muted-foreground text-sm">Add a new individual to the recognition database.</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="e.g. John Doe"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1.5">Admin Email <span className="text-muted-foreground font-normal">(Optional)</span></label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="For reports..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Reference Photo</label>
                <div className="relative group h-48">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    required
                  />
                  <div className={`w-full h-full border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center transition-all ${preview ? 'border-primary/50 bg-primary/5' : 'hover:border-primary/30 hover:bg-muted/50'}`}>
                    {preview ? (
                      <div className="relative w-full h-full p-2">
                        <img src={preview} alt="Preview" className="w-full h-full object-cover rounded-md" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md m-2">
                          <p className="text-white text-xs font-medium">Click to change</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center mb-3">
                          <ImageIcon size={20} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium text-foreground">Upload a photo</p>
                        <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary"
              >
                {loading ? 'Processing...' : (
                  <>
                    <UserPlus size={16} className="mr-2" /> Complete Registration
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
