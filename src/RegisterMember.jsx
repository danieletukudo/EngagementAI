import React, { useState } from 'react';
import api from './api';
import { useNavigate } from 'react-router-dom';

function RegisterMember() {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    photo: null
  });
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    if (e.target.name === 'photo') {
      setFormData({ ...formData, photo: e.target.files[0] });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    for (const key in formData) {
      data.append(key, formData[key]);
    }

    try {
      await api.post('/api/register_member', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMessage('Member registered successfully!');
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (error) {
      setMessage('Error: ' + (error.response?.data?.error || 'Failed to register'));
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-8">
        <div className="card">
          <div className="card-header">Register New Member</div>
          <div className="card-body">
            {message && <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>{message}</div>}
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-control" name="first_name" onChange={handleChange} required />
                </div>
                <div className="col-md-6 mb-3">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-control" name="last_name" onChange={handleChange} required />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" name="email" onChange={handleChange} />
              </div>
              <div className="mb-3">
                <label className="form-label">Phone</label>
                <input type="text" className="form-control" name="phone" onChange={handleChange} />
              </div>
              <div className="mb-3">
                <label className="form-label">Photo</label>
                <input type="file" className="form-control" name="photo" onChange={handleChange} required />
              </div>
              <button type="submit" className="btn btn-primary">Register</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterMember;
