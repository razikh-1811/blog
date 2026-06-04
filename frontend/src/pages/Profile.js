import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPosts, deletePost, updateProfile, changePassword } from '../services/api';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import './Profile.css';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [profileForm, setProfileForm] = useState({ bio: user?.bio || '', avatar: user?.avatar || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const fetchMyPosts = useCallback(async () => {
    try {
      const { data } = await getPosts({ author: user.username, limit: 50 });
      setPosts(data.posts);
    } catch {}
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchMyPosts(); }, [fetchMyPosts]);

  const handleDelete = async (post) => {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    try {
      await deletePost(post.id);
      setPosts(p => p.filter(x => x.id !== post.id));
      toast.success('Post deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const { data } = await updateProfile(profileForm);
      setUser(data);
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update'); }
    finally { setSaving(false); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      toast.success('Password changed!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="profile-page">
      <div className="container">
        <div className="profile-header fade-up">
          <div className="profile-avatar">{user?.username[0].toUpperCase()}</div>
          <div>
            <h1>{user?.username}</h1>
            <p className="profile-email">{user?.email}</p>
            {user?.bio && <p className="profile-bio">{user.bio}</p>}
            <div className="profile-stats">
              <span><strong>{posts.length}</strong> stories</span>
            </div>
          </div>
        </div>

        <div className="profile-tabs">
          {['posts', 'settings', 'password'].map(tab => (
            <button key={tab} className={`profile-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab === 'posts' ? 'My Stories' : tab === 'settings' ? 'Edit Profile' : 'Password'}
            </button>
          ))}
        </div>

        {activeTab === 'posts' && (
          <div className="profile-posts fade-up">
            <div className="profile-posts-header">
              <h2>Your Stories ({posts.length})</h2>
              <Link to="/create" className="btn btn-primary btn-sm">✦ Write New</Link>
            </div>
            {loading ? <div className="spinner" style={{margin:'40px auto'}} /> :
             posts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✦</div>
                <h3>No stories yet</h3>
                <p>Start writing your first story!</p>
                <Link to="/create" className="btn btn-primary">Write Now</Link>
              </div>
            ) : (
              <div className="posts-table">
                {posts.map(post => (
                  <div key={post.id} className="posts-table-row">
                    <div className="posts-table-info">
                      <Link to={`/post/${post.slug}`} className="posts-table-title">{post.title}</Link>
                      <div className="posts-table-meta">
                        <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                        <span>·</span>
                        <span>{post.like_count || 0} likes</span>
                        <span>·</span>
                        <span>{post.comment_count || 0} comments</span>
                        <span>·</span>
                        <span className={post.published ? 'published' : 'draft'}>{post.published ? '● Published' : '○ Draft'}</span>
                      </div>
                    </div>
                    <div className="posts-table-actions">
                      <Link to={`/edit/${post.id}`} className="btn btn-secondary btn-sm">Edit</Link>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(post)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="profile-settings fade-up">
            <h2>Edit Profile</h2>
            <form onSubmit={handleProfileSave} className="settings-form">
              <div className="form-group">
                <label>Bio</label>
                <textarea className="form-textarea" value={profileForm.bio} onChange={e => setProfileForm(f => ({...f, bio: e.target.value}))} placeholder="Tell us about yourself..." rows={4} />
              </div>
              <div className="form-group">
                <label>Avatar URL</label>
                <input className="form-input" value={profileForm.avatar} onChange={e => setProfileForm(f => ({...f, avatar: e.target.value}))} placeholder="https://..." />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </form>
          </div>
        )}

        {activeTab === 'password' && (
          <div className="profile-settings fade-up">
            <h2>Change Password</h2>
            <form onSubmit={handlePasswordChange} className="settings-form">
              <div className="form-group">
                <label>Current Password</label>
                <input className="form-input" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(f => ({...f, currentPassword: e.target.value}))} required />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input className="form-input" type="password" value={pwForm.newPassword} onChange={e => setPwForm(f => ({...f, newPassword: e.target.value}))} placeholder="min. 6 characters" required />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Changing...' : 'Change Password'}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
