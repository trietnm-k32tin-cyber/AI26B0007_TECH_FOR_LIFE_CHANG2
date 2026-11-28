// src/components/Layer2AccountModal.jsx
import React, { useState } from 'react';

const QUESTIONS_SHORT = [
  'Q1. Bỏ lỡ công việc theo kế hoạch do dùng điện thoại',
  'Q2. Khó tập trung trong lớp / khi làm bài tập',
  'Q3. Đau nhức cổ tay hoặc sau gáy khi dùng máy',
  'Q4. Không chịu đựng được nếu thiếu điện thoại',
  'Q5. Thiếu kiên nhẫn, bực bội khi không dùng máy',
  'Q6. Điện thoại luôn ở trong tâm trí ngay cả khi không dùng',
  'Q7. Không bao giờ từ bỏ dù cuộc sống bị ảnh hưởng nhiều',
  'Q8. Kiểm tra liên tục để không bỏ lỡ mạng xã hội (FOMO)',
  'Q9. Sử dụng điện thoại lâu hơn dự định',
  'Q10. Gia đình/bạn bè phàn nàn về thời gian dùng máy'
];

const MOTIVE_OPTIONS = [
  { value: 'stress_relief', label: 'Giải tỏa căng thẳng, mệt mỏi hoặc buồn chán' },
  { value: 'study', label: 'Học tập, tra cứu tài liệu và làm bài nhóm' },
  { value: 'social_fomo', label: 'Kết nối bạn bè, sợ bỏ lỡ tin nhắn/mạng xã hội' },
  { value: 'habit_night', label: 'Thói quen lướt giải trí trước khi đi ngủ' }
];

