import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    phone: '',
    email: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await register(formData);
      } else {
        await login(formData.username, formData.password);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '100px auto', padding: '0 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 30 }}>
        <h1 style={{ color: '#8B4513', margin: 0 }}>文化遗产日论坛</h1>
        <p style={{ color: '#666' }}>文物属于人民 服务人民</p>
      </div>
      
      <div style={{ 
        background: 'white', 
        padding: 30, 
        borderRadius: 12, 
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)' 
      }}>
        <h2 style={{ textAlign: 'center', marginBottom: 20 }}>
          {isRegister ? '注册账号' : '用户登录'}
        </h2>
        
        {error && (
          <div style={{ 
            background: '#fee', 
            color: '#c33', 
            padding: 10, 
            borderRadius: 6, 
            marginBottom: 15 
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 15 }}>
            <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>用户名</label>
            <input
              type="text"
              style={{ 
                width: '100%', 
                padding: 12, 
                border: '1px solid #ddd', 
                borderRadius: 6,
                boxSizing: 'border-box'
              }}
              value={formData.username}
              onChange={e => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          {isRegister && (
            <div style={{ marginBottom: 15 }}>
              <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>姓名</label>
              <input
                type="text"
                style={{ 
                  width: '100%', 
                  padding: 12, 
                  border: '1px solid #ddd', 
                  borderRadius: 6,
                  boxSizing: 'border-box'
                }}
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
          )}

          <div style={{ marginBottom: 15 }}>
            <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>密码</label>
            <input
              type="password"
              style={{ 
                width: '100%', 
                padding: 12, 
                border: '1px solid #ddd', 
                borderRadius: 6,
                boxSizing: 'border-box'
              }}
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>

          {isRegister && (
            <>
              <div style={{ marginBottom: 15 }}>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>手机号</label>
                <input
                  type="tel"
                  style={{ 
                    width: '100%', 
                    padding: 12, 
                    border: '1px solid #ddd', 
                    borderRadius: 6,
                    boxSizing: 'border-box'
                  }}
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: 15 }}>
                <label style={{ display: 'block', marginBottom: 5, fontWeight: 500 }}>邮箱</label>
                <input
                  type="email"
                  style={{ 
                    width: '100%', 
                    padding: 12, 
                    border: '1px solid #ddd', 
                    borderRadius: 6,
                    boxSizing: 'border-box'
                  }}
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{ 
              width: '100%', 
              padding: 12, 
              background: '#8B4513', 
              color: 'white', 
              border: 'none', 
              borderRadius: 6,
              fontSize: 16,
              cursor: 'pointer'
            }}
          >
            {loading ? '处理中...' : (isRegister ? '注册' : '登录')}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, color: '#666' }}>
          {isRegister ? '已有账号？' : '没有账号？'}
          <button
            onClick={() => setIsRegister(!isRegister)}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: '#8B4513', 
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            {isRegister ? '去登录' : '去注册'}
          </button>
        </p>
      </div>

      <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: '#999' }}>
        <p>演示账号：</p>
        <p>管理员: admin / admin123 | 运营: operator / op123 | 参会者: zhangsan / user123</p>
      </div>
    </div>
  );
}
