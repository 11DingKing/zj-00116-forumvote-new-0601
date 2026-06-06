import React, { useState, useEffect } from 'react';
import { forumApi, registrationApi, ratingApi, questionApi } from '../services/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const [forums, setForums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedForum, setSelectedForum] = useState(null);
  const [selectedForumForRating, setSelectedForumForRating] = useState(null);
  const [selectedForumForQuestion, setSelectedForumForQuestion] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [forumRatings, setForumRatings] = useState([]);
  const [forumQuestions, setForumQuestions] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const [questionSummary, setQuestionSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('forums');
  const [answerData, setAnswerData] = useState({});
  const [forumForm, setForumForm] = useState({
    title: '', description: '', type: 'sub', venue: '',
    start_time: '', end_time: '', capacity: 100
  });
  const [speakerForm, setSpeakerForm] = useState({
    name: '', title: '', topic: '', organization: ''
  });
  const { user } = useAuth();

  useEffect(() => {
    loadForums();
  }, []);

  const loadForums = async () => {
    try {
      const res = await forumApi.getAll();
      setForums(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateForum = async (e) => {
    e.preventDefault();
    try {
      await forumApi.create(forumForm);
      setShowForm(false);
      setForumForm({ title: '', description: '', type: 'sub', venue: '', start_time: '', end_time: '', capacity: 100 });
      loadForums();
    } catch (err) {
      alert('创建失败');
    }
  };

  const handleAddSpeaker = async (forumId) => {
    if (!speakerForm.name || !speakerForm.topic) {
      alert('请填写演讲者姓名和题目');
      return;
    }
    try {
      await forumApi.addSpeaker(forumId, speakerForm);
      setSpeakerForm({ name: '', title: '', topic: '', organization: '' });
      loadForums();
    } catch (err) {
      alert('添加失败');
    }
  };

  const handleDeleteSpeaker = async (speakerId) => {
    if (!confirm('确定删除？')) return;
    try {
      await forumApi.deleteSpeaker(speakerId);
      loadForums();
    } catch (err) {
      alert('删除失败');
    }
  };

  const loadRegistrations = async (forumId) => {
    const res = await registrationApi.getByForum(forumId, { pageSize: 100 });
    setRegistrations(res.data.list);
    setSelectedForum(forums.find(f => f.id === forumId));
    setSelectedForumForRating(null);
    setSelectedForumForQuestion(null);
  };

  const loadRatings = async (forumId) => {
    const [ratingsRes, summaryRes] = await Promise.all([
      ratingApi.getByForum(forumId),
      ratingApi.getForumSummary(forumId)
    ]);
    setForumRatings(ratingsRes.data);
    setRatingSummary(summaryRes.data);
    setSelectedForumForRating(forums.find(f => f.id === forumId));
    setSelectedForum(null);
    setSelectedForumForQuestion(null);
  };

  const loadQuestions = async (forumId) => {
    const [questionsRes, summaryRes] = await Promise.all([
      questionApi.getByForum(forumId),
      questionApi.getForumSummary(forumId)
    ]);
    setForumQuestions(questionsRes.data);
    setQuestionSummary(summaryRes.data);
    setSelectedForumForQuestion(forums.find(f => f.id === forumId));
    setSelectedForum(null);
    setSelectedForumForRating(null);
  };

  const handleCheckin = async (regId) => {
    try {
      await registrationApi.checkin(regId);
      if (selectedForum) {
        loadRegistrations(selectedForum.id);
      }
    } catch (err) {
      alert('签到失败');
    }
  };

  const handleAnswer = async (questionId) => {
    const answer = answerData[questionId];
    if (!answer || answer.trim() === '') {
      alert('请输入回复内容');
      return;
    }
    try {
      await questionApi.answer(questionId, answer.trim());
      alert('回复成功');
      setAnswerData({ ...answerData, [questionId]: '' });
      if (selectedForumForQuestion) {
        loadQuestions(selectedForumForQuestion.id);
      }
    } catch (err) {
      alert('回复失败');
    }
  };

  const handleMarkAnswered = async (questionId) => {
    if (!confirm('确定标记为已回复？')) return;
    try {
      await questionApi.markAnswered(questionId);
      if (selectedForumForQuestion) {
        loadQuestions(selectedForumForQuestion.id);
      }
    } catch (err) {
      alert('操作失败');
    }
  };

  const formatDateTime = (dt) => {
    const d = new Date(dt);
    return `${d.getMonth()+1}月${d.getDate()}日 ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  };

  const renderStars = (score, size = 16) => {
    return (
      <div style={{ display: 'flex', gap: 2 }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <span key={s} style={{ fontSize: size, color: s <= score ? '#FFD700' : '#ddd' }}>★</span>
        ))}
      </div>
    );
  };

  if (loading) return <div style={{ padding: 50, textAlign: 'center' }}>加载中...</div>;

  return (
    <div>
      <Navbar />
      <div style={{ padding: 30, maxWidth: 1600, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
          <h1 style={{ color: '#8B4513', margin: 0 }}>论坛管理后台</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { key: 'forums', label: '论坛管理' },
              { key: 'ratings', label: '评分管理' },
              { key: 'questions', label: '问题管理' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setSelectedForum(null);
                  setSelectedForumForRating(null);
                  setSelectedForumForQuestion(null);
                }}
                style={{
                  padding: '10px 20px',
                  border: '2px solid #8B4513',
                  background: activeTab === tab.key ? '#8B4513' : 'white',
                  color: activeTab === tab.key ? 'white' : '#8B4513',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: activeTab === tab.key ? 'bold' : 'normal',
                }}
              >
                {tab.label}
              </button>
            ))}
            {user?.role === 'admin' && activeTab === 'forums' && (
              <button
                onClick={() => setShowForm(!showForm)}
                style={{
                  padding: '10px 25px',
                  background: '#8B4513',
                  color: 'white',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer'
                }}
              >
                + 添加论坛
              </button>
            )}
          </div>
        </div>

        {showForm && user?.role === 'admin' && (
          <div style={{
            background: 'white',
            padding: 25,
            borderRadius: 12,
            marginBottom: 30,
            boxShadow: '0 2px 10px rgba(0,0,0,0.08)'
          }}>
            <h3 style={{ marginTop: 0 }}>创建新论坛</h3>
            <form onSubmit={handleCreateForum}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>论坛标题</label>
                  <input
                    type="text"
                    value={forumForm.title}
                    onChange={e => setForumForm({...forumForm, title: e.target.value})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>类型</label>
                  <select
                    value={forumForm.type}
                    onChange={e => setForumForm({...forumForm, type: e.target.value})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                  >
                    <option value="main">主论坛</option>
                    <option value="sub">分论坛</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>会场</label>
                  <input
                    type="text"
                    value={forumForm.venue}
                    onChange={e => setForumForm({...forumForm, venue: e.target.value})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>容量</label>
                  <input
                    type="number"
                    value={forumForm.capacity}
                    onChange={e => setForumForm({...forumForm, capacity: parseInt(e.target.value)})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>开始时间</label>
                  <input
                    type="datetime-local"
                    value={forumForm.start_time}
                    onChange={e => setForumForm({...forumForm, start_time: e.target.value})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 5 }}>结束时间</label>
                  <input
                    type="datetime-local"
                    value={forumForm.end_time}
                    onChange={e => setForumForm({...forumForm, end_time: e.target.value})}
                    style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, boxSizing: 'border-box' }}
                    required
                  />
                </div>
              </div>
              <div style={{ marginTop: 20 }}>
                <label style={{ display: 'block', marginBottom: 5 }}>描述</label>
                <textarea
                  value={forumForm.description}
                  onChange={e => setForumForm({...forumForm, description: e.target.value})}
                  style={{ width: '100%', padding: 10, border: '1px solid #ddd', borderRadius: 6, minHeight: 80, boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ marginTop: 20 }}>
                <button type="submit" style={{
                  padding: '10px 25px',
                  background: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  marginRight: 10
                }}>
                  创建
                </button>
                <button type="button" onClick={() => setShowForm(false)} style={{
                  padding: '10px 25px',
                  background: '#f5f5f5',
                  border: '1px solid #ddd',
                  borderRadius: 6,
                  cursor: 'pointer'
                }}>
                  取消
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: selectedForum || selectedForumForRating || selectedForumForQuestion ? '1fr 1fr' : '1fr', gap: 30 }}>
          <div>
            {activeTab === 'forums' && (
              <div>
                <h2 style={{ color: '#333', marginBottom: 20 }}>论坛列表</h2>
                <div style={{ display: 'grid', gap: 20 }}>
                  {forums.map(forum => (
                    <div key={forum.id} style={{
                      background: 'white',
                      borderRadius: 12,
                      padding: 20,
                      boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                      border: selectedForum?.id === forum.id ? '2px solid #8B4513' : 'none'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                            <span style={{
                              background: forum.type === 'main' ? '#8B4513' : '#4CAF50',
                              color: 'white',
                              padding: '2px 10px',
                              borderRadius: 4,
                              fontSize: 12
                            }}>
                              {forum.type === 'main' ? '主论坛' : '分论坛'}
                            </span>
                            <h3 style={{ margin: 0, color: '#333', fontSize: 16 }}>{forum.title}</h3>
                          </div>
                          <div style={{ color: '#666', fontSize: 13, marginBottom: 10 }}>
                            <div>📍 {forum.venue}</div>
                            <div>📅 {formatDateTime(forum.start_time)} - {formatDateTime(forum.end_time).split(' ')[1]}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 20, fontSize: 13 }}>
                            <span style={{ color: forum.registered_count >= forum.capacity * 0.9 ? '#e65100' : '#666' }}>
                              👥 报名：{forum.registered_count}/{forum.capacity}
                            </span>
                            <span style={{ color: '#666' }}>
                              剩余：{forum.remaining}席
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => loadRegistrations(forum.id)}
                          style={{
                            padding: '8px 16px',
                            background: '#2196F3',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          查看报名
                        </button>
                      </div>

                      {forum.speakers?.length > 0 && (
                        <div style={{ paddingTop: 15, borderTop: '1px solid #eee' }}>
                          <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>演讲嘉宾：</div>
                          {forum.speakers.map(s => (
                            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', fontSize: 13 }}>
                              <span>
                                <strong>{s.name}</strong> {s.title && `- ${s.title}`}
                                {s.topic && <br />}
                                {s.topic && <span style={{ color: '#666' }}>题目：{s.topic}</span>}
                              </span>
                              {user?.role === 'admin' && (
                                <button
                                  onClick={() => handleDeleteSpeaker(s.id)}
                                  style={{ color: '#f44336', border: 'none', background: 'none', cursor: 'pointer' }}
                                >
                                  删除
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {user?.role === 'admin' && (
                        <div style={{ marginTop: 15, paddingTop: 15, borderTop: '1px solid #eee' }}>
                          <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>添加演讲嘉宾：</div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                            <input
                              placeholder="姓名"
                              value={speakerForm.name}
                              onChange={e => setSpeakerForm({...speakerForm, name: e.target.value})}
                              style={{ padding: 8, border: '1px solid #ddd', borderRadius: 4 }}
                            />
                            <input
                              placeholder="头衔"
                              value={speakerForm.title}
                              onChange={e => setSpeakerForm({...speakerForm, title: e.target.value})}
                              style={{ padding: 8, border: '1px solid #ddd', borderRadius: 4 }}
                            />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
                            <input
                              placeholder="报告题目"
                              value={speakerForm.topic}
                              onChange={e => setSpeakerForm({...speakerForm, topic: e.target.value})}
                              style={{ padding: 8, border: '1px solid #ddd', borderRadius: 4 }}
                            />
                            <button
                              onClick={() => handleAddSpeaker(forum.id)}
                              style={{
                                padding: '8px 16px',
                                background: '#4CAF50',
                                color: 'white',
                                border: 'none',
                                borderRadius: 4,
                                cursor: 'pointer'
                              }}
                            >
                              添加
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'ratings' && (
              <div>
                <h2 style={{ color: '#333', marginBottom: 20 }}>评分管理</h2>
                <div style={{ display: 'grid', gap: 20 }}>
                  {forums.map(forum => (
                    <div key={forum.id} style={{
                      background: 'white',
                      borderRadius: 12,
                      padding: 20,
                      boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                      border: selectedForumForRating?.id === forum.id ? '2px solid #FF9800' : 'none'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                            <span style={{
                              background: forum.type === 'main' ? '#8B4513' : '#4CAF50',
                              color: 'white',
                              padding: '2px 10px',
                              borderRadius: 4,
                              fontSize: 12
                            }}>
                              {forum.type === 'main' ? '主论坛' : '分论坛'}
                            </span>
                            <h3 style={{ margin: 0, color: '#333', fontSize: 16 }}>{forum.title}</h3>
                          </div>
                          <div style={{ color: '#666', fontSize: 13 }}>
                            📍 {forum.venue} | 📅 {formatDateTime(forum.start_time)}
                          </div>
                        </div>
                        <button
                          onClick={() => loadRatings(forum.id)}
                          style={{
                            padding: '8px 16px',
                            background: '#FF9800',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          查看评分
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 30, fontSize: 14 }}>
                        <span>👥 报名：{forum.registered_count} 人</span>
                        <span>⭐ 评分：{forum._ratingCount || 0} 条</span>
                        <span>❓ 提问：{forum._questionCount || 0} 条</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'questions' && (
              <div>
                <h2 style={{ color: '#333', marginBottom: 20 }}>问题管理</h2>
                <div style={{ display: 'grid', gap: 20 }}>
                  {forums.map(forum => (
                    <div key={forum.id} style={{
                      background: 'white',
                      borderRadius: 12,
                      padding: 20,
                      boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                      border: selectedForumForQuestion?.id === forum.id ? '2px solid #9C27B0' : 'none'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                            <span style={{
                              background: forum.type === 'main' ? '#8B4513' : '#4CAF50',
                              color: 'white',
                              padding: '2px 10px',
                              borderRadius: 4,
                              fontSize: 12
                            }}>
                              {forum.type === 'main' ? '主论坛' : '分论坛'}
                            </span>
                            <h3 style={{ margin: 0, color: '#333', fontSize: 16 }}>{forum.title}</h3>
                          </div>
                          <div style={{ color: '#666', fontSize: 13 }}>
                            📍 {forum.venue} | 📅 {formatDateTime(forum.start_time)}
                          </div>
                        </div>
                        <button
                          onClick={() => loadQuestions(forum.id)}
                          style={{
                            padding: '8px 16px',
                            background: '#9C27B0',
                            color: 'white',
                            border: 'none',
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          查看问题
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 30, fontSize: 14 }}>
                        <span>👥 报名：{forum.registered_count} 人</span>
                        <span>⭐ 评分：{forum._ratingCount || 0} 条</span>
                        <span>❓ 提问：{forum._questionCount || 0} 条</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {selectedForum && (
            <div>
              <h2 style={{ color: '#333', marginBottom: 20 }}>
                {selectedForum.title} - 报名列表 ({registrations.length})
              </h2>
              <div style={{
                background: 'white',
                borderRadius: 12,
                padding: 20,
                boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                maxHeight: 600,
                overflow: 'auto'
              }}>
                {registrations.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#666', padding: 40 }}>暂无报名</p>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f5f5f5' }}>
                        <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>姓名</th>
                        <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>手机</th>
                        <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>邮箱</th>
                        <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>状态</th>
                        <th style={{ padding: 12, textAlign: 'left', borderBottom: '2px solid #ddd' }}>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map(reg => (
                        <tr key={reg.id}>
                          <td style={{ padding: 12, borderBottom: '1px solid #eee' }}>{reg.name}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid #eee' }}>{reg.phone}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid #eee' }}>{reg.email}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid #eee' }}>
                            {reg.checked_in ? (
                              <span style={{ color: '#4CAF50' }}>✓ 已签到</span>
                            ) : (
                              <span style={{ color: '#ff9800' }}>待签到</span>
                            )}
                          </td>
                          <td style={{ padding: 12, borderBottom: '1px solid #eee' }}>
                            {!reg.checked_in && (
                              <button
                                onClick={() => handleCheckin(reg.id)}
                                style={{
                                  padding: '5px 12px',
                                  background: '#4CAF50',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: 4,
                                  cursor: 'pointer',
                                  fontSize: 12
                                }}
                              >
                                签到
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {selectedForumForRating && (
            <div>
              <h2 style={{ color: '#333', marginBottom: 20 }}>
                {selectedForumForRating.title} - 评分详情
              </h2>
              
              {ratingSummary && (
                <div style={{
                  background: 'white',
                  borderRadius: 12,
                  padding: 20,
                  boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                  marginBottom: 20
                }}>
                  <h3 style={{ marginTop: 0, marginBottom: 15 }}>评分汇总</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 20 }}>
                    <div style={{ textAlign: 'center', padding: 15, background: '#fff8e1', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>平均评分</div>
                      <div style={{ fontSize: 32, fontWeight: 'bold', color: '#FF9800' }}>
                        {ratingSummary.avg_score ? ratingSummary.avg_score.toFixed(1) : '0.0'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 5 }}>
                        {renderStars(Math.round(ratingSummary.avg_score || 0))}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 15, background: '#e3f2fd', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>评分人数</div>
                      <div style={{ fontSize: 32, fontWeight: 'bold', color: '#1565c0' }}>
                        {ratingSummary.total_ratings || 0}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 15, background: '#f3e5f5', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>参会人数</div>
                      <div style={{ fontSize: 32, fontWeight: 'bold', color: '#7b1fa2' }}>
                        {selectedForumForRating.registered_count || 0}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: '#666', marginBottom: 10 }}>评分分布：</div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {[5, 4, 3, 2, 1].map(score => {
                        const count = ratingSummary[`score${score}_count`] || 0;
                        const total = ratingSummary.total_ratings || 1;
                        const percent = (count / total) * 100;
                        return (
                          <div key={score} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 60, fontSize: 13 }}>{score} 星</div>
                            <div style={{ flex: 1, height: 20, background: '#f0f0f0', borderRadius: 10, overflow: 'hidden' }}>
                              <div style={{
                                width: `${percent}%`,
                                height: '100%',
                                background: score >= 4 ? '#4CAF50' : score >= 3 ? '#FF9800' : '#f44336',
                                borderRadius: 10
                              }} />
                            </div>
                            <div style={{ width: 50, textAlign: 'right', fontSize: 13 }}>{count} 人</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div style={{
                background: 'white',
                borderRadius: 12,
                padding: 20,
                boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                maxHeight: 500,
                overflow: 'auto'
              }}>
                <h3 style={{ marginTop: 0, marginBottom: 15 }}>评分列表</h3>
                {forumRatings.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#666', padding: 40 }}>暂无评分</p>
                ) : (
                  <div style={{ display: 'grid', gap: 15 }}>
                    {forumRatings.map(rating => (
                      <div key={rating.id} style={{
                        padding: 15,
                        background: '#f9f9f9',
                        borderRadius: 8,
                        borderLeft: `4px solid ${rating.score >= 4 ? '#4CAF50' : rating.score >= 3 ? '#FF9800' : '#f44336'}`
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <div>
                            <strong>{rating.user_name}</strong>
                            <span style={{ color: '#999', fontSize: 13, marginLeft: 10 }}>{rating.user_phone}</span>
                          </div>
                          {renderStars(rating.score)}
                        </div>
                        {rating.comment && (
                          <div style={{ padding: 10, background: 'white', borderRadius: 6, marginBottom: 10 }}>
                            {rating.comment}
                          </div>
                        )}
                        <div style={{ fontSize: 12, color: '#999' }}>
                          {formatDateTime(rating.created_at)}
                          {rating.speaker_name && ` · 针对 ${rating.speaker_name}`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedForumForQuestion && (
            <div>
              <h2 style={{ color: '#333', marginBottom: 20 }}>
                {selectedForumForQuestion.title} - 问题管理
              </h2>
              
              {questionSummary && (
                <div style={{
                  background: 'white',
                  borderRadius: 12,
                  padding: 20,
                  boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                  marginBottom: 20
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
                    <div style={{ textAlign: 'center', padding: 15, background: '#f3e5f5', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>问题总数</div>
                      <div style={{ fontSize: 28, fontWeight: 'bold', color: '#7b1fa2' }}>
                        {questionSummary.questions?.total_questions || 0}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 15, background: '#e8f5e9', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>已回复</div>
                      <div style={{ fontSize: 28, fontWeight: 'bold', color: '#2e7d32' }}>
                        {questionSummary.questions?.answered_count || 0}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 15, background: '#fff3e0', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>待回复</div>
                      <div style={{ fontSize: 28, fontWeight: 'bold', color: '#ef6c00' }}>
                        {(questionSummary.questions?.total_questions || 0) - (questionSummary.questions?.answered_count || 0)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 15, background: '#ffebee', borderRadius: 8 }}>
                      <div style={{ fontSize: 13, color: '#666', marginBottom: 5 }}>回复率</div>
                      <div style={{ fontSize: 28, fontWeight: 'bold', color: '#c62828' }}>
                        {questionSummary.questions?.total_questions 
                          ? Math.round((questionSummary.questions.answered_count / questionSummary.questions.total_questions) * 100)
                          : 0}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div style={{
                background: 'white',
                borderRadius: 12,
                padding: 20,
                boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
                maxHeight: 600,
                overflow: 'auto'
              }}>
                <h3 style={{ marginTop: 0, marginBottom: 15 }}>问题列表</h3>
                {forumQuestions.length === 0 ? (
                  <p style={{ textAlign: 'center', color: '#666', padding: 40 }}>暂无提问</p>
                ) : (
                  <div style={{ display: 'grid', gap: 15 }}>
                    {forumQuestions.map(question => (
                      <div key={question.id} style={{
                        padding: 15,
                        background: question.is_answered ? '#f0f9ff' : '#fff8e1',
                        borderRadius: 8,
                        borderLeft: `4px solid ${question.is_answered ? '#2196F3' : '#FF9800'}`
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <div>
                            <strong>{question.user_name}</strong>
                            <span style={{ color: '#999', fontSize: 13, marginLeft: 10 }}>{question.user_phone}</span>
                            {question.speaker_name && (
                              <span style={{ color: '#666', fontSize: 13, marginLeft: 10 }}>· 向 {question.speaker_name} 提问</span>
                            )}
                          </div>
                          <span style={{
                            padding: '2px 10px',
                            borderRadius: 4,
                            fontSize: 12,
                            background: question.is_answered ? '#e8f5e9' : '#fff3e0',
                            color: question.is_answered ? '#2e7d32' : '#ef6c00',
                          }}>
                            {question.is_answered ? '已回复' : '待回复'}
                          </span>
                        </div>
                        <div style={{ padding: 12, background: 'white', borderRadius: 6, marginBottom: 10 }}>
                          <strong>{question.content}</strong>
                        </div>
                        {question.is_answered && question.answer && (
                          <div style={{
                            padding: 12,
                            background: '#e3f2fd',
                            borderRadius: 6,
                            borderLeft: '3px solid #2196F3',
                            marginBottom: 10
                          }}>
                            <div style={{ fontSize: 12, color: '#1565c0', marginBottom: 5, fontWeight: 'bold' }}>官方回复</div>
                            <div>{question.answer}</div>
                            <div style={{ fontSize: 11, color: '#666', marginTop: 5 }}>
                              回复时间：{formatDateTime(question.answered_at)}
                            </div>
                          </div>
                        )}
                        {!question.is_answered && (
                          <div>
                            <textarea
                              value={answerData[question.id] || ''}
                              onChange={(e) => setAnswerData({ ...answerData, [question.id]: e.target.value })}
                              placeholder="输入回复内容..."
                              style={{
                                width: '100%',
                                padding: 10,
                                border: '1px solid #ddd',
                                borderRadius: 6,
                                minHeight: 60,
                                marginBottom: 10,
                                boxSizing: 'border-box'
                              }}
                            />
                            <div style={{ display: 'flex', gap: 10 }}>
                              <button
                                onClick={() => handleAnswer(question.id)}
                                style={{
                                  padding: '6px 16px',
                                  background: '#4CAF50',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: 4,
                                  cursor: 'pointer',
                                  fontSize: 13
                                }}
                              >
                                发送回复
                              </button>
                              <button
                                onClick={() => handleMarkAnswered(question.id)}
                                style={{
                                  padding: '6px 16px',
                                  background: '#9E9E9E',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: 4,
                                  cursor: 'pointer',
                                  fontSize: 13
                                }}
                              >
                                标记已回复
                              </button>
                            </div>
                          </div>
                        )}
                        <div style={{ fontSize: 12, color: '#999', marginTop: 10 }}>
                          提问时间：{formatDateTime(question.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