function Layer2AccountModal({
  isLoggedIn,
  aliasId,
  username,
  grade,
  records = [],
  onAuthSuccess,
  onLogoutLayer2,
  onRefreshRecords,
  onGenerateAdviceForRecord,
  onClose
}) {
  // Tab Đăng nhập / Đăng ký khi chưa đăng nhập Lớp 2
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formGrade, setFormGrade] = useState(grade || '11');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // State quản lý Xem chi tiết / Chỉnh sửa / Xóa từng bài khảo sát
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'detail' | 'edit'
  const [activeRecord, setActiveRecord] = useState(null);
  const [editHours, setEditHours] = useState(4);
  const [editMotive, setEditMotive] = useState('stress_relief');
  const [editAnswers, setEditAnswers] = useState({});
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formUsername.trim(),
          password: formPassword,
          grade: formGrade
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Xác thực tài khoản Lớp 2 thất bại.');
      }
      onAuthSuccess({
        aliasId: data.alias_id,
        username: data.username,
        grade: data.grade || formGrade
      });
    } catch (err) {
      setAuthError(err.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setAuthLoading(false);
    }
  };

  const openDetailView = (record) => {
    setActiveRecord(record);
    setActionMessage('');
    setViewMode('detail');
  };

  const openEditView = (record) => {
    const summary = record.structured_summary || {};
    const savedAns = summary.survey_answers || {};
    const initialAns = {};
    for (let i = 1; i <= 10; i += 1) {
      initialAns[`Q${i}`] = Number(savedAns[`Q${i}`] || 3);
    }
    setActiveRecord(record);
    setEditHours(Number(summary.hours ?? 4));
    setEditMotive(summary.motive || 'stress_relief');
    setEditAnswers(initialAns);
    setActionMessage('');
    setViewMode('edit');
  };

  const handleSaveEditedSurvey = async () => {
    if (!activeRecord || !aliasId) return;
    setActionLoading(true);
    setActionMessage('');
    try {
      const res = await fetch(
        `/api/history/${encodeURIComponent(aliasId)}/${encodeURIComponent(activeRecord.id)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hours: Number(editHours),
            motive: editMotive,
            answers: editAnswers
          })
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Không thể cập nhật bài khảo sát.');
      }
      await onRefreshRecords?.(aliasId);
      setActionMessage('✅ Đã cập nhật đáp án khảo sát và tính lại mức độ nguy cơ!');
      setViewMode('list');
    } catch (err) {
      setActionMessage(`❌ ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteRecord = async (recordId) => {
    if (!window.confirm('Bạn có chắc muốn xóa vĩnh viễn bài khảo sát và lời tư vấn này không?')) {
      return;
    }
    setActionLoading(true);
    setActionMessage('');
    try {
      const res = await fetch(
        `/api/history/${encodeURIComponent(aliasId)}/${encodeURIComponent(recordId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        throw new Error('Không thể xóa bài khảo sát.');
      }
      await onRefreshRecords?.(aliasId);
      if (activeRecord?.id === recordId) {
        setActiveRecord(null);
        setViewMode('list');
      }
      setActionMessage('🗑️ Đã xóa bài khảo sát khỏi tài khoản Lớp 2.');
    } catch (err) {
      setActionMessage(`❌ ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '820px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-app)',
          color: 'var(--text-main)',
          borderRadius: '22px',
          padding: '26px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          border: '1px solid rgba(150,150,150,0.25)'
        }}
      >
        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              {isLoggedIn
                ? '🔐 Không gian Quản lý Khảo sát & Tư vấn (Lớp 2)'
                : '🔑 Đăng nhập / Đăng ký Tài khoản Ẩn danh Lớp 2'}
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {isLoggedIn
                ? `Bí danh: ${username || aliasId} (${aliasId}) • Khối ${grade}`
                : 'Tạo hoặc đăng nhập tài khoản bí danh để lưu, xem lại, chỉnh sửa và xóa các bài khảo sát.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            ✕
          </button>
        </div>

        {/* GIAO DIỆN 1: CHƯA ĐĂNG NHẬP -> FORM ĐĂNG KÝ / ĐĂNG NHẬP LỚP 2 */}
        {!isLoggedIn ? (
          <div>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                color: '#d97706',
                fontSize: '0.83rem',
                marginBottom: '16px'
              }}
            >
              🛡️ <strong>Nguyên tắc ẩn danh:</strong> Vui lòng đặt <strong>tên bí danh ngẫu nhiên</strong> (không dùng họ tên thật, số điện thoại hay email).
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: authMode === 'login' ? '2px solid var(--primary)' : '1px solid rgba(150,150,150,0.3)',
                  background: authMode === 'login' ? 'rgba(79, 70, 229, 0.12)' : 'transparent',
                  color: 'var(--text-main)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Đăng nhập bí danh
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthError(''); }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '10px',
                  border: authMode === 'register' ? '2px solid var(--primary)' : '1px solid rgba(150,150,150,0.3)',
                  background: authMode === 'register' ? 'rgba(79, 70, 229, 0.12)' : 'transparent',
                  color: 'var(--text-main)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Đăng ký bí danh mới
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '0.9rem' }}>
                  Tên đăng nhập bí danh (tối thiểu 3 ký tự):
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Ví dụ: meo_ham_hoc_11"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgba(150,150,150,0.35)',
                    background: 'var(--panel-bg)',
                    color: 'var(--text-main)'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '0.9rem' }}>
                  Mật khẩu bảo vệ lịch sử:
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  placeholder="Nhập mật khẩu (tối thiểu 4 ký tự)"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid rgba(150,150,150,0.35)',
                    background: 'var(--panel-bg)',
                    color: 'var(--text-main)'
                  }}
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '6px', fontSize: '0.9rem' }}>
                    Khối lớp hiện tại:
                  </label>
                  <select
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(150,150,150,0.35)',
                      background: 'var(--panel-bg)',
                      color: 'var(--text-main)'
                    }}
                  >
                    <option value="10">Khối 10</option>
                    <option value="11">Khối 11</option>
                    <option value="12">Khối 12</option>
                  </select>
                </div>
              )}

              {authError && (
                <p style={{ margin: 0, color: '#ef4444', fontWeight: '600', fontSize: '0.88rem' }}>
                  ❌ {authError}
                </p>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button type="submit" className="btn-primary" disabled={authLoading} style={{ flex: 2 }}>
                  {authLoading
                    ? 'Đang xử lý...'
                    : authMode === 'register'
                    ? 'Tạo tài khoản Lớp 2 & Bắt đầu ✨'
                    : 'Đăng nhập vào Lớp 2 🔓'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onClose}
                  style={{ flex: 1 }}
                >
                  Dùng Lớp 1 (Không lưu)
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* GIAO DIỆN 2: ĐÃ ĐĂNG NHẬP LỚP 2 -> QUẢN LÝ, XEM LẠI, CHỈNH SỬA, XÓA */
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                marginBottom: '16px'
              }}
            >
              <span style={{ fontSize: '0.88rem', fontWeight: '600', color: '#10b981' }}>
                ● Đang bật Chế độ Lớp 2 • Đã lưu {records.length} bài khảo sát
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                {viewMode !== 'list' && (
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--primary)',
                      background: 'transparent',
                      color: 'var(--primary)',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    ← Danh sách khảo sát
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLogoutLayer2}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #ef4444',
                    background: 'rgba(239, 68, 68, 0.1)',
                    color: '#ef4444',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Đăng xuất Lớp 2
                </button>
              </div>
            </div>

            {actionMessage && (
              <p style={{ fontSize: '0.88rem', fontWeight: '600', marginBottom: '12px' }}>
                {actionMessage}
              </p>
            )}

            {/* CHẾ ĐỘ XEM DANH SÁCH CÁC BÀI KHẢO SÁT */}
            {viewMode === 'list' && (
              <>
                {records.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--text-muted)' }}>
                    <p>Tài khoản bí danh của bạn chưa có bài khảo sát nào được lưu.</p>
                    <button type="button" className="btn-primary" style={{ maxWidth: '260px', margin: '0 auto' }} onClick={onClose}>
                      Làm bài khảo sát ngay →
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {records.map((rec) => {
                      const summary = rec.structured_summary || {};
                      const hasAdvice = Boolean(summary.advice_detail);
                      return (
                        <div
                          key={rec.id}
                          style={{
                            padding: '16px',
                            borderRadius: '14px',
                            border: '1px solid rgba(150,150,150,0.25)',
                            background: 'rgba(148, 163, 184, 0.06)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <div>
                              <strong style={{ color: 'var(--primary)' }}>
                                📅 Ngày {String(rec.created_at || '').slice(0, 10)}
                              </strong>{' '}
                              • Điểm SAS-SV: <strong>{summary.total_score ?? '—'}/60</strong> •{' '}
                              <span>{summary.hours ?? '—'}h/ngày</span>
                            </div>
                            <span
                              style={{
                                padding: '3px 10px',
                                borderRadius: '999px',
                                fontSize: '0.8rem',
                                fontWeight: '700',
                                background: 'rgba(245, 158, 11, 0.16)',
                                color: '#d97706'
                              }}
                            >
                              Nguy cơ: {rec.risk_level}
                            </span>
                          </div>

                          <p style={{ margin: '8px 0', fontSize: '0.88rem' }}>
                            📌 Yếu tố chính: <strong>{rec.primary_factor}</strong> •{' '}
                            {hasAdvice ? (
                              <span style={{ color: '#10b981', fontWeight: '600' }}>✓ Đã có lời tư vấn AI</span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>Chưa tạo lời tư vấn</span>
                            )}
                          </p>

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                            <button
                              type="button"
                              onClick={() => openDetailView(rec)}
                              style={{
                                padding: '7px 14px',
                                borderRadius: '8px',
                                border: 'none',
                                background: '#4f46e5',
                                color: '#fff',
                                fontSize: '0.84rem',
                                fontWeight: '600',
                                cursor: 'pointer'
                              }}
                            >
                              👁️ Xem bài khảo sát &amp; Lời tư vấn
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditView(rec)}
                              style={{
                                padding: '7px 14px',
                                borderRadius: '8px',
                                border: '1px solid #f59e0b',
                                background: 'rgba(245, 158, 11, 0.12)',
                                color: '#d97706',
                                fontSize: '0.84rem',
                                fontWeight: '600',
                                cursor: 'pointer'
                              }}
                            >
                              ✏️ Chỉnh sửa khảo sát
                            </button>

                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleDeleteRecord(rec.id)}
                              style={{
                                padding: '7px 14px',
                                borderRadius: '8px',
                                border: '1px solid #ef4444',
                                background: 'rgba(239, 68, 68, 0.1)',
                                color: '#ef4444',
                                fontSize: '0.84rem',
                                fontWeight: '600',
                                cursor: 'pointer'
                              }}
                            >
                              🗑️ Xóa bài này
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* CHẾ ĐỘ XEM CHI TIẾT BÀI KHẢO SÁT & TOÀN BỘ LỜI TƯ VẤN */}
            {viewMode === 'detail' && activeRecord && (() => {
              const summary = activeRecord.structured_summary || {};
              const ans = summary.survey_answers || {};
              const adv = summary.advice_detail || null;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: '1px solid rgba(150,150,150,0.25)',
                      background: 'rgba(79, 70, 229, 0.05)'
                    }}
                  >
                    <h4 style={{ margin: '0 0 10px 0' }}>
                      📋 Chi tiết bài khảo sát ({String(activeRecord.created_at || '').slice(0, 10)})
                    </h4>
                    <p style={{ margin: '0 0 10px 0', fontSize: '0.88rem' }}>
                      • Tổng điểm SAS-SV: <strong>{summary.total_score ?? '—'}/60</strong> • Mức nguy cơ:{' '}
                      <strong>{activeRecord.risk_level}</strong> • Thời gian TB: <strong>{summary.hours ?? '—'}h/ngày</strong>
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '8px', fontSize: '0.84rem' }}>
                      {QUESTIONS_SHORT.map((qLabel, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: 'var(--panel-bg)',
                            border: '1px solid rgba(150,150,150,0.2)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '8px'
                          }}
                        >
                          <span>{qLabel}</span>
                          <strong style={{ color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                            {ans[`Q${idx + 1}`] ?? '—'}/6
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      background: 'rgba(16, 185, 129, 0.05)'
                    }}
                  >
                    <h4 style={{ margin: '0 0 10px 0' }}>✨ Lời tư vấn AI &amp; CBT đã lưu</h4>
                    {!adv ? (
                      <div>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                          Bài khảo sát này chưa có lời tư vấn AI đi kèm.
                        </p>
                        {onGenerateAdviceForRecord && (
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ maxWidth: '280px' }}
                            onClick={() => onGenerateAdviceForRecord(activeRecord)}
                          >
                            Tạo lời tư vấn AI cho bài này ✨
                          </button>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem', lineHeight: '1.6' }}>
                        {adv.behavior_observation && (
                          <div>
                            <strong>1. Nhận xét hành vi:</strong>
                            <p style={{ margin: '4px 0' }}>{adv.behavior_observation}</p>
                          </div>
                        )}
                        {adv.screening_explanation && (
                          <div>
                            <strong>2. Giải thích kết quả sàng lọc:</strong>
                            <p style={{ margin: '4px 0' }}>{adv.screening_explanation}</p>
                          </div>
                        )}
                        {adv.personalized_recommendations && (
                          <div>
                            <strong>3. Khuyến nghị cá nhân hóa CBT:</strong>
                            <p style={{ margin: '4px 0', whiteSpace: 'pre-line' }}>{adv.personalized_recommendations}</p>
                          </div>
                        )}
                        {adv.practical_goal && (
                          <div>
                            <strong>4. Mục tiêu thực hành nhỏ:</strong>
                            <p style={{ margin: '4px 0' }}>{adv.practical_goal}</p>
                          </div>
                        )}
                        {adv.encouragement_message && (
                          <div>
                            <strong>5. Lời động viên:</strong>
                            <p style={{ margin: '4px 0', fontStyle: 'italic' }}>“{adv.encouragement_message}”</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* CHẾ ĐỘ CHỈNH SỬA BÀI KHẢO SÁT */}
            {viewMode === 'edit' && activeRecord && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h4 style={{ margin: 0 }}>✏️ Chỉnh sửa đáp án khảo sát</h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: '600', marginBottom: '4px' }}>
                      Thời gian sử dụng TB (giờ/ngày): <strong>{editHours}h</strong>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="24"
                      step="0.5"
                      value={editHours}
                      onChange={(e) => setEditHours(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.86rem', fontWeight: '600', marginBottom: '4px' }}>
                      Động cơ sử dụng chính:
                    </label>
                    <select
                      value={editMotive}
                      onChange={(e) => setEditMotive(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid rgba(150,150,150,0.35)',
                        background: 'var(--panel-bg)',
                        color: 'var(--text-main)'
                      }}
                    >
                      {MOTIVE_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {QUESTIONS_SHORT.map((qLabel, idx) => {
                    const qKey = `Q${idx + 1}`;
                    return (
                      <div
                        key={qKey}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          padding: '8px 12px',
                          borderRadius: '10px',
                          background: 'rgba(148,163,184,0.08)'
                        }}
                      >
                        <span style={{ fontSize: '0.85rem', flex: 1, minWidth: '220px' }}>{qLabel}</span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {[1, 2, 3, 4, 5, 6].map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() => setEditAnswers((prev) => ({ ...prev, [qKey]: score }))}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                border: editAnswers[qKey] === score ? '2px solid var(--primary)' : '1px solid rgba(150,150,150,0.35)',
                                background: editAnswers[qKey] === score ? 'var(--primary)' : 'var(--panel-bg)',
                                color: editAnswers[qKey] === score ? '#fff' : 'var(--text-main)',
                                fontWeight: '700',
                                cursor: 'pointer'
                              }}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={actionLoading}
                    onClick={handleSaveEditedSurvey}
                    style={{ flex: 2 }}
                  >
                    {actionLoading ? 'Đang lưu thay đổi...' : '💾 Lưu thay đổi & Tính lại mức nguy cơ'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setViewMode('list')}
                    style={{ flex: 1 }}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Layer2AccountModal;