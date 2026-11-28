// src/components/AnonymousStatsModal.jsx
import React, { useState, useEffect } from 'react';

const renderStars = (score) => {
  const rounded = Math.round(Number(score) || 0);
  return '★'.repeat(rounded) + '☆'.repeat(Math.max(0, 5 - rounded));
};

function AnonymousStatsModal({ onClose }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await fetch('/api/stats/anonymous');
        const text = await res.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error('Máy chủ trả về định dạng không hợp lệ (kiểm tra kết nối API).');
        }
        if (!res.ok) {
          throw new Error(data.detail || `Lỗi máy chủ (${res.status})`);
        }
        setStats(data);
      } catch (err) {
        console.error('Lỗi tải thống kê ẩn danh:', err);
        setErrorMsg(err.message || 'Không thể tải dữ liệu thống kê.');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.6)',
        zIndex: 60,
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
          maxWidth: '780px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-app)',
          color: 'var(--text-main)',
          borderRadius: '22px',
          padding: '26px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
          border: '1px solid rgba(150,150,150,0.25)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0 }}>📊 Thống kê Ẩn danh — Đánh giá Sao Chất lượng Tư vấn</h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#d97706',
            fontSize: '0.84rem',
            fontWeight: '600',
            marginBottom: '18px'
          }}
        >
          ⭐ Tổng hợp trực tiếp từ đánh giá sao (1–5 ⭐) sau mỗi phiên tư vấn • Hoàn toàn ẩn danh, không lưu mã học sinh
        </div>

        {loading ? (
          <p className="text-center">Đang tổng hợp thống kê đánh giá sao...</p>
        ) : errorMsg ? (
          <p className="text-center" style={{ color: '#ef4444' }}>❌ {errorMsg}</p>
        ) : !stats ? (
          <p className="text-center">Chưa có dữ liệu thống kê.</p>
        ) : (
          <>
            {/* TỔNG QUAN ĐIỂM SAO & BIỂU ĐỒ PHÂN BỐ 1-5 SAO */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '16px',
                padding: '18px',
                borderRadius: '16px',
                background: 'rgba(79, 70, 229, 0.06)',
                border: '1px solid rgba(79, 70, 229, 0.22)',
                marginBottom: '20px'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
                <div style={{ fontSize: '2.6rem', fontWeight: '900', color: '#f59e0b', lineHeight: 1.1 }}>
                  {stats.total_ratings > 0 ? `${stats.average_rating} / 5` : '0.0 / 5'}
                </div>
                <div style={{ fontSize: '1.35rem', color: '#f59e0b', letterSpacing: '2px', margin: '6px 0' }}>
                  {renderStars(stats.average_rating)}
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Tổng cộng <strong>{stats.total_ratings}</strong> lượt đánh giá • Hài lòng (4–5★):{' '}
                  <strong>{stats.satisfaction_rate}%</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', justifyContent: 'center' }}>
                {(stats.star_distribution || []).map((row) => (
                  <div key={row.star} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
                    <span style={{ width: '42px', fontWeight: '700', color: '#f59e0b' }}>{row.star} ★</span>
                    <div style={{ flex: 1, height: '9px', borderRadius: '999px', background: 'rgba(148,163,184,0.25)', overflow: 'hidden' }}>
                      <div style={{ width: `${row.percent}%`, height: '100%', background: '#f59e0b' }} />
                    </div>
                    <span style={{ width: '74px', textAlign: 'right', color: 'var(--text-muted)' }}>
                      {row.count} ({row.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* THỐNG KÊ ĐÁNH GIÁ SAO THEO TỪNG KHỐI LỚP */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              {(stats.by_grade || []).map((g) => (
                <div
                  key={g.grade}
                  style={{
                    padding: '16px',
                    borderRadius: '14px',
                    background: g.total_count > 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(148, 163, 184, 0.1)',
                    border: `1px solid ${g.total_count > 0 ? 'rgba(16, 185, 129, 0.35)' : 'rgba(148, 163, 184, 0.25)'}`,
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontWeight: '700', fontSize: '1rem', marginBottom: '6px' }}>
                    Khối {g.grade} ({g.total_count} lượt)
                  </div>
                  {g.total_count > 0 ? (
                    <>
                      <div style={{ fontSize: '1.65rem', fontWeight: '900', color: '#f59e0b' }}>
                        {g.avg_rating} ⭐
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#10b981', fontWeight: '600', marginTop: '2px' }}>
                        {g.satisfaction_rate}% đánh giá tích cực (4–5★)
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', padding: '8px 0' }}>
                      Chưa có lượt đánh giá sao
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* PHÂN TÍCH LÝ DO KHI ĐÁNH GIÁ THẤP (1 - 3 SAO) */}
            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(148, 163, 184, 0.08)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                marginBottom: '18px'
              }}
            >
              <h4 style={{ margin: '0 0 12px 0', fontSize: '0.96rem' }}>
                🧩 Lý do phản hồi khi đánh giá từ 1 đến 3 sao
              </h4>
              {(stats.reason_breakdown || []).length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Chưa ghi nhận phản hồi lý do đánh giá thấp.
                </p>
              ) : (
                stats.reason_breakdown.map((item, idx) => (
                  <div key={idx} style={{ marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                      <span>{item.reason}</span>
                      <strong>{item.count} lượt ({item.percent}%)</strong>
                    </div>
                    <div style={{ height: '8px', borderRadius: '999px', background: 'rgba(148,163,184,0.25)', overflow: 'hidden' }}>
                      <div style={{ width: `${item.percent}%`, height: '100%', background: 'var(--primary)' }} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* CẢNH BÁO CHẤT LƯỢNG RAG */}
            <div
              style={{
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.35)'
              }}
            >
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.96rem', color: '#d97706' }}>
                🚩 Cảnh báo chất lượng RAG — Chờ Chuyên gia duyệt thủ công
              </h4>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Các đoạn tri thức có điểm đánh giá sao trung bình dưới 3.0★ (từ 3 lượt trở lên) sẽ được tự động gắn cờ kiểm duyệt.
              </p>
              {(stats.flagged_chunks || []).length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: '600' }}>
                  ✅ Tất cả đoạn tri thức RAG hiện đang đạt chất lượng ổn định.
                </div>
              ) : (
                stats.flagged_chunks.map((c) => (
                  <div
                    key={c.chunk_id}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'var(--panel-bg)',
                      fontSize: '0.84rem',
                      marginBottom: '6px'
                    }}
                  >
                    <strong>[{c.chunk_id}]</strong> — Điểm trung bình: <strong>{c.avg_rating} ⭐</strong> ({c.low_count}/{c.total_count} lượt dưới 4★) → <em>Đã gắn cờ chờ chuyên gia biên tập</em>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AnonymousStatsModal;